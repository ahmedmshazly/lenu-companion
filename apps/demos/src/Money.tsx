import { Money as LedgerMoney } from '@lenu/ledger';
import { useLang } from './i18n';

/** The ledger's Money with the unit the current language uses. */
export default function Money({ value, className }: { value: number; className?: string }) {
  const { lang } = useLang();
  return <LedgerMoney value={value} className={className} unit={lang === 'en' ? 'EGP' : 'ج.م'} />;
}
