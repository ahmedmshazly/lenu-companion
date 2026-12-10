import { useEffect, useMemo, useState } from 'react';
import {
  slotsFor,
  canBook,
  priceBooking,
  seedBookings,
  transition,
  canTransition,
  addMinutes,
  clockToMinutes,
  DAY_START,
  DAY_END,
} from '@lenu/presets/booking.mjs';
import { groupedServices } from '@lenu/presets/sectors.mjs';
import { isoDate, addDays, formatDate, weekday } from '@lenu/ledger';
import { apiEnabled, apiBase, demoApi, refusal, type DayCount, type Slot } from '../api';
import { useLang, nm } from '../i18n';
import Money from '../Money';

type Sector = {
  slug: string;
  ar: string;
  capacity: number;
  leadHours: number;
  slotMinutes: number;
  services: { id: string; ar: string; minor: number; minutes: number; group?: string }[];
};

const people = (n: number) => (n === 1 ? 'فرد واحد' : n === 2 ? 'فردين' : 'أفراد {n}');

const STATUS_AR: Record<string, string> = {
  requested: 'طلب حجز',
  confirmed: 'مؤكد',
  attended: 'حضر',
  cancelled: 'ملغي',
  'no-show': 'ما جاش',
};

export default function Booking({ sector }: { sector: Sector }) {
  const { t, lang } = useLang();
  const today = isoDate();
  const days = useMemo(() => Array.from({ length: 10 }, (_, i) => addDays(today, i + 1)), [today]);
  const [date, setDate] = useState(days[0]);
  const [serviceId, setServiceId] = useState(sector.services[0].id);
  const [party, setParty] = useState(1);
  const [bookings, setBookings] = useState(() => seedBookings(sector, days[0]));
  const [mine, setMine] = useState<any | null>(null);
  const [message, setMessage] = useState('');
  const [calendar, setCalendar] = useState<DayCount[] | null>(null);
  const [remoteSlots, setRemoteSlots] = useState<Slot[] | null>(null);
  const [live, setLive] = useState(apiEnabled);

  const price = priceBooking({ sector, serviceId, party });
  const groups = groupedServices(sector);
  const now = new Date();
  const allDay = sector.slotMinutes >= 1440;
  const useRoutes = apiEnabled && live;

  /* The local engine answers immediately; the routes answer when they can.
     Both produce the same shape, so nothing downstream knows the difference. */
  const slots: Slot[] = useMemo(() => {
    if (useRoutes && remoteSlots) return remoteSlots;
    return slotsFor({ sector, date, bookings }).map((s) => {
      const check = canBook({ sector, date, start: s.start, now, bookings, party });
      return { ...s, ok: check.ok, reason: check.reason ?? null };
    });
  }, [useRoutes, remoteSlots, sector, date, bookings, party, now]);

  async function refresh() {
    if (!useRoutes) return;
    const [a, c] = await Promise.all([
      demoApi.availability(sector.slug, date, party, serviceId),
      demoApi.calendar(sector.slug, days[0], days.length),
    ]);
    if (a.ok) setRemoteSlots(a.data.slots);
    else setLive(false);
    if (c.ok) setCalendar(c.data.days);
  }

  useEffect(() => {
    if (!apiEnabled) return;
    let alive = true;
    demoApi.calendar(sector.slug, days[0], days.length).then((r) => {
      if (!alive) return;
      if (r.ok) setCalendar(r.data.days);
      else setLive(false);
    });
    return () => {
      alive = false;
    };
  }, [sector.slug, days]);

  useEffect(() => {
    if (!apiEnabled) return;
    let alive = true;
    demoApi.availability(sector.slug, date, party, serviceId).then((r) => {
      if (!alive) return;
      if (r.ok) setRemoteSlots(r.data.slots);
      else setLive(false);
    });
    return () => {
      alive = false;
    };
  }, [sector.slug, date, party, serviceId]);

  function pickDate(d: string) {
    setDate(d);
    setBookings((prev) => (prev.some((b) => b.date === d) ? prev : [...prev, ...seedBookings(sector, d)]));
    setMessage('');
  }

  async function book(start: string) {
    if (useRoutes) {
      const r = await demoApi.book(sector.slug, { date, start, party, serviceId });
      if (!r.ok) {
        setMessage(t(refusal(r.error), { n: sector.leadHours }));
        return;
      }
      setMine(r.data.booking);
      setMessage(t('اتحجز على الخادم. الحجز محتاج تأكيد من الاستقبال.'));
      await refresh();
      return;
    }
    const check = canBook({ sector, date, start, now, bookings, party });
    if (!check.ok) {
      setMessage(t(refusal(check.reason ?? ''), { n: sector.leadHours }));
      return;
    }
    const created = {
      id: `BK-${String(bookings.length + 1).padStart(3, '0')}`,
      date,
      start,
      party,
      status: 'requested',
      depositMinor: price.deposit,
      at: addMinutes(date, clockToMinutes(start) - DAY_START * 60).toISOString(),
    };
    setBookings((prev) => [...prev, created]);
    setMine(created);
    setMessage(t('اتحجز. الحجز محتاج تأكيد من الاستقبال.'));
  }

  async function move(to: string) {
    if (!mine) return;
    if (useRoutes) {
      const r = await demoApi.transition(sector.slug, mine.id, to);
      if (!r.ok) {
        setMessage(t(refusal(r.error), { n: sector.leadHours }));
        return;
      }
      setMine(r.data.booking);
      setMessage(String((r.data.booking as { note?: string }).note ?? ''));
      await refresh();
      return;
    }
    const next = transition(mine, to, { now });
    setMine(next);
    setBookings((prev) => prev.map((b) => (b.id === next.id ? { ...b, status: next.status } : b)));
    setMessage(next.note ?? '');
  }

  function freeOn(d: string) {
    const fromRoute = calendar?.find((c) => c.date === d);
    if (useRoutes && fromRoute) return fromRoute.free;
    return slotsFor({ sector, date: d, bookings }).reduce((n, s) => n + (s.free ?? 0), 0);
  }

  return (
    <div className="pat">
      <div className="pat__main">
        <section className="pat__block">
          <h2 className="pat__h">{t('اختر اليوم')}<span className="pat__hint">
              {sector.slotMinutes < 1440
                ? t('{n} ميعاد في اليوم', { n: Math.floor(((DAY_END - DAY_START) * 60) / sector.slotMinutes) })
                : t('ميعاد واحد في اليوم')}
            </span>
          </h2>
          <div className="daystrip" role="group" aria-label={t('اختيار اليوم')}>
            {days.map((d) => {
              const count = freeOn(d);
              const dayNumber = formatDate(d, lang).split(' ')[0];
              return (
                <button key={d} className={`day ${d === date ? 'is-on' : ''}`} onClick={() => pickDate(d)} aria-pressed={d === date}>
                  <span className="day__wd">{weekday(d, lang)}</span>
                  <span className="day__num">{dayNumber}</span>
                  <span className={`day__free ${count === 0 ? 'is-full' : ''}`}>{count === 0 ? t('ممتلئ') : t('{n} متاح', { n: count })}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="pat__block">
          <h2 className="pat__h">{t('اختر الخدمة')}</h2>
          {groups.map((g) => (
            <div className="svc__group" key={g.name}>
              <h3 className="svc__groupname">{t(g.name)}</h3>
              <div className="svc">
                {g.services.map((s) => (
                  <button
                    key={s.id}
                    className={`svc__item ${s.id === serviceId ? 'is-on' : ''}`}
                    onClick={() => setServiceId(s.id)}
                    aria-pressed={s.id === serviceId}
                  >
                    <span className="svc__name">{nm(s, lang)}</span>
                    <Money value={s.minor} />
                    <span className="svc__meta">{s.minutes ? t('{n} دقيقة', { n: s.minutes }) : t('حسب الطلب')}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>

        <section className="pat__block">
          <h2 className="pat__h">
            {allDay ? t('اليوم') : t('اختر الوقت')}
            <span className="pat__hint">{t('الوقت المتاح محسوب من السعة والمهلة، مش قائمة ثابتة')}</span>
          </h2>
          {message && (
            <p className="notice" role="status" aria-live="polite">
              {message}
            </p>
          )}
          <div className="slots" role="group" aria-label={t('المواعيد المتاحة')}>
            {slots.map((s) => {
              const free = s.free ?? 0;
              return (
                <button
                  key={s.start}
                  className={`slot ${s.ok ? '' : 'is-off'} ${free === 0 ? 'is-full' : ''}`}
                  disabled={!s.ok}
                  onClick={() => book(s.start)}
                >
                  <span className="slot__time">{s.start === 'all-day' ? t('اليوم كله') : s.start}</span>
                  <span className="slot__free">
                    {free === 0
                      ? t('ممتلئ')
                      : s.reason === 'lead-time'
                        ? t('قريب')
                        : t('{free} من {cap}', { free, cap: s.capacity })}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="pat__block pat__block--tight">
          <h2 className="pat__h">{t('اللي بعد الحجز')}</h2>
          <ol className="steps">
            <li>
              <span className="steps__n">{t('١')}</span>{t('الاستقبال بيأكد الحجز خلال ساعة عمل، وبيتبعت للعميل تأكيد بالوقت.')}</li>
            <li>
              <span className="steps__n">{t('٢')}</span>
              {t('فاتورة مبدئية بمقدم {p}% من الإجمالي، والفاتورة الضريبية بتتصدر بعد الحضور.', {
                p: Math.round((price.deposit / Math.max(1, price.total)) * 100),
              })}
            </li>
            <li>
              <span className="steps__n">{t('٣')}</span>{t('الإلغاء قبل ٢٤ ساعة بيرجّع المقدم، وبعدها بيتخصم.')}</li>
          </ol>
        </section>
      </div>

      <aside className="pat__side">
        <div className="pat__card">
          <h2 className="pat__h">{t('الحجز')}</h2>
          <div className="field">
            <label htmlFor="party">{t('عدد الأفراد')}</label>
            <div className="stepper" role="group" aria-label={t('عدد الأفراد')}>
              <button onClick={() => setParty((p) => Math.max(1, p - 1))} disabled={party <= 1} aria-label={t('أقل')}>
                −
              </button>
              <output id="party" aria-live="polite">
                {party}
              </output>
              <button
                onClick={() => setParty((p) => Math.min(sector.capacity, p + 1))}
                disabled={party >= sector.capacity}
                aria-label={t('أكثر')}
              >
                +
              </button>
            </div>
            <span className="field__hint">{t('السعة القصوى في الوقت الواحد: {n}', { n: sector.capacity })}</span>
          </div>

          <dl className="pat__sum">
            <div>
              <dt>{t('قبل الضريبة')}</dt>
              <dd>
                <Money value={price.subtotal} />
              </dd>
            </div>
            <div>
              <dt>{t('ضريبة ١٤٪')}</dt>
              <dd>
                <Money value={price.vat} />
              </dd>
            </div>
            <div className="is-grand">
              <dt>{t('الإجمالي')}</dt>
              <dd>
                <Money value={price.total} />
              </dd>
            </div>
            <div>
              <dt>{t('مقدم الحجز ٥٠٪')}</dt>
              <dd>
                <Money value={price.deposit} />
              </dd>
            </div>
            <div>
              <dt>{t('الباقي عند الحضور')}</dt>
              <dd>
                <Money value={price.dueOnDelivery} />
              </dd>
            </div>
          </dl>
          <p className="pat__note">{t('المقدم بيتحسب من الإجمالي بعد الضريبة، والباقي بيُحصّل في الفرع. الحساب كله بالقرش ومفيش كسور عشرية.')}</p>
          {apiEnabled && (
            <p className={`pat__live mono micro ${live ? 'is-live' : ''}`}>
              {live
                ? t('المواعيد والحجوزات من الخادم: {base}', { base: apiBase })
                : t('الخادم مش متاح — الشاشة شغالة على المحرك المحلي')}
            </p>
          )}
        </div>

        {mine && (
          <div className="pat__card pat__card--done">
            <div className="pat__row">
              <h2 className="pat__h">{mine.id}</h2>
              <span className="stamp">{t(STATUS_AR[mine.status])}</span>
            </div>
            <p className="mono micro dim">
              {formatDate(mine.date, lang)} · {mine.start} · {t(people(mine.party), { n: mine.party })}
            </p>
            <div className="flow">
              {['confirmed', 'attended', 'cancelled', 'no-show']
                .filter((s) => canTransition(mine.status, s))
                .map((s) => (
                  <button key={s} className="flow__step" onClick={() => move(s)}>
                    {t(STATUS_AR[s])}
                  </button>
                ))}
              {['confirmed', 'attended', 'cancelled', 'no-show'].filter((s) => canTransition(mine.status, s)).length === 0 && (
                <span className="mono micro dim">{t('الحجز وصل لحالة نهائية.')}</span>
              )}
            </div>
            <p className="mono micro dim">{t('كل زرار بينقل الحجز خطوة مسموحة واحدة بس، والقواعد نفسها اللي في المحرك.')}</p>
          </div>
        )}
      </aside>
    </div>
  );
}
