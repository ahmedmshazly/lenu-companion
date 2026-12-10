import { formatPlain, CURRENCY_AR } from '../lib/money.mjs';

/**
 * Money is an amount and its unit, in that order. The amount is an LTR island
 * so the digits never reorder, and the unit sits to its left, which is how a
 * price reads in Arabic. Forcing the whole string LTR puts the unit on the
 * wrong side, and that is the one thing a price may not get wrong.
 */
export default function Money({
  value,
  withCurrency = true,
  className = '',
}: {
  value: number;
  withCurrency?: boolean;
  className?: string;
}) {
  return (
    <span className={`money ${className}`.trim()}>
      <span className="money__n">{formatPlain(value)}</span>
      {withCurrency && <span className="money__c">{CURRENCY_AR}</span>}
    </span>
  );
}
