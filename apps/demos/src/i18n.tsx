import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

/**
 * Arabic is the source language: the copy is written in Egyptian Arabic first,
 * and English is a translation keyed by the Arabic string itself. A missing key
 * falls back to the Arabic rather than to an empty space, so a gap is visible
 * in the interface and caught by scripts/lang.mjs rather than hidden.
 */
export type Lang = 'ar' | 'en';

const en: Record<string, string> = {
  /* ── shell and navigation ── */
  'لينو': 'Lenu',
  'غيّر النشاط': 'Switch sector',
  'تخطَّ إلى المحتوى': 'Skip to content',
  'نموذج مستقل من لينو · بيانات تجريبية · لا يوجد نشاط حقيقي خلف هذه الشاشة':
    'A standalone Lenu demo · sample data · no real business behind this screen',
  'المكتب': 'Workspace',
  'الأنشطة': 'Sectors',
  'الدليل': 'Guide',
  'العربية': 'Arabic',
  'English': 'English',
  'اللغة': 'Language',

  /* ── patterns ── */
  'حجز بمواعيد': 'Appointments',
  'طلبات': 'Orders',
  'كتالوج ومخزون': 'Catalogue and stock',
  'متابعة عملاء': 'Leads',

  /* ── index ── */
  'نماذج · ١٥ نشاطاً · ٤ أنماط': 'Demos · 15 sectors · 4 patterns',
  'نموذج واحد لكل نوع نشاط': 'One system for every kind of business',
  'كل نموذج يعمل ببيانات تجريبية، وكل نشاط يقرأ من نفس المحرك: الحجز يحمل سعة، والطلب يخصم مخزوناً، والعميل يتحرك في مرحلة واحدة كل مرة.':
    'Every demo runs on sample data, and every sector reads from the same engine: a booking holds capacity, an order moves stock, a lead moves one stage at a time.',
  'افتح المكتب': 'Open the workspace',

  /* ── booking ── */
  'اختر اليوم': 'Choose a day',
  'اختر الخدمة': 'Choose a service',
  'اختر الوقت': 'Choose a time',
  'اليوم': 'The day',
  'الوقت المتاح محسوب من السعة والمهلة، مش قائمة ثابتة': 'Availability is computed from capacity and lead time, not a fixed list',
  '{n} ميعاد في اليوم': '{n} times a day',
  'ميعاد واحد في اليوم': 'One slot a day',
  'ممتلئ': 'Full',
  'متاح': 'Available',
  '{n} متاح': '{n} free',
  'قريب': 'Too soon',
  '{free} من {cap}': '{free} of {cap}',
  'اليوم كله': 'Whole day',
  'الحجز': 'Booking',
  'عدد الأفراد': 'Party size',
  'أقل': 'Fewer',
  'أكثر': 'More',
  'السعة القصوى في الوقت الواحد: {n}': 'Capacity per slot: {n}',
  'قبل الضريبة': 'Subtotal',
  'ضريبة ١٤٪': 'VAT 14%',
  'الإجمالي': 'Total',
  'مقدم الحجز ٥٠٪': 'Deposit 50%',
  'الباقي عند الحضور': 'Due on arrival',
  'المقدم بيتحسب من الإجمالي بعد الضريبة، والباقي بيُحصّل في الفرع. الحساب كله بالقرش ومفيش كسور عشرية.':
    'The deposit is taken from the total after VAT; the rest is collected at the branch. Every amount is whole piastres.',
  'اللي بعد الحجز': 'What happens next',
  'الاستقبال بيأكد الحجز خلال ساعة عمل، وبيتبعت للعميل تأكيد بالوقت.':
    'Reception confirms within one working hour, and the customer gets a confirmation with the time.',
  'فاتورة مبدئية بمقدم {n}% من الإجمالي، والفاتورة الضريبية بتتصدر بعد الحضور.':
    'A proforma invoice with a {n}% deposit, and the tax invoice is issued after the visit.',
  'الإلغاء قبل ٢٤ ساعة بيرجّع المقدم، وبعدها بيتخصم.': 'Cancelling more than 24 hours ahead refunds the deposit; after that it is kept.',
  'كل زرار بينقل الحجز خطوة مسموحة واحدة بس، والقواعد نفسها اللي في المحرك.':
    'Each button moves the booking one allowed step, using the same rules as the engine.',
  'الحجز وصل لحالة نهائية.': 'This booking has reached a final state.',
  'طلب حجز': 'Requested',
  'مؤكد': 'Confirmed',
  'حضر': 'Attended',
  'ملغي': 'Cancelled',
  'ما جاش': 'No-show',
  'الوقت ده اتملى. جرّب وقت تاني.': 'That time is full. Try another one.',
  'الوقت ده قريب جداً — أقل من {n} ساعة قبل الموعد.': 'That time is too soon — less than {n} hours notice.',
  'الخدمة دي أطول من وقت إغلاق اليوم.': 'That service runs past closing time.',
  'الوقت مش متاح.': 'That time is not available.',
  'عدد الأفراد لازم يكون رقم صحيح أكبر من صفر.': 'The party size has to be a whole number above zero.',
  'اتحجز. الحجز محتاج تأكيد من الاستقبال.': 'Booked. Reception still has to confirm it.',
  'اتحجز على الخادم. الحجز محتاج تأكيد من الاستقبال.': 'Booked through the server. Reception still has to confirm it.',
  'المواعيد والحجوزات من الخادم: {url}': 'Times and bookings from the server: {url}',
  'الخادم مش متاح — الشاشة شغالة على المحرك المحلي': 'Server unreachable — this screen is running the local engine',
  '{n} أفراد': '{n} people',
  'فرد واحد': 'one person',
  'فردين': 'two people',
  '{date} · {time} · {party}': '{date} · {time} · {party}',

  /* ── ordering ── */
  'فطار': 'Breakfast',
  'غداء': 'Lunch',
  'مشروبات': 'Drinks',
  'جاهز في {n} دقيقة': 'ready in {n} min',
  'حسب الطلب': 'Made to order',
  'أقل {item}': 'Less {item}',
  'أكثر {item}': 'More {item}',
  'الطلب': 'Order',
  '{n} قطعة': '{n} items',
  'السلة فاضية. اضغط + على أي صنف، والسعر بيتحسب فوراً مع الضريبة.':
    'The cart is empty. Press + on any item and the price is computed with VAT right away.',
  'توصيل': 'Delivery',
  'استلام': 'Pickup',
  'تأكيد الطلب': 'Place the order',
  'أضف صنف الأول': 'Add an item first',
  'الدفع عند الاستلام في النموذج ده. مفيش فلوس حقيقية بتتحرك.': 'Payment on delivery in this demo. No real money moves.',
  'مسار الطلب': 'The order path',
  'الطلب بيتحرك خطوة واحدة لقدام. مفيش رجوع لورا ولا تخطي خطوة، والإلغاء متاح قبل التسليم بس.':
    'An order moves one step forward. No going back, no skipping a step, and cancelling is only possible before delivery.',
  'تم الاستلام': 'Received',
  'قيد التحضير': 'Preparing',
  'جاهز': 'Ready',
  'تم التسليم': 'Delivered',
  'إلغاء': 'Cancel',
  '{n} بنود · {f} · جاهز في {m} دقيقة': '{n} lines · {f} · ready in {m} min',
  'الإجمالي المدفوع': 'Total paid',
  'الطلب خلص.': 'This order is done.',
  'الطلب اتسجل على الخادم.': 'Order placed on the server.',
  'الخادم رفض الطلب: {e}': 'The server refused the order: {e}',
  'الخادم رفض الانتقال: {e}': 'The server refused the move: {e}',
  'الخادم رفض الإلغاء: {e}': 'The server refused the cancellation: {e}',

  /* ── catalogue ── */
  'المخزون': 'Stock',
  'غرف الجلوس': 'Living rooms',
  'السفرة': 'Dining',
  'غرف النوم': 'Bedrooms',
  'المكتب المنزلي': 'Home office',
  'ملاكي': 'Cars',
  'نقل': 'Commercial',
  'خدمات': 'Services',
  'عروض': 'Offers',
  'بقالة': 'Groceries',
  'منظفات': 'Cleaning',
  'أدوية': 'Medicine',
  'مكملات': 'Supplements',
  'مستلزمات': 'Essentials',
  'الكشف': 'Consultations',
  'إجراءات': 'Procedures',
  'تحاليل': 'Tests',
  'هرمونات': 'Hormones',
  'باقات': 'Packages',
  'لغات': 'Languages',
  'مواد': 'Subjects',
  'مهارات': 'Skills',
  'المعاينة': 'Viewings',
  'التعاقد': 'Contracts',
  'غرف': 'Rooms',
  'أجنحة': 'Suites',
  'عضويات': 'Memberships',
  'تدريب': 'Training',
  'رحلات': 'Trips',
  'قاعات': 'Halls',
  'فئات': 'Classes',
  'إضافات': 'Add-ons',
  'مطبوعات': 'Print',
  'دعاية': 'Signage',
  'الخدمات': 'Services',
  'الأصناف': 'Items',
  'المنتجات': 'Products',
  'الأقسام': 'Departments',
  'موجود': 'On hand',
  'محجوز': 'Reserved',
  'مخزون منخفض': 'Low stock',
  'احجز': 'Reserve',
  'بيع': 'Sell',
  'حرّر': 'Release',
  'الحجوزات المفتوحة': 'Open holds',
  'مفيش حجوزات مفتوحة. أي حجز بتعمله بيظهر هنا مع وقت انتهائه.':
    'No open holds. Any hold you take appears here with its expiry.',
  'لحد {t}': 'until {t}',
  'المخزون في رقم': 'Stock in numbers',
  'وحدات موجودة': 'Units on hand',
  'وحدات محجوزة': 'Units held',
  'أصناف تحت الحد': 'Items below the line',
  'قيمة المخزون': 'Stock value',
  'قيمة المخزون بسعر البيع من غير ضريبة، ومحسوبة من الموجود مش من المتاح.':
    'Stock value at sale price, before VAT, counted from what is on hand rather than what is available.',
  'قاعدة المخزون': 'How stock works',
  'المتاح = الموجود − المحجوز. الحجز بيخصم من المتاح فوراً ومش بيلمس الموجود.':
    'Available = on hand − reserved. A hold takes from available immediately and never touches on hand.',
  'الحجز بيقع لوحده بعد ٢٤ ساعة، والكمية بترجع للمتاح من غير تدخل من حد.':
    'A hold expires on its own after 24 hours and the quantity returns to available with nobody acting.',
  'البيع بيخصم من الموجود نفسه، وبيحرر حجز بنفس الكمية لو موجود.':
    'A sale takes from on hand itself and releases a hold of the same size if there is one.',
  'اتحجزت قطعة من {name}. الحجز صالح ٢٤ ساعة وبعدها بترجع الكمية للمخزون تلقائياً.':
    'One {name} is held. The hold lasts 24 hours and then the quantity returns automatically.',
  'اتحرر الحجز ورجعت الكمية للمتاح.': 'The hold is released and the quantity is available again.',
  'اتسجل بيع: الكمية نزلت من المخزون المتاح والموجود.': 'Sale recorded: the quantity left both available and on hand.',
  'اتحجزت على الخادم. الحجز صالح ٢٤ ساعة وبعدها بترجع الكمية تلقائياً.':
    'Held on the server. The hold lasts 24 hours and then the quantity returns automatically.',
  'اتحرر الحجز على الخادم ورجعت الكمية للمتاح.': 'Hold released on the server; the quantity is available again.',
  'اتسجل البيع على الخادم.': 'Sale recorded on the server.',
  'الخادم رفض الحجز: {e}': 'The server refused the hold: {e}',
  'الخادم رفض التحرير: {e}': 'The server refused the release: {e}',
  'الخادم رفض البيع: {e}': 'The server refused the sale: {e}',
  'المخزون والحجوزات من الخادم': 'Stock and holds from the server',

  /* ── pipeline ── */
  'العملاء': 'Leads',
  'كل عميل بيتحرك مرحلة واحدة كل مرة، والمرحلة اللي قعد فيها أكتر من مدتها بتتعلّم':
    'A lead moves one stage at a time, and a stage held past its allowance is flagged',
  'جديد': 'New',
  'تم التواصل': 'Contacted',
  'معاينة': 'Viewing',
  'محجوز ': 'Reserved',
  'تم الاتفاق': 'Won',
  'مغلق': 'Lost',
  '{n} يوم': '{n} days',
  '{n} يوم من {m}': '{n} of {m} days',
  'انقل إلى {stage}': 'Move to {stage}',
  'إغلاق': 'Close',
  'المرحلة: {s} · آخر تحديث {d} يوم · {h} حركة مسجلة · {st}':
    'Stage: {s} · last change {d} days ago · {h} recorded moves · {st}',
  'متأخر عن مدة المرحلة': 'past the stage allowance',
  'داخل مدة المرحلة': 'inside the stage allowance',
  'مرحلة نهائية — مفيش انتقالات مسموحة.': 'Final stage — no moves allowed.',
  'قواعد الانتقال': 'How a lead moves',
  'العميل بيتحرك مرحلة واحدة لقدام في المرة. مش ممكن يتخطى مرحلة أو يرجع لورا.':
    'A lead moves one stage forward at a time. It cannot skip a stage or go back.',
  'الإغلاق متاح من أي مرحلة، والعميل المقفول بس هو اللي يقدر يرجع للتواصل تاني.':
    'Closing is possible from any stage, and only a closed lead can re-enter contact.',
  'المدة المسموحة لكل مرحلة مكتوبة: جديد يوم، تواصل ٣، معاينة ٥، حجز ٧. اللي يعديها بيتعلّم كمتأخر.':
    'Each stage has a written allowance: new one day, contact three, viewing five, hold seven. Past that, it is flagged late.',
  'قمع المراحل': 'Stage funnel',
  'الملخص': 'Summary',
  'عملاء مفتوحين': 'Open leads',
  'متأخرين عن المرحلة': 'Late against their stage',
  'قيمة الفرص المفتوحة': 'Open opportunity value',
  'عميل قعد في مرحلة أكتر من المدة المسموحة بيتعلّم كمتأخر — قاعدة مكتوبة، مش إحساس. المرحلة النهائية مبتتأخرش.':
    'A lead held past its stage allowance is flagged late — a written rule, not a feeling. A final stage never goes late.',
  'العملاء من الخادم': 'Leads from the server',

  /* ── workspace (instrument) ── */
  'نبض اليوم': 'Today at a glance',
  'الشاشة دي بتقرأ من نفس المحركات اللي بتشغّل الأنشطة، ومش بتكتب فيها.':
    'This screen reads from the same engines the sectors run on. It writes nothing.',
  'حجوزات اليوم': "Today's bookings",
  'طلبات في الطريق': 'Orders in flight',
  'الأسبوع الجاي': 'The next week',
  'ميعاد محجوز': 'slot booked',
  'محتاج منك': 'Needs you',
  'مفيش حاجة محتاجة منك دلوقتي.': 'Nothing needs you right now.',
  '{n} عميل متأخر في مرحلة': '{n} leads late in their stage',
  '{n} صنف تحت حد المخزون': '{n} items below the stock line',
  '{n} طلب مستني تحضير': '{n} orders waiting to be prepared',
  'كل الأنشطة': 'All sectors',
  'افتح': 'Open',
  'الأنشطة الخمسة عشر': 'The fifteen sectors',

  /* ── guide (companion) ── */
  'الرفيق': 'The guide',
  'دليل مكتوب، مش مساعد آلي': 'A written guide, not an assistant',
  'افتح الدليل': 'Open the guide',
  'اقفل الدليل': 'Close the guide',
  'أربع محطات في الورشة': 'Four stops in the workshop',
  'المحطة': 'Stop',
  'في الحجز: السعة والمهلة هما اللي بيحددوا المتاح، مش قائمة ثابتة. جرّب تحجز آخر ميعاد فاضي وشوفه بيتقفل.':
    'In bookings, capacity and lead time decide what is available, not a fixed list. Book the last open slot and watch it close.',
  'في الطلبات: كل ضغطة على + بتتغير في الإجمالي فوراً، والطلب بيتحرك خطوة واحدة بس كل مرة.':
    'In orders, every + changes the total immediately, and an order moves exactly one step each time.',
  'في المخزون: الحجز بيخصم من المتاح، والبيع بيخصم من الموجود. الاتنين أرقام مختلفة وده مقصود.':
    'In stock, a hold takes from available and a sale takes from on hand. They are different numbers on purpose.',
  'في العملاء: المرحلة اللي قعد فيها العميل أكتر من مدتها بتتعلّم كمتأخر، والقاعدة مكتوبة مش محسوبة بالحس.':
    'In leads, a stage held past its allowance is flagged late, and the rule is written down rather than felt.',
  'في المكتب: كل رقم هنا جاي من نفس المحركات، ولو رقم مش مظبوط يبقى فيه قاعدة غلط في مكان واحد.':
    'In the workspace, every number comes from the same engines; if one is wrong, one rule is wrong in one place.',
  'المحطة اللي بعدها': 'Next stop',
  'الدليل بيتحرك معاك': 'The guide follows you',

  /* ── shared ── */
  'رجوع': 'Back',
  'اقفل': 'Close',
  'ملاحظة': 'Note',
  /* ── workspace, guide, sector sections ── */
  ' من {n}': ' of {n}',
  '{n} دقيقة': '{n} min',
  '{n} عميل · {s} متأخر': '{n} leads · {s} late',
  '{n} مستني تأكيد ·': '{n} awaiting confirmation ·',
  '{n} ميعاد فاضي': '{n} times free',
  'أربعة أرقام من نفس المحركات اللي بتشغّل الأنشطة. أي رقم هنا بيتغير لما قاعدة تتغير.': 'Four figures from the same engines that run the sectors. A number here moves when a rule moves.',
  'اختيار اليوم': 'Choose a day',
  'افتح الشاشة': 'Open the screen',
  'الرفيق — دليل الورشة': 'The guide — workshop handbook',
  'السلة فاضية. اضغط': 'The cart is empty. Press',
  'المرحلة: {s} · آخر تحديث {n} يوم · {h} حركة مسجلة': 'Stage: {s} · last update {n} days ago · {h} recorded moves',
  'المواعيد المتاحة': 'Open times',
  'المواعيد والحجوزات من الخادم: {base}': 'Times and bookings from the server: {base}',
  'انقل إلى {s}': 'Move to {s}',
  'حجوزات النهاردة': 'Today\'s bookings',
  'خمس محطات': 'Five stops',
  'طلبات شغالة': 'Orders in flight',
  'عدد الحجوزات المتوقعة في كل يوم عبر كل أنشطة الحجز': 'Expected bookings per day across every booking sector',
  'على أي صنف، والسعر بيتحسب فوراً مع الضريبة.': 'on any item, and the price is computed at once with VAT.',
  'عميل قعد في مرحلة أكثر من المدة المسموحة بيتعلّم كمتأخر — قاعدة مكتوبة، مش إحساس. المرحلة النهائية مبتتأخرش.': 'A lead held past the stage allowance is flagged late: a written rule, not a feeling. A final stage never goes late.',
  'فاتورة مبدئية بمقدم {p}% من الإجمالي، والفاتورة الضريبية بتتصدر بعد الحضور.': 'A proforma invoice with a {p}% deposit of the total; the tax invoice is issued after the visit.',
  'كل محطة بتفتح الشاشة اللي بتشرحها.': 'Each stop opens the screen it explains.',
  'لحد {d}': 'until {d}',
  'محتاج قرارك': 'Needs you',
  'محطات الورشة': 'Workshop stops',
  'مفيش حاجة مستنية.': 'Nothing is waiting.',
  'مقدم': 'deposit',
  'من {n} وحدة متاحة': 'of {n} units available',
  '١': '1',
  '٢': '2',
  '٣': '3',
  'تحليل': 'test',
  'حجز': 'booking',
  'رحلة': 'trip',
  'سيارة': 'car',
  'صنف': 'item',
  'طلب': 'order',
  'عضوية': 'membership',
  'قطعة': 'piece',
  'كشف': 'visit',
  'ليلة': 'night',
  'مقعد': 'seat',
  'وحدة': 'unit',
  'يوم': 'day',
  'كل محطة بتشرح قاعدة واحدة، والقاعدة دي هي اللي شغالة في المحرك. الدليل مكتوب مرة واحدة ومش بيتغير مع كل شاشة.':
    'Each stop explains one rule, and that rule is the one the engine runs. The guide is written once and does not change per screen.',
  'الحد {n} وحدات': 'Line at {n} units',
  'ج.م': 'EGP',
  'عميل': 'Lead',
  'مخزون': 'Stock',
  'أفراد {n}': '{n} people',
  '{n} نشاط محجوز بالكامل النهاردة': '{n} sectors are fully booked today',
  'طلب جديد مستني تأكيد': 'A new order is waiting for confirmation',
  '{item} تحت الحد': '{item} is below the line',
  '{name} بقاله {days} يوم في مرحلة': '{name} has held a stage for {days} days',
};

const Ctx = createContext<{
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (ar: string, vars?: Record<string, string | number>) => string;
}>({ lang: 'ar', setLang: () => {}, t: (a) => a });

export function translate(ar: string, lang: Lang, vars?: Record<string, string | number>): string {
  let s = lang === 'en' ? (en[ar] ?? ar) : ar;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      return localStorage.getItem('lenu.lang') === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem('lenu.lang', lang);
    } catch {
      /* a blocked storage must not break the page */
    }
  }, [lang]);

  const value = useMemo(
    () => ({ lang, setLang, t: (ar: string, vars?: Record<string, string | number>) => translate(ar, lang, vars) }),
    [lang]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

/** A catalogue line's own name in the current language; the Arabic stays the key. */
export const nm = (o: any, lang: Lang) => (lang === 'en' && o?.en ? o.en : (o?.ar ?? ''));

/** For the language check script: every key the interface can ask for. */
export const translations = en;
