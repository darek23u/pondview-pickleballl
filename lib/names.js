// Allow letters including diacritics, spaces, and ordinary name punctuation.
export function validName(value) {
  if (typeof value !== 'string' || value.length > 120) return false;
  const s = value.trim();
  return s.length >= 2 && /^\p{L}[\p{L}\p{M} '’.-]*$/u.test(value);
}
