import { totals, vatOn, minor } from '../../ledger/src/lib/money.mjs';

/**
 * Booking is a real constraint problem, not a form: a slot has capacity, a
 * booking holds it, a cancellation releases it, and the lead time is enforced
 * against the sector's own rule. Everything here is pure so it can be tested.
 *
 * @typedef {{ id: string, ar: string, minor: number, minutes: number }} Service
 * @typedef {{ slug: string, ar: string, capacity: number, leadHours: number,
 *   slotMinutes: number, services: Service[] }} Sector
 * @typedef {{ id: string, date: string, start: string, party: number,
 *   status: string, depositMinor: number, at: string }} Booking
 * @typedef {{ start: string, taken: number, capacity: number, free?: number }} Slot
 */

export const DAY_START = 9; // 09:00
export const DAY_END = 21; // last slot starts 20:40 at the latest

export function minutesToClock(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function clockToMinutes(clock) {
  const [h, m] = clock.split(':').map(Number);
  if (h === undefined || m === undefined || h > 23 || m > 59) throw new Error(`bad time ${clock}`);
  return h * 60 + m;
}

/**
 * Every start time the sector offers on a day, with what is already taken.
 * @param {{ sector: Sector, date: string, bookings?: Booking[] }} input
 * @returns {Slot[]}
 */
export function slotsFor({ sector, date, bookings = [] }) {
  const step = sector.slotMinutes;
  if (!step || step >= 1440) {
    const taken = bookings.filter((b) => b.date === date && b.status !== 'cancelled').length;
    return [{ start: 'all-day', taken, capacity: sector.capacity, free: Math.max(0, sector.capacity - taken) }];
  }
  const out = [];
  for (let m = DAY_START * 60; m + step <= DAY_END * 60; m += step) {
    const start = minutesToClock(m);
    const taken = bookings.filter((b) => b.date === date && b.start === start && b.status !== 'cancelled').length;
    out.push({ start, taken, capacity: sector.capacity, free: Math.max(0, sector.capacity - taken) });
  }
  return out;
}

export function addMinutes(date, minutes) {
  const d = new Date(`${date}T09:00:00+02:00`);
  d.setMinutes(d.getMinutes() + minutes);
  return d;
}

/**
 * Lead time is measured from `now`, in the sector's own hours.
 * @param {{ sector: Sector, date: string, start: string, now?: Date, bookings?: Booking[], party?: number }} input
 * @returns {{ ok: boolean, reason?: string }}
 */
export function canBook({ sector, date, start, now = new Date(), bookings = [], party = 1 }) {
  const service = sector.services[0];
  const slotMinutes = service ? service.minutes : sector.slotMinutes;
  if (!sector.services.length) return { ok: false, reason: 'no-service' };
  const at = addMinutes(date, clockToMinutes(start) - DAY_START * 60);
  const leadMs = (sector.leadHours ?? 0) * 3600 * 1000;
  if (at.getTime() - now.getTime() < leadMs) return { ok: false, reason: 'lead-time' };
  const taken = bookings
    .filter((b) => b.date === date && b.start === start && b.status !== 'cancelled')
    .reduce((n, b) => n + (b.party ?? 1), 0);
  if (taken + party > sector.capacity) return { ok: false, reason: 'full' };
  if (slotMinutes && clockToMinutes(start) + slotMinutes > DAY_END * 60) return { ok: false, reason: 'closing' };
  return { ok: true };
}

/**
 * Price of one service for a party, with the 14% VAT the invoice will carry.
 * @param {{ sector: Sector, serviceId: string, party?: number, depositRate?: number }} input
 */
export function priceBooking({ sector, serviceId, party = 1, depositRate = 0.5 }) {
  const service = sector.services.find((s) => s.id === serviceId);
  if (!service) throw new Error(`unknown service ${serviceId}`);
  const line = { quantity: party, unitMinor: service.minor };
  const t = totals([line]);
  const deposit = minor(Math.round(t.total * depositRate));
  return { ...t, deposit, dueOnDelivery: minor(t.total - deposit) };
}

const TRANSITIONS = {
  requested: ['confirmed', 'cancelled'],
  confirmed: ['attended', 'cancelled', 'no-show'],
  attended: [],
  cancelled: [],
  'no-show': [],
};

/**
 * @param {string} from
 * @param {string} to
 * @returns {boolean}
 */
export function canTransition(from, to) {
  return (TRANSITIONS[from] ?? []).includes(to);
}

/**
 * @param {Booking} booking
 * @param {string} to
 * @param {{ now?: Date, actor?: string }} [options]
 * @returns {Booking & { refundMinor?: number, note?: string }}
 */
export function transition(booking, to, { now = new Date(), actor = 'staff' } = {}) {
  if (!canTransition(booking.status, to)) throw new Error(`cannot move a booking from ${booking.status} to ${to}`);
  if (to === 'cancelled' && booking.status === 'confirmed') {
    const hours = (new Date(booking.at).getTime() - now.getTime()) / 3600000;
    if (hours < 24) return { ...booking, status: to, refundMinor: 0, note: 'cancelled inside 24 hours: deposit retained' };
    return { ...booking, status: to, refundMinor: booking.depositMinor ?? 0, note: 'cancelled outside 24 hours: deposit refunded' };
  }
  return { ...booking, status: to, note: `${actor} moved the booking to ${to}` };
}

/**
 * Deterministic seed so a demo shows the same availability twice.
 * @param {Sector} sector
 * @param {string} date
 * @param {number} [seed]
 * @returns {Booking[]}
 */
export function seedBookings(sector, date, seed = 7) {
  let s = seed;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const slots = slotsFor({ sector, date, bookings: [] });
  return slots
    .filter(() => rnd() < 0.32)
    .slice(0, 8)
    .map((slot, i) => ({
      id: `BK-${String(i + 1).padStart(3, '0')}`,
      date,
      start: slot.start,
      party: 1 + Math.floor(rnd() * Math.min(3, sector.capacity)),
      status: rnd() < 0.75 ? 'confirmed' : 'requested',
      depositMinor: priceBooking({ sector, serviceId: sector.services[0].id }).deposit,
      at: addMinutes(date, (slot.start === 'all-day' ? DAY_START * 60 : clockToMinutes(slot.start)) - DAY_START * 60).toISOString(),
    }));
}
