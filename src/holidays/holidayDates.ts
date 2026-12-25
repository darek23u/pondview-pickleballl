// Treat calendar days as UTC midnights after shifting the clock to Manila.
export const day = 86_400_000;
export const manilaOffset = 8 * 60 * 60 * 1000;

export function fixed(month: number, date: number) {
  return (year: number) => Date.UTC(year, month - 1, date);
}

export function sunday(month: number, occurrence: number) {
  return (year: number) => {
    const first = new Date(Date.UTC(year, month - 1, 1));
    const offset = (7 - first.getUTCDay()) % 7;
    return first.getTime() + (offset + 7 * (occurrence - 1)) * day;
  };
}

// Gregorian Easter (Meeus/Jones/Butcher).
export function easter(year: number) {
  const floor = Math.floor;
  const a = year % 19;
  const b = floor(year / 100);
  const c = year % 100;
  const d = floor(b / 4);
  const f = floor((b + 8) / 25);
  const g = floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * floor(c / 4) - h - (c % 4)) % 7;
  const m = floor((a + 11 * h + 22 * l) / 451);
  const value = h + l - 7 * m + 114;
  return Date.UTC(year, floor(value / 31) - 1, (value % 31) + 1);
}

// Published dates take precedence over browser calendar differences.
// https://www.chinahighlights.com/travelguide/festivals/when-chinese-new-year.htm
const lunarDates: Record<number, string> = {
  2026: '02-17', 2027: '02-06', 2028: '01-26', 2029: '02-13',
  2030: '02-03', 2031: '01-23', 2032: '02-11', 2033: '01-31',
  2034: '02-19', 2035: '02-08', 2036: '01-28', 2037: '02-15',
};

export function chineseNewYear(year: number) {
  if (lunarDates[year]) return Date.parse(year + '-' + lunarDates[year] + 'T00:00:00Z');
  const calendar = new Intl.DateTimeFormat('en-u-ca-chinese', {
    month: 'numeric', day: 'numeric', timeZone: 'Asia/Manila',
  });
  if (calendar.resolvedOptions().calendar === 'chinese') {
    for (let date = Date.UTC(year, 0, 21); date <= Date.UTC(year, 1, 21); date += day) {
      const parts = calendar.formatToParts(date);
      if (['month', 'day'].every(key => parts.some(p => p.type === key && p.value === '1'))) {
        return date;
      }
    }
  }
  return NaN;
}
