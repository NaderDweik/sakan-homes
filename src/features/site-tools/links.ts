// Links in the tools row of the footer. Each tool adds one line.
export interface ToolLink { hash: string; en: string; ar: string }

export const toolLinks: ToolLink[] = [
  { hash: '#/comfort', en: 'Comfort settings', ar: 'إعدادات الراحة' },
  { hash: '#/offline', en: 'Use offline', ar: 'الاستخدام دون إنترنت' },
  { hash: '#/privacy', en: 'Your data', ar: 'بياناتك' },
  { hash: '#/lease', en: 'Lease explainer', ar: 'شارح عقد الإيجار' },
  { hash: '#/shortlist', en: 'Share shortlist', ar: 'القائمة المختصرة' },
  { hash: '#/recap', en: 'Home hunt recap', ar: 'ملخص بحث السكن' },
  { hash: '#/sessions', en: 'Open sessions', ar: 'جلسات مفتوحة' },
  { hash: '#/manage', en: 'My session booking', ar: 'حجز الجلسة' },
  { hash: '#/desk', en: 'Team sign-in', ar: 'دخول الفريق' },
];
