import { totals, minor } from '../../ledger/src/lib/money.mjs';

/**
 * Ordering: a cart is a set of lines, an order is a cart that was accepted.
 *
 * @typedef {{ id: string, ar: string, en: string, unitMinor: number, quantity: number }} CartLine
 * @typedef {CartLine[]} Cart
 * @typedef {{ id: string, sector: string, lines: (CartLine & { totalMinor: number })[], totals: any,
 *   fulfilment: string, placedAt: string, status: string, etaMinutes: number, updatedAt?: string }} Order
 */

export const ORDER_FLOW = {
  received: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

/**
 * @param {CartLine[]} lines
 * @param {{ vatRate?: number }} [options]
 */
export function cartTotals(lines, { vatRate } = {}) {
  return totals(lines.map((l) => ({ quantity: l.quantity, unitMinor: l.unitMinor })), { vatRate });
}

/**
 * @param {Cart} cart
 * @param {{ id: string, ar: string, en: string, minor: number }} item
 * @param {number} [quantity]
 * @returns {Cart}
 */
export function addLine(cart, item, quantity = 1) {
  if (!Number.isInteger(quantity) || quantity <= 0) throw new Error('quantity must be a positive integer');
  const existing = cart.find((l) => l.id === item.id);
  if (existing) return cart.map((l) => (l.id === item.id ? { ...l, quantity: l.quantity + quantity } : l));
  return [...cart, { id: item.id, ar: item.ar, en: item.en, unitMinor: item.minor, quantity }];
}

/**
 * @param {Cart} cart
 * @param {string} id
 * @returns {Cart}
 */
export function removeLine(cart, id) {
  return cart.filter((l) => l.id !== id);
}

/**
 * @param {Cart} cart
 * @param {string} id
 * @param {number} quantity
 * @returns {Cart}
 */
export function setQuantity(cart, id, quantity) {
  if (quantity <= 0) return removeLine(cart, id);
  return cart.map((l) => (l.id === id ? { ...l, quantity } : l));
}

/**
 * @param {string} from
 * @param {string} to
 * @returns {boolean}
 */
export function canMoveOrder(from, to) {
  return (ORDER_FLOW[from] ?? []).includes(to);
}

/**
 * @param {{ cart: Cart, sector: { slug: string }, at?: string, fulfilment?: string }} input
 * @returns {Order}
 */
export function placeOrder({ cart, sector, at = new Date().toISOString(), fulfilment = 'pickup' }) {
  if (!cart.length) throw new Error('an order needs at least one line');
  const t = cartTotals(cart);
  return {
    id: `OR-${Math.abs(hash(at + cart.length)) % 9000 + 1000}`,
    sector: sector.slug,
    lines: cart.map((l) => ({ ...l, totalMinor: l.unitMinor * l.quantity })),
    totals: t,
    fulfilment,
    placedAt: at,
    status: 'received',
    etaMinutes: cart.reduce((n, l) => n + (l.quantity > 0 ? 12 : 0), 0),
  };
}

/**
 * @param {Order} order
 * @param {string} to
 * @returns {Order}
 */
export function moveOrder(order, to) {
  if (!canMoveOrder(order.status, to)) throw new Error(`cannot move an order from ${order.status} to ${to}`);
  return { ...order, status: to, updatedAt: new Date().toISOString() };
}

/**
 * @param {string} s
 * @returns {number}
 */
function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
