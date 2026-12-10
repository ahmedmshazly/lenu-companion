import test from 'node:test';
import assert from 'node:assert/strict';
import { SECTORS, sectorBySlug, groupedServices, dealValue } from '../packages/presets/src/sectors.mjs';
import { addLine, setQuantity, cartTotals, placeOrder, moveOrder, canMoveOrder } from '../packages/presets/src/orders.mjs';
import { seedStock, available, canReserve, reserve, release, expireHolds, sell, lowStock } from '../packages/presets/src/catalogue.mjs';
import { advance, canAdvance, isStale, seedLeads } from '../packages/presets/src/pipeline.mjs';
import { slotsFor, seedBookings } from '../packages/presets/src/booking.mjs';

const restaurant = sectorBySlug('restaurant-ordering');
const furniture = sectorBySlug('furniture-catalogue');

test('a cart adds, merges and removes, and its total carries VAT', () => {
  let cart = addLine([], restaurant.services[0], 2);
  cart = addLine(cart, restaurant.services[0], 1);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].quantity, 3);
  const t = cartTotals(cart);
  assert.equal(t.subtotal, 25500);
  assert.equal(t.vat, 3570);
  assert.equal(t.total, 29070);
  cart = setQuantity(cart, cart[0].id, 0);
  assert.equal(cart.length, 0);
});

test('an order moves forward only, and needs a line to exist', () => {
  assert.throws(() => placeOrder({ cart: [], sector: restaurant }));
  const order = placeOrder({ cart: addLine([], restaurant.services[1], 1), sector: restaurant, at: '2026-12-11T20:00:00+02:00' });
  assert.equal(order.status, 'received');
  assert.equal(moveOrder(order, 'preparing').status, 'preparing');
  assert.equal(canMoveOrder('delivered', 'preparing'), false);
  assert.throws(() => moveOrder(order, 'delivered'));
});

test('stock reserves, refuses over-reservation, releases and expires', () => {
  const stock = seedStock(furniture);
  const first = stock[0];
  const before = available(first);
  const { stock: after, hold } = reserve(stock, first.id, 1);
  assert.equal(available(after[0]), before - 1);
  assert.throws(() => reserve(after, first.id, before + 5));
  const released = release(after, hold);
  assert.equal(available(released[0]), before);
  const expired = expireHolds(after, [hold], Date.now() + 48 * 3600 * 1000);
  assert.equal(expired.holds.length, 0);
  assert.equal(available(expired.stock[0]), before);
});

test('selling moves stock out and cannot go negative', () => {
  const stock = seedStock(furniture);
  const sold = sell(stock, stock[0].id, 1);
  assert.equal(sold[0].onHand, stock[0].onHand - 1);
  assert.throws(() => sell(stock, stock[0].id, 99));
  assert.ok(lowStock(sold).length <= sold.length);
});

test('a lead cannot skip a stage, and staleness is a rule not a feeling', () => {
  assert.equal(canAdvance('new', 'reserved'), false);
  assert.equal(canAdvance('reserved', 'won'), true);
  const lead = { id: 'LD-1', status: 'contacted', updatedAt: new Date(Date.now() - 4 * 86400000).toISOString(), history: [] };
  assert.equal(isStale(lead), true);
  const moved = advance(lead, 'visit', { note: 'call booked' });
  assert.equal(moved.status, 'visit');
  assert.equal(moved.history.length, 1);
  assert.throws(() => advance({ ...lead, status: 'won' }, 'new'));
  assert.equal(seedLeads(furniture).length, 8);
});

test('a lead carries a deal value even when the first service is free', () => {
  const realEstate = sectorBySlug('real-estate-lead-crm');
  assert.equal(realEstate.services[0].minor, 0, 'a viewing is free, which is why the first service cannot price a lead');
  assert.ok(dealValue(realEstate) > 0);
  for (const lead of seedLeads(realEstate)) {
    assert.ok(Number.isInteger(lead.valueMinor));
    assert.ok(lead.valueMinor > 0, `${lead.id} has no value`);
  }
});

test('all fifteen presets are complete enough to render a screen', () => {
  assert.equal(SECTORS.length, 15);
  for (const sector of SECTORS) {
    const min = sector.pattern === 'ordering' || sector.pattern === 'catalogue' ? 5 : 3;
    assert.ok(sector.services.length >= min, `${sector.slug} has ${sector.services.length} services, wants ${min}`);
    const ids = sector.services.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length, `${sector.slug} repeats a service id`);
    for (const svc of sector.services) {
      assert.ok(svc.ar && svc.en, `${sector.slug}/${svc.id} is missing a label`);
      assert.ok(Number.isInteger(svc.minor) && svc.minor >= 0, `${sector.slug}/${svc.id} price is not integer piastres`);
      assert.ok(svc.group, `${sector.slug}/${svc.id} has no section`);
    }
    const groups = groupedServices(sector);
    assert.equal(groups.reduce((n, g) => n + g.services.length, 0), sector.services.length);
    assert.equal(new Set(groups.map((g) => g.name)).size, groups.length, `${sector.slug} splits one section in two`);
  }
});

test('an all-day sector seeds and reports free capacity like any other', () => {
  const hotel = SECTORS.find((s) => s.slug === 'hotel-direct-booking');
  assert.ok(hotel.slotMinutes >= 1440, 'the hotel preset books by the night');
  const slots = slotsFor({ sector: hotel, date: '2026-12-20', bookings: [] });
  assert.equal(slots.length, 1);
  assert.equal(slots[0].start, 'all-day');
  assert.equal(slots[0].free, hotel.capacity, 'an empty night has the whole capacity free');
  const seeded = seedBookings(hotel, '2026-12-20', 5);
  assert.ok(seeded.length <= 1, 'one night, one booking');
  for (const b of seeded) assert.ok(Number.isInteger(b.depositMinor) && b.depositMinor > 0);
  const after = slotsFor({ sector: hotel, date: '2026-12-20', bookings: seeded });
  assert.equal(after[0].free, hotel.capacity - seeded.filter((b) => b.status !== 'cancelled').length);
});
