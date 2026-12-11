// lib/data.ts — the site's section data (App.tsx split, step 3, DESIGN §6.1).
// The 15 sector demos, the four services and the four case notes, moved
// verbatim out of App.tsx: App.tsx now only renders them. No behaviour
// change, no wording change — every string stays byte-identical.
// Node ESM rule (step 1): lib siblings are imported with the `.ts`
// extension, so node:test can import this module directly.

// The 15 sector demos. Links only — the demos themselves are untouched.
// Order is the sector priority (DESIGN.md §4.1.4, slice 6): Sohag sectors
// first — clinics, labs, pharmacies, restaurants, hotels, wedding halls,
// travel, furniture, retail, gyms, cars, real estate, education, printing,
// car rental. `arInside`/`enInside` is the one line the row expansion
// shows: what the visitor will see inside that demo, written from the
// demo's own tabs and headings (verified against public/demos/<slug>/),
// never invented. The step counts (5 clinic, 4 education, 4 car rental)
// are the demos' own counts.
export const demos: { slug: string; ar: string; en: string; arLine: string; enLine: string; arInside: string; enInside: string }[] = [
  { slug: 'clinic-booking', ar: 'عيادة', en: 'Clinic', arLine: 'حجز مواعيد واختيار الخدمة والطبيب', enLine: 'Book appointments, pick the service and the doctor', arInside: 'حجز في 5 خطوات: الخدمة، الدكتور، المعاد، بياناتك، والتأكيد — ومعاه لوحة موظفين.', enInside: 'Booking in 5 steps: service, doctor, time, your details, confirmation — plus a staff board.' },
  { slug: 'lab-booking', ar: 'معمل تحاليل', en: 'Medical lab', arLine: 'حجز تحليل واستلام النتيجة', enLine: 'Book a test and receive the result', arInside: 'حجز تحليل، وسحب عينة من البيت، والنتيجة توصلك على واتساب.', enInside: 'Book a test, home sample collection, and the result on WhatsApp.' },
  { slug: 'pharmacy-inventory', ar: 'صيدلية', en: 'Pharmacy', arLine: 'مخزون الأدوية والنواقص', enLine: 'Medicine stock and shortages', arInside: 'كتالوج الأدوية والمستلزمات، وتذكير بإعادة صرف الدوا المزمن، وتنبيهات المخزون القليل.', enInside: 'Medicine and supplies catalogue, chronic-refill reminders, and low-stock alerts.' },
  { slug: 'restaurant-ordering', ar: 'مطعم', en: 'Restaurant', arLine: 'طلبات من المنيو', enLine: 'Orders from the menu', arInside: 'منيو وطلبات وسلة طلب، ولوحة موظفين فيها سجل الطلبات.', enInside: 'Menu, orders and a basket, plus a staff board with the order log.' },
  { slug: 'hotel-direct-booking', ar: 'فندق', en: 'Hotel', arLine: 'حجز مباشر دون وسيط', enLine: 'Direct booking with no intermediary', arInside: 'اختار غرفتك وشوف تفاصيلها، وحجوزات الشركات والمؤسسات.', enInside: 'Pick your room and see its details, plus corporate bookings.' },
  { slug: 'wedding-hall-booking', ar: 'قاعة أفراح', en: 'Wedding hall', arLine: 'حجز القاعة والمواعيد المتاحة', enLine: 'Hall booking and available dates', arInside: 'قاعات وباقات أسعار، وتقويم التوافر، وطلب استفسار عن حجز.', enInside: 'Halls and price packages, an availability calendar, and a booking enquiry.' },
  { slug: 'travel-booking', ar: 'سفر', en: 'Travel', arLine: 'حجوزات الرحلات', enLine: 'Trip bookings', arInside: 'كتالوج الرحلات، وحجز رحلة، ومتابعة أقساط الحج والعمرة.', enInside: 'Trip catalogue, trip booking, and Hajj and Umrah instalment follow-up.' },
  { slug: 'furniture-catalogue', ar: 'أثاث', en: 'Furniture', arLine: 'كتالوج وطلبات ومتابعة', enLine: 'Catalogue, orders and follow-up', arInside: 'كتالوج بالأسعار، وحاسبة ومتتبّع للتقسيط.', enInside: 'Catalogue with prices, plus an instalment calculator and tracker.' },
  { slug: 'retail-hyper-catalogue', ar: 'هايبر ماركت', en: 'Hypermarket', arLine: 'كتالوج المنتجات والعروض', enLine: 'Product catalogue and offers', arInside: 'عروض اليوم، وكل المنتجات، ومؤشرات اليوم والطلبات.', enInside: 'Today’s offers, all products, and today’s indicators and orders.' },
  { slug: 'gym-membership', ar: 'جيم', en: 'Gym', arLine: 'عضويات واشتراكات', enLine: 'Memberships and subscriptions', arInside: 'باقات العضوية، واشتراك جديد أو تجديد، وجدول الحصص الأسبوعي.', enInside: 'Membership packages, new sign-up or renewal, and the weekly class schedule.' },
  { slug: 'automotive-inventory', ar: 'سيارات', en: 'Cars', arLine: 'مخزون السيارات وحالة كل سيارة', enLine: 'Vehicle stock and the state of each car', arInside: 'بحث وتصفية في المخزون، وأيام السوق ومواعيد العمل، وطلبات التواصل.', enInside: 'Search and filter the stock, market days and hours, and contact requests.' },
  { slug: 'real-estate-lead-crm', ar: 'عقارات', en: 'Real estate', arLine: 'متابعة العملاء والوحدات المتاحة', enLine: 'Lead follow-up and available units', arInside: 'عرض العملاء، والوحدات، وقايمة المتابعة لفريق المبيعات.', enInside: 'Clients view, units, and the sales team’s follow-up list.' },
  { slug: 'education-enrolment', ar: 'أكاديمية', en: 'Academy', arLine: 'تسجيل الطلاب ومتابعة الكورسات', enLine: 'Student enrolment and course follow-up', arInside: 'اختار الكورس المناسب، وسجّل في 4 خطوات، وشوف جدول الحصص والمصروفات.', enInside: 'Pick the right course, enrol in 4 steps, and see the class schedule and fees.' },
  { slug: 'printing-advertising', ar: 'مطبعة ودعاية', en: 'Printing & advertising', arLine: 'طلبات الطباعة والدعاية', enLine: 'Print and advertising orders', arInside: 'منتجات وأسعار، واحسب سعرك في ثوانٍ، واطلب عرض سعر.', enInside: 'Products and prices, price it in seconds, and request a quote.' },
  { slug: 'car-rental-booking', ar: 'تأجير سيارات', en: 'Car rental', arLine: 'حجز سيارة بالتاريخ', enLine: 'Book a car by date', arInside: 'الأسطول والأسعار اليومية، وحجز سيارة في 4 خطوات.', enInside: 'Fleet and daily prices, and a car booking in 4 steps.' },
];

// Slice 7 — services as sector thinking (DESIGN.md §7 slice 7, §4.1.5,
// §5.3; RESEARCH_DESIGN synthesis principles 2 and 7;
// RESEARCH_CONTENT_COMMERCIAL §§1–2). The 4-equal-card grid is deleted
// as a pattern: one dominant service (Operations, 7/12) + a supporting
// cluster of three, in the editorial composition (asymmetric grid,
// hairline rules, breathing zones). Each service is named for the JOB it
// does for a Sohag business (عامية, Arabic first, English as a genuine
// version), with a sector example and "what you get" — and every service
// links somewhere real: a matching demo and the case note that proves it.
// No service is a dead end; the dominant service also links to the demo
// gallery (#demos). The copy names real sector situations (clinic diary,
// shop stock in a paper register, lab results by phone, hotel direct
// booking) without inventing any client, result or number — so there are
// no digits anywhere in this data: nothing here is counted, measured or
// priced. `demo` is a slug in the `demos` array above; `caseNote` is the
// anchor id of the matching case note in the #work section.
export type Service = {
  id: 'operations' | 'presence' | 'data' | 'automation';
  demo: string;
  caseNote: string;
  ar: { name: string; job: string; get: string; example: string };
  en: { name: string; job: string; get: string; example: string };
};

export const services: Service[] = [
  {
    id: 'operations',
    demo: 'clinic-booking',
    caseNote: 'work-nasersalem',
    ar: {
      name: 'نظام يظبّط شغلك اليومي',
      job: 'نظام يظبّط المخزون والحسابات بدل الدفاتر',
      get: 'الطلبات والمواعيد والمخزون والحسابات في مكان واحد — بالعربي، ومن موبايلك.',
      example: 'عيادة أجندتها على ورق، ومحل مخزونه في دفتر — الاتنين بيشتغلوا من نظام واحد بدل الورق.',
    },
    en: {
      name: 'A system that runs your daily work',
      job: 'A system that sorts out stock and accounts instead of paper registers',
      get: 'Requests, appointments, stock and accounts in one place — in Arabic, from your phone.',
      example: 'A clinic whose diary is on paper, and a shop whose stock lives in a register — both run from one system instead of paper.',
    },
  },
  {
    id: 'presence',
    demo: 'hotel-direct-booking',
    caseNote: 'work-hcjohn',
    ar: {
      name: 'صفحة تعرّف الناس بيك',
      job: 'صفحة تعرّف الناس بيك وتجيب لك عملاء',
      get: 'صفحة سريعة بالعربي: اللي بتقدمه، وأسعارك، وطريقة الوصول ليك — وزرار واتساب يوصّل العميل ليك على طول.',
      example: 'فندق بيحجز من موقعه على طول، من غير وسيط ياخد عمولة.',
    },
    en: {
      name: 'A page that introduces you to people',
      job: 'A page that introduces people to you and brings you customers',
      get: 'A fast page in Arabic: what you offer, your prices, and how to reach you — with a WhatsApp button that brings the customer straight to you.',
      example: 'A hotel that takes bookings straight from its own site, with no intermediary taking a cut.',
    },
  },
  {
    id: 'data',
    demo: 'retail-hyper-catalogue',
    caseNote: 'work-niadelta',
    ar: {
      name: 'أرقامك تقولك شغلك ماشي إزاي',
      job: 'تعرف شغلك ماشي إزاي من أرقامك، مش من إحساسك',
      get: 'تقارير بسيطة من شغلك اليومي: إيه اللي بيتباع، وإيه اللي واقف، ومين العملاء اللي رجعوا.',
      example: 'هايبر ماركت بيشوف مؤشرات اليوم والطلبات في لوحة واحدة، بدل ما يجمعها من كذا دفتر.',
    },
    en: {
      name: 'Your numbers tell you how the business is doing',
      job: 'Know how your business is doing from your numbers, not from a feeling',
      get: 'Simple reports from your daily work: what sells, what sits still, and which customers came back.',
      example: 'A hypermarket that sees today’s indicators and orders on one board, instead of gathering them from several registers.',
    },
  },
  {
    id: 'automation',
    demo: 'lab-booking',
    caseNote: 'work-dealeriq',
    ar: {
      name: 'الشغل المتكرر يتعمل لوحده',
      job: 'الشغل المتكرر يتعمل لوحده، وإنت تركز في عملائك',
      get: 'رسايل وتذكيرات ومتابعات بتتبعت لوحدها — من غير ما حد من عندك يقعد يفتكرها.',
      example: 'معمل نتيجة التحليل بتوصل للمريض على واتساب لوحدها، من غير مكالمة تليفون.',
    },
    en: {
      name: 'The repetitive work does itself',
      job: 'The repetitive work does itself, and you focus on your customers',
      get: 'Messages, reminders and follow-ups that go out on their own — without anyone on your side having to remember them.',
      example: 'A lab whose test result reaches the patient on WhatsApp on its own, with no phone call.',
    },
  },
];

// Slice 10 — proof of work, case notes in the Accumentum format
// (DESIGN.md §7 slice 10, §4.1.6, §5.3; RESEARCH_DESIGN principle 2.1;
// RESEARCH_CONTENT_COMMERCIAL §7; FEATURE_PLAN.md §F3; identity audit).
// Each note: condition → constraint → work owned (verbs) → what changed
// (observable only — every note states in its own words that no measured
// figures are published, because none exists with a baseline and
// permission; the four phrasings differ deliberately, so the honesty does
// not read as a template) →
// boundary, plus one artefact (a code-drawn SVG, see CaseArtefact) and a
// caption naming the decision. The 2×2 card grid is deleted as a pattern:
// the notes are a typographic list, and expanding a row reveals the
// artefact and the full note.
//
// EVIDENCE — only verified real work, nothing invented:
// - NaserSalem Motors, 2022: Django + PostgreSQL sales/inventory system
//   that replaced paper tracking and ran in daily use (identity audit,
//   ahmdmshazly.me/about + /cv). No public link — stated, not hidden.
// - Living Archive / hcjohn.com: scholarly portfolio + CMS with a 14-type
//   block editor; the client publishes without touching code; live since
//   July 2026 (verified live 15 July 2026, fetched 2026-12-09).
// - NiaDelta, 2023–2024: 2023 ETL consolidating 25 products from 17 teams'
//   separate sheets, with cross-source disagreement checks; 2024 Looker
//   Studio operations dashboard and trend reports that the M&E reporting
//   ran on (ahmdmshazly.me/about + /cv).
// - DealerIQ: dealership platform — one ledger for orders and inventory,
//   demand forecasts, anomaly alerts, lead scoring; FastAPI + Next.js +
//   Postgres; all demo data synthetic (identity audit, public repo).
//   Labelled "live demo · synthetic data" ON the note, never presented
//   as a client — its condition is framed as the situation the demo
//   models, not a real business's story.
//
// `id` is the stable anchor slice 7 added (services link to these ids —
// 'work-nasersalem', 'work-hcjohn', 'work-niadelta', 'work-dealeriq');
// slice 10 keeps the ids and moves them onto this data. `href` is '' where
// no public link exists. No testimonials, no client logos, no quotes, no
// invented results. The only digits anywhere in this data are the
// checkable dates (2022, 2023–2024, July 2026) and the verified counts
// (25 products, 17 teams, 14 block types).
export type CaseNote = {
  id: string;
  href: string;
  artefact: 'nasersalem' | 'hcjohn' | 'niadelta' | 'dealeriq';
  isDemo: boolean;
  ar: { name: string; kind: string; summary: string; condition: string; constraint: string; work: string; changed: string; boundary: string; caption: string };
  en: { name: string; kind: string; summary: string; condition: string; constraint: string; work: string; changed: string; boundary: string; caption: string };
};

export const caseNotes: CaseNote[] = [
  {
    id: 'work-nasersalem',
    href: '',
    artefact: 'nasersalem',
    isDemo: false,
    ar: {
      name: 'ناصر سالم موتورز · 2022',
      kind: 'نشاط سيارات — مبيعات ومخزون',
      summary: 'نظام مبيعات ومخزون شغال كل يوم بدل الدفاتر الورق.',
      condition: 'المبيعات والمخزون كانوا في دفاتر ورق.',
      constraint: 'مفيش نظام قائم — البداية من الورق.',
      work: 'بنينا نظام مبيعات ومخزون (Django + PostgreSQL)، ونقلنا شغل الدفاتر عليه، وبقى شغال في الاستخدام اليومي.',
      changed: 'الدفاتر الورق اتبدلت بنظام واحد: البيع والمخزون في مكان واحد — والنظام لسه شغال كل يوم من 2022. ومفيش رقم مقاس منشور يقول وفّر وقت قد إيه.',
      boundary: 'مفيش رابط عام — النظام شغال داخلي عند العميل.',
      caption: 'البيع والمخزون في نظام واحد — فالبيع بيتسجل والمخزون بيتخصم في نفس المكان.',
    },
    en: {
      name: 'NaserSalem Motors · 2022',
      kind: 'Car business — sales and stock',
      summary: 'A sales and inventory system in daily use instead of paper registers.',
      condition: 'Sales and stock lived in paper registers.',
      constraint: 'No system in place — the starting point was paper.',
      work: 'We built a sales and inventory system (Django + PostgreSQL), moved the register work onto it, and it runs in daily use.',
      changed: 'The paper registers were replaced by one system: sales and stock in one place — and the system is still in daily use since 2022. No published measured figure says how much time it saved.',
      boundary: 'No public link — the system runs internally at the client.',
      caption: 'Sales and stock in one system — a sale is recorded and the stock is deducted in the same place.',
    },
  },
  {
    id: 'work-hcjohn',
    href: 'https://hcjohn.com',
    artefact: 'hcjohn',
    isDemo: false,
    ar: {
      name: 'الأرشيف الحي · hcjohn.com',
      kind: 'موقع شخصي وأداة نشر — باحث',
      summary: 'موقع ومحرر محتوى من 14 نوع بلوك؛ صاحبه بينشر من غير ما يلمس كود. شغال من يوليو 2026.',
      condition: 'محفظة علمية لباحث، لازم تتحدث كل ما ينشر شغل جديد.',
      constraint: 'صاحب الموقع مش مبرمج — لازم ينشر ويعدّل بنفسه، من غير ما يلمس الكود.',
      work: 'بنينا الموقع وأداة النشر بمحرر من 14 نوع بلوك — يكتب وينشر ويعدّل من نفس المكان.',
      changed: 'صاحب الموقع بينشر بنفسه من يوليو 2026 — من غير ما يلمس كود. ومفيش أرقام مقاسة منشورة عن استخدامه.',
      boundary: 'الموقع والمحتوى ملك صاحبه — لينو بنت النظام، والقرارات التحريرية بتاعته.',
      caption: 'النشر ببلوكات جاهزة بدل الكود — فصاحب الموقع ينشر بنفسه، من غير ما يستنى حد.',
    },
    en: {
      name: 'Living Archive · hcjohn.com',
      kind: 'Personal site and publishing tool — a scholar',
      summary: 'A site and content editor with 14 block types; its owner publishes without touching code. Live since July 2026.',
      condition: 'A scholar’s portfolio that has to be updated whenever he publishes new work.',
      constraint: 'The site’s owner is not a developer — he has to publish and edit on his own, without touching code.',
      work: 'We built the site and its publishing tool with an editor of 14 block types — he writes, publishes and edits from the same place.',
      changed: 'The site’s owner has published on his own since July 2026 — without touching code. No measured figures about its use are published.',
      boundary: 'The site and its content belong to its owner — Lenu built the system; the editorial decisions are his.',
      caption: 'Publishing with ready-made blocks instead of code — so the site’s owner publishes on his own, without waiting on anyone.',
    },
  },
  {
    id: 'work-niadelta',
    href: '',
    artefact: 'niadelta',
    isDemo: false,
    ar: {
      name: 'نياديلتا · 2023–2024',
      kind: 'منظمة — بيانات وتقارير متابعة وتقييم',
      summary: 'خط بيانات وحّد 25 منتج من 17 فريق، ولوحة متابعة اشتغلت عليها تقارير المتابعة والتقييم.',
      condition: 'بيانات 25 منتج متفرقة في شيتات منفصلة عند 17 فريق — والأرقام بتتعارض بين المصادر.',
      constraint: 'مفيش مجموعة بيانات واحدة — كل فريق عنده نسخته، ومفيش طريقة تعرف الرقم الصح فين.',
      work: 'بنينا خط بيانات وحّد البيانات في مجموعة واحدة، بفحوصات تكشف تعارض الأرقام بين المصادر؛ وبعدين بنينا لوحة عمليات وتقارير اتجاهات اعتمدت عليها تقارير المتابعة والتقييم.',
      changed: 'التقارير بقت تتبني على مجموعة بيانات واحدة بدل 17 شيت — ولما رقمين يتعارضوا، مكان التعارض بيبان. والنتايج نفسها مش منشورة بأرقام مقاسة.',
      boundary: 'البيانات والأرقام بتاعة المنظمة — مش معروضة هنا؛ اللي مكتوب هو طبيعة الشغل، مش نتائجه.',
      caption: 'مجموعة بيانات واحدة بفحص تعارض، بدل 17 شيت منفصل — فلما رقمين يتعارضوا، يبان مكان التعارض بالظبط.',
    },
    en: {
      name: 'NiaDelta · 2023–2024',
      kind: 'An organisation — data and monitoring & evaluation reporting',
      summary: 'A data pipeline that consolidated 25 products from 17 teams, and a dashboard the monitoring & evaluation reporting ran on.',
      condition: 'Data for 25 products scattered across separate sheets held by 17 teams — and the numbers disagreed between sources.',
      constraint: 'No single dataset — each team had its own sheets, and no way to tell which number was right.',
      work: 'We built a data pipeline that consolidated the data into one dataset, with checks that catch where numbers disagree between sources; then an operations dashboard and trend reports that the monitoring & evaluation reporting ran on.',
      changed: 'Reports came to be built on one dataset instead of 17 sheets — and when two numbers disagree, the disagreement shows up. The results themselves are not published as measured figures.',
      boundary: 'The data and figures belong to the organisation — they are not shown here; what is written is the nature of the work, not its results.',
      caption: 'One dataset with disagreement checks, instead of 17 separate sheets — so when two numbers disagree, exactly where they disagree shows up.',
    },
  },
  {
    id: 'work-dealeriq',
    href: 'https://github.com/ahmedmshazly/dealeriq-platform',
    artefact: 'dealeriq',
    isDemo: true,
    ar: {
      name: 'DealerIQ',
      kind: 'منصة معارض سيارات — ديمو ببيانات تجريبية',
      summary: 'دفتر واحد للطلبات والمخزون، مع تنبؤ بالطلب وتنبيهات عند الخلل. ديمو شغّال ببيانات تجريبية — مش معرض حقيقي.',
      condition: 'الموقف اللي الديمو بيمثّله: طلبات ومخزون في أماكن مختلفة، والطلب الجاي تخمين.',
      constraint: 'مفيش عميل حقيقي ولا بيانات حقيقية — كل البيانات تجريبية، والديمو معمول عشان يوري الشكل مش النتيجة.',
      work: 'بنينا منصة معارض: دفتر واحد للطلبات والمخزون، مع تنبؤ بالطلب، وتنبيهات عند الخلل، وتقييم للعملاء المحتملين.',
      changed: 'مفيش شغل حقيقي اتغير — الديمو يوري إيه اللي ممكن يتبني لمعرض سيارات، ببيانات تجريبية. والديمو مالوش أرقام مقاسة أصلًا.',
      boundary: 'ديمو ببيانات تجريبية — مش معرض حقيقي، ولا أرقامه أرقام حقيقية. الكود مفتوح على GitHub.',
      caption: 'الدفتر الأول، والتنبؤ بعده — التنبؤ على سجلات متفرقة يبقى تخمين على تخمين.',
    },
    en: {
      name: 'DealerIQ',
      kind: 'Dealership platform — a demo with synthetic data',
      summary: 'One ledger for orders and inventory, with demand forecasts and anomaly alerts. A live demo with synthetic data — not a real dealership.',
      condition: 'The situation the demo models: orders and stock in different places, and next month’s demand a guess.',
      constraint: 'No real client and no real data — all the data is synthetic, and the demo exists to show the shape, not a result.',
      work: 'We built a dealership platform: one ledger for orders and inventory, with demand forecasts, anomaly alerts, and lead scoring.',
      changed: 'No real business changed — the demo shows what could be built for a dealership, with synthetic data. And a demo has no measured figures at all.',
      boundary: 'A demo with synthetic data — not a real dealership, and its numbers are not real numbers. The code is open on GitHub.',
      caption: 'The ledger first, the forecast after — a forecast on scattered records is a guess on a guess.',
    },
  },
];
