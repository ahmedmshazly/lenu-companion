/**
 * The client for the demo routes in apps/api/patterns.mjs.
 *
 * The screens run the same rules locally, so they work with no server at all.
 * When VITE_API points at the API, they read and write through the routes
 * instead, which is the only way to be sure the two agree in practice and not
 * just in principle. Unset it and nothing here is called.
 */
const raw = (import.meta.env.VITE_API as string | undefined) ?? '';
export const apiBase = raw.replace(/\/$/, '');
export const apiEnabled = apiBase.length > 0;

export type Slot = {
  start: string;
  taken: number;
  capacity: number;
  free?: number;
  ok: boolean;
  reason: string | null;
};

export type DayCount = { date: string; free: number; openSlots: number; slots: number };

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

async function call<T>(path: string, init?: RequestInit): Promise<Result<T>> {
  try {
    const res = await fetch(`${apiBase}/v1/demo${path}`, {
      ...init,
      headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: String((body as { error?: string }).error ?? res.status) };
    return { ok: true, data: body as T };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'network' };
  }
}

export const demoApi = {
  calendar: (slug: string, from: string, days = 10) =>
    call<{ days: DayCount[] }>(`/booking/${slug}/calendar?from=${from}&days=${days}`),
  availability: (slug: string, date: string, party: number, serviceId: string) =>
    call<{ slots: Slot[] }>(`/booking/${slug}/availability?date=${date}&party=${party}&service=${serviceId}`),
  book: (slug: string, body: { date: string; start: string; party: number; serviceId: string }) =>
    call<{ booking: Record<string, unknown>; price: Record<string, number> }>(`/booking/${slug}/bookings`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  transition: (slug: string, id: string, to: string) =>
    call<{ booking: Record<string, unknown> }>(`/booking/${slug}/bookings/${id}/transition`, {
      method: 'POST',
      body: JSON.stringify({ to }),
    }),

  placeOrder: (slug: string, lines: { id: string; quantity: number }[], fulfilment: string) =>
    call<{ order: any; totals: any }>(`/ordering/${slug}/orders`, {
      method: 'POST',
      body: JSON.stringify({ lines, fulfilment }),
    }),
  moveOrder: (slug: string, id: string, to: string) =>
    call<{ order: any }>(`/ordering/${slug}/orders/${id}/transition`, { method: 'POST', body: JSON.stringify({ to }) }),

  stock: (slug: string) => call<{ stock: any[]; holds: any[]; low: string[]; stockValueMinor: number }>(`/catalogue/${slug}`),
  reserve: (slug: string, id: string, quantity = 1) =>
    call<{ stock: any[]; hold: any }>(`/catalogue/${slug}/reserve`, { method: 'POST', body: JSON.stringify({ id, quantity }) }),
  release: (slug: string, holdId: string) =>
    call<{ stock: any[]; holds: any[] }>(`/catalogue/${slug}/holds/${holdId}/release`, { method: 'POST' }),
  sell: (slug: string, id: string, quantity = 1) =>
    call<{ stock: any[] }>(`/catalogue/${slug}/sell`, { method: 'POST', body: JSON.stringify({ id, quantity }) }),

  leads: (slug: string) => call<{ leads: any[]; openValueMinor: number }>(`/pipeline/${slug}`),
  advance: (slug: string, id: string, to: string) =>
    call<{ lead: any }>(`/pipeline/${slug}/leads/${id}/advance`, { method: 'POST', body: JSON.stringify({ to }) }),
};

/** The route answers with a rule name; the screen owes the person a sentence.
 *  Arabic is the source language, so this returns the key and the screen translates it. */
export function refusal(reason: string): string {
  switch (reason) {
    case 'full':
      return 'الوقت ده اتملى. جرّب وقت تاني.';
    case 'lead-time':
      return 'الوقت ده قريب جداً — أقل من {n} ساعة قبل الموعد.';
    case 'closing':
      return 'الخدمة دي أطول من وقت إغلاق اليوم.';
    case 'quantity':
      return 'عدد الأفراد لازم يكون رقم صحيح أكبر من صفر.';
    default:
      return 'الوقت مش متاح.';
  }
}
