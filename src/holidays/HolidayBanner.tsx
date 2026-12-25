import { useEffect, useState } from 'react';
import { currentHoliday } from './holidays';
import { day, manilaOffset } from './holidayDates';
import './holiday-banner.css';

export function HolidayBanner() {
  const [holiday, setHoliday] = useState(() => currentHoliday());

  useEffect(() => {
    let timer: number;
    function refresh() {
      window.clearTimeout(timer);
      const now = Date.now();
      setHoliday(currentHoliday(now));
      timer = window.setTimeout(refresh, day - ((now + manilaOffset) % day));
    }
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  if (!holiday) return null;
  const { greeting, icon, highlight, background, accent } = holiday;
  const decoration = <img src={`/holidays/${icon}.svg`} alt="" width="80" height="82" />;
  const compact = greeting.join(' ').length < 26;
  return (
    <aside
      className="holiday-banner"
      data-icon={icon}
      style={{ backgroundImage: `radial-gradient(ellipse at center, ${highlight}, ${background})` }}
    >
      {decoration}
      <strong className={compact ? 'short-greeting' : ''}>
        {greeting[0]} <span style={{ color: accent }}>{greeting[1]}</span>
      </strong>
      {decoration}
    </aside>
  );
}
