import type { DemoMeta } from '../types';

export const meta: DemoMeta = {
  slug: 'sakan-homes',
  domain: 'sakanhomes.jo',
  name: { en: 'Sakan Homes', ar: 'سكن هومز' },
  type: { en: 'Apartment rentals & sales, Amman', ar: 'تأجير وبيع شقق في عمّان' },
  tagline: {
    en: 'Find the apartment that fits your life in Amman, with the numbers worked out first.',
    ar: 'اعثر على الشقة التي تناسب حياتك في عمّان، والأرقام محسوبة قبل أن تبدأ.',
  },
  brief: {
    en: 'Listings lived on Facebook groups and PDFs. Renters could not tell which areas fit their budget, buyers had no idea what a mortgage would cost each month, and viewings were arranged by a chain of phone calls that often ended in no-shows.',
    ar: 'كانت الإعلانات تتنقل بين مجموعات فيسبوك وملفات PDF. لا يعرف المستأجر أي المناطق تناسب ميزانيته، ولا يعرف المشتري قيمة القسط الشهري، وكانت المعاينات تُرتّب عبر سلسلة مكالمات تنتهي غالباً بموعد لم يحضره أحد.',
  },
  solution: {
    en: 'A calm, architectural site with filterable listings and a price slider, a saved shortlist you can compare side by side, floor plans and amenities for every flat, a mortgage and rent calculator, and a viewing picker that shows only real free slots.',
    ar: 'موقع هادئ بطابع معماري فيه إعلانات قابلة للتصفية مع شريط سعر، وقائمة مختصرة محفوظة للمقارنة جنباً إلى جنب، ومخططات وخدمات لكل شقة، وحاسبة للقسط والإيجار، وحجز معاينة يعرض المواعيد الفارغة فقط.',
  },
  features: {
    en: [
      'Filterable listings with a price slider and sort',
      'Saved favourites and side-by-side compare',
      'Floor plans, galleries and amenities per flat',
      'Mortgage and rent affordability calculator',
      'Viewing picker with real free slots',
      'Area matcher ranks Amman neighbourhoods by your priorities',
      'True monthly cost adds service fee, heating, water and commute to rent',
      'Rent or buy chart shows the year buying becomes cheaper',
      'Viewing checklist rates water, sun and noise for each flat',
      'Sun tool shows which rooms get direct light by direction and season',
      'Will it fit? drag furniture on each room plan, drawn to scale',
      'Moving planner counts every task back from moving day and saves your ticks',
      'Saved searches count new matches, and you can save any listing filter',
    ],
    ar: [
      'إعلانات قابلة للتصفية مع شريط سعر وترتيب',
      'مفضلة محفوظة ومقارنة جنباً إلى جنب',
      'مخططات وصور وخدمات لكل شقة',
      'حاسبة للقسط وقدرة الإيجار',
      'حجز معاينة مع مواعيد فارغة فعلياً',
      'مطابقة المنطقة ترتب أحياء عمّان حسب أولوياتك',
      'التكلفة الشهرية الحقيقية تضيف الخدمات والتدفئة والمياه والمواصلات إلى الإيجار',
      'رسم تأجير أم شراء يبين السنة التي يصبح فيها الشراء أرخص',
      'قائمة فحص المعاينة تقيّم ضغط المياه والضوء والضجيج لكل شقة',
      'أداة الشمس تبين أي الغرف تصلها أشعة الشمس حسب الجهة والفصل',
      'هل تتسع؟ اسحب الأثاث على مخطط كل غرفة بالمقياس',
      'مخطط الانتقال يحسب كل مهمة من يوم الانتقال ويحفظ علامات الإنجاز',
      'عمليات البحث المحفوظة تعد الشقق الجديدة، ويمكنك حفظ أي فلتر من الإعلانات',
    ],
  },
  views: ['', 'listings', 'property', 'compare', 'calc', 'visit', 'areas', 'true-cost', 'rent-buy', 'checklist', 'sun', 'fit', 'moving', 'searches'],
  pages: {
    en: ['Home', 'Listings', 'Property', 'Compare', 'Calculator', 'Viewings', 'Area matcher', 'True cost', 'Rent or buy', 'Viewing checklist', 'Sun exposure', 'Will it fit', 'Moving planner', 'Saved searches'],
    ar: ['الرئيسية', 'الإعلانات', 'تفاصيل الشقة', 'مقارنة', 'الحاسبة', 'المعاينات', 'مطابقة المنطقة', 'التكلفة الحقيقية', 'تأجير أم شراء', 'قائمة الفحص', 'الشمس في الشقة', 'هل تتسع', 'مخطط الانتقال', 'عمليات البحث المحفوظة'],
  },
  palette: [
    { name: { en: 'Green-black', ar: 'أخضر أسود' }, hex: '#0f1d19' },
    { name: { en: 'Brass', ar: 'نحاس' }, hex: '#b8924a' },
    { name: { en: 'Limestone', ar: 'حجر جيري' }, hex: '#f3efe6' },
    { name: { en: 'Sage', ar: 'مريمية' }, hex: '#6f8b7a' },
    { name: { en: 'Stone', ar: 'حجر' }, hex: '#d9d2c3' },
  ],
  fonts: [
    { role: { en: 'Headings', ar: 'العناوين' }, family: 'Gilda Display' },
    { role: { en: 'Body', ar: 'النصوص' }, family: 'Karla' },
    { role: { en: 'Arabic headings', ar: 'العناوين العربية' }, family: 'Amiri' },
    { role: { en: 'Arabic body', ar: 'النصوص العربية' }, family: 'Mada' },
  ],
  fontsUrl:
    'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Gilda+Display&family=Karla:wght@400;500;600;700&family=Mada:wght@400;500;600;700&display=swap',
  themeColor: '#f3efe6',
};
