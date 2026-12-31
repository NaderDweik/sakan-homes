// What can be booked here, when, for how many people and for how much.
export interface Item {
  id: string;
  name: { en: string; ar: string };
  about: { en: string; ar: string };
  minutes: number;
  /** people per session */
  places: number;
  /** price for one person, in fils (1000 fils = 1 JOD) */
  fils: number;
  /** 0 is Sunday */
  weekdays: number[];
  /** start times in Amman, HH:MM */
  times: string[];
}
export interface Site {
  /** first letters of every booking code */
  code: string;
  /** where the demo keeps its data in the browser */
  store: string;
  name: { en: string; ar: string };
  desk: { en: string; ar: string };
  items: Item[];
}
export const site: Site = {
  code: 'SK',
  store: 'sakan-homes:api:',
  name: { en: 'Sakan Homes', ar: 'سكن هومز' },
  desk: { en: 'Office desk', ar: 'مكتب الاستقبال' },
  items: [
    {
      id: 'area-walk',
      name: { en: 'Neighbourhood walk', ar: 'جولة في الحي' },
      about: { en: 'An hour on foot: schools, parking, noise and where the bread is good.', ar: 'ساعة مشي: المدارس والمواقف والضجيج وأين الخبز الطيب.' },
      minutes: 60,
      places: 8,
      fils: 0,
      weekdays: [1, 3, 6],
      times: ['10:00', '12:00'],
    },
    {
      id: 'first-home',
      name: { en: 'First home hour', ar: 'ساعة البيت الأول' },
      about: { en: 'Fees, loans and papers in plain words, with time for questions.', ar: 'الرسوم والقروض والأوراق بكلمات بسيطة، مع وقت للأسئلة.' },
      minutes: 60,
      places: 10,
      fils: 0,
      weekdays: [0, 2, 4],
      times: ['17:00'],
    },
    {
      id: 'owners',
      name: { en: 'Owners’ hour', ar: 'ساعة المالكين' },
      about: { en: 'What your home could rent or sell for, and what to fix first.', ar: 'بكم يمكن تأجير البيت أو بيعه، وما الذي يُصلَح أولاً.' },
      minutes: 30,
      places: 2,
      fils: 0,
      weekdays: [1, 2, 3, 4],
      times: ['11:00', '11:30', '15:00'],
    },
  ],
};
