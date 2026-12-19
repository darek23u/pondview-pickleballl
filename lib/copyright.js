// Use Philippine time on both the website and server.
export function copyrightYear(now = new Date()) {
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: 'Asia/Manila' }).format(now);
}
