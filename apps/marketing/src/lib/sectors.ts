// lib/sectors.ts — the shared sector list (App.tsx split, step 4, DESIGN §6.1).
// Moved verbatim out of App.tsx: App.tsx now only renders it. No behaviour
// change, no wording change.

// Sectors, shared with the API (apps/api/domain.mjs `sectors`).
export const sectors = ['clinic', 'lab', 'furniture', 'education', 'real-estate', 'automotive', 'hotel', 'retail', 'gym', 'travel', 'pharmacy', 'restaurant', 'wedding', 'car-rental', 'printing', 'other'] as const;
export type Sector = (typeof sectors)[number];

export const sectorLabel: Record<'ar' | 'en', Record<Sector, string>> = {
  ar: { clinic: 'عيادة', lab: 'معمل تحاليل', furniture: 'أثاث', education: 'أكاديمية أو مركز تعليمي', 'real-estate': 'عقارات', automotive: 'سيارات', hotel: 'فندق', retail: 'تجارة وتجزئة', gym: 'جيم أو نادٍ رياضي', travel: 'سفر وسياحة', pharmacy: 'صيدلية', restaurant: 'مطعم أو مقهى', wedding: 'قاعة أفراح', 'car-rental': 'تأجير سيارات', printing: 'مطبعة ودعاية', other: 'نشاط آخر' },
  en: { clinic: 'Clinic', lab: 'Medical lab', furniture: 'Furniture', education: 'Academy or learning centre', 'real-estate': 'Real estate', automotive: 'Cars', hotel: 'Hotel', retail: 'Retail', gym: 'Gym or sports club', travel: 'Travel', pharmacy: 'Pharmacy', restaurant: 'Restaurant or café', wedding: 'Wedding hall', 'car-rental': 'Car rental', printing: 'Printing & advertising', other: 'Something else' },
};

// Phase Q R2 — the sector dropdown covers ALL 15 demo sectors, not the
// design's seven (DESIGN.md §5.6 listed seven; REVIEW.md Pass 2,
// finding 9: a furniture shop, a pharmacy, a gym, a wedding hall or a
// car-rental office had to pick "something else"). The dropdown is the
// shared API sector list itself (`sectors` above): the 15 demo sectors
// plus `other` as the escape hatch — so a sector can never exist in the
// demos and be missing from the form. An unpicked sector is sent as
// `other` — the API's unspecified bucket — never as a fabricated sector.
export const enquirySectors = sectors;
