// Copy for the area matcher. {n} is replaced by the match percentage.
const en = {
  kicker: 'Area matcher',
  title: 'Which area suits your life?',
  lead: 'Tell us what matters most. We rank the eight Amman areas we cover by how well they fit you. These are our agents’ rough ratings, not measured data.',
  legend: 'How much does each one matter?',
  factors: {
    value: 'Good value for money',
    quiet: 'Quiet streets',
    green: 'Green space',
    lively: 'Cafés and shops nearby',
    walk: 'Easy to walk around',
    family: 'Good for families',
  },
  levels: ['Not needed', 'Nice to have', 'Important', 'Must have'],
  resultTitle: 'Your ranking',
  match: '{n}% match',
  strong: 'Strong on:',
  none: 'Choose at least one priority to see your ranking.',
  homes: 'See homes',
  footLink: 'Area matcher',
  homeLink: 'Not sure which area? Try the area matcher',
};

export const strings: { en: typeof en; ar: typeof en } = {
  en,
  ar: {
    kicker: 'مطابقة المنطقة',
    title: 'أي منطقة تناسب حياتك؟',
    lead: 'أخبرنا بما يهمك أكثر. نرتب المناطق الثماني في عمّان التي نعمل فيها حسب مدى ملاءمتها لك. هذا تقييم تقريبي من وكلائنا، وليس بيانات مقاسة.',
    legend: 'ما مدى أهمية كل أمر بالنسبة لك؟',
    factors: {
      value: 'قيمة جيدة مقابل السعر',
      quiet: 'شوارع هادئة',
      green: 'مساحات خضراء',
      lively: 'مقاهٍ ومحلات قريبة',
      walk: 'سهولة التنقل سيراً',
      family: 'مناسبة للعائلات',
    },
    levels: ['غير مطلوب', 'جميل أن يتوفر', 'مهم', 'ضروري'],
    resultTitle: 'ترتيبك',
    match: 'توافق {n}%',
    strong: 'تتميز في:',
    none: 'اختر أولوية واحدة على الأقل لتظهر النتيجة.',
    homes: 'اعرض الشقق',
    footLink: 'مطابقة المنطقة',
    homeLink: 'لست متأكداً من المنطقة المناسبة؟ جرّب مطابقة المنطقة',
  },
};
