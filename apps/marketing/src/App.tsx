import CompanionGuide from './CompanionGuide';
import Mascot, { type MascotState } from './components/Mascot';
import AntennaMark from './components/illustrations/AntennaMark';
import AutomationIllustration from './components/illustrations/Automation';
import CaseDealeriqIllustration from './components/illustrations/CaseDealeriq';
import CaseHcjohnIllustration from './components/illustrations/CaseHcjohn';
import CaseNaserSalemIllustration from './components/illustrations/CaseNaserSalem';
import CaseNiaDeltaIllustration from './components/illustrations/CaseNiaDelta';
import DataIllustration from './components/illustrations/Data';
import OperationsIllustration from './components/illustrations/Operations';
import PresenceIllustration from './components/illustrations/Presence';
import { useLanguage } from './useLanguage';
import { useReducedMotion, setMotionPreference } from './lib/useReducedMotion';
import { useReveal } from './lib/useReveal';
import { normalizeEgyptianPhone } from './lib/phone';
import { validateEnquiry, enquiryFieldError, type EnquiryErrors } from './lib/enquiry-validation';
import { copy, type Copy } from './lib/copy';
import ProcessHandoverIllustration from './components/illustrations/ProcessHandover';
import { ApiError, TIMEOUTS, createInFlightGuard, fetchJson } from './lib/api';
import { flushSync } from 'react-dom';
import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type FormEvent, type KeyboardEvent, type MouseEvent } from 'react';

const portal = import.meta.env.VITE_PORTAL_URL || 'https://app.lenu.me';
const apiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const whatsapp = 'https://wa.me/201154684553';
const whatsappNumber = '+20 115 468 4553';
const email = 'ahmed@lenu.me';
const emailHref = 'mailto:ahmed@lenu.me';

// Sectors, shared with the API (apps/api/domain.mjs `sectors`).
const sectors = ['clinic', 'lab', 'furniture', 'education', 'real-estate', 'automotive', 'hotel', 'retail', 'gym', 'travel', 'pharmacy', 'restaurant', 'wedding', 'car-rental', 'printing', 'other'] as const;
type Sector = (typeof sectors)[number];

const sectorLabel: Record<'ar' | 'en', Record<Sector, string>> = {
  ar: { clinic: 'عيادة', lab: 'معمل تحاليل', furniture: 'أثاث', education: 'أكاديمية أو مركز تعليمي', 'real-estate': 'عقارات', automotive: 'سيارات', hotel: 'فندق', retail: 'تجارة وتجزئة', gym: 'جيم أو نادٍ رياضي', travel: 'سفر وسياحة', pharmacy: 'صيدلية', restaurant: 'مطعم أو مقهى', wedding: 'قاعة أفراح', 'car-rental': 'تأجير سيارات', printing: 'مطبعة ودعاية', other: 'نشاط آخر' },
  en: { clinic: 'Clinic', lab: 'Medical lab', furniture: 'Furniture', education: 'Academy or learning centre', 'real-estate': 'Real estate', automotive: 'Cars', hotel: 'Hotel', retail: 'Retail', gym: 'Gym or sports club', travel: 'Travel', pharmacy: 'Pharmacy', restaurant: 'Restaurant or café', wedding: 'Wedding hall', 'car-rental': 'Car rental', printing: 'Printing & advertising', other: 'Something else' },
};

// Slice 9 — enquiry validation + the API contract (DESIGN.md §5.6, §7
// slice 9; RESEARCH_CONTENT_COMMERCIAL §§2.3, 3.2). The rebuilt form asks
// four things only. Validation is per field, on blur, in plain Egyptian
// عامية that says what happened and how to fix it — never blaming the
// visitor. Input is never wiped on error: the form is only reset after a
// successful submit.
//
// API contract (apps/api/index.mjs `publicLeadSchema`, strict — read
// before changing this form): `business` (min 2) and `message` (min 10)
// are REQUIRED by the API, and `sector` must be one of the 16 API sectors.
// The API is NOT modified in this slice; the marketing app satisfies the
// contract instead (see submitEnquiry): the business descriptor becomes
// the chosen sector's Arabic label (or "غير محدد"), an empty message
// becomes a system note, and budget is omitted (optional in the API).
// The phone rule is the design's: an Egyptian mobile, 11 digits starting
// 01 — the API's own regex is looser, so the stricter client rule is what
// the visitor sees, and the normalised 01… form is what is sent (and what
// the lookup matches against, so +20/01 spellings of one number agree).

// Phase Q R2 — the sector dropdown covers ALL 15 demo sectors, not the
// design's seven (DESIGN.md §5.6 listed seven; REVIEW.md Pass 2,
// finding 9: a furniture shop, a pharmacy, a gym, a wedding hall or a
// car-rental office had to pick "something else"). The dropdown is the
// shared API sector list itself (`sectors` above): the 15 demo sectors
// plus `other` as the escape hatch — so a sector can never exist in the
// demos and be missing from the form. An unpicked sector is sent as
// `other` — the API's unspecified bucket — never as a fabricated sector.
const enquirySectors = sectors;

// Enquiry validation lives in ./lib/enquiry-validation — exported and
// behaviourally tested (the module-private copy had zero coverage).

// The 15 sector demos. Links only — the demos themselves are untouched.
// Order is the sector priority (DESIGN.md §4.1.4, slice 6): Sohag sectors
// first — clinics, labs, pharmacies, restaurants, hotels, wedding halls,
// travel, furniture, retail, gyms, cars, real estate, education, printing,
// car rental. `arInside`/`enInside` is the one line the row expansion
// shows: what the visitor will see inside that demo, written from the
// demo's own tabs and headings (verified against public/demos/<slug>/),
// never invented. The step counts (5 clinic, 4 education, 4 car rental)
// are the demos' own counts.
const demos: { slug: string; ar: string; en: string; arLine: string; enLine: string; arInside: string; enInside: string }[] = [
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

// Prefilled WhatsApp draft per demo (RESEARCH_CONTENT_COMMERCIAL §7 rule 2:
// WhatsApp is the front door — every demo). The visitor sends it themself;
// it names the demo they saw and nothing else.
function demoWhatsApp(d: (typeof demos)[number], lang: 'ar' | 'en'): string {
  const enName = d.en.charAt(0).toLowerCase() + d.en.slice(1);
  const text = lang === 'ar'
    ? `سلام، شفت ديمو ${d.ar} وعايز واحد زيه لنشاطي.`
    : `Hi, I saw the ${enName} demo and I want one like it for my business.`;
  return whatsapp + '?text=' + encodeURIComponent(text);
}

// Slice 11 — pricing, made legible (DESIGN.md §7 slice 11, §5.5;
// RESEARCH_CONTENT_COMMERCIAL §4). The engagement CTA is a conversation,
// not a checkout: a prefilled WhatsApp draft naming the engagement the
// visitor is asking about. The visitor sends it themself; nothing is
// booked or bought from the page.
function engagementWhatsApp(e: {name: string}, lang: 'ar' | 'en'): string {
  const text = lang === 'ar'
    ? `سلام، عايز أتكلم عن باقة ${e.name}.`
    : `Hi, I would like to talk about ${e.name}.`;
  return whatsapp + '?text=' + encodeURIComponent(text);
}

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
type Service = {
  id: 'operations' | 'presence' | 'data' | 'automation';
  demo: string;
  caseNote: string;
  ar: { name: string; job: string; get: string; example: string };
  en: { name: string; job: string; get: string; example: string };
};

const services: Service[] = [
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

// The illustration for a service, drawn from its job (DESIGN.md §2.5).
// One original SVG per service, in components/illustrations/.
function ServiceArt({ id }: { id: Service['id'] }) {
  if (id === 'operations') return <OperationsIllustration />;
  if (id === 'presence') return <PresenceIllustration />;
  if (id === 'data') return <DataIllustration />;
  return <AutomationIllustration />;
}

// The artefact for a case note, drawn from the work itself (DESIGN.md
// §2.5; slice 10). One original SVG per note, in components/illustrations/:
// a drawn representation of what was built, never a screenshot —
// NaserSalem and NiaDelta have no public artefact to screenshot, and the
// two that do (hcjohn.com, the DealerIQ repo) are linked from the note.
function CaseArtefact({ kind }: { kind: CaseNote['artefact'] }) {
  if (kind === 'nasersalem') return <CaseNaserSalemIllustration />;
  if (kind === 'hcjohn') return <CaseHcjohnIllustration />;
  if (kind === 'niadelta') return <CaseNiaDeltaIllustration />;
  return <CaseDealeriqIllustration />;
}

type Post = { id: string; slug: string; title: string; body: string; lang: string; publishedAt: string | null };
type Comment = { id: string; authorName: string; authorBusiness: string; body: string; createdAt: string };

// Slice 13 — 5-item nav (DESIGN.md §4.2): demos, services, work, pricing,
// FAQ, in page order. Process, Notes and Founder are reached by scrolling
// and by in-page links from the sections that reference them — they are no
// longer nav items.
const sectionIds = ['demos', 'services', 'work', 'pricing', 'faq'];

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
type CaseNote = {
  id: string;
  href: string;
  artefact: 'nasersalem' | 'hcjohn' | 'niadelta' | 'dealeriq';
  isDemo: boolean;
  ar: { name: string; kind: string; summary: string; condition: string; constraint: string; work: string; changed: string; boundary: string; caption: string };
  en: { name: string; kind: string; summary: string; condition: string; constraint: string; work: string; changed: string; boundary: string; caption: string };
};

const caseNotes: CaseNote[] = [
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

function statusText(c: Copy, status: string) {
  if (status === 'new') return c.statusNew;
  if (status === 'qualified') return c.statusQualified;
  if (status === 'proposal') return c.statusProposal;
  if (status === 'won') return c.statusWon;
  if (status === 'lost') return c.statusLost;
  return status;
}

export default function App() {
  // Language is resolved before first paint by the inline script in
  // index.html; useLanguage reads that value and applies switches in place.
  const [lang, setLang] = useLanguage();
  const c = copy[lang];
  // Slice 7 — the dominant service (Operations, first in the array) and
  // the supporting cluster of three. The order is the composition: the
  // array order is the page order.
  const dominantService = services[0];
  const clusterServices = services.slice(1);
  const [legal, setLegal] = useState(location.hash === '#privacy' ? 'privacy' : location.hash === '#terms' ? 'terms' : '');
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [postsFailed, setPostsFailed] = useState(false);
  // Phase Q R1 — the note-detail open has its own loading + failure
  // state, separate from the list's postsFailed: a detail-fetch failure
  // must never mis-render the notes list as unavailable.
  const [postDetailLoading, setPostDetailLoading] = useState(false);
  const [postDetailFailed, setPostDetailFailed] = useState(false);
  const [openPost, setOpenPost] = useState<{ post: Post; comments: Comment[] } | null>(null);
  // Slice 12 — focus-managed view switches (DESIGN.md §4.2, §4.4, §7 slice
  // 12; RESEARCH_MOTION_ENGINEERING §1.8/§3). The detail/legal headings
  // are the focus targets (tabIndex -1); document.title follows the view
  // and is restored to the page title on the way back; closing a post
  // restores focus to the list row it came from. `vtSlug` gives the note
  // title its shared view-transition-name in the list row and in the
  // detail, so the title travels between the two views.
  const postHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const legalHeadingRef = useRef<HTMLHeadingElement | null>(null);
  // PLAN.md §5 Phase Q leftover — success-screen focus management: the
  // enquiry success panel is the focus target when a submit lands (the
  // form unmounts, so focus would otherwise be lost to <body>).
  const enquirySuccessRef = useRef<HTMLDivElement | null>(null);
  const defaultTitleRef = useRef(typeof document !== 'undefined' ? document.title : 'Lenu');
  const [vtSlug, setVtSlug] = useState<string | null>(null);
  const restorePostRef = useRef<string | null>(null);
  // Slice 14 — the legal close remembers which page was open, so focus
  // returns to the footer link that opened it (DESIGN.md §4.2; the slice-12
  // follow-up: posts restored focus, legal pages did not).
  const restoreLegalRef = useRef<string | null>(null);
  const [commentSent, setCommentSent] = useState(false);
  // Phase Q R1 — comment submit: a sending guard (the in-flight guard
  // in lib/api, so a second click cannot fire a second POST) and a
  // failure state with retry — the form stays mounted and the input is
  // preserved, so a failed comment is never silent. PLAN.md §5 follow-up
  // (comment 429 slice): the error is a string like the enquiry's, so a
  // 429 (rate limit) and a 400 (validation) get their own states instead
  // of collapsing into the generic "connection weak" failure.
  const [commentSending, setCommentSending] = useState(false);
  const [commentError, setCommentError] = useState('');
  const commentGuardRef = useRef(createInFlightGuard());
  const [enquiry, setEnquiry] = useState<{ sending: boolean; reference: string; error: string; noApi: boolean; name: string }>({ sending: false, reference: '', error: '', noApi: false, name: '' });
  const [lookup, setLookup] = useState<{ checking: boolean; result: string; error: string }>({ checking: false, result: '', error: '' });

  // Slice 9 — enquiry mascot (DESIGN.md §2.3, §7 slice 9): the parent
  // owns the state; Mascot only renders it. `delight` on submit/lookup
  // success, `oops` on any enquiry or lookup error, `focus` (pupils aimed
  // at the focused field's inline-start third) while a field has focus,
  // `follow` otherwise. The mascot sits in the flow next to the heading —
  // it never overlaps the form, never hides an error, and never carries
  // information the text does not also carry.
  const [enquiryErrors, setEnquiryErrors] = useState<EnquiryErrors>({});
  const [enquiryFocus, setEnquiryFocus] = useState<{ x: number; y: number } | null>(null);
  const enquiryHasError = Boolean(enquiry.error || enquiry.noApi || lookup.error || enquiryErrors.name || enquiryErrors.phone);
  const enquiryMascotState: MascotState = enquiry.reference || lookup.result ? 'delight' : enquiryHasError ? 'oops' : enquiryFocus ? 'focus' : 'follow';

  function handleEnquiryFocus(e: FocusEvent<HTMLElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const rtl = document.documentElement.dir !== 'ltr';
    // The focused element's inline-start third (DESIGN.md §2.3 `focus`):
    // the right third in RTL, the left third in LTR.
    setEnquiryFocus({ x: rtl ? r.right - r.width / 6 : r.left + r.width / 6, y: r.top + r.height / 2 });
  }
  function handleEnquiryBlur() { setEnquiryFocus(null); }
  function blurEnquiryField(field: 'name' | 'phone', value: string) {
    handleEnquiryBlur();
    const err = enquiryFieldError(field, value);
    setEnquiryErrors((cur) => {
      const next: EnquiryErrors = { ...cur };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
  }
  function clearEnquiryFieldError(field: 'name' | 'phone') {
    setEnquiryErrors((cur) => {
      if (!cur[field]) return cur;
      const next: EnquiryErrors = { ...cur };
      delete next[field];
      return next;
    });
  }

  // Slice 6 — Demo index (DESIGN.md §4.1.4, §7 slice 6; RESEARCH_DESIGN
  // principle 2.2: the work is the menu). One row open at a time; the open
  // row expands in place. FLIP, transform-only, via WAAPI (§3.2): the click
  // handler cancels any running row-shift animation first — a cancelled
  // animation snaps the row back to its natural position, so the "first"
  // measurement below is always the true layout, never a mid-flight
  // transform — then measures every row's top and toggles; a layout effect
  // measures the new tops and plays the shift. Interruptible by
  // construction: a new click cancels, re-measures, and re-plays. Under
  // reduced motion there is no FLIP at all — the row opens instantly.
  const [openDemo, setOpenDemo] = useState<string | null>(null);
  const demoListRef = useRef<HTMLDivElement | null>(null);

  // Slice 10 — case notes: one open row at a time, like the demo index,
  // but with no FLIP (four rows, short list — the row opens in place and
  // the detail fades up 200ms; under reduced motion it opens instantly).
  const [openCase, setOpenCase] = useState<string | null>(null);
  function toggleCase(id: string) {
    setOpenCase((cur) => (cur === id ? null : id));
  }
  const demoFlipFirstRef = useRef(new Map<string, number>());
  const demoFlipAnimsRef = useRef<Animation[]>([]);
  const reducedMotion = useReducedMotion();
  // Phase Q R3 — the one site-wide scroll-reveal system (DESIGN §3.2):
  // sections carry data-reveal; the hook observes them once via
  // IntersectionObserver and never hides content under reduced motion.
  useReveal();

  // Slice 14 — mobile menu (DESIGN.md §4.2, §7 slice 14). The desktop nav
  // is display:none below 880px, so the menu is the only way to reach the
  // 5 nav items on a phone: button + panel, focus-trapped while open,
  // Escape closes and returns focus to the button, aria-expanded /
  // aria-controls, closes on navigation (and moves focus to the section
  // heading, because the clicked link unmounts with the panel). The panel
  // lists the same 5 items + Notes + Founder + the workspace link; the
  // language switch stays in the bar at all widths (the workspace link
  // hides from the bar below 880px and lives in the menu instead). The
  // menu is conditionally rendered — when closed it is not in the DOM at
  // all, so nothing about it can trap focus or be announced.
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const menuPanelRef = useRef<HTMLDivElement | null>(null);

  function closeMenu() {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  }
  function onMenuKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = [...(menuPanelRef.current?.querySelectorAll<HTMLAnchorElement>('a') ?? [])];
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
  function handleMenuLink(e: MouseEvent<HTMLAnchorElement>, href: string) {
    if (!href.startsWith('#')) {
      // The workspace link navigates away; just close the menu.
      setMenuOpen(false);
      return;
    }
    e.preventDefault();
    setMenuOpen(false);
    const id = href.slice(1);
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    const heading = document.getElementById(id + '-title');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
    try {
      history.replaceState(null, '', '#' + id);
    } catch {
      // The URL update is best-effort; the navigation already happened.
    }
  }

  // Slice 14 — reduced-motion class mirror (DESIGN.md §3.5): the CSS
  // kill-switch is a prefers-reduced-motion media query and cannot see
  // the manual footer-toggle choice, so App mirrors the combined
  // (OS + manual) value onto <html> as `reduce-motion`; motion.css kills
  // all animation under that class.
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reducedMotion);
  }, [reducedMotion]);

  // Slice 14 — while the menu is open, focus starts on its first link and
  // body scroll is locked; tapping outside the panel or the button closes
  // it (focus stays where the tap put it); resizing past the 880px
  // breakpoint closes it too.
  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    menuPanelRef.current?.querySelector<HTMLAnchorElement>('a')?.focus();
    const onResize = () => {
      if (window.innerWidth > 880) setMenuOpen(false);
    };
    const onPointerDown = (ev: PointerEvent) => {
      const panel = menuPanelRef.current;
      const button = menuButtonRef.current;
      if (panel && !panel.contains(ev.target as Node) && button && !button.contains(ev.target as Node)) setMenuOpen(false);
    };
    window.addEventListener('resize', onResize);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen]);

  function toggleDemo(slug: string) {
    for (const a of demoFlipAnimsRef.current) a.cancel();
    demoFlipAnimsRef.current = [];
    const list = demoListRef.current;
    if (list && !reducedMotion) {
      const first = new Map<string, number>();
      for (const row of list.querySelectorAll<HTMLElement>('[data-demo-row]')) {
        first.set(row.dataset.demoRow || '', row.getBoundingClientRect().top);
      }
      demoFlipFirstRef.current = first;
    }
    setOpenDemo((cur) => (cur === slug ? null : slug));
  }

  useLayoutEffect(() => {
    const list = demoListRef.current;
    const first = demoFlipFirstRef.current;
    demoFlipFirstRef.current = new Map();
    if (!list || first.size === 0 || reducedMotion) return;
    const anims: Animation[] = [];
    for (const row of list.querySelectorAll<HTMLElement>('[data-demo-row]')) {
      const f = first.get(row.dataset.demoRow || '');
      if (f === undefined) continue;
      const delta = f - row.getBoundingClientRect().top;
      if (delta === 0) continue;
      anims.push(row.animate(
        [{ transform: `translateY(${delta}px)` }, { transform: 'translateY(0)' }],
        { duration: 300, easing: 'cubic-bezier(0,0,0.2,1)' },
      ));
    }
    demoFlipAnimsRef.current = anims;
    return () => { for (const a of anims) a.cancel(); };
  }, [openDemo, reducedMotion]);

  // Slice 4 — hero mascot choreography (DESIGN.md §2.3, §7 slice 4).
  // The parent owns every transition and the idle timer; Mascot only
  // renders the state it is given. greet is the entrance (420ms rise-in);
  // follow takes over once the entrance lands; after ~28s without input
  // the mascot gets sleepy, and any input wakes it back to follow and
  // restarts the timer. Under reduced motion Mascot forces `still`
  // internally, so these transitions change nothing there — the hero
  // never depends on animation to be readable.
  const [heroMascot, setHeroMascot] = useState<MascotState>('greet');
  useEffect(() => {
    const enter = window.setTimeout(() => setHeroMascot('follow'), 500);
    return () => window.clearTimeout(enter);
  }, []);
  useEffect(() => {
    let idle = 0;
    const arm = () => {
      window.clearTimeout(idle);
      idle = window.setTimeout(() => setHeroMascot('sleepy'), 28000);
    };
    const wake = () => {
      setHeroMascot((s) => (s === 'sleepy' ? 'follow' : s));
      arm();
    };
    arm();
    const events = ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart'];
    for (const e of events) window.addEventListener(e, wake, { passive: true });
    return () => {
      window.clearTimeout(idle);
      for (const e of events) window.removeEventListener(e, wake);
    };
  }, []);

  useEffect(() => {
    const f = () => setLegal(location.hash === '#privacy' ? 'privacy' : location.hash === '#terms' ? 'terms' : '');
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  useEffect(() => {
    if (!apiUrl) return;
    // Phase Q R1 — every call goes through fetchJson (lib/api): a 10 s
    // timeout, so a cold API cannot leave the notes loading forever.
    fetchJson(apiUrl + '/v1/public/posts', { timeoutMs: TIMEOUTS.postsMs }).then((d) => {
      const data = d as { items?: Post[] };
      setPosts(data.items || []);
    }).catch(() => setPostsFailed(true));
  }, []);

  const link = portal + '/?lang=' + lang;
  // Slice 9 — the WhatsApp escape hatch with a pre-filled message (the
  // visitor sends it themself; Lenu sends nothing). No reference number is
  // ever put into a WhatsApp message — that needs Ahmed's explicit
  // approval for that specific message, and it is not given here.
  const whatsappEnquiry = whatsapp + '?text=' + encodeURIComponent(lang === 'ar' ? 'سلام، عايز أبعت طلب من الموقع.' : 'Hi, I would like to send an enquiry from the site.');

  // Slice 12 — same-document View Transition for the note list ↔ detail
  // switch (DESIGN.md §3.2, §4.4; RESEARCH_MOTION_ENGINEERING §1.8/§3):
  // feature-detected and gated behind reduced motion — non-supporting
  // browsers and reduced-motion users get the plain DOM update, and the
  // focus management + document.title below happen regardless of whether
  // the transition runs. Never depend on the transition for correctness.
  function transitionView(update: () => void) {
    const doc = document as Document & { startViewTransition?: (callback: () => void) => void };
    if (!reducedMotion && typeof doc.startViewTransition === 'function') {
      doc.startViewTransition(() => { flushSync(update); });
    } else {
      update();
    }
  }

  // Slice 12 — focus + title follow every view change (DESIGN.md §4.2):
  // focus moves to the new view's <h1>, document.title names the view,
  // and closing a post restores focus to the list row it came from (the
  // row button carries data-post-slug). Slice 14 adds the same discipline
  // to the legal pages: closing one restores focus to the footer link
  // that opened it (#privacy / #terms). Runs on openPost/legal change
  // only — a language switch must not steal focus mid-page.
  useEffect(() => {
    if (openPost) {
      document.title = openPost.post.title + ' — Lenu';
      postHeadingRef.current?.focus();
    } else if (legal) {
      document.title = (legal === 'privacy' ? c.privacyTitle : c.termsTitle) + ' — Lenu';
      restoreLegalRef.current = legal;
      legalHeadingRef.current?.focus();
    } else {
      document.title = defaultTitleRef.current;
      if (restorePostRef.current) {
        const slug = restorePostRef.current;
        restorePostRef.current = null;
        setVtSlug(null);
        document.querySelector<HTMLButtonElement>('[data-post-slug="' + slug + '"]')?.focus();
      }
      if (restoreLegalRef.current) {
        const which = restoreLegalRef.current;
        restoreLegalRef.current = null;
        document.querySelector<HTMLAnchorElement>('footer a[href="#' + which + '"]')?.focus();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openPost, legal]);

  // PLAN.md §5 Phase Q leftover — success-screen focus management: on a
  // successful submit the form unmounts and the success panel mounts, so
  // a keyboard / screen-reader visitor's focus would be lost to <body>
  // and the confirmation (plus the reference number) would never be
  // announced. Move focus to the success panel itself (tabIndex -1, the
  // same discipline as the Slice 12 view-change focus above); the
  // WhatsApp link inside it is then one Tab away. Runs on the reference
  // only — a language switch or a lookup result must not steal focus.
  useEffect(() => {
    if (enquiry.reference) enquirySuccessRef.current?.focus();
  }, [enquiry.reference]);

  // Slice 12 — the founder section links to the FAQ for the Kigali
  // question instead of repeating it (DESIGN.md §4.1.12, §5.4): the link
  // opens the answer as well as scrolling to it, so the visitor lands on
  // the answer itself, not on a closed question.
  function openKigaliFaq() {
    const el = document.getElementById('faq-kigali') as HTMLDetailsElement | null;
    if (el) el.open = true;
  }

  async function openPostDetail(slug: string) {
    if (!apiUrl || postDetailLoading) return;
    // Phase Q R1 — its own loading state (the list stays visible under
    // it) and its own failure flag (postDetailFailed, never postsFailed).
    setPostDetailLoading(true);
    setPostDetailFailed(false);
    try {
      const d = await fetchJson(apiUrl + '/v1/public/posts/' + slug, { timeoutMs: TIMEOUTS.postDetailMs }) as { post: Post; comments?: Comment[] };
      setVtSlug(slug);
      transitionView(() => {
        setOpenPost({ post: d.post, comments: d.comments || [] });
        setCommentSent(false);
        setCommentError('');
      });
    } catch {
      setPostDetailFailed(true);
    } finally {
      setPostDetailLoading(false);
    }
  }

  function closePostDetail() {
    if (!openPost) return;
    restorePostRef.current = openPost.post.slug;
    transitionView(() => setOpenPost(null));
  }

  async function submitComment(e: FormEvent<HTMLFormElement>, slug: string) {
    e.preventDefault();
    if (!apiUrl || !openPost) return;
    // Phase Q R1 — the in-flight guard drops a second submit while one
    // is running (no double POST); the button is disabled too.
    if (!commentGuardRef.current.tryStart()) return;
    const fd = new FormData(e.currentTarget);
    // P0 fix (2026-12-11, found by E2E): React nulls e.currentTarget once
    // the handler's synchronous part finishes, so reading it after the
    // await below threw TypeError and the catch overwrote the just-set
    // success state with error='failed' — every successful comment
    // showed the failure alert. Capture the form up front.
    const form = e.currentTarget;
    const body = { authorName: String(fd.get('authorName') || ''), authorBusiness: String(fd.get('authorBusiness') || ''), body: String(fd.get('body') || ''), website: '' };
    setCommentSending(true);
    setCommentError('');
    try {
      await fetchJson(apiUrl + '/v1/public/posts/' + slug + '/comments', { method: 'POST', body, timeoutMs: TIMEOUTS.commentSubmitMs });
      setCommentSent(true);
      form.reset();
    } catch (err) {
      // PLAN.md §5 follow-up (found during the enquiry 429/400 slice) —
      // a 429 or a 400 is not a "connection may be weak" failure, and
      // saying so would be wrong: 429 is the API's public comment rate
      // limit (3/hour per IP — retrying at once fails again, so the
      // visitor is told to wait and given WhatsApp now); 400 is the
      // API's validation failure (its error handler maps Zod errors to
      // 400 — it never returns 422 — so the visitor is told to check
      // the name and comment, not the connection). The form stays
      // mounted with the input preserved, and the error UI below offers
      // a retry — a failed comment is never silent.
      setCommentError(err instanceof ApiError && err.status === 429 ? 'ratelimited'
        : err instanceof ApiError && err.status === 400 ? 'invalid' : 'failed');
    } finally {
      commentGuardRef.current.finish();
      setCommentSending(false);
    }
  }

  async function submitEnquiry(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    // P0 fix (2026-12-11, found by E2E): React nulls e.currentTarget once
    // the handler's synchronous part finishes, so reading it after the
    // await below threw TypeError and the catch overwrote the just-set
    // success state (and its reference) with error='failed' — every
    // successful enquiry showed the failure alert. Capture the form here.
    const form = e.currentTarget;
    const name = String(fd.get('name') || '');
    const phoneRaw = String(fd.get('phone') || '');
    const sector = String(fd.get('sector') || '') as Sector | '';
    const messageRaw = String(fd.get('message') || '');
    // Validate on submit as well as on blur. On error the input is left
    // exactly as typed — nothing is wiped, nothing is reset.
    const errors = validateEnquiry({ name, phone: phoneRaw });
    if (Object.keys(errors).length > 0) { setEnquiryErrors(errors); return; }
    setEnquiryErrors({});
    const nameTrimmed = name.trim();
    if (!apiUrl) { setEnquiry({ sending: false, reference: '', error: '', noApi: true, name: nameTrimmed }); return; }
    const phone = normalizeEgyptianPhone(phoneRaw) || phoneRaw.trim();
    const sectorValue = (sector || 'other') as Sector;
    // API contract, satisfied inside the marketing app (see the note above
    // `enquirySectors` — the API is untouched): `business` is the chosen
    // sector's Arabic label, so the workspace lead title reads e.g.
    // "عيادة — أحمد", or "غير محدد" when no sector was picked; an empty
    // message becomes a system note, never a fabricated visitor message;
    // a short message (under the API's 10-char minimum) is sent verbatim
    // with a system note appended — the visitor's own words are kept,
    // and the API minimum is met by the system note, not by padding or
    // by asking the visitor for more; `budget` is omitted (optional in
    // the API).
    const messageTrimmed = messageRaw.trim();
    const message = messageTrimmed.length === 0
      ? 'طلب من الموقع — بدون تفاصيل إضافية.'
      : messageTrimmed.length < 10
        ? messageTrimmed + ' — طلب من الموقع.'
        : messageTrimmed;
    const body = { name: nameTrimmed, business: sectorValue === 'other' ? 'غير محدد' : sectorLabel.ar[sectorValue], phone, sector: sectorValue, message, website: '' };
    setEnquiry({ sending: true, reference: '', error: '', noApi: false, name: nameTrimmed });
    try {
      const d = await fetchJson(apiUrl + '/v1/public/leads', { method: 'POST', body, timeoutMs: TIMEOUTS.enquirySubmitMs }) as { reference?: string };
      setEnquiry({ sending: false, reference: d.reference || '', error: '', noApi: false, name: nameTrimmed });
      form.reset();
    } catch (err) {
      // Phase Q leftover (PLAN.md §5) — a 429 or a 400 is not a
      // "connection may be weak" failure, and saying so would be wrong:
      // 429 is the API's public rate limit (3 submissions/hour per IP —
      // retrying at once fails again, so the visitor is told to wait and
      // given WhatsApp now); 400 is the API's validation failure (its
      // error handler maps Zod errors to 400 — it never returns 422 — so
      // the visitor is told to check the details, not the connection).
      // The form is never reset here, so a retry keeps what was typed.
      const error = err instanceof ApiError && err.status === 429 ? 'ratelimited'
        : err instanceof ApiError && err.status === 400 ? 'invalid'
        : err instanceof ApiError && err.kind === 'timeout' ? 'timeout' : 'failed';
      setEnquiry({ sending: false, reference: '', error, noApi: false, name: nameTrimmed });
    }
  }

  async function submitLookup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!apiUrl) { setLookup({ checking: false, result: '', error: 'noapi' }); return; }
    const fd = new FormData(e.currentTarget);
    const reference = String(fd.get('reference') || '').trim().toUpperCase();
    // Normalised the same way as the enquiry phone, so a visitor who
    // submitted as +20… finds their enquiry by typing 01… (and vice
    // versa); the API matches the stored phone exactly.
    // Phase Q R1 — client-side format validation first: a number that
    // cannot be an Egyptian mobile says "check the number format"
    // instead of reading as "not found".
    const phone = normalizeEgyptianPhone(String(fd.get('phone') || ''));
    if (!phone) { setLookup({ checking: false, result: '', error: 'format' }); return; }
    setLookup({ checking: true, result: '', error: '' });
    try {
      const d = await fetchJson(apiUrl + '/v1/public/leads/' + encodeURIComponent(reference) + '?phone=' + encodeURIComponent(phone), { timeoutMs: TIMEOUTS.lookupMs }) as { status: string };
      setLookup({ checking: false, result: statusText(c, d.status), error: '' });
    } catch (err) {
      // fetchJson throws the HTTP status through ApiError, so the 404
      // "not found" branch survives the helper; a timeout is its own
      // error state, like the enquiry's. 429 is the API's public lookup
      // rate limit (10/hour per IP) — retrying at once fails again, so
      // the visitor is told to wait instead of blaming the connection.
      if (err instanceof ApiError && err.status === 404) { setLookup({ checking: false, result: '', error: 'notfound' }); return; }
      const error = err instanceof ApiError && err.status === 429 ? 'ratelimited'
        : err instanceof ApiError && err.kind === 'timeout' ? 'timeout' : 'failed';
      setLookup({ checking: false, result: '', error });
    }
  }

  return (
    <>
      <a className="skip" href="#main">{lang === 'ar' ? 'انتقل إلى المحتوى' : 'Skip to content'}</a>
      <header className="nav wrap">
        <a href="#home" aria-label="Lenu"><img src="/brand/logo.svg" alt="" width="136" /></a>
        <nav>{c.nav.map((n, i) => <a key={n} href={'#' + sectionIds[i]}>{n}</a>)}</nav>
        <div className="nav-actions">
          <button className="ghost" type="button" lang={lang === 'ar' ? 'en' : 'ar'} aria-label={lang === 'ar' ? 'Switch to English — التبديل إلى الإنجليزية' : 'التبديل إلى العربية — Switch to Arabic'} onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'EN' : 'عربي'}</button>
          <a className="small-button" href={link}>{c.sign}</a>
          {/* Slice 14 — mobile menu (DESIGN.md §4.2): the button is
              display:none on desktop and the only nav entry on phones.
              The panel is conditionally rendered; while open, focus is
              trapped inside it (onMenuKeyDown), Escape closes it and
              returns focus here, and any link closes it and moves focus
              to the section heading (handleMenuLink). */}
          <button ref={menuButtonRef} className="menu-button" type="button" aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label={menuOpen ? c.menuClose : c.menuOpen} onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}>
            <span className="menu-icon" aria-hidden="true"><span /><span /><span /></span>
          </button>
        </div>
        {menuOpen ? (
          <div className="mobile-menu" id="mobile-menu" ref={menuPanelRef} onKeyDown={onMenuKeyDown}>
            <nav aria-label={c.menuLabel}>
              <ul>
                {c.nav.map((n, i) => (
                  <li key={n}><a href={'#' + sectionIds[i]} onClick={(e) => handleMenuLink(e, '#' + sectionIds[i])}>{n}</a></li>
                ))}
                <li><a href="#notes" onClick={(e) => handleMenuLink(e, '#notes')}>{c.menuNotes}</a></li>
                <li><a href="#founder" onClick={(e) => handleMenuLink(e, '#founder')}>{c.menuFounder}</a></li>
                <li><a href={link} onClick={(e) => handleMenuLink(e, link)}>{c.sign}</a></li>
              </ul>
            </nav>
          </div>
        ) : null}
      </header>

      {legal ? (
        <main className="wrap legal" id="main" tabIndex={-1}>
          <a href="#home">{c.home}</a>
          <h1 ref={legalHeadingRef} tabIndex={-1}>{legal === 'privacy' ? c.privacyTitle : c.termsTitle}</h1>
          {(legal === 'privacy' ? c.privacyParas : c.termsParas).map((p) => <p key={p.slice(0, 24)} data-reveal="true">{p}</p>)}
        </main>
      ) : openPost ? (
        <main className="wrap legal" id="main" tabIndex={-1}>
          <a href="#notes" onClick={(e) => { e.preventDefault(); closePostDetail(); }}>{c.backToNotes}</a>
          <h1 ref={postHeadingRef} tabIndex={-1} style={{ viewTransitionName: 'note-title' }}>{openPost.post.title}</h1>
          <p className="pre" data-reveal="true">{openPost.post.body}</p>
          <section data-reveal="true">
            <h2>{c.commentsTitle}</h2>
            {openPost.comments.length === 0 ? <p className="quiet">{c.commentsEmpty}</p> : openPost.comments.map((m) => (
              <article key={m.id} className="comment"><strong>{m.authorName}</strong>{m.authorBusiness ? <span> · {m.authorBusiness}</span> : null}<p>{m.body}</p></article>
            ))}
            {commentSent ? <p role="status">{c.commentSent}</p> : (
              <form className="comment-form" onSubmit={(e) => void submitComment(e, openPost.post.slug)}>
                <label>{c.commentName}<input name="authorName" minLength={2} maxLength={80} required /></label>
                <label>{c.commentBusiness}<input name="authorBusiness" maxLength={120} /></label>
                <label>{c.commentBody}<textarea name="body" minLength={2} maxLength={1000} rows={4} required /></label>
                <p className="quiet">{c.commentHint}</p>
                <button disabled={commentSending} className="primary">{commentSending ? c.commentSending : c.commentSend}</button>
                {commentError === 'failed' ? <p role="alert">{c.commentFailed} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
                {commentError === 'ratelimited' ? <p role="alert">{c.commentRateLimited} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
                {commentError === 'invalid' ? <p role="alert">{c.commentInvalid} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
              </form>
            )}
          </section>
        </main>
      ) : (
        <main id="main" tabIndex={-1}>
          {/* Slice 4 — Hero reconstruction (DESIGN.md §2.1, §4.1.1, §5.2,
              §7 slice 4). One idea per first screen: the giant Arabic
              tagline, enormous, starting at the reading edge; the mascot
              as the single visual counterweight, offset — not centred,
              not boxed. The gradient panel, orbit rings and sample card
              are deleted (§1.2.1): coral-as-a-field violated the brand
              guide's 65/25/10 proportion, and a coloured blob behind a
              mascot could belong to any startup. One primary CTA
              (WhatsApp) + one secondary (see the demos) + one quiet
              tertiary (enquiry from the site) + one proof cue — a single
              quiet line naming checkable real work, not a card, not a
              statistic. Eyebrow and header are untouched in this slice. */}
          <section id="home" className="hero wrap">
            <div className="hero-copy">
              <span className="eyebrow">{c.eyebrow}</span>
              <h1>{c.title}</h1>
              <p className="lede">{c.sub}</p>
              <div className="actions">
                <a className="primary" href={whatsapp}>{c.cta}<span aria-hidden>↗</span></a>
                <a className="secondary" href="#demos">{c.second}</a>
              </div>
              <p className="hero-tertiary"><a href="#contact">{c.heroTertiary}</a></p>
              <p className="hero-proof">{c.heroProof}</p>
            </div>
            <div className="hero-mascot">
              <Mascot state={heroMascot} />
            </div>
          </section>

          {/* Slice 4 — Breathing zone (DESIGN.md §4.1.2, §5.3): near-empty
              warm white, one line — the demo-first promise, alone, in
              large type. The antenna mark above it is the divider into
              the next section (§2.4). No button, no paragraph, nothing
              else competes. */}
          <div className="breathing-zone wrap" data-reveal="true">
            <AntennaMark className="breathing-mark" />
            <p className="breathing-line">{c.breathingZone}</p>
          </div>

          {/* Slice 3 — The loss, named (DESIGN.md §4.1.3, §5.3). New section,
              after the hero and before the demos; the breathing zone the
              IA puts between hero and this section is slice 4's, directly
              above. Three recognitions in the owner's words, each ending
              in the same quiet turn, then the hard line and the demo-first
              turn with a real anchor to #demos. No numbers anywhere in
              this section — the loss is named in words, never counted. */}
          <section id="pain" className="wrap pain" aria-labelledby="pain-title" data-reveal="true">
            <div className="pain-grid">
              <div className="pain-main">
                <p className="pain-eyebrow"><AntennaMark className="pain-mark" />{c.painEyebrow}</p>
                <h2 id="pain-title">{c.painTitle}</h2>
                <ul className="pain-list">
                  {c.painItems.map((item) => (
                    <li key={item}>
                      <p className="pain-line">{item}</p>
                      <p className="pain-turn">{c.painTurn}</p>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pain-aside">
                <p className="pain-close">{c.painClose}</p>
                <p className="pain-demo-first">{c.painDemoFirst}</p>
                <a className="primary" href="#demos">{c.painCta}<span aria-hidden>↗</span></a>
                <p className="quiet">{c.painFree}</p>
              </div>
            </div>
          </section>

          {/* Slice 6 — Demo index as proof (DESIGN.md §4.1.4, §7 slice 6;
              RESEARCH_DESIGN principle 2.2: the work is the menu). The
              3-column card grid is deleted as a pattern: the 15 demos are
              a typographic index (Sohag sectors first), each row expanding
              in place (FLIP) to a one-line preview of what is inside +
              open + WhatsApp. The clinic booking demo is the featured
              entry at the top — a framed preview, NOT a rebuilt wizard.
              The clinic demo is a static page that reads no hash or query
              (its view switching is click-only: showView on tab buttons),
              so no deep link into its booking step exists; the featured
              entry therefore describes the real booking steps honestly
              and links to the real demo, labelled as such (see
              featuredNote). Demos themselves are untouched; every link
              is /demos/<slug>/. */}
          <section id="demos" className="wrap section" aria-labelledby="demos-title" data-reveal="true">
            <p className="demo-eyebrow"><AntennaMark />{c.demosEyebrow}</p>
            <h2 id="demos-title">{c.demosTitle}</h2>
            <p className="demo-intro">{c.demosIntro}</p>
            <div className="demo-featured">
              <p className="demo-featured-eyebrow">{c.featuredEyebrow}</p>
              <h3 className="demo-featured-title">{c.featuredTitle}</h3>
              <p className="demo-featured-line">{c.featuredLine}</p>
              <p className="demo-featured-note">{c.featuredNote}</p>
              <p className="demo-featured-actions">
                <a className="primary" href="/demos/clinic-booking/">{c.featuredOpen}<span aria-hidden> ↗</span></a>
                <a className="demo-featured-ask" href={demoWhatsApp(demos.find((d) => d.slug === 'clinic-booking') ?? demos[0], lang)}>{c.demoAsk}</a>
              </p>
              <p className="demo-featured-label">{c.demoLabel}</p>
            </div>
            <div className="demo-index" ref={demoListRef}>
              {demos.map((d) => {
                const open = openDemo === d.slug;
                return (
                  <article key={d.slug} className="demo-row" data-demo-row={d.slug}>
                    <button type="button" className="demo-row-head" aria-expanded={open} aria-controls={'demo-detail-' + d.slug} onClick={() => toggleDemo(d.slug)}>
                      <span className="demo-row-text">
                        <span className="demo-row-name">{lang === 'ar' ? d.ar : d.en}<span className="demo-row-go" aria-hidden="true"> ↗</span></span>
                        <span className="demo-row-line">{lang === 'ar' ? d.arLine : d.enLine}</span>
                        <span className="demo-row-label">{c.demoLabel}</span>
                      </span>
                      <span className="demo-row-chevron" aria-hidden="true" />
                    </button>
                    <div className="demo-row-detail" id={'demo-detail-' + d.slug} hidden={!open}>
                      <p className="demo-row-inside"><span className="demo-row-inside-label">{c.demoInside} </span>{lang === 'ar' ? d.arInside : d.enInside}</p>
                      <p className="demo-row-actions">
                        <a className="demo-row-open" href={'/demos/' + d.slug + '/'}>{c.demoOpen}<span aria-hidden> ↗</span></a>
                        <a className="demo-row-ask" href={demoWhatsApp(d, lang)}>{c.demoAsk}</a>
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Slice 7 — Services as sector thinking (DESIGN.md §4.1.5, §7
              slice 7; RESEARCH_DESIGN synthesis principles 2 and 7). The
              4-equal-card grid is deleted as a pattern: one dominant
              service (Operations, 7/12 at the reading edge) + a supporting
              cluster of three on 4/12, separated by hairline rules — no
              card borders, no backgrounds, no shadows. Each service is
              named for the job it does, with a sector example and "what
              you get", an original SVG illustration drawn in code from
              the job (components/illustrations/), and real links: its
              matching demo and the case note that proves it. No service
              is a dead end — the decorative arrow that linked nowhere is
              gone. The dominant service also links to the demo gallery
              (#demos). */}
          <section id="services" className="wrap section" aria-labelledby="services-title" data-reveal="true">
            <p className="services-eyebrow"><AntennaMark />{c.servicesEyebrow}</p>
            <h2 id="services-title">{c.servicesTitle}</h2>
            <p className="services-intro">{c.servicesIntro}</p>
            <div className="services-layout">
              <article className="service-dominant" data-service={dominantService.id}>
                <div className="service-dominant-art"><ServiceArt id={dominantService.id} /></div>
                <p className="service-kicker">{c.servicesDominantKicker}</p>
                <h3>{lang === 'ar' ? dominantService.ar.name : dominantService.en.name}</h3>
                <p className="service-job">{lang === 'ar' ? dominantService.ar.job : dominantService.en.job}</p>
                <p className="service-get"><span>{c.servicesGetLabel}</span> {lang === 'ar' ? dominantService.ar.get : dominantService.en.get}</p>
                <p className="service-example"><span>{c.servicesExampleLabel}</span> {lang === 'ar' ? dominantService.ar.example : dominantService.en.example}</p>
                <p className="service-links">
                  <a href={'/demos/' + dominantService.demo + '/'}>{c.servicesDemo}<span aria-hidden> ↗</span></a>
                  <a href="#demos">{c.servicesAllDemos}<span aria-hidden> ↗</span></a>
                  <a href={'#' + dominantService.caseNote}>{c.servicesCase}<span aria-hidden> ↗</span></a>
                </p>
              </article>
              <div className="services-cluster">
                {clusterServices.map((s) => {
                  const t = lang === 'ar' ? s.ar : s.en;
                  return (
                    <article key={s.id} className="service-cluster-item" data-service={s.id}>
                      <div className="service-cluster-art"><ServiceArt id={s.id} /></div>
                      <div className="service-cluster-text">
                        <h3>{t.name}</h3>
                        <p className="service-job">{t.job}</p>
                        <p className="service-get"><span>{c.servicesGetLabel}</span> {t.get}</p>
                        <p className="service-example"><span>{c.servicesExampleLabel}</span> {t.example}</p>
                        <p className="service-links">
                          <a href={'/demos/' + s.demo + '/'}>{c.servicesDemo}<span aria-hidden> ↗</span></a>
                          <a href={'#' + s.caseNote}>{c.servicesCase}<span aria-hidden> ↗</span></a>
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
            <p className="services-close"><a href={whatsapp}>{c.servicesClose}</a></p>
          </section>

          {/* Slice 10 — Proof of work, case notes in the Accumentum format
              (DESIGN.md §4.1.6, §7 slice 10; RESEARCH_DESIGN principle 2.1).
              The 2×2 card grid is DELETED as a pattern: the notes are a
              typographic list (name / kind / one line / honesty label, in
              text columns), and expanding a row reveals the artefact and
              the full note — condition, constraint, work owned, what
              changed, boundary — plus the decision caption. Each note
              keeps its stable slice-7 id (services link here). The
              Sohag-newness line appears once, plainly, in the design's
              own words (§4.1.6). DealerIQ is labelled "live demo ·
              synthetic data" on its row, not in a footnote. The section
              keeps id="work" and its nav position. */}
          <section id="work" className="wrap section work" aria-labelledby="work-title" data-reveal="true">
            {/* Phase Q R2 — the work head is the quiet one (REVIEW.md Pass
                2, finding 11): no eyebrow, no antenna mark, the h2 one
                scale down — the section is announced by its content (the
                list of checkable work), not by the same three-part head
                every other section uses. */}
            <h2 id="work-title">{c.workTitle}</h2>
            <p className="work-intro">{c.workIntro}</p>
            <p className="work-newness">{c.workNewness}</p>
            <div className="case-list">
              {caseNotes.map((n) => {
                const t = lang === 'ar' ? n.ar : n.en;
                const open = openCase === n.id;
                return (
                  <article key={n.id} className="case-row" id={n.id} data-case-row={n.id}>
                    <button type="button" className="case-row-head" aria-expanded={open} aria-controls={'case-detail-' + n.id} onClick={() => toggleCase(n.id)}>
                      <span className="case-row-text">
                        <span className="case-row-name">{t.name}<span className="case-row-go" aria-hidden="true"> ↗</span></span>
                        <span className="case-row-kind">{t.kind}</span>
                        <span className="case-row-summary">{t.summary}</span>
                        <span className="case-row-label">{n.isDemo ? c.workDemoLabel : ''}</span>
                      </span>
                      <span className="case-row-chevron" aria-hidden="true" />
                    </button>
                    {/* Phase Q R2 — the one live link on the page (hcjohn.com)
                        is visible on the row itself, without expanding it:
                        proof that needs a tap is a filing cabinet. The
                        row expansion stays for the rest of the note. */}
                    {n.href && !n.isDemo ? (
                      <p className="case-row-link"><a href={n.href} target="_blank" rel="noreferrer">{c.viewLive}<span aria-hidden> ↗</span></a></p>
                    ) : null}
                    <div className="case-detail" id={'case-detail-' + n.id} hidden={!open}>
                      <div className="case-detail-grid">
                        <figure className="case-artefact">
                          <CaseArtefact kind={n.artefact} />
                          <figcaption className="case-caption"><span>{c.workDecisionLabel} </span>{t.caption}</figcaption>
                        </figure>
                        <div className="case-note">
                          <dl className="case-fields">
                            <div className="case-field"><dt className="case-field-label">{c.workCondition}</dt><dd>{t.condition}</dd></div>
                            <div className="case-field"><dt className="case-field-label">{c.workConstraint}</dt><dd>{t.constraint}</dd></div>
                            <div className="case-field"><dt className="case-field-label">{c.workOwned}</dt><dd>{t.work}</dd></div>
                            <div className="case-field"><dt className="case-field-label">{c.workChanged}</dt><dd>{t.changed}</dd></div>
                            <div className="case-field"><dt className="case-field-label">{c.workBoundary}</dt><dd>{t.boundary}</dd></div>
                          </dl>
                          <p className="case-link">
                            {n.href ? <a href={n.href} target="_blank" rel="noreferrer">{n.href.includes('github') ? c.viewCode : c.viewLive}<span aria-hidden> ↗</span></a> : <small>{c.noPublicLink}</small>}
                          </p>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Slice 12.5 — Breathing zone, ownership (DESIGN.md §4.1.7):
              the second breathing zone, between work and process: one
              line, large, alone — the ownership promise. Same
              breathing-zone markup as slice 4's zone above the pain
              section; no button, no paragraph, nothing else competes. */}
          <div className="breathing-zone wrap" data-reveal="true">
            <AntennaMark className="breathing-mark" />
            <p className="breathing-line">{c.breathingZone2}</p>
          </div>

          {/* Phase Q R2 — Process as ONE artefact (DESIGN.md §4.1.8;
              REVIEW.md Pass 2, finding 10). The three "artefacts" were
              descriptions, not artefacts: the intake checklist was four
              questions in a list, the before/after two paragraphs, the
              handover note four claims — nothing inspectable. The
              section is cut to the single strongest artefact, the
              handover note (the most checkable claim: what the client
              receives on delivery day), drawn in code as a real document
              (components/illustrations/ProcessHandover.tsx, the slice-8
              artefact approach) with its actual words as the checklist
              beside it. One inspectable thing beats three described
              ones. The intake questions and the before/after description
              are deleted with the cut artefacts — their copy keys are
              gone, not parked. */}
          <section id="process" className="wrap section process" aria-labelledby="process-title" data-reveal="true">
            <p className="process-eyebrow"><AntennaMark />{c.processEyebrow}</p>
            <h2 id="process-title">{c.processTitle}</h2>
            <p className="process-intro">{c.processIntro}</p>
            <div className="process-layout">
              <article className="process-artefact process-handover">
                <p className="process-kicker">{c.processHandoverKicker}</p>
                <h3>{c.processHandoverTitle}</h3>
                <figure className="process-document">
                  <ProcessHandoverIllustration />
                </figure>
                <ul className="process-checklist">
                  {c.processHandoverItems.map((item) => <li key={item}>{item}</li>)}
                </ul>
                <p className="process-caption"><span>{c.processCaptionLabel}</span> {c.processHandoverCaption}</p>
              </article>
            </div>
            <p className="process-close"><a href="#demos">{c.processClose}</a></p>
          </section>

          {/* Slice 11 — Pricing, made legible (DESIGN.md §7 slice 11, §4.1.9,
              §5.5; RESEARCH_DESIGN principle 8; RESEARCH_CONTENT_COMMERCIAL
              §4). The SaaS-style 3-tier card grid is DELETED as a pattern:
              three engagements named by outcome, each outcome first, then
              description, then price, then what moves it, then what is not
              included, then the CTA. The honesty furniture sits next to the
              prices, not in a footnote: the illustrative label is the first
              line, VAT is named next to every price figure, and the prices
              carry a "last reviewed" date — never a "valid until" date (no
              validity date exists to publish). Care is its own optional line
              per engagement, separated by a hairline. No "Most popular"
              badge (which engagement is most common is unconfirmed,
              DESIGN.md §5.7.9), no monthly toggle, no feature checklist,
              no specificity switch (the two Presence starting prices are
              unconfirmed, §5.7.10). No inclusions list: exact tier
              inclusions are unconfirmed (§5.7.1) and are not guessed. No
              per-tier timeline: unconfirmed (§5.7.4). The CTA is a
              conversation — WhatsApp with a prefilled draft naming the
              engagement, or the enquiry form — never a checkout. The section
              keeps id="pricing" and its nav position. */}
          <section id="pricing" className="wrap section pricing-section" aria-labelledby="pricing-title" data-reveal="true">
            <p className="pricing-eyebrow"><AntennaMark />{c.pricingEyebrow}</p>
            {/* Phase Q R2 — the pricing head is the inverted one (REVIEW.md
                Pass 2, finding 11): the honesty furniture leads, the h2
                follows it as the lead-in to the engagements — the section
                opens with what the prices ARE (indicative, VAT, last
                reviewed) before it names itself. */}
            <div className="pricing-honesty">
              <p><strong>{c.pricingNote}</strong></p>
              <p>{c.pricingFinal}</p>
              <p>{c.vatNote}</p>
              <p>{c.pricingReviewed}</p>
            </div>
            <h2 id="pricing-title">{c.pricingTitle}</h2>
            <div className="pricing-list">
              {c.engagements.map((e, i) => (
                <article key={e.name} className="pricing-engagement" data-reveal="true" data-reveal-delay={i * 60}>
                  <div className="pricing-main">
                    <h3>{e.name}</h3>
                    <p className="pricing-outcome">{e.outcome}</p>
                    <p>{e.description}</p>
                    <dl className="pricing-details">
                      <div className="pricing-detail">
                        <dt>{c.pricingLeversLabel}</dt>
                        <dd><ul>{e.levers.map((l) => <li key={l}>{l}</li>)}</ul></dd>
                      </div>
                      <div className="pricing-detail">
                        <dt>{c.pricingExclusionsLabel}</dt>
                        <dd><ul>{e.exclusions.map((x) => <li key={x}>{x}</li>)}</ul></dd>
                      </div>
                    </dl>
                  </div>
                  <div className="pricing-side">
                    <p className="pricing-price"><strong dir="ltr">{e.price}</strong>{e.priceUnit ? <span> {e.priceUnit}</span> : null}</p>
                    <p className="pricing-vat">{c.pricingVatShort}</p>
                    <p className="pricing-care">{c.pricingCareLabel} <span dir="auto">{e.care}</span></p>
                    <p className="pricing-cta"><a className="primary" href={engagementWhatsApp(e, lang)}>{c.pricingCta}<span aria-hidden> ↗</span></a></p>
                    <p className="pricing-cta-alt"><a href="#contact">{c.pricingCtaAlt}<span aria-hidden> ↗</span></a></p>
                  </div>
                </article>
              ))}
            </div>
            <p className="pricing-care-note">{c.pricingCareNote}</p>
            <div className="pricing-faq">
              <h3>{c.pricingFaqTitle}</h3>
              {c.pricingFaq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
            </div>
          </section>

          {/* Slice 12 — Notes as a typographic list (DESIGN.md §4.1.10,
              §4.4, §7 slice 12; §3.4 for the states). One problem per note:
              title + one line + the published date from the API (no
              invented reading time). The loading state is the two-eyes
              loader, never a bare "…"; the empty state is the mascot,
              eyes half-shut (sleepy), with the next step — WhatsApp; the
              failed state is the mascot (oops) with the same escape hatch.
              The row title carries the shared view-transition-name while
              its post is opening, so the title travels to the detail; the
              Read button carries data-post-slug so closing the detail
              restores focus to this row. Comments are unchanged in
              behaviour (moderated, held for approval) — see the detail
              view above. */}
          <section id="notes" className="wrap section notes" aria-labelledby="notes-title" data-reveal="true">
            <p className="notes-eyebrow"><AntennaMark />{c.notesEyebrow}</p>
            <h2 id="notes-title">{c.notesTitle}</h2>
            <p>{c.notesIntro}</p>
            {postsFailed ? (
              <div className="notes-state" role="alert">
                <div className="notes-state-mascot"><Mascot state="oops" /></div>
                <div>
                  <p>{c.notesUnavailable}</p>
                  <p><a href={whatsapp}>{c.whatsappLabel} · <span dir="ltr">{whatsappNumber}</span></a></p>
                </div>
              </div>
            ) : posts === null ? (
              <div className="notes-state" role="status">
                <span className="eyes-loader" aria-hidden="true"><span /><span /></span>
                <p>{c.notesLoading}</p>
              </div>
            ) : posts.length === 0 ? (
              <div className="notes-state">
                <div className="notes-state-mascot"><Mascot state="sleepy" /></div>
                <div>
                  <p>{c.notesEmpty}</p>
                  <p><a href={whatsapp}>{c.whatsappLabel} · <span dir="ltr">{whatsappNumber}</span></a></p>
                </div>
              </div>
            ) : (
              <div className="post-list">{posts.map((p) => (
                <article key={p.id}>
                  <h3 style={{ viewTransitionName: vtSlug === p.slug ? 'note-title' : undefined }}>{p.title}</h3>
                  <p>{p.body.slice(0, 160)}{p.body.length > 160 ? '…' : ''}</p>
                  {p.publishedAt ? <p className="post-date"><time dateTime={p.publishedAt}>{new Date(p.publishedAt).toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</time></p> : null}
                  <button className="plain" data-post-slug={p.slug} disabled={postDetailLoading} onClick={() => void openPostDetail(p.slug)}>{c.readMore}<span aria-hidden> ↗</span></button>
                </article>
              ))}</div>
            )}
            {/* Phase Q R1 — the detail open's own states: a loading line
                (the list stays visible underneath) and a failure alert
                that names the note, never the list. */}
            {postDetailLoading ? (
              <div className="notes-state" role="status">
                <span className="eyes-loader" aria-hidden="true"><span /><span /></span>
                <p>{c.postDetailLoading}</p>
              </div>
            ) : null}
            {postDetailFailed ? (
              <div className="notes-state" role="alert">
                <div className="notes-state-mascot"><Mascot state="oops" /></div>
                <div>
                  <p>{c.postDetailFailed}</p>
                  <p><a href={whatsapp}>{c.whatsappLabel} · <span dir="ltr">{whatsappNumber}</span></a></p>
                </div>
              </div>
            ) : null}
          </section>

          {/* Slice 12 — FAQ rewritten, unspoken questions first (DESIGN.md
              §5.4; RESEARCH_CONTENT_COMMERCIAL §6). 16 questions in the
              order the owner asks them: one person or a company, seeing
              work before paying, Kigali (answered here once, in full, with
              dates — the founder section links here, the pricing section
              does not repeat it), then breakage, support cost, ownership,
              leaving, staff in Arabic, language, payment, paying before
              seeing, timeline, and the three price questions. First
              sentence answers directly; at most 2–4 short sentences; then
              a WhatsApp link. The three price questions answer in one or
              two sentences and link to the pricing section, where the
              fuller answers already live — linked, not duplicated. */}
          <section id="faq" className="wrap section faq" aria-labelledby="faq-title" data-reveal="true">
            {/* Phase Q R2 — the FAQ head is the big-statement one (REVIEW.md
                Pass 2, finding 11): the eyebrow carries no antenna mark,
                and the h2 is one scale up (see .faq h2) — the left column
                is a statement, the answers sit beside it. */}
            <p className="faq-eyebrow">{c.faqEyebrow}</p>
            <h2 id="faq-title">{c.faqTitle}</h2>
            <div>{c.faq.map(([q, a, link], i) => (
              <details key={q} id={i === 2 ? 'faq-kigali' : undefined}>
                <summary>{q}</summary>
                <p>{a}</p>
                {link === 'pricing' ? <p><a href="#pricing">{c.faqPricingLink}</a></p> : null}
                <p className="faq-ask"><a href={whatsapp}>{c.faqAsk}</a></p>
              </details>
            ))}</div>
          </section>

          {/* Slice 12 — Founder, rebuilt (DESIGN.md §4.1.12, §5.3, §7 slice
              12). Ahmed, one person, plainly: name, role (data engineer),
              MSc candidate at Carnegie Mellon University Africa,
              graduating May 2027, published paper with its link, portfolio
              link. Continuity as structure — documented code, data with
              the client, a written handover note, 30 days of fixes — not
              as reassurance. The Kigali semester is NOT restated here:
              the link below opens the FAQ answer, where it is answered
              once, in full, with dates. No city-origin claim. */}
          <section id="founder" className="wrap section founder" aria-labelledby="founder-title" data-reveal="true">
            <p className="founder-eyebrow"><AntennaMark />{c.founderEyebrow}</p>
            <h2 id="founder-title">{c.founderTitle}</h2>
            <div className="founder-grid">
              <div className="founder-main">
                <h3>{c.founderName} · {c.founderRole}</h3>
                <p>{c.founderText}</p>
                <p>{c.founderContinuity}</p>
                <p className="founder-kigali"><a href="#faq-kigali" onClick={openKigaliFaq}>{c.founderKigaliLink}</a></p>
              </div>
              <p className="founder-links">
                <a href="https://ahmdmshazly.me">{c.founderPortfolio}<span aria-hidden> ↗</span></a>
                <a href="https://doi.org/10.5281/zenodo.20712838">{c.founderPaper}<span aria-hidden> ↗</span></a>
              </p>
            </div>
          </section>

          <section id="contact" className="wrap" data-reveal="true">
            <div className="contact-block">
              <img src="/brand/hero-mascot.svg" alt="" />
              <div>
                <h2>{c.contact}</h2>
                <p>{c.contactText}</p>
                <div className="actions">
                  <a className="secondary" href={whatsapp}>{c.whatsappLabel} · <span dir="ltr">{whatsappNumber}</span></a>
                  <a className="secondary" href={emailHref}>{c.emailLabel} · <span dir="ltr">{email}</span></a>
                  <a className="secondary" href={link}>{c.sign}<span aria-hidden> ↗</span></a>
                </div>
              </div>
            </div>

            {/* Slice 9 — Enquiry system, rebuilt (DESIGN.md §5.6, §7 slice 9).
                Four fields only: name, mobile (WhatsApp), sector (optional),
                what they want (optional). Business name and budget are gone
                as questions — the API contract for them is satisfied inside
                submitEnquiry, not by asking the visitor. Validation on blur,
                inline عامية errors, input never wiped on error. The WhatsApp
                escape hatch sits on the form, on the success state, and on
                every error state, at the same weight as the form itself.
                The mascot is the feedback (focus/delight/oops) next to the
                heading, in the flow — never overlapping the form. The
                lookup below keeps the existing endpoints and the reference
                the visitor was given. */}
            <div className="enquiry">
              <div className="enquiry-head">
                <h3>{c.enquiryTitle}</h3>
                <div className="enquiry-mascot"><Mascot state={enquiryMascotState} lookAt={enquiryMascotState === 'focus' ? enquiryFocus : null} /></div>
              </div>
              {enquiry.noApi ? (
                <div className="enquiry-noapi" role="alert">
                  <p>{c.enquiryNoApi}</p>
                  <a className="primary" href={whatsappEnquiry}>{c.whatsappLabel} · <span dir="ltr">{whatsappNumber}</span></a>
                </div>
              ) : enquiry.reference ? (
                <div className="enquiry-success" role="status" ref={enquirySuccessRef} tabIndex={-1}>
                  <p>{c.enquirySuccessName} {enquiry.name}. {c.enquirySuccessReply}</p>
                  <p className="enquiry-success-ref">{c.enquirySuccessRef} <strong dir="ltr">{enquiry.reference}</strong></p>
                  <p>{c.enquirySuccessKeep}</p>
                  <p><a className="secondary" href={whatsapp}>{c.whatsappLabel} · <span dir="ltr">{whatsappNumber}</span></a></p>
                </div>
              ) : (
                <form className="enquiry-form" noValidate onSubmit={(e) => void submitEnquiry(e)}>
                  <label>{c.enquiryName}<input name="name" type="text" autoComplete="name" maxLength={80} required aria-invalid={enquiryErrors.name ? true : undefined} aria-describedby={enquiryErrors.name ? 'enquiry-name-error' : undefined} onFocus={handleEnquiryFocus} onBlur={(e) => blurEnquiryField('name', e.currentTarget.value)} onChange={() => clearEnquiryFieldError('name')} />{enquiryErrors.name ? <span className="field-error" id="enquiry-name-error">{c.enquiryNameError}</span> : null}</label>
                  <label>{c.enquiryPhone}<input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} required dir="ltr" aria-invalid={enquiryErrors.phone ? true : undefined} aria-describedby={enquiryErrors.phone ? 'enquiry-phone-error' : undefined} onFocus={handleEnquiryFocus} onBlur={(e) => blurEnquiryField('phone', e.currentTarget.value)} onChange={() => clearEnquiryFieldError('phone')} />{enquiryErrors.phone ? <span className="field-error" id="enquiry-phone-error">{c.enquiryPhoneError}</span> : null}</label>
                  <label>{c.enquirySector}<select name="sector" defaultValue="" onFocus={handleEnquiryFocus} onBlur={handleEnquiryBlur}><option value="">—</option>{enquirySectors.map((s) => <option key={s} value={s}>{sectorLabel[lang][s]}</option>)}</select></label>
                  <label className="full">{c.enquiryMessage}<textarea name="message" rows={4} maxLength={1000} onFocus={handleEnquiryFocus} onBlur={handleEnquiryBlur} /></label>
                  <div className="full">
                    <button disabled={enquiry.sending} className="primary">{enquiry.sending ? c.enquirySending : c.enquirySend}</button>
                  </div>
                  <p className="enquiry-reply">{c.enquiryReply}</p>
                  <p className="enquiry-whatsapp">{c.enquiryWhatsAppInstead} <a href={whatsappEnquiry}>{c.whatsappLabel} · <span dir="ltr">{whatsappNumber}</span></a></p>
                  {enquiry.error === 'timeout' ? <p role="alert">{c.enquiryTimeout} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
                  {enquiry.error === 'failed' ? <p role="alert">{c.enquiryFailed} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
                  {enquiry.error === 'ratelimited' ? <p role="alert">{c.enquiryRateLimited} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
                  {enquiry.error === 'invalid' ? <p role="alert">{c.enquiryInvalid} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
                </form>
              )}

              <h3>{c.lookupTitle}</h3>
              <form className="lookup-form" onSubmit={(e) => void submitLookup(e)}>
                <label>{c.lookupRef}<input name="reference" minLength={9} maxLength={9} required dir="ltr" placeholder="LN-ABC123" /></label>
                <label>{c.lookupPhone}<input name="phone" type="tel" inputMode="tel" minLength={6} maxLength={20} required dir="ltr" /></label>
                <button disabled={lookup.checking} className="secondary">{lookup.checking ? c.lookupChecking : c.lookupButton}</button>
              </form>
              {lookup.result ? <p role="status">{lookup.result}</p> : null}
              {lookup.error === 'format' ? <p role="alert">{c.lookupFormat} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
              {lookup.error === 'notfound' ? <p role="alert">{c.lookupNotFound} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
              {lookup.error === 'timeout' ? <p role="alert">{c.lookupTimeout} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
              {lookup.error === 'failed' ? <p role="alert">{c.lookupFailed} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
              {lookup.error === 'noapi' ? <p role="alert">{c.lookupNoApi} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
              {lookup.error === 'ratelimited' ? <p role="alert">{c.lookupRateLimited} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
            </div>

            {/* Phase Q R2 — the brand film is CUT (DESIGN.md §8.14 left the
                decision to Phase Q; REVIEW.md Pass 2, finding 12: cut it).
                It was demoted to a quiet element inside contact in slice
                13, but it stayed a full two-column block with a 44px h2,
                and its copy ("The friendly face of serious engineering.")
                was the most generic line on the page; its job is done
                better by the mascot, a living character. No film block,
                no poster reference, no video element remains in the
                marketing source. The files were removed from public/brand/
                in the 2026-12-11 dead-weight refinement slice (272KB,
                unreferenced since the cut; byte-identical originals
                preserved at brand/motion/hello-human.mp4 and
                brand/motion/poster.png). */}
          </section>
        </main>
      )}

      {/* Phase Q R2 — the footer is the editorial moment (DESIGN.md
          §4.1.14; REVIEW.md Pass 2, finding 13): the tagline set large,
          the antenna-fold mark above it, then one line — one named
          person + one number + one email — then the legal links and the
          motion toggle, quiet, underneath. Not the 13px muted flex row
          it was. All footer content is kept (logo, legal links, founder
          link, WhatsApp, email, motion toggle, ©); restyled and
          restructured only. */}
      <footer className="wrap footer" data-reveal="true">
        <AntennaMark className="footer-mark" />
        <p className="footer-tagline">{c.foot}</p>
        <p className="footer-contact">{c.founderName} · <a href={whatsapp}>WhatsApp · <span dir="ltr">{whatsappNumber}</span></a> · <a href={emailHref} dir="ltr">{email}</a></p>
        <div className="footer-quiet">
          <img src="/brand/logo.svg" alt="Lenu" width="110" />
          <span className="footer-links">
            <a href="#privacy">{c.privacy}</a> · <a href="#terms">{c.terms}</a> · <a href="https://ahmdmshazly.me">{lang === 'ar' ? 'المؤسس' : 'Founder'}</a> · <a href={whatsapp}>WhatsApp</a> · <a href={emailHref} dir="ltr">{email}</a>
          </span>
          <button className="footer-motion" type="button" aria-pressed={reducedMotion} onClick={() => setMotionPreference(!reducedMotion)}>
            {reducedMotion ? c.motionResume : c.motionPause}
          </button>
          {/* Foundry refinement (PLAN.md §5b): the copyright line is Latin
              text on an Arabic-first (RTL) page — the JSX fragments
              "© ", year, " Lenu" rendered as "©2026Lenu" in the browser.
              One LTR template string guarantees "© 2026 Lenu" with spaces. */}
          <small dir="ltr">{`© ${new Date().getFullYear()} Lenu`}</small>
        </div>
      </footer>
      <CompanionGuide lang={lang} context={legal ? 'legal' : 'home'} whatsappUrl={whatsapp} observe />
    </>
  );
}
