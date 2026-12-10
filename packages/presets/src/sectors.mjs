/**
 * One system, fifteen presets. Each preset describes a business pattern that
 * already exists in the market Lenu sells into; the demo engine reads this
 * table, so a demo is configuration plus a pattern, never a hand-written page.
 *
 * pattern: booking | ordering | catalogue | pipeline
 */

export const PATTERNS = ['booking', 'ordering', 'catalogue', 'pipeline'];

export const SECTORS = [
  {
    slug: 'clinic-booking', ar: 'عيادة', en: 'Clinic', pattern: 'booking',
    unitAr: 'كشف', unitEn: 'visit', slotMinutes: 20, leadHours: 2, capacity: 1,
    services: [
      { id: 'new', ar: 'كشف أول', en: 'First visit', minor: 30000, minutes: 30 },
      { id: 'follow', ar: 'متابعة', en: 'Follow-up', minor: 15000, minutes: 20 },
      { id: 'consult', ar: 'استشارة', en: 'Consultation', minor: 20000, minutes: 20 },
    ],
  },
  {
    slug: 'lab-booking', ar: 'معمل تحاليل', en: 'Medical lab', pattern: 'booking',
    unitAr: 'تحليل', unitEn: 'test', slotMinutes: 15, leadHours: 1, capacity: 3,
    services: [
      { id: 'cbc', ar: 'صورة دم كاملة', en: 'CBC', minor: 12000, minutes: 15 },
      { id: 'sugar', ar: 'سكر صائم', en: 'Fasting glucose', minor: 6000, minutes: 15 },
      { id: 'panel', ar: 'تحليل شامل', en: 'Full panel', minor: 45000, minutes: 25 },
    ],
  },
  {
    slug: 'furniture-catalogue', ar: 'أثاث', en: 'Furniture', pattern: 'catalogue',
    unitAr: 'قطعة', unitEn: 'piece', slotMinutes: 0, leadHours: 0, capacity: 6,
    services: [
      { id: 'sofa', ar: 'كنبة ثلاثية', en: 'Three-seat sofa', minor: 1450000, minutes: 0 },
      { id: 'table', ar: 'طاولة سفرة', en: 'Dining table', minor: 890000, minutes: 0 },
      { id: 'wardrobe', ar: 'دولاب', en: 'Wardrobe', minor: 1120000, minutes: 0 },
    ],
  },
  {
    slug: 'education-enrolment', ar: 'أكاديمية', en: 'Academy', pattern: 'booking',
    unitAr: 'مقعد', unitEn: 'seat', slotMinutes: 120, leadHours: 12, capacity: 12,
    services: [
      { id: 'arabic', ar: 'دورة عربية', en: 'Arabic course', minor: 95000, minutes: 120 },
      { id: 'math', ar: 'دورة رياضيات', en: 'Maths course', minor: 110000, minutes: 120 },
    ],
  },
  {
    slug: 'real-estate-lead-crm', ar: 'عقارات', en: 'Real estate', pattern: 'pipeline',
    unitAr: 'وحدة', unitEn: 'unit', slotMinutes: 0, leadHours: 0, capacity: 20,
    services: [
      { id: 'visit', ar: 'معاينة وحدة', en: 'Unit viewing', minor: 0, minutes: 45 },
      { id: 'reserve', ar: 'حجز مبدئي', en: 'Hold', minor: 500000, minutes: 0 },
    ],
  },
  {
    slug: 'automotive-inventory', ar: 'سيارات', en: 'Cars', pattern: 'catalogue',
    unitAr: 'سيارة', unitEn: 'car', slotMinutes: 0, leadHours: 0, capacity: 30,
    services: [
      { id: 'test-drive', ar: 'تجربة قيادة', en: 'Test drive', minor: 0, minutes: 30 },
      { id: 'reserve', ar: 'حجز عربون', en: 'Deposit', minor: 1000000, minutes: 0 },
    ],
  },
  {
    slug: 'hotel-direct-booking', ar: 'فندق', en: 'Hotel', pattern: 'booking',
    unitAr: 'ليلة', unitEn: 'night', slotMinutes: 1440, leadHours: 4, capacity: 8,
    services: [
      { id: 'single', ar: 'غرفة فردية', en: 'Single room', minor: 85000, minutes: 1440 },
      { id: 'double', ar: 'غرفة مزدوجة', en: 'Double room', minor: 120000, minutes: 1440 },
    ],
  },
  {
    slug: 'retail-hyper-catalogue', ar: 'هايبر ماركت', en: 'Hypermarket', pattern: 'catalogue',
    unitAr: 'صنف', unitEn: 'item', slotMinutes: 0, leadHours: 0, capacity: 200,
    services: [
      { id: 'basket', ar: 'سلة أسبوعية', en: 'Weekly basket', minor: 45000, minutes: 0 },
      { id: 'offer', ar: 'عرض الشهر', en: 'Offer of the month', minor: 29900, minutes: 0 },
    ],
  },
  {
    slug: 'gym-membership', ar: 'جيم', en: 'Gym', pattern: 'booking',
    unitAr: 'عضوية', unitEn: 'membership', slotMinutes: 60, leadHours: 2, capacity: 15,
    services: [
      { id: 'month', ar: 'شهر', en: 'One month', minor: 60000, minutes: 60 },
      { id: 'quarter', ar: '3 شهور', en: 'Three months', minor: 150000, minutes: 60 },
    ],
  },
  {
    slug: 'travel-booking', ar: 'سفر', en: 'Travel', pattern: 'booking',
    unitAr: 'رحلة', unitEn: 'trip', slotMinutes: 1440, leadHours: 24, capacity: 4,
    services: [
      { id: 'domestic', ar: 'رحلة داخلية', en: 'Domestic trip', minor: 350000, minutes: 1440 },
      { id: 'international', ar: 'رحلة خارجية', en: 'International trip', minor: 1900000, minutes: 1440 },
    ],
  },
  {
    slug: 'pharmacy-inventory', ar: 'صيدلية', en: 'Pharmacy', pattern: 'catalogue',
    unitAr: 'صنف', unitEn: 'item', slotMinutes: 0, leadHours: 0, capacity: 120,
    services: [
      { id: 'otc', ar: 'دواء بدون روشتة', en: 'Over the counter', minor: 4500, minutes: 0 },
      { id: 'chronic', ar: 'دواء مزمن', en: 'Chronic medicine', minor: 12000, minutes: 0 },
    ],
  },
  {
    slug: 'restaurant-ordering', ar: 'مطعم', en: 'Restaurant', pattern: 'ordering',
    unitAr: 'طلب', unitEn: 'order', slotMinutes: 0, leadHours: 0, capacity: 40,
    services: [
      { id: 'breakfast', ar: 'فطار', en: 'Breakfast', minor: 8500, minutes: 25 },
      { id: 'lunch', ar: 'غدا', en: 'Lunch', minor: 14000, minutes: 35 },
      { id: 'drinks', ar: 'مشروبات', en: 'Drinks', minor: 3500, minutes: 10 },
    ],
  },
  {
    slug: 'wedding-hall-booking', ar: 'قاعة أفراح', en: 'Wedding hall', pattern: 'booking',
    unitAr: 'حجز', unitEn: 'booking', slotMinutes: 1440, leadHours: 48, capacity: 1,
    services: [
      { id: 'evening', ar: 'حفل مسائي', en: 'Evening', minor: 2200000, minutes: 1440 },
      { id: 'afternoon', ar: 'حفل نهاري', en: 'Afternoon', minor: 1500000, minutes: 1440 },
    ],
  },
  {
    slug: 'car-rental-booking', ar: 'تأجير سيارات', en: 'Car rental', pattern: 'booking',
    unitAr: 'يوم', unitEn: 'day', slotMinutes: 1440, leadHours: 6, capacity: 6,
    services: [
      { id: 'economy', ar: 'اقتصادية', en: 'Economy', minor: 90000, minutes: 1440 },
      { id: 'suv', ar: 'عائلية', en: 'SUV', minor: 160000, minutes: 1440 },
    ],
  },
  {
    slug: 'printing-advertising', ar: 'مطبعة ودعاية', en: 'Printing', pattern: 'ordering',
    unitAr: 'طلب', unitEn: 'job', slotMinutes: 0, leadHours: 12, capacity: 20,
    services: [
      { id: 'cards', ar: 'كروت شخصية', en: 'Business cards', minor: 45000, minutes: 1440 },
      { id: 'banner', ar: 'بانر', en: 'Banner', minor: 90000, minutes: 2880 },
    ],
  },
];

export function sectorBySlug(slug) {
  const s = SECTORS.find((x) => x.slug === slug);
  if (!s) throw new Error(`unknown sector: ${slug}`);
  return s;
}

export function serviceById(sector, id) {
  const s = sector.services.find((x) => x.id === id);
  if (!s) throw new Error(`unknown service ${id} in ${sector.slug}`);
  return s;
}
