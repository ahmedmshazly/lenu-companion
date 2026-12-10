import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import router from '../apps/api/patterns.mjs';

// The router is mounted on a bare app here: these tests are about the rules,
// not about Firebase, so they must not need credentials to run.
const app = express();
app.use(express.json());
app.use('/v1/demo', router);
const server = app.listen(0);
await new Promise((r) => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}/v1/demo`;
test.after(() => server.close());

async function call(method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const dayAfter = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);

test('the fifteen presets are listed, and an unknown one is a 404', async () => {
  const list = await call('GET', '/sectors');
  assert.equal(list.status, 200);
  assert.equal(list.body.sectors.length, 15);
  assert.ok(list.body.sectors.every((s) => s.slug && s.pattern && s.lines >= 3));

  const one = await call('GET', '/sectors/restaurant-ordering');
  assert.equal(one.status, 200);
  assert.equal(one.body.sector.pattern, 'ordering');
  assert.ok(one.body.sector.groups.length >= 2);

  assert.equal((await call('GET', '/sectors/nope')).status, 404);
});

test('a slot with capacity one cannot be booked twice', async () => {
  await call('POST', '/reset', {});
  const availability = await call('GET', `/booking/clinic-booking/availability?date=${tomorrow}`);
  assert.equal(availability.status, 200);
  const open = availability.body.slots.find((s) => s.ok);
  assert.ok(open, 'expected at least one bookable slot tomorrow');

  const first = await call('POST', '/booking/clinic-booking/bookings', {
    date: tomorrow,
    start: open.start,
    party: 1,
    serviceId: 'new',
  });
  assert.equal(first.status, 201);
  assert.equal(first.body.booking.status, 'requested');
  assert.equal(first.body.price.total, first.body.price.subtotal + first.body.price.vat);

  const second = await call('POST', '/booking/clinic-booking/bookings', {
    date: tomorrow,
    start: open.start,
    party: 1,
    serviceId: 'new',
  });
  assert.equal(second.status, 409);
  assert.equal(second.body.error, 'full');

  const after = await call('GET', `/booking/clinic-booking/availability?date=${tomorrow}`);
  assert.equal(after.body.slots.find((s) => s.start === open.start).free, 0);
});

test('the calendar answers a whole date strip in one request', async () => {
  const cal = await call('GET', `/booking/clinic-booking/calendar?from=${tomorrow}&days=5`);
  assert.equal(cal.status, 200);
  assert.equal(cal.body.days.length, 5);
  assert.equal(cal.body.days[0].date, tomorrow);
  assert.ok(cal.body.days.every((d) => Number.isInteger(d.free) && Number.isInteger(d.openSlots)));
  assert.equal((await call('GET', '/booking/clinic-booking/calendar?from=nope')).status, 400);
});

test('a party larger than the capacity is refused, and a bad date is a 400', async () => {
  const big = await call('POST', '/booking/clinic-booking/bookings', {
    date: dayAfter,
    start: '10:00',
    party: 5,
    serviceId: 'new',
  });
  assert.equal(big.status, 409);

  const bad = await call('POST', '/booking/clinic-booking/bookings', { date: 'tomorrow', start: '10:00', party: 1, serviceId: 'new' });
  assert.equal(bad.status, 400);
});

test('a booking moves one legal step at a time, and cancelling inside 24h keeps the deposit', async () => {
  await call('POST', '/reset', {});
  const created = await call('POST', '/booking/clinic-booking/bookings', {
    date: tomorrow,
    start: '11:00',
    party: 1,
    serviceId: 'new',
  });
  assert.equal(created.status, 201);
  const id = created.body.booking.id;

  assert.equal((await call('POST', `/booking/clinic-booking/bookings/${id}/transition`, { to: 'attended' })).status, 409);
  const confirmed = await call('POST', `/booking/clinic-booking/bookings/${id}/transition`, { to: 'confirmed' });
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.body.booking.status, 'confirmed');

  const cancelled = await call('POST', `/booking/clinic-booking/bookings/${id}/transition`, { to: 'cancelled' });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.booking.refundMinor, 0, 'inside 24 hours the deposit is retained');
  assert.equal((await call('POST', `/booking/clinic-booking/bookings/${id}/transition`, { to: 'confirmed' })).status, 409);
  assert.equal((await call('POST', '/booking/clinic-booking/bookings/BK-999/transition', { to: 'confirmed' })).status, 404);
});

test('an order totals to the piastre and cannot skip the kitchen', async () => {
  const menu = await call('GET', '/ordering/restaurant-ordering/menu');
  assert.equal(menu.status, 200);
  const first = menu.body.groups[0].services[0];
  const created = await call('POST', '/ordering/restaurant-ordering/orders', {
    lines: [{ id: first.id, quantity: 2 }],
    fulfilment: 'pickup',
  });
  assert.equal(created.status, 201);
  const { order, totals } = created.body;
  assert.equal(totals.subtotal, first.minor * 2);
  assert.equal(totals.vat, Math.round(totals.subtotal * 0.14));
  assert.equal(totals.total, totals.subtotal + totals.vat);
  assert.equal(order.status, 'received');

  assert.equal((await call('POST', `/ordering/restaurant-ordering/orders/${order.id}/transition`, { to: 'ready' })).status, 409);
  const preparing = await call('POST', `/ordering/restaurant-ordering/orders/${order.id}/transition`, { to: 'preparing' });
  assert.equal(preparing.status, 200);
  assert.equal(preparing.body.order.status, 'preparing');
  assert.equal((await call('POST', '/ordering/restaurant-ordering/orders', { lines: [] })).status, 400);
  assert.equal((await call('POST', '/ordering/restaurant-ordering/orders', { lines: [{ id: 'ghost', quantity: 1 }] })).status, 400);
});

test('a reservation takes from what is available, and releasing it puts it back', async () => {
  await call('POST', '/reset', {});
  const before = await call('GET', '/catalogue/furniture-catalogue');
  const item = before.body.stock.find((i) => i.available > 0);
  assert.ok(item);

  const reserved = await call('POST', '/catalogue/furniture-catalogue/reserve', { id: item.id, quantity: 1 });
  assert.equal(reserved.status, 201);
  assert.equal(reserved.body.stock.find((i) => i.id === item.id).available, item.available - 1);

  const over = await call('POST', '/catalogue/furniture-catalogue/reserve', { id: item.id, quantity: 99 });
  assert.equal(over.status, 409);

  const released = await call('POST', `/catalogue/furniture-catalogue/holds/${reserved.body.hold.id}/release`);
  assert.equal(released.status, 200);
  assert.equal(released.body.stock.find((i) => i.id === item.id).available, item.available);

  const sold = await call('POST', '/catalogue/furniture-catalogue/sell', { id: item.id, quantity: 1 });
  assert.equal(sold.status, 200);
  assert.equal(sold.body.stock.find((i) => i.id === item.id).onHand, item.onHand - 1);
  assert.equal((await call('POST', '/catalogue/furniture-catalogue/sell', { id: item.id, quantity: 999 })).status, 409);
});

test('a lead advances one stage and carries a real deal value', async () => {
  await call('POST', '/reset', {});
  const board = await call('GET', '/pipeline/real-estate-lead-crm');
  assert.equal(board.status, 200);
  assert.ok(board.body.leads.every((l) => l.valueMinor > 0));
  assert.ok(board.body.openValueMinor > 0);

  const lead = board.body.leads.find((l) => l.status === 'new');
  assert.ok(lead, 'expected a new lead in the seed');
  assert.equal((await call('POST', `/pipeline/real-estate-lead-crm/leads/${lead.id}/advance`, { to: 'won' })).status, 409);
  const moved = await call('POST', `/pipeline/real-estate-lead-crm/leads/${lead.id}/advance`, { to: 'contacted' });
  assert.equal(moved.status, 200);
  assert.equal(moved.body.lead.status, 'contacted');
  assert.equal(moved.body.lead.history.length, 1);
  assert.equal((await call('POST', '/pipeline/real-estate-lead-crm/leads/LD-999/advance', { to: 'contacted' })).status, 404);
});

test('a route refuses a pattern it does not own, and every answer says it is simulated', async () => {
  const wrong = await call('GET', '/booking/restaurant-ordering/availability?date=2026-12-20');
  assert.equal(wrong.status, 409);
  const ok = await call('GET', '/sectors');
  assert.equal(ok.body.simulated, true);
  const unknown = await call('GET', '/nothing-here');
  assert.equal(unknown.status, 404);
});
