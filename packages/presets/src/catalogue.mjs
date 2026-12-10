import { minor } from '../../ledger/src/lib/money.mjs';

/**
 * Catalogue: stock is the only truth. A reservation decrements what is
 * available and holds it until it expires; an expiry releases it back.
 *
 * @typedef {{ id: string, ar: string, en: string, minor: number, onHand: number, reserved: number }} StockItem
 * @typedef {{ id: string, itemId: string, quantity: number, expiresAt: string }} Hold
 */

/**
 * @param {import('./booking.mjs').Sector} sector
 * @param {number} [seed]
 * @returns {StockItem[]}
 */
export function seedStock(sector, seed = 11) {
  let s = seed;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  return sector.services.map((sv) => ({
    id: sv.id,
    ar: sv.ar,
    en: sv.en,
    minor: sv.minor,
    onHand: 2 + Math.floor(rnd() * 9),
    reserved: 0,
  }));
}

/**
 * @param {StockItem} item
 * @returns {number}
 */
export function available(item) {
  return Math.max(0, item.onHand - item.reserved);
}

/**
 * @param {StockItem} item
 * @param {number} [quantity]
 * @returns {{ ok: boolean, reason?: string, available?: number }}
 */
export function canReserve(item, quantity = 1) {
  if (quantity <= 0) return { ok: false, reason: 'quantity' };
  if (available(item) < quantity) return { ok: false, reason: 'stock', available: available(item) };
  return { ok: true };
}

/**
 * @param {StockItem[]} stock
 * @param {string} id
 * @param {number} [quantity]
 * @param {{ now?: number, holdHours?: number }} [options]
 * @returns {{ stock: StockItem[], hold: Hold }}
 */
export function reserve(stock, id, quantity = 1, { now = Date.now(), holdHours = 24 } = {}) {
  const item = stock.find((i) => i.id === id);
  if (!item) throw new Error(`unknown item ${id}`);
  const check = canReserve(item, quantity);
  if (!check.ok) throw new Error(check.reason === 'stock' ? `only ${check.available} available` : 'bad quantity');
  const hold = {
    id: `HD-${id}-${now % 100000}`,
    itemId: id,
    quantity,
    expiresAt: new Date(now + holdHours * 3600 * 1000).toISOString(),
  };
  const next = stock.map((i) => (i.id === id ? { ...i, reserved: i.reserved + quantity } : i));
  return { stock: next, hold };
}

/**
 * @param {StockItem[]} stock
 * @param {Hold} hold
 * @returns {StockItem[]}
 */
export function release(stock, hold) {
  return stock.map((i) => (i.id === hold.itemId ? { ...i, reserved: Math.max(0, i.reserved - hold.quantity) } : i));
}

/**
 * @param {StockItem[]} stock
 * @param {Hold[]} holds
 * @param {number} [now]
 * @returns {{ stock: StockItem[], holds: Hold[], expired: Hold[] }}
 */
export function expireHolds(stock, holds, now = Date.now()) {
  const expired = holds.filter((h) => new Date(h.expiresAt).getTime() <= now);
  const live = holds.filter((h) => new Date(h.expiresAt).getTime() > now);
  return { stock: expired.reduce((s, h) => release(s, h), stock), holds: live, expired };
}

/** Sell converts a reservation into stock leaving the shop. */
/**
 * @param {StockItem[]} stock
 * @param {string} id
 * @param {number} [quantity]
 * @returns {StockItem[]}
 */
export function sell(stock, id, quantity = 1) {
  const item = stock.find((i) => i.id === id);
  if (!item || item.onHand < quantity) throw new Error('not enough on hand');
  return stock.map((i) => (i.id === id ? { ...i, onHand: i.onHand - quantity, reserved: Math.max(0, i.reserved - quantity) } : i));
}

/**
 * @param {StockItem[]} stock
 * @param {number} [threshold]
 * @returns {StockItem[]}
 */
/** The reorder line: at or below this many available units an item is flagged. */
export const LOW_STOCK_LINE = 4;

export function lowStock(stock, threshold = LOW_STOCK_LINE) {
  return stock.filter((i) => available(i) <= threshold);
}

/**
 * @param {StockItem[]} stock
 * @returns {number}
 */
export function stockValue(stock) {
  return minor(stock.reduce((n, i) => n + i.onHand * i.minor, 0));
}
