import { useState } from 'react';
import { addLine, setQuantity, cartTotals, placeOrder, moveOrder } from '@lenu/presets/orders.mjs';
import { groupedServices } from '@lenu/presets/sectors.mjs';
import { Money } from '@lenu/ledger';

const STEPS = ['received', 'preparing', 'ready', 'delivered'];
const STEP_AR: Record<string, string> = {
  received: 'تم الاستلام',
  preparing: 'قيد التحضير',
  ready: 'جاهز',
  delivered: 'تم التسليم',
  cancelled: 'ملغي',
};

export default function Ordering({ sector }: { sector: any }) {
  const [cart, setCart] = useState<any[]>([]);
  const [order, setOrder] = useState<any | null>(null);
  const [fulfilment, setFulfilment] = useState<'pickup' | 'delivery'>('delivery');
  const totals = cartTotals(cart);
  const groups = groupedServices(sector);
  const pieces = cart.reduce((n, l) => n + l.quantity, 0);

  return (
    <div className="pat">
      <div className="pat__main">
        {groups.map((g) => (
          <section className="pat__block" key={g.name}>
            <h2 className="pat__h">{g.name}</h2>
            <div className="menu">
              {g.services.map((s: any) => {
                const inCart = cart.find((l) => l.id === s.id);
                return (
                  <article className={`menu__item ${inCart ? 'is-in' : ''}`} key={s.id}>
                    <div className="menu__text">
                      <h3>{s.ar}</h3>
                      <span className="mono micro dim">{s.minutes ? `جاهز في ${s.minutes} دقيقة` : 'حسب الطلب'}</span>
                    </div>
                    <Money value={s.minor} />
                    <div className="stepper">
                      <button
                        aria-label={`أقل ${s.ar}`}
                        onClick={() => setCart((c) => setQuantity(c, s.id, (inCart?.quantity ?? 0) - 1))}
                        disabled={!inCart}
                      >
                        −
                      </button>
                      <output aria-live="polite">{inCart?.quantity ?? 0}</output>
                      <button aria-label={`أكثر ${s.ar}`} onClick={() => setCart((c) => addLine(c, s, 1))}>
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
          <h2 className="pat__h">مسار الطلب</h2>
          <ol className="steps steps--inline">
            {STEPS.map((s, i) => (
              <li key={s}>
                <span className="steps__n">{i + 1}</span>
                {STEP_AR[s]}
              </li>
            ))}
          </ol>
          <p className="pat__note">الطلب بيتحرك خطوة واحدة لقدام. مفيش رجوع لورا ولا تخطي خطوة، والإلغاء متاح قبل التسليم بس.</p>
        </section>
      </div>

      <aside className="pat__side">
        <div className="pat__card">
          <div className="pat__row">
            <h2 className="pat__h">الطلب</h2>
            <span className="mono micro dim">{pieces} قطعة</span>
          </div>
          {cart.length === 0 ? (
            <p className="empty">
              السلة فاضية. اضغط <span className="mono">+</span> على أي صنف، والسعر بيتحسب فوراً مع الضريبة.
            </p>
          ) : (
            <ul className="cart">
              {cart.map((l) => (
                <li key={l.id}>
                  <span className="cart__name">{l.ar}</span>
                  <span className="mono micro dim">× {l.quantity}</span>
                  <Money value={l.unitMinor * l.quantity} />
                </li>
              ))}
            </ul>
          )}

          <div className="seg seg--row">
            <button className={`seg__btn ${fulfilment === 'delivery' ? 'is-on' : ''}`} onClick={() => setFulfilment('delivery')}>
              توصيل
            </button>
            <button className={`seg__btn ${fulfilment === 'pickup' ? 'is-on' : ''}`} onClick={() => setFulfilment('pickup')}>
              استلام
            </button>
          </div>

          <dl className="pat__sum">
            <div>
              <dt>قبل الضريبة</dt>
              <dd>
                <Money value={totals.subtotal} />
              </dd>
            </div>
            <div>
              <dt>ضريبة ١٤٪</dt>
              <dd>
                <Money value={totals.vat} />
              </dd>
            </div>
            <div className="is-grand">
              <dt>الإجمالي</dt>
              <dd>
                <Money value={totals.total} />
              </dd>
            </div>
          </dl>

          <button
            className="btn btn--solid"
            disabled={cart.length === 0}
            onClick={() => {
              const o = placeOrder({ cart, sector, fulfilment });
              setOrder(o);
              setCart([]);
            }}
          >
            {cart.length === 0 ? 'أضف صنف الأول' : 'تأكيد الطلب'}
          </button>
          <p className="pat__note">الدفع عند الاستلام في النموذج ده. مفيش فلوس حقيقية بتتحرك.</p>
        </div>

        {order && (
          <div className="pat__card pat__card--done">
            <div className="pat__row">
              <h2 className="pat__h">{order.id}</h2>
              <span className="stamp">{STEP_AR[order.status]}</span>
            </div>
            <p className="mono micro dim">
              {order.lines.length} بنود · {order.fulfilment === 'delivery' ? 'توصيل' : 'استلام'} · جاهز في {order.etaMinutes} دقيقة
            </p>
            <ul className="cart">
              {order.lines.map((l: any) => (
                <li key={l.id}>
                  <span className="cart__name">{l.ar}</span>
                  <span className="mono micro dim">× {l.quantity}</span>
                  <Money value={l.totalMinor} />
                </li>
              ))}
            </ul>
            <dl className="pat__sum">
              <div className="is-grand">
                <dt>الإجمالي المدفوع</dt>
                <dd>
                  <Money value={order.totals.total} />
                </dd>
              </div>
            </dl>
            <div className="flow">
              {STEPS.filter((s) => s !== order.status && STEPS.indexOf(s) > STEPS.indexOf(order.status)).map((s) => (
                <button key={s} className="flow__step" onClick={() => setOrder(moveOrder(order, s))}>
                  {STEP_AR[s]}
                </button>
              ))}
              {order.status === 'delivered' ? (
                <span className="mono micro dim">الطلب خلص.</span>
              ) : (
                <button className="flow__step flow__step--quiet" onClick={() => setOrder(moveOrder(order, 'cancelled'))}>
                  إلغاء
                </button>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
