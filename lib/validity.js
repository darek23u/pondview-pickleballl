// Six calendar months, clamped to month end, in Philippine local time.
export function dates(stamp) {
  const d = new Date(Date.parse(stamp) + 8 * 3600000);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 7, 0));
  last.setUTCDate(Math.min(last.getUTCDate(), d.getUTCDate()));
  return { signedDate: d.toISOString().slice(0, 10), expiresOn: last.toISOString().slice(0, 10) };
}
export const expirySQL =
  "date(signed_at,'+8 hours','start of month','+6 months','+' || (min(cast(strftime('%d',signed_at,'+8 hours') as integer),cast(strftime('%d',signed_at,'+8 hours','start of month','+7 months','-1 day') as integer))-1) || ' days')";
