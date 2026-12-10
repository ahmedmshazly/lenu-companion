import { useEffect, useState } from 'react';
import { seedStock, available, reserve, release, sell, lowStock, stockValue } from '@lenu/presets/catalogue.mjs';
import { groupedServices } from '@lenu/presets/sectors.mjs';
import { apiEnabled, demoApi } from '../api';
import { useLang, nm } from '../i18n';
import Money from '../Money';

export default function Catalogue({ sector }: { sector: any }) {
  const { t, lang } = useLang();
  const [stock, setStock] = useState(() => seedStock(sector));
  const [holds, setHolds] = useState<any[]>([]);
  const [note, setNote] = useState('');
  const [live, setLive] = useState(apiEnabled);
  const useRoutes = apiEnabled && live;

  useEffect(() => {
    if (!apiEnabled) return;
    let alive = true;
    demoApi.stock(sector.slug).then((r) => {
      if (!alive) return;
      if (r.ok) {
        setStock(r.data.stock);
        setHolds(r.data.holds);
      } else setLive(false);
    });
    return () => {
      alive = false;
    };
  }, [sector.slug]);
  const low = lowStock(stock).map((s: any) => s.id);
  const groups = groupedServices(sector);
  const totalUnits = stock.reduce((n, i) => n + i.onHand, 0);
  const heldUnits = stock.reduce((n, i) => n + i.reserved, 0);

  async function doReserve(id: string) {
    if (useRoutes) {
      const r = await demoApi.reserve(sector.slug, id, 1);
      if (!r.ok) {
        setNote(t('الخادم رفض الحجز: {e}', { e: r.error }));
        return;
      }
      setStock(r.data.stock);
      setHolds((h) => [...h, r.data.hold]);
      setNote(t('اتحجزت على الخادم. الحجز صالح ٢٤ ساعة وبعدها بترجع الكمية تلقائياً.'));
      return;
    }
    try {
      const r = reserve(stock, id, 1);
      setStock(r.stock);
      setHolds((h) => [...h, r.hold]);
      const found = stock.find((s) => s.id === id);
      const name = found ? nm(found, lang) : '';
      setNote(t('اتحجزت قطعة من {name}. الحجز صالح ٢٤ ساعة وبعدها بترجع الكمية للمخزون تلقائياً.', { name }));
    } catch (e: any) {
      setNote(e.message);
    }
  }

  async function doRelease(hold: any) {
    if (useRoutes) {
      const r = await demoApi.release(sector.slug, hold.id);
      if (!r.ok) {
        setNote(t('الخادم رفض التحرير: {e}', { e: r.error }));
        return;
      }
      setStock(r.data.stock);
      setHolds(r.data.holds);
      setNote(t('اتحرر الحجز على الخادم ورجعت الكمية للمتاح.'));
      return;
    }
    setStock((s) => release(s, hold));
    setHolds((h) => h.filter((x) => x.id !== hold.id));
    setNote(t('اتحرر الحجز ورجعت الكمية للمتاح.'));
  }

  async function doSell(id: string) {
    if (useRoutes) {
      const r = await demoApi.sell(sector.slug, id, 1);
      if (!r.ok) {
        setNote(t('الخادم رفض البيع: {e}', { e: r.error }));
        return;
      }
      setStock(r.data.stock);
      setNote(t('اتسجل البيع على الخادم.'));
      return;
    }
    try {
      setStock((s) => sell(s, id, 1));
      setNote(t('اتسجل بيع: الكمية نزلت من المخزون المتاح والموجود.'));
    } catch (e: any) {
      setNote(e.message);
    }
  }

  function expiry(iso: string) {
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }).format(
      new Date(iso)
    );
  }

  return (
    <div className="pat">
      <div className="pat__main">
        {groups.map((g) => (
          <section className="pat__block" key={g.name}>
            <h2 className="pat__h">{g.name}</h2>
            <div className="stock">
              {g.services.map((svc: any) => {
                const item = stock.find((i) => i.id === svc.id);
                if (!item) return null;
                const av = available(item);
                return (
                  <article className={`stock__item ${low.includes(item.id) ? 'is-low' : ''}`} key={item.id}>
                    <div className="stock__top">
                      <h3>{nm(item, lang)}</h3>
                      <Money value={item.minor} />
                    </div>
                    {svc.blurb && <p className="stock__blurb">{svc.blurb}</p>}
                    <dl className="stock__nums">
                      <div>
                        <dt>{t('موجود')}</dt>
                        <dd>{item.onHand}</dd>
                      </div>
                      <div>
                        <dt>{t('محجوز')}</dt>
                        <dd>{item.reserved}</dd>
                      </div>
                      <div>
                        <dt>{t('متاح')}</dt>
                        <dd className={av === 0 ? 'is-out' : ''}>{av}</dd>
                      </div>
                    </dl>
                    <div className="stock__actions">
                      <button className="btn btn--quiet btn--sm" onClick={() => doReserve(item.id)} disabled={av === 0}>{t('احجز')}</button>
                      <button className="btn btn--quiet btn--sm" onClick={() => doSell(item.id)} disabled={item.onHand === 0}>{t('بيع')}</button>
                      {low.includes(item.id) && <span className="stock__flag">{t('مخزون منخفض')}</span>}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
        <section className="pat__block pat__block--tight">
          <h2 className="pat__h">{t('قاعدة المخزون')}</h2>
          <ol className="steps">
            <li>
              <span className="steps__n">{t('١')}</span>{t('المتاح = الموجود − المحجوز. الحجز بيخصم من المتاح فوراً ومش بيلمس الموجود.')}</li>
            <li>
              <span className="steps__n">{t('٢')}</span>{t('الحجز بيقع لوحده بعد ٢٤ ساعة، والكمية بترجع للمتاح من غير تدخل من حد.')}</li>
            <li>
              <span className="steps__n">{t('٣')}</span>{t('البيع بيخصم من الموجود نفسه، وبيحرر حجز بنفس الكمية لو موجود.')}</li>
          </ol>
        </section>
      </div>

      <aside className="pat__side">
        <div className="pat__card">
          <div className="pat__row">
            <h2 className="pat__h">{t('الحجوزات المفتوحة')}</h2>
            <span className="mono micro dim">{holds.length}</span>
          </div>
          {holds.length === 0 ? (
            <p className="empty">{t('مفيش حجوزات مفتوحة. أي حجز بتعمله بيظهر هنا مع وقت انتهائه.')}</p>
          ) : (
            <ul className="cart">
              {holds.map((h) => (
                <li key={h.id}>
                  <span className="cart__name">{nm(stock.find((s) => s.id === h.itemId) ?? { ar: '' }, lang)}</span>
                  <span className="mono micro dim">{t('لحد {d}', { d: expiry(h.expiresAt) })}</span>
                  <button className="btn btn--quiet btn--sm" onClick={() => doRelease(h)}>{t('حرّر')}</button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="pat__card">
          <h2 className="pat__h">{t('المخزون في رقم')}</h2>
          <dl className="pat__sum">
            <div>
              <dt>{t('وحدات موجودة')}</dt>
              <dd>{totalUnits}</dd>
            </div>
            <div>
              <dt>{t('وحدات محجوزة')}</dt>
              <dd>{heldUnits}</dd>
            </div>
            <div>
              <dt>{t('أصناف تحت الحد')}</dt>
              <dd>{low.length}</dd>
            </div>
            <div className="is-grand">
              <dt>{t('قيمة المخزون')}</dt>
              <dd>
                <Money value={stockValue(stock)} />
              </dd>
            </div>
          </dl>
          <p className="pat__note">{t('قيمة المخزون بسعر البيع من غير ضريبة، ومحسوبة من الموجود مش من المتاح.')}</p>
        </div>

        {apiEnabled && (
          <p className={`pat__live mono micro ${useRoutes ? 'is-live' : ''}`}>
            {useRoutes ? t('المخزون والحجوزات من الخادم') : t('الخادم مش متاح — الشاشة شغالة على المحرك المحلي')}
          </p>
        )}
        {note && (
          <p className="notice" role="status" aria-live="polite">
            {note}
          </p>
        )}
      </aside>
    </div>
  );
}
