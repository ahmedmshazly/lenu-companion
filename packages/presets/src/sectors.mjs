/**
 * One system, fifteen presets. Each preset describes a business pattern that
 * already exists in the market Lenu sells into; the demo engine reads this
 * table, so a demo is configuration plus a pattern, never a hand-written page.
 *
 * pattern: booking | ordering | catalogue | pipeline
 * group:   the section a line belongs to, so a menu or a shelf is read in
 *          sections instead of one flat list
 * dealMinor: for pipeline sectors, the value of an average closed deal. A
 *          viewing is free, so the sector's first service cannot stand in for it.
 */

export const PATTERNS = ['booking', 'ordering', 'catalogue', 'pipeline'];

export const SECTORS = [
  {
    slug: 'clinic-booking', ar: 'عيادة', en: 'Clinic', pattern: 'booking',
    unitAr: 'كشف', unitEn: 'visit', slotMinutes: 20, leadHours: 2, capacity: 1,
    services: [
      { id: 'new', ar: 'كشف أول', en: 'First visit', minor: 30000, minutes: 30, group: 'الكشف' },
      { id: 'follow', ar: 'متابعة', en: 'Follow-up', minor: 15000, minutes: 20, group: 'الكشف' },
      { id: 'consult', ar: 'استشارة', en: 'Consultation', minor: 20000, minutes: 20, group: 'الكشف' },
      { id: 'dressing', ar: 'تغيير غيار', en: 'Dressing change', minor: 8000, minutes: 20, group: 'إجراءات' },
      { id: 'vaccine', ar: 'تطعيم', en: 'Vaccination', minor: 12000, minutes: 20, group: 'إجراءات' },
      { id: 'report', ar: 'تقرير طبي', en: 'Medical report', minor: 25000, minutes: 20, group: 'إجراءات' },
    ],
  },
  {
    slug: 'lab-booking', ar: 'معمل تحاليل', en: 'Medical lab', pattern: 'booking',
    unitAr: 'تحليل', unitEn: 'test', slotMinutes: 15, leadHours: 1, capacity: 3,
    services: [
      { id: 'cbc', ar: 'صورة دم كاملة', en: 'CBC', minor: 12000, minutes: 15, group: 'تحاليل' },
      { id: 'sugar', ar: 'سكر صائم', en: 'Fasting glucose', minor: 6000, minutes: 15, group: 'تحاليل' },
      { id: 'lipid', ar: 'دهون الدم', en: 'Lipid profile', minor: 18000, minutes: 15, group: 'تحاليل' },
      { id: 'liver', ar: 'وظائف كبد', en: 'Liver function', minor: 22000, minutes: 15, group: 'تحاليل' },
      { id: 'thyroid', ar: 'وظائف غدة درقية', en: 'Thyroid function', minor: 26000, minutes: 15, group: 'هرمونات' },
      { id: 'vitd', ar: 'فيتامين د', en: 'Vitamin D', minor: 35000, minutes: 15, group: 'هرمونات' },
      { id: 'panel', ar: 'تحليل شامل', en: 'Full panel', minor: 45000, minutes: 25, group: 'باقات' },
    ],
  },
  {
    slug: 'furniture-catalogue', ar: 'أثاث', en: 'Furniture', pattern: 'catalogue',
    unitAr: 'قطعة', unitEn: 'piece', slotMinutes: 0, leadHours: 0, capacity: 6,
    services: [
      { id: 'sofa', ar: 'كنبة ثلاثية', en: 'Three-seat sofa', minor: 1450000, minutes: 0, group: 'غرف الجلوس', blurb: 'قماش كتان، هيكل زان، ٢١٠ سم' },
      { id: 'armchair', ar: 'فوتيه', en: 'Armchair', minor: 480000, minutes: 0, group: 'غرف الجلوس', blurb: 'قماش قطيفة، هيكل خشب' },
      { id: 'table', ar: 'طاولة سفرة', en: 'Dining table', minor: 890000, minutes: 0, group: 'السفرة', blurb: 'خشب موسكي، ٦ كراسي، ١٦٠ سم' },
      { id: 'sideboard', ar: 'بوفيه', en: 'Sideboard', minor: 760000, minutes: 0, group: 'السفرة', blurb: '٣ أبواب، ١٨٠ سم' },
      { id: 'wardrobe', ar: 'دولاب', en: 'Wardrobe', minor: 1120000, minutes: 0, group: 'غرف النوم', blurb: '٣ أبواب، مرآة، ٢٢٠ سم' },
      { id: 'bed', ar: 'سرير كينج', en: 'King bed', minor: 1650000, minutes: 0, group: 'غرف النوم', blurb: 'خشب زان، ١٨٠×٢٠٠' },
      { id: 'chair', ar: 'كرسي مكتب', en: 'Office chair', minor: 320000, minutes: 0, group: 'المكتب المنزلي', blurb: 'ظهر شبكي، مسند قطني' },
      { id: 'shelf', ar: 'وحدة رفوف', en: 'Shelving unit', minor: 540000, minutes: 0, group: 'المكتب المنزلي', blurb: '٥ رفوف، ١٨٠ سم' },
    ],
  },
  {
    slug: 'education-enrolment', ar: 'أكاديمية', en: 'Academy', pattern: 'booking',
    unitAr: 'مقعد', unitEn: 'seat', slotMinutes: 120, leadHours: 12, capacity: 12,
    services: [
      { id: 'arabic', ar: 'دورة عربية', en: 'Arabic course', minor: 95000, minutes: 120, group: 'لغات' },
      { id: 'english', ar: 'دورة إنجليزي', en: 'English course', minor: 105000, minutes: 120, group: 'لغات' },
      { id: 'math', ar: 'دورة رياضيات', en: 'Maths course', minor: 110000, minutes: 120, group: 'مواد' },
      { id: 'science', ar: 'دورة علوم', en: 'Science course', minor: 120000, minutes: 120, group: 'مواد' },
      { id: 'code', ar: 'دورة برمجة', en: 'Coding course', minor: 160000, minutes: 120, group: 'مهارات' },
    ],
  },
  {
    slug: 'real-estate-lead-crm', ar: 'عقارات', en: 'Real estate', pattern: 'pipeline',
    unitAr: 'وحدة', unitEn: 'unit', slotMinutes: 0, leadHours: 0, capacity: 20,
    dealMinor: 320000000,
    services: [
      { id: 'visit', ar: 'معاينة وحدة', en: 'Unit viewing', minor: 0, minutes: 45, group: 'المعاينة' },
      { id: 'reserve', ar: 'حجز مبدئي', en: 'Hold', minor: 500000, minutes: 0, group: 'التعاقد' },
      { id: 'contract', ar: 'تعاقد', en: 'Contract', minor: 5000000, minutes: 0, group: 'التعاقد' },
      { id: 'handover', ar: 'تسليم وحدة', en: 'Handover', minor: 2500000, minutes: 0, group: 'التعاقد' },
    ],
  },
  {
    slug: 'automotive-inventory', ar: 'سيارات', en: 'Cars', pattern: 'catalogue',
    unitAr: 'سيارة', unitEn: 'car', slotMinutes: 0, leadHours: 0, capacity: 30,
    services: [
      { id: 'test-drive', ar: 'تجربة قيادة', en: 'Test drive', minor: 0, minutes: 30, group: 'خدمات' },
      { id: 'reserve', ar: 'حجز عربون', en: 'Deposit', minor: 1000000, minutes: 0, group: 'خدمات' },
      { id: 'corolla', ar: 'تويوتا كورولا', en: 'Toyota Corolla', minor: 85000000, minutes: 0, group: 'ملاكي', blurb: '٢٠٢٥، أوتوماتيك، ٣٤٠٠٠ كم' },
      { id: 'tiguan', ar: 'فولكس تيغوان', en: 'VW Tiguan', minor: 145000000, minutes: 0, group: 'ملاكي', blurb: '٢٠٢٤، فبريكا، ١٨٠٠٠ كم' },
      { id: 'i10', ar: 'هيونداي i10', en: 'Hyundai i10', minor: 42000000, minutes: 0, group: 'ملاكي', blurb: '٢٠٢٣، مانيوال، ٥٢٠٠٠ كم' },
      { id: 'pickup', ar: 'بيك أب', en: 'Pickup', minor: 65000000, minutes: 0, group: 'نقل', blurb: '٢٠٢٢، ديزل، ٩١٠٠٠ كم' },
    ],
  },
  {
    slug: 'hotel-direct-booking', ar: 'فندق', en: 'Hotel', pattern: 'booking',
    unitAr: 'ليلة', unitEn: 'night', slotMinutes: 1440, leadHours: 4, capacity: 8,
    services: [
      { id: 'single', ar: 'غرفة فردية', en: 'Single room', minor: 85000, minutes: 1440, group: 'غرف' },
      { id: 'double', ar: 'غرفة مزدوجة', en: 'Double room', minor: 120000, minutes: 1440, group: 'غرف' },
      { id: 'triple', ar: 'غرفة ثلاثية', en: 'Triple room', minor: 165000, minutes: 1440, group: 'غرف' },
      { id: 'suite', ar: 'سويت', en: 'Suite', minor: 240000, minutes: 1440, group: 'أجنحة' },
    ],
  },
  {
    slug: 'retail-hyper-catalogue', ar: 'هايبر ماركت', en: 'Hypermarket', pattern: 'catalogue',
    unitAr: 'صنف', unitEn: 'item', slotMinutes: 0, leadHours: 0, capacity: 200,
    services: [
      { id: 'basket', ar: 'سلة أسبوعية', en: 'Weekly basket', minor: 45000, minutes: 0, group: 'عروض', blurb: '١٢ صنف أساسي' },
      { id: 'offer', ar: 'عرض الشهر', en: 'Offer of the month', minor: 29900, minutes: 0, group: 'عروض', blurb: 'مخبوزات ومنظفات' },
      { id: 'rice', ar: 'أرز مصري ٥ كجم', en: 'Rice 5kg', minor: 18500, minutes: 0, group: 'بقالة', blurb: 'أرز حبة قصيرة' },
      { id: 'oil', ar: 'زيت ذرة ٣ لتر', en: 'Corn oil 3L', minor: 32000, minutes: 0, group: 'بقالة', blurb: 'عبوة ٣ لتر' },
      { id: 'sugar', ar: 'سكر ٢ كجم', en: 'Sugar 2kg', minor: 8000, minutes: 0, group: 'بقالة', blurb: 'سكر أبيض معبأ' },
      { id: 'pasta', ar: 'مكرونة ٤ أكياس', en: 'Pasta 4 packs', minor: 6500, minutes: 0, group: 'بقالة', blurb: '٤٠٠ جم للكيس' },
      { id: 'detergent', ar: 'مسحوق غسيل', en: 'Laundry powder', minor: 27000, minutes: 0, group: 'منظفات', blurb: '٤ كجم، رائحة لافندر' },
    ],
  },
  {
    slug: 'gym-membership', ar: 'جيم', en: 'Gym', pattern: 'booking',
    unitAr: 'عضوية', unitEn: 'membership', slotMinutes: 60, leadHours: 2, capacity: 15,
    services: [
      { id: 'month', ar: 'شهر', en: 'One month', minor: 60000, minutes: 60, group: 'عضويات' },
      { id: 'quarter', ar: '٣ شهور', en: 'Three months', minor: 150000, minutes: 60, group: 'عضويات' },
      { id: 'half', ar: '٦ شهور', en: 'Six months', minor: 270000, minutes: 60, group: 'عضويات' },
      { id: 'year', ar: 'سنة', en: 'One year', minor: 480000, minutes: 60, group: 'عضويات' },
      { id: 'pt', ar: 'حصة تدريب شخصي', en: 'Personal training', minor: 25000, minutes: 60, group: 'تدريب' },
    ],
  },
  {
    slug: 'travel-booking', ar: 'سفر', en: 'Travel', pattern: 'booking',
    unitAr: 'رحلة', unitEn: 'trip', slotMinutes: 1440, leadHours: 24, capacity: 4,
    services: [
      { id: 'domestic', ar: 'رحلة داخلية', en: 'Domestic trip', minor: 350000, minutes: 1440, group: 'رحلات' },
      { id: 'international', ar: 'رحلة خارجية', en: 'International trip', minor: 1900000, minutes: 1440, group: 'رحلات' },
      { id: 'umrah', ar: 'عمرة', en: 'Umrah package', minor: 850000, minutes: 1440, group: 'باقات' },
      { id: 'visa', ar: 'تأشيرة', en: 'Visa', minor: 220000, minutes: 1440, group: 'خدمات' },
    ],
  },
  {
    slug: 'pharmacy-inventory', ar: 'صيدلية', en: 'Pharmacy', pattern: 'catalogue',
    unitAr: 'صنف', unitEn: 'item', slotMinutes: 0, leadHours: 0, capacity: 120,
    services: [
      { id: 'otc', ar: 'دواء بدون روشتة', en: 'Over the counter', minor: 4500, minutes: 0, group: 'أدوية', blurb: 'مسكن، علبة ٢٠ قرص' },
      { id: 'chronic', ar: 'دواء مزمن', en: 'Chronic medicine', minor: 12000, minutes: 0, group: 'أدوية', blurb: 'علبة شهرية' },
      { id: 'insulin', ar: 'أنسولين', en: 'Insulin', minor: 38000, minutes: 0, group: 'أدوية', blurb: 'قلم ٣ مل، يُحفظ بالتبريد' },
      { id: 'vitamins', ar: 'فيتامينات', en: 'Vitamins', minor: 15000, minutes: 0, group: 'مكملات', blurb: '٣٠ كبسولة' },
      { id: 'baby', ar: 'مستلزمات أطفال', en: 'Baby care', minor: 9500, minutes: 0, group: 'مستلزمات', blurb: 'حفاضات، عبوة صغيرة' },
    ],
  },
  {
    slug: 'restaurant-ordering', ar: 'مطعم', en: 'Restaurant', pattern: 'ordering',
    unitAr: 'طلب', unitEn: 'order', slotMinutes: 0, leadHours: 0, capacity: 40,
    services: [
      { id: 'breakfast', ar: 'فطار شرقي', en: 'Oriental breakfast', minor: 8500, minutes: 25, group: 'فطار' },
      { id: 'fuul', ar: 'فول وطعمية', en: 'Foul and falafel', minor: 5500, minutes: 20, group: 'فطار' },
      { id: 'omelette', ar: 'عجة بالجبن', en: 'Cheese omelette', minor: 6500, minutes: 20, group: 'فطار' },
      { id: 'lunch', ar: 'وجبة كبدة', en: 'Liver plate', minor: 14000, minutes: 35, group: 'غداء' },
      { id: 'grill', ar: 'مشويات مشكلة', en: 'Mixed grill', minor: 26000, minutes: 40, group: 'غداء' },
      { id: 'koshary', ar: 'كشري', en: 'Koshary', minor: 7000, minutes: 25, group: 'غداء' },
      { id: 'molokhia', ar: 'ملوخية بالفراخ', en: 'Molokhia with chicken', minor: 12000, minutes: 35, group: 'غداء' },
      { id: 'mango', ar: 'عصير مانجو', en: 'Mango juice', minor: 3500, minutes: 10, group: 'مشروبات' },
      { id: 'tea', ar: 'شاي بالنعناع', en: 'Mint tea', minor: 1500, minutes: 7, group: 'مشروبات' },
      { id: 'coffee', ar: 'قهوة تركي', en: 'Turkish coffee', minor: 2000, minutes: 7, group: 'مشروبات' },
    ],
  },
  {
    slug: 'wedding-hall-booking', ar: 'قاعة أفراح', en: 'Wedding hall', pattern: 'booking',
    unitAr: 'حجز', unitEn: 'booking', slotMinutes: 1440, leadHours: 48, capacity: 1,
    services: [
      { id: 'evening', ar: 'حفل مسائي', en: 'Evening', minor: 2200000, minutes: 1440, group: 'قاعات' },
      { id: 'afternoon', ar: 'حفل نهاري', en: 'Afternoon', minor: 1500000, minutes: 1440, group: 'قاعات' },
      { id: 'fullday', ar: 'يوم كامل', en: 'Full day', minor: 3200000, minutes: 1440, group: 'قاعات' },
    ],
  },
  {
    slug: 'car-rental-booking', ar: 'تأجير سيارات', en: 'Car rental', pattern: 'booking',
    unitAr: 'يوم', unitEn: 'day', slotMinutes: 1440, leadHours: 6, capacity: 6,
    services: [
      { id: 'economy', ar: 'اقتصادية', en: 'Economy', minor: 90000, minutes: 1440, group: 'فئات' },
      { id: 'suv', ar: 'عائلية', en: 'SUV', minor: 160000, minutes: 1440, group: 'فئات' },
      { id: 'van', ar: 'ميني باص', en: 'Minibus', minor: 240000, minutes: 1440, group: 'فئات' },
      { id: 'driver', ar: 'مع سائق', en: 'With driver', minor: 130000, minutes: 1440, group: 'إضافات' },
    ],
  },
  {
    slug: 'printing-advertising', ar: 'مطبعة ودعاية', en: 'Printing', pattern: 'ordering',
    unitAr: 'طلب', unitEn: 'job', slotMinutes: 0, leadHours: 12, capacity: 20,
    services: [
      { id: 'cards', ar: 'كروت شخصية', en: 'Business cards', minor: 45000, minutes: 1440, group: 'مطبوعات' },
      { id: 'sticker', ar: 'استيكر', en: 'Stickers', minor: 32000, minutes: 1440, group: 'مطبوعات' },
      { id: 'brochure', ar: 'بروشور ٣ طيات', en: 'Trifold brochure', minor: 78000, minutes: 2880, group: 'مطبوعات' },
      { id: 'banner', ar: 'بانر', en: 'Banner', minor: 90000, minutes: 2880, group: 'دعاية' },
      { id: 'tshirt', ar: 'طباعة تيشيرت', en: 'T-shirt print', minor: 65000, minutes: 1440, group: 'دعاية' },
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

/** Services grouped into the sections a person actually reads them in. */
export function groupedServices(sector) {
  const out = [];
  for (const sv of sector.services) {
    const name = sv.group ?? sector.unitAr;
    const last = out[out.length - 1];
    if (last && last.name === name) last.services.push(sv);
    else out.push({ name, services: [sv] });
  }
  return out;
}

/** The value of an average closed deal: explicit for pipeline sectors, else the dearest service. */
export function dealValue(sector) {
  if (Number.isInteger(sector.dealMinor)) return sector.dealMinor;
  return sector.services.reduce((max, s) => (s.minor > max ? s.minor : max), 0);
}
