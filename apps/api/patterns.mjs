/**
 * The demo routes for the four business patterns.
 *
 * These are the server side of the same rule set the screens run in the
 * browser: the rules live in packages/presets and both callers use them, so a
 * slot cannot be double-booked in one place and not the other. The store is
 * in memory and per process on purpose: this is a demonstration surface, it
 * holds no personal data, it moves no money, and it forgets everything when
 * the process restarts. Every response says so with `simulated: true`.
 *
 * Mounted at /v1/demo, before the /v1 auth middleware, because a demo that
 * needs a signed-in account is not a demo.
 */
import express from 'express';
import { z } from 'zod';
import { SECTORS, sectorBySlug, groupedServices, dealValue } from '../../packages/presets/src/sectors.mjs';
import {
  slotsFor,
  canBook,
  priceBooking,
  seedBookings,
  transition as moveBooking,
  DAY_START,
  clockToMinutes,
  addMinutes,
} from '../../packages/presets/src/booking.mjs';
import { addLine, cartTotals, placeOrder, moveOrder } from '../../packages/presets/src/orders.mjs';
import { seedStock, available, reserve, release, sell, lowStock, stockValue } from '../../packages/presets/src/catalogue.mjs';
import { seedLeads, advance, isStale, daysInStage } from '../../packages/presets/src/pipeline.mjs';

const router = express.Router();

const fail = (code, message) => Object.assign(new Error(message), { code });
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD');

/* ── the store: one bucket per sector, created on first use ── */
const buckets = new Map();

function bucket(slug) {
  const sector = SECTORS.find((s) => s.slug === slug);
  if (!sector) throw fail(404, `unknown sector: ${slug}`);
  if (!buckets.has(slug)) {
    buckets.set(slug, {
      sector,
      bookingsByDate: new Map(),
      bookingSeq: 100, // seeded bookings own 001-099 for a given day
      orders: new Map(),
      stock: null,
      holds: [],
      leads: null,
    });
  }
  return buckets.get(slug);
}

/**
 * Seeded once per day, so a demo shows the same availability twice. Seed ids
 * are only unique inside a day, so the store qualifies them with the date: a
 * booking id has to mean exactly one booking.
 */
function bookingsOn(b, date) {
  if (!b.bookingsByDate.has(date)) {
    const stamp = date.replace(/-/g, '');
    b.bookingsByDate.set(
      date,
      seedBookings(b.sector, date).map((x) => ({ ...x, id: `BK-${stamp}-${x.id.slice(3)}` }))
    );
  }
  return b.bookingsByDate.get(date);
}

function allBookings(b) {
  return [...b.bookingsByDate.values()].flat();
}

function findBooking(b, id) {
  const found = allBookings(b).find((x) => x.id === id);
  if (!found) throw fail(404, `unknown booking: ${id}`);
  return found;
}

function findLead(b, id) {
  const found = b.leads.find((l) => l.id === id);
  if (!found) throw fail(404, `unknown lead: ${id}`);
  return found;
}

/* ── presets ── */
router.get('/sectors', (req, res) => {
  res.json({
    simulated: true,
    sectors: SECTORS.map((s) => ({
      slug: s.slug,
      ar: s.ar,
      en: s.en,
      pattern: s.pattern,
      unitAr: s.unitAr,
      capacity: s.capacity,
      lines: s.services.length,
    })),
  });
});

router.get('/sectors/:slug', (req, res) => {
  const b = bucket(req.params.slug);
  res.json({
    simulated: true,
    sector: {
      slug: b.sector.slug,
      ar: b.sector.ar,
      en: b.sector.en,
      pattern: b.sector.pattern,
      capacity: b.sector.capacity,
      slotMinutes: b.sector.slotMinutes,
      leadHours: b.sector.leadHours,
      dealMinor: dealValue(b.sector),
      groups: groupedServices(b.sector),
    },
  });
});

/* ── booking ── */
router.get('/booking/:slug/availability', (req, res) => {
  const b = bucket(req.params.slug);
  if (b.sector.pattern !== 'booking') throw fail(409, `${b.sector.slug} is a ${b.sector.pattern} preset, not booking`);
  const date = isoDate.parse(req.query.date);
  const party = req.query.party ? Number(req.query.party) : 1;
  const serviceId = req.query.service ? String(req.query.service) : b.sector.services[0].id;
  const bookings = bookingsOn(b, date);
  const now = new Date();
  const slots = slotsFor({ sector: b.sector, date, bookings }).map((slot) => {
    const check = canBook({ sector: b.sector, date, start: slot.start, now, bookings, party });
    return { ...slot, ok: check.ok, reason: check.reason ?? null };
  });
  res.json({
    simulated: true,
    date,
    party,
    serviceId,
    capacity: b.sector.capacity,
    price: priceBooking({ sector: b.sector, serviceId, party }),
    slots,
  });
});

/** Per-day free counts, so a date strip does not need ten requests. */
router.get('/booking/:slug/calendar', (req, res) => {
  const b = bucket(req.params.slug);
  if (b.sector.pattern !== 'booking') throw fail(409, `${b.sector.slug} is a ${b.sector.pattern} preset, not booking`);
  const from = isoDate.parse(req.query.from);
  const days = z.coerce.number().int().min(1).max(31).default(10).parse(req.query.days ?? 10);
  const now = new Date();
  const out = [];
  for (let i = 0; i < days; i++) {
    const date = new Date(`${from}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + i);
    const iso = date.toISOString().slice(0, 10);
    const bookings = bookingsOn(b, iso);
    const slots = slotsFor({ sector: b.sector, date: iso, bookings });
    const free = slots.reduce((n, s) => n + (s.free ?? 0), 0);
    const open = slots.filter((s) => canBook({ sector: b.sector, date: iso, start: s.start, now, bookings, party: 1 }).ok).length;
    out.push({ date: iso, free, openSlots: open, slots: slots.length });
  }
  res.json({ simulated: true, slug: b.sector.slug, days: out });
});

const bookingBody = z
  .object({ date: isoDate, start: z.string().min(1), party: z.number().int().min(1).default(1), serviceId: z.string().min(1) })
  .strict();

router.post('/booking/:slug/bookings', (req, res) => {
  const b = bucket(req.params.slug);
  const body = bookingBody.parse(req.body);
  const bookings = bookingsOn(b, body.date);
  const check = canBook({ sector: b.sector, date: body.date, start: body.start, now: new Date(), bookings, party: body.party });
  if (!check.ok) throw fail(409, check.reason ?? 'slot not available');
  const price = priceBooking({ sector: b.sector, serviceId: body.serviceId, party: body.party });
  b.bookingSeq += 1;
  const booking = {
    id: `BK-${body.date.replace(/-/g, '')}-${String(b.bookingSeq).padStart(3, '0')}`,
    date: body.date,
    start: body.start,
    party: body.party,
    serviceId: body.serviceId,
    status: 'requested',
    depositMinor: price.deposit,
    at: addMinutes(body.date, clockToMinutes(body.start) - DAY_START * 60).toISOString(),
  };
  bookings.push(booking);
  res.status(201).json({ simulated: true, booking, price });
});

const transitionBody = z.object({ to: z.string().min(1) }).strict();

router.post('/booking/:slug/bookings/:id/transition', (req, res) => {
  const b = bucket(req.params.slug);
  const { to } = transitionBody.parse(req.body);
  const booking = findBooking(b, req.params.id);
  let next;
  try {
    next = moveBooking(booking, to, { now: new Date() });
  } catch (e) {
    throw fail(409, e.message);
  }
  Object.assign(booking, { status: next.status });
  res.json({ simulated: true, booking: next });
});

/* ── ordering ── */
router.get('/ordering/:slug/menu', (req, res) => {
  const b = bucket(req.params.slug);
  if (b.sector.pattern !== 'ordering') throw fail(409, `${b.sector.slug} is a ${b.sector.pattern} preset, not ordering`);
  res.json({ simulated: true, slug: b.sector.slug, groups: groupedServices(b.sector) });
});

const orderBody = z
  .object({
    lines: z.array(z.object({ id: z.string().min(1), quantity: z.number().int().min(1) }).strict()).min(1),
    fulfilment: z.enum(['pickup', 'delivery']).default('delivery'),
  })
  .strict();

router.post('/ordering/:slug/orders', (req, res) => {
  const b = bucket(req.params.slug);
  const body = orderBody.parse(req.body);
  let cart = [];
  for (const line of body.lines) {
    const svc = b.sector.services.find((s) => s.id === line.id);
    if (!svc) throw fail(400, `unknown item: ${line.id}`);
    cart = addLine(cart, svc, line.quantity);
  }
  const order = placeOrder({ cart, sector: b.sector, fulfilment: body.fulfilment });
  b.orders.set(order.id, order);
  res.status(201).json({ simulated: true, order, totals: cartTotals(cart) });
});

router.post('/ordering/:slug/orders/:id/transition', (req, res) => {
  const b = bucket(req.params.slug);
  const { to } = transitionBody.parse(req.body);
  const order = b.orders.get(req.params.id);
  if (!order) throw fail(404, `unknown order: ${req.params.id}`);
  let next;
  try {
    next = moveOrder(order, to);
  } catch (e) {
    throw fail(409, e.message);
  }
  b.orders.set(next.id, next);
  res.json({ simulated: true, order: next });
});

/* ── catalogue ── */
function stockOf(b) {
  if (!b.stock) b.stock = seedStock(b.sector);
  return b.stock;
}

/** Available is derived, never stored: one place computes it and every answer carries it. */
function withAvailability(stock) {
  return stock.map((i) => ({ ...i, available: available(i) }));
}

router.get('/catalogue/:slug', (req, res) => {
  const b = bucket(req.params.slug);
  if (b.sector.pattern !== 'catalogue') throw fail(409, `${b.sector.slug} is a ${b.sector.pattern} preset, not catalogue`);
  const stock = stockOf(b);
  res.json({
    simulated: true,
    slug: b.sector.slug,
    groups: groupedServices(b.sector),
    stock: withAvailability(stock),
    holds: b.holds,
    low: lowStock(stock).map((i) => i.id),
    stockValueMinor: stockValue(stock),
  });
});

const quantityBody = z.object({ id: z.string().min(1), quantity: z.number().int().min(1).default(1) }).strict();

router.post('/catalogue/:slug/reserve', (req, res) => {
  const b = bucket(req.params.slug);
  const { id, quantity } = quantityBody.parse(req.body);
  let result;
  try {
    result = reserve(stockOf(b), id, quantity);
  } catch (e) {
    throw fail(409, e.message);
  }
  b.stock = result.stock;
  b.holds.push(result.hold);
  res.status(201).json({ simulated: true, stock: withAvailability(b.stock), hold: result.hold });
});

router.post('/catalogue/:slug/holds/:holdId/release', (req, res) => {
  const b = bucket(req.params.slug);
  const hold = b.holds.find((h) => h.id === req.params.holdId);
  if (!hold) throw fail(404, `unknown hold: ${req.params.holdId}`);
  b.stock = release(stockOf(b), hold);
  b.holds = b.holds.filter((h) => h.id !== hold.id);
  res.json({ simulated: true, stock: withAvailability(b.stock), holds: b.holds });
});

router.post('/catalogue/:slug/sell', (req, res) => {
  const b = bucket(req.params.slug);
  const { id, quantity } = quantityBody.parse(req.body);
  let stock;
  try {
    stock = sell(stockOf(b), id, quantity);
  } catch (e) {
    throw fail(409, e.message);
  }
  b.stock = stock;
  res.json({ simulated: true, stock: withAvailability(b.stock) });
});

/* ── pipeline ── */
function leadsOf(b) {
  if (!b.leads) b.leads = seedLeads(b.sector);
  return b.leads;
}

router.get('/pipeline/:slug', (req, res) => {
  const b = bucket(req.params.slug);
  if (b.sector.pattern !== 'pipeline') throw fail(409, `${b.sector.slug} is a ${b.sector.pattern} preset, not pipeline`);
  const leads = leadsOf(b);
  res.json({
    simulated: true,
    slug: b.sector.slug,
    leads: leads.map((l) => ({ ...l, daysInStage: daysInStage(l), stale: isStale(l) })),
    openValueMinor: leads.filter((l) => l.status !== 'won' && l.status !== 'lost').reduce((n, l) => n + l.valueMinor, 0),
  });
});

router.post('/pipeline/:slug/leads/:id/advance', (req, res) => {
  const b = bucket(req.params.slug);
  const { to } = transitionBody.parse(req.body);
  const lead = findLead(b, req.params.id);
  let next;
  try {
    next = advance(lead, to);
  } catch (e) {
    throw fail(409, e.message);
  }
  b.leads = b.leads.map((l) => (l.id === next.id ? next : l));
  res.json({ simulated: true, lead: next });
});

/* ── reset, so a demo or a test can start from the seed again ── */
router.post('/reset', (req, res) => {
  const slug = req.body && typeof req.body.slug === 'string' ? req.body.slug : null;
  if (slug) buckets.delete(slug);
  else buckets.clear();
  res.json({ simulated: true, reset: slug ?? 'all' });
});

/* ── errors stay in the same shape as the rest of the API ── */
router.use((req, res) => res.status(404).json({ error: 'Not found' }));
router.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof z.ZodError) {
    return res.status(400).json({
      error: 'Check the submitted fields',
      fields: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  const status = typeof err.code === 'number' && err.code >= 400 && err.code < 500 ? err.code : 500;
  if (status === 500) console.error('demo route error', err.message);
  res.status(status).json({ error: status === 500 ? 'Service temporarily unavailable' : err.message });
});

export default router;
