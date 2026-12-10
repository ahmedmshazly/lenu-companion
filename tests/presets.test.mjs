import test from 'node:test';
import assert from 'node:assert/strict';
import { SECTORS, sectorBySlug, serviceById, PATTERNS } from '../packages/presets/src/sectors.mjs';
import { slotsFor, canBook, priceBooking, canTransition, transition, seedBookings, clockToMinutes } from '../packages/presets/src/booking.mjs';

const clinic = sectorBySlug('clinic-booking');

test('fifteen presets, every pattern represented, every slug unique', () => {
  assert.equal(SECTORS.length, 15);
  assert.equal(new Set(SECTORS.map((s) => s.slug)).size, 15);
  for (const p of PATTERNS) assert.ok(SECTORS.some((s) => s.pattern === p), `pattern ${p} unused`);
  for (const s of SECTORS) {
    assert.ok(s.services.length > 0, `${s.slug} has no services`);
    assert.ok(s.capacity > 0, `${s.slug} has no capacity`);
    for (const sv of s.services) assert.ok(Number.isInteger(sv.minor), `${s.slug}/${sv.id} price not in piastres`);
  }
});

test('slots follow the sector step and the working day', () => {
  const slots = slotsFor({ sector: clinic, date: '2026-12-14' });
  assert.equal(slots[0].start, '09:00');
  assert.equal(slots.at(-1).start, '20:40');
  assert.equal(slots.length, 36);
});

test('a booking holds a slot and a cancellation releases it', () => {
  const date = '2026-12-14';
  const booked = [{ date, start: '10:00', party: 1, status: 'confirmed' }];
  assert.equal(slotsFor({ sector: clinic, date, bookings: booked }).find((s) => s.start === '10:00').free, 0);
  const cancelled = [{ date, start: '10:00', party: 1, status: 'cancelled' }];
  assert.equal(slotsFor({ sector: clinic, date, bookings: cancelled }).find((s) => s.start === '10:00').free, 1);
});

test('lead time and capacity are enforced against the sector rules', () => {
  const now = new Date('2026-12-13T12:00:00+02:00');
  assert.equal(canBook({ sector: clinic, date: '2026-12-13', start: '13:00', now }).ok, false);
  assert.equal(canBook({ sector: clinic, date: '2026-12-14', start: '14:00', now }).ok, true);
  const full = [{ date: '2026-12-14', start: '14:00', party: 1, status: 'confirmed' }];
  assert.deepEqual(canBook({ sector: clinic, date: '2026-12-14', start: '14:00', now, bookings: full }), { ok: false, reason: 'full' });
});

test('a booking price carries VAT and a 50% deposit that adds up', () => {
  const p = priceBooking({ sector: clinic, serviceId: 'new', party: 2 });
  assert.equal(p.subtotal, 60000);
  assert.equal(p.vat, 8400);
  assert.equal(p.total, 68400);
  assert.equal(p.deposit + p.dueOnDelivery, p.total);
});

test('booking state machine refuses impossible moves', () => {
  assert.equal(canTransition('attended', 'confirmed'), false);
  assert.equal(canTransition('requested', 'confirmed'), true);
  assert.throws(() => transition({ status: 'cancelled' }, 'confirmed'));
  const b = { status: 'confirmed', at: '2026-12-14T10:00:00+02:00', depositMinor: 15000 };
  const late = transition(b, 'cancelled', { now: new Date('2026-12-14T02:00:00+02:00') });
  assert.equal(late.refundMinor, 0);
  const early = transition(b, 'cancelled', { now: new Date('2026-12-10T02:00:00+02:00') });
  assert.equal(early.refundMinor, 15000);
});

test('seeded demo bookings are stable and never exceed capacity', () => {
  const a = seedBookings(clinic, '2026-12-14');
  const b = seedBookings(clinic, '2026-12-14');
  assert.deepEqual(a, b);
  for (const bk of a) assert.ok(bk.party <= clinic.capacity);
  assert.ok(clockToMinutes(a[0].start) >= 540);
});
