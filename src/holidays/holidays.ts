import { day, manilaOffset, fixed, sunday, easter, chineseNewYear } from './holidayDates';

// before/after are additional days on either side of the occasion.
// The second phrase uses the accent color. Artwork lives in public/holidays.
export const holidays = [
  {
    name: 'New Year',
    date: fixed(1, 1), before: 1, after: 3,
    greeting: ['New Year.', 'New Rallies.'],
    icon: 'party', background: '#162044', highlight: '#344689', accent: '#ffd66c',
  },
  {
    name: 'Chinese New Year',
    date: chineseNewYear, before: 3, after: 2,
    greeting: ['Gong Xi', 'Fa Cai!'],
    icon: 'lantern', background: '#751527', highlight: '#bc3330', accent: '#ffde83',
  },
  {
    name: 'Valentine’s Day',
    date: fixed(2, 14), before: 4, after: 1,
    greeting: ['Love at', 'First Dink.'],
    icon: 'love', background: '#621635', highlight: '#aa3153', accent: '#ffd2ce',
  },
  {
    name: 'Holy Week',
    date: easter, before: 8, after: 0,
    greeting: ['Wishing You a', 'Peaceful Holy Week'],
    icon: 'palm', background: '#293830', highlight: '#45594a', accent: '#ecdbab',
  },
  {
    name: 'Labor Day',
    date: fixed(5, 1), before: 2, after: 1,
    greeting: ['Saludo sa', 'Manggagawang Pilipino!'],
    icon: 'work', background: '#103536', highlight: '#17615a', accent: '#ffd96c',
  },
  {
    name: 'Mother’s Day',
    date: sunday(5, 2), before: 2, after: 1,
    greeting: ['Happy Mother’s Day', 'to Our Court Queens!'],
    icon: 'flower', background: '#52213d', highlight: '#933956', accent: '#ffdcaa',
  },
  {
    name: 'Independence Day',
    date: fixed(6, 12), before: 3, after: 1,
    greeting: ['Maligayang Araw', 'ng Kalayaan!'],
    icon: 'sun', background: '#102954', highlight: '#24569c', accent: '#ffdb61',
  },
  {
    name: 'Father’s Day',
    date: sunday(6, 3), before: 2, after: 1,
    greeting: ['Happy Father’s Day', 'to Our MVPs!'],
    icon: 'dad', background: '#153453', highlight: '#1b586b', accent: '#ffdb86',
  },
  {
    name: 'Pickleball Day',
    date: fixed(8, 8), before: 2, after: 1,
    greeting: ['Happy', 'Pickleball Day!'],
    icon: 'sport', background: '#073b34', highlight: '#13705b', accent: '#e3fa77',
  },
  {
    name: 'Halloween',
    date: fixed(10, 31), before: 5, after: 0,
    greeting: ['Trick or Dink!', 'Happy Halloween'],
    icon: 'witch', background: '#27163c', highlight: '#58306e', accent: '#ffb55d',
  },
  {
    name: 'Christmas',
    date: fixed(12, 25), before: 7, after: 5,
    greeting: ['Merry', 'Christmas!'],
    icon: 'santa', background: '#092c24', highlight: '#18533f', accent: '#ffda75',
  },
] as const;

// Nearest occasion wins overlaps. Ties follow list order.
export function currentHoliday(now = Date.now()) {
  const today = Math.floor((now + manilaOffset) / day) * day;
  const year = new Date(today).getUTCFullYear();
  let winner: (typeof holidays)[number] | undefined;
  let closest = Infinity;
  for (const holiday of holidays) {
    const targetYear = holiday.icon === 'party' && today === Date.UTC(year, 11, 31)
      ? year + 1 : year;
    const delta = (today - holiday.date(targetYear)) / day;
    if (delta >= -holiday.before && delta <= holiday.after && Math.abs(delta) < closest) {
      winner = holiday;
      closest = Math.abs(delta);
    }
  }
  return winner;
}
