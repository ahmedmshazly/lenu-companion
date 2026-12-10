import { useState } from 'react';
import { addLine, setQuantity, cartTotals, placeOrder, moveOrder } from '@lenu/presets/orders.mjs';
import { groupedServices } from '@lenu/presets/sectors.mjs';
import { apiEnabled, demoApi } from '../api';
import { useLang, nm } from '../i18n';
import Money from '../Money';

const STEPS = ['received', 'preparing', 'ready', 'delivered'];
const STEP_AR: Record<string, string> = {
  received: 'تم الاستلام',
  preparing: 'قيد التحضير',
  ready: 'جاهز',
  delivered: 'تم التسليم',
  cancelled: 'ملغي',
};

export default function Ordering({ sector }: { sector: any }) {
  const { t, lang } = useLang();
  const [cart, setCart] = useState<any[]>([]);
  const [order, setOrder] = useState<any | null>(null);
  const [fulfilment, setFulfilment] = useState<'pickup' | 'delivery'>('delivery');
  const totals = cartTotals(cart);
  const useRoutes = apiEnabled;
  const [note, setNote] = useState('');
  const groups = groupedServices(sector);
  const pieces = cart.reduce((n, l) => n + l.quantity, 0);

  return (
    <div className="pat">
      <div className="pat__main">
        {groups.map((g) => (
          <section className="pat__block" key={g.name}>
            <h2 className="pat__h">{t(g.name)}</h2>
            <div className="menu">
              {g.services.map((s: any) => {
                const inCart = cart.find((l) => l.id === s.id);
                return (
                  <article className={`menu__item ${inCart ? 'is-in' : ''}`} key={s.id}>
                    <div className="menu__text">
                      <h3>{nm(s, lang)}</h3>
                      <span className="mono micro dim">
                      {s.minutes ? t('جاهز في {n} دقيقة', { n: s.minutes }) : t('حسب الطلب')}
                    </span>
                    </div>
                    <Money value={s.minor} />
                    <div className="stepper">
                      <button
                        aria-label={t('أقل {item}', { item: nm(s, lang) })}
                        onClick={() => setCart((c) => setQuantity(c, s.id, (inCart?.quantity ?? 0) - 1))}
                        disabled={!inCart}
                      >
                        −
                      </button>
                      <output aria-live="polite">{inCart?.quantity ?? 0}</output>
                      <button aria-label={t('أكثر {item}', { item: nm(s, lang) })} onClick={() => setCart((c) => addLine(c, s, 1))}>
                        +
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}

        <section className="pat__block pat__block--tight">
          <h2 className="pat__h">{t('مسار الطلب')}</h2>
          <ol className="steps steps--inline">
            {STEPS.map((s, i) => (
              <li key={s}>
                <span className="steps__n">{i + 1}</span>
                {STEP_AR[s]}
              </li>
            ))}
          </ol>
          <p className="pat__note">{t('الطلب بيتحرك خطوة واحدة لقدام. مفيش رجوع لورا ولا تخطي خطوة، والإلغاء متاح قبل التسليم بس.')}</p>
        </section>
      </div>

      <aside className="pat__side">
        <div className="pat__card">
          <div className="pat__row">
            <h2 className="pat__h">{t('الطلب')}</h2>
            <span className="mono micro dim">{t('{n} قطعة', { n: pieces })}</span>
          </div>
          {cart.length === 0 ? (
            <p className="empty">{t('السلة فاضية. اضغط')}<span className="mono">+</span>{t('على أي صنف، والسعر بيتحسب فوراً مع الضريبة.')}</p>
          ) : (
            <ul className="cart">
              {cart.map((l) => (
                <li key={l.id}>
                  <span className="cart__name">{nm(l, lang)}</span>
                  <span className="mono micro dim">× {l.quantity}</span>
                  <Money value={l.unitMinor * l.quantity} />
                </li>
              ))}
            </ul>
          )}

          <div className="seg seg--row">
            <button className={`seg__btn ${fulfilment === 'delivery' ? 'is-on' : ''}`} onClick={() => setFulfilment('delivery')}>{t('توصيل')}</button>
            <button className={`seg__btn ${fulfilment === 'pickup' ? 'is-on' : ''}`} onClick={() => setFulfilment('pickup')}>{t('استلام')}</button>
          </div>

          <dl className="pat__sum">
            <div>
              <dt>{t('قبل الضريبة')}</dt>
              <dd>
                <Money value={totals.subtotal} />
              </dd>
            </div>
            <div>
              <dt>{t('ضريبة ١٤٪')}</dt>
              <dd>
                <Money value={totals.vat} />
              </dd>
            </div>
            <div className="is-grand">
              <dt>{t('الإجمالي')}</dt>
              <dd>
                <Money value={totals.total} />
              </dd>
            </div>
          </dl>

          <button
            className="btn btn--solid"
            disabled={cart.length === 0}
            onClick={async () => {
              if (useRoutes) {
                const r = await demoApi.placeOrder(
                  sector.slug,
                  cart.map((l) => ({ id: l.id, quantity: l.quantity })),
                  fulfilment
                );
                if (!r.ok) {
                  setNote(t('الخادم رفض الطلب: {e}', { e: r.error }));
                  return;
                }
                setOrder(r.data.order);
                setCart([]);
                setNote(t('الطلب اتسجل على الخادم.'));
                return;
              }
              const o = placeOrder({ cart, sector, fulfilment });
              setOrder(o);
              setCart([]);
            }}
          >
            {cart.length === 0 ? t('أضف صنف الأول') : t('تأكيد الطلب')}
          </button>
          <p className="pat__note">{t('الدفع عند الاستلام في النموذج ده. مفيش فلوس حقيقية بتتحرك.')}</p>
          {note && (
            <p className="pat__live mono micro" role="status" aria-live="polite">
              {note}
            </p>
          )}
        </div>

        {order && (
          <div className="pat__card pat__card--done">
            <div className="pat__row">
              <h2 className="pat__h">{order.id}</h2>
              <span className="stamp">{STEP_AR[order.status]}</span>
            </div>
            <p className="mono micro dim">
              {t('{n} بنود · {f} · جاهز في {m} دقيقة', {
                    n: order.lines.length,
                    f: t(order.fulfilment === 'delivery' ? 'توصيل' : 'استلام'),
                    m: order.etaMinutes,
                  })}
            </p>
            <ul className="cart">
              {order.lines.map((l: any) => (
                <li key={l.id}>
                  <span className="cart__name">{nm(l, lang)}</span>
                  <span className="mono micro dim">× {l.quantity}</span>
                  <Money value={l.totalMinor} />
                </li>
              ))}
            </ul>
            <dl className="pat__sum">
              <div className="is-grand">
                <dt>{t('الإجمالي المدفوع')}</dt>
                <dd>
                  <Money value={order.totals.total} />
                </dd>
              </div>
            </dl>
            <div className="flow">
              {STEPS.filter((s) => s !== order.status && STEPS.indexOf(s) > STEPS.indexOf(order.status)).map((s) => (
                <button
                  key={s}
                  className="flow__step"
                  onClick={async () => {
                    if (!useRoutes) {
                      setOrder(moveOrder(order, s));
                      return;
                    }
                    const r = await demoApi.moveOrder(sector.slug, order.id, s);
                    if (!r.ok) {
                      setNote(t('الخادم رفض الانتقال: {e}', { e: r.error }));
                      return;
                    }
                    setOrder(r.data.order);
                  }}
                >
                  {STEP_AR[s]}
                </button>
              ))}
              {order.status === 'delivered' ? (
                <span className="mono micro dim">{t('الطلب خلص.')}</span>
              ) : (
                <button
                  className="flow__step flow__step--quiet"
                  onClick={async () => {
                    if (!useRoutes) {
                      setOrder(moveOrder(order, 'cancelled'));
                      return;
                    }
                    const r = await demoApi.moveOrder(sector.slug, order.id, 'cancelled');
                    if (!r.ok) {
                      setNote(t('الخادم رفض الإلغاء: {e}', { e: r.error }));
                      return;
                    }
                    setOrder(r.data.order);
                  }}
                >{t('إلغاء')}</button>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
