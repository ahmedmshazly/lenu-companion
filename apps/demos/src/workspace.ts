import { SECTORS, dealValue } from '@lenu/presets/sectors.mjs';
import { slotsFor, seedBookings } from '@lenu/presets/booking.mjs';
import { seedStock, lowStock, stockValue, available, LOW_STOCK_LINE } from '@lenu/presets/catalogue.mjs';
import { addLine, placeOrder, moveOrder } from '@lenu/presets/orders.mjs';
import { seedLeads, isStale, daysInStage } from '@lenu/presets/pipeline.mjs';
import { isoDate, addDays } from '@lenu/ledger';

export { LOW_STOCK_LINE };

/**
 * The workspace is the spine: one screen that reads every engine at once, so
 * the fifteen presets stop being fifteen separate demos. Nothing here is
 * hand-written data; every figure comes out of the same modules the sector
 * screens use, which is what makes a wrong number a wrong rule in one place.
 */

export type Need = {
  id: string;
  kind: 'lead' | 'stock' | 'order' | 'booking';
  slug: string;
  sectorAr: string;
  sectorEn: string;
  /** Arabic is the key; the screen translates it. */
  text: string;
  vars?: Record<string, string | number>;
  /** The same values in English, for names that are printed rather than translated. */
  varsEn?: Record<string, string | number>;
  /** A stage or item name that the screen translates separately. */
  stageAr?: string;
  href: string;
};

export type Summary = {
  date: string;
  bookings: { count: number; depositsMinor: number; freeSlots: number; fullDays: number };
  orders: { inFlight: number; valueMinor: number; waiting: number };
  stock: { belowLine: number; valueMinor: number; units: number };
  leads: { open: number; openValueMinor: number; stale: number };
  week: { date: string; bookings: number }[];
  needs: Need[];
  sectors: { pattern: string; items: { slug: string; ar: string; en: string }[] }[];
};

const STAGE_AR: Record<string, string> = {
  new: 'جديد',
  contacted: 'تم التواصل',
  visit: 'معاينة',
  reserved: 'محجوز',
  won: 'تم الاتفاق',
  lost: 'مغلق',
};

const bookingSectors = SECTORS.filter((s: any) => s.pattern === 'booking');
const orderingSectors = SECTORS.filter((s: any) => s.pattern === 'ordering');
const catalogueSectors = SECTORS.filter((s: any) => s.pattern === 'catalogue');
const pipelineSectors = SECTORS.filter((s: any) => s.pattern === 'pipeline');

export function summarise(today = isoDate()): Summary {
  let depositsMinor = 0;
  let bookingsCount = 0;
  let freeSlots = 0;
  let fullDays = 0;
  const needs: Need[] = [];

  for (const sector of bookingSectors) {
    const bookings = seedBookings(sector, today);
    bookingsCount += bookings.length;
    depositsMinor += bookings.reduce((n: number, b: any) => n + (b.depositMinor ?? 0), 0);
    const free = slotsFor({ sector, date: today, bookings }).reduce((n: number, s: any) => n + (s.free ?? 0), 0);
    freeSlots += free;
    if (free === 0) fullDays += 1;
  }

  if (fullDays > 0) {
    needs.push({
      id: 'bk-full',
      kind: 'booking',
      slug: bookingSectors[0].slug,
      sectorAr: bookingSectors[0].ar,
      sectorEn: bookingSectors[0].en,
      text: '{n} نشاط محجوز بالكامل النهاردة',
      vars: { n: fullDays },
      href: '/demos/clinic-booking',
    });
  }

  let inFlight = 0;
  let orderValue = 0;
  let waiting = 0;
  for (const sector of orderingSectors) {
    const at = `${today}T10:00:00.000Z`;
    const first = placeOrder({
      cart: addLine(addLine([], sector.services[0]), sector.services[1] ?? sector.services[0]),
      sector,
      at,
    });
    const second = moveOrder(
      placeOrder({ cart: addLine([], sector.services[2] ?? sector.services[0], 2), sector, at }),
      'preparing'
    );
    for (const order of [first, second]) {
      inFlight += 1;
      orderValue += order.totals.total;
    }
    waiting += 1;
    needs.push({
      id: `or-${sector.slug}`,
      kind: 'order',
      slug: sector.slug,
      sectorAr: sector.ar,
      sectorEn: sector.en,
      text: 'طلب جديد مستني تأكيد',
      href: `/demos/${sector.slug}`,
    });
  }

  let belowLine = 0;
  let stockMinor = 0;
  let units = 0;
  for (const sector of catalogueSectors) {
    const stock = seedStock(sector);
    const low = lowStock(stock);
    belowLine += low.length;
    stockMinor += stockValue(stock);
    units += stock.reduce((n: number, i: any) => n + available(i), 0);
    for (const item of low.slice(0, 2)) {
      needs.push({
        id: `st-${sector.slug}-${item.id}`,
        kind: 'stock',
        slug: sector.slug,
        sectorAr: sector.ar,
        sectorEn: sector.en,
        text: '{item} تحت الحد',
        vars: { item: item.ar },
        varsEn: { item: item.en ?? item.ar },
        href: `/demos/${sector.slug}`,
      });
    }
  }

  let openLeads = 0;
  let openValue = 0;
  let stale = 0;
  for (const sector of pipelineSectors) {
    const leads = seedLeads(sector);
    for (const lead of leads) {
      if (lead.status === 'won' || lead.status === 'lost') continue;
      openLeads += 1;
      openValue += lead.valueMinor;
      if (isStale(lead)) {
        stale += 1;
        if (stale <= 4) {
          needs.push({
            id: `ld-${sector.slug}-${lead.id}`,
            kind: 'lead',
            slug: sector.slug,
            sectorAr: sector.ar,
            sectorEn: sector.en,
            text: '{name} بقاله {days} يوم في مرحلة',
            vars: { name: lead.name, days: daysInStage(lead) },
            varsEn: { name: lead.nameEn ?? lead.name, days: daysInStage(lead) },
            stageAr: STAGE_AR[lead.status] ?? lead.status,
            href: `/demos/${sector.slug}`,
          });
        }
      }
    }
  }

  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i + 1);
    // a different seed per day, so the week reads as seven days and not one repeated
    const bookings = bookingSectors.reduce(
      (n: number, sector: any) => n + seedBookings(sector, date, 3 + Number(date.slice(-2))).length,
      0
    );
    return { date, bookings };
  });

  const byPattern: Record<string, { slug: string; ar: string; en: string }[]> = {
    booking: [],
    ordering: [],
    catalogue: [],
    pipeline: [],
  };
  for (const sector of SECTORS) {
    byPattern[sector.pattern].push({ slug: sector.slug, ar: sector.ar, en: sector.en });
  }

  return {
    date: today,
    bookings: { count: bookingsCount, depositsMinor, freeSlots, fullDays },
    orders: { inFlight, valueMinor: orderValue, waiting },
    stock: { belowLine, valueMinor: stockMinor, units },
    leads: { open: openLeads, openValueMinor: openValue, stale },
    week,
    needs: needs.slice(0, 8),
    sectors: Object.entries(byPattern).map(([pattern, items]) => ({ pattern, items })),
  };
}

/** The pipeline sectors carry an explicit average deal; keep the reader honest. */
export const averageDealMinor = pipelineSectors.length
  ? Math.round(pipelineSectors.reduce((n: number, s: any) => n + dealValue(s), 0) / pipelineSectors.length)
  : 0;
