import font from './pdf-font.js';
import { dates } from './validity.js';

const encoder = new TextEncoder();
const ascii = (s) => encoder.encode(s);
const decode = (s) => {
  if (typeof Uint8Array.fromBase64 === 'function') return Uint8Array.fromBase64(s);
  const value = atob(s),
    bytes = new Uint8Array(value.length);
  for (let i = 0; i < value.length; i++) bytes[i] = value.charCodeAt(i);
  return bytes;
};
const hex = (n) => n.toString(16).padStart(4, '0');
const lookup = new Map(
  font.codepoints.map((point, i) => [
    String.fromCodePoint(point),
    { cid: hex(i + 1), width: font.widths[i] },
  ]),
);
const fontBytes = decode(font.font),
  gidBytes = decode(font.glyphs),
  unicodeBytes = decode(font.unicode);
const widths = font.widths.join(' ');
const charWidth = (ch) => lookup.get(ch)?.width ?? 0;
// Embed a font so accented names and the saved agreement are readable, without any
// external PDF service. If a character is outside the font, print its Unicode code
// point explicitly rather than silently changing a signed name.
const glyphs = (s) =>
  Array.from(String(s).normalize('NFC'), (ch) =>
    lookup.has(ch)
      ? ch
      : /\s/u.test(ch)
        ? ' '
        : '[U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') + ']',
  ).join('');
const encode = (s) => {
  let out = '';
  for (const ch of s) out += lookup.get(ch).cid;
  return out;
};
const utf16hex = (s) =>
  'FEFF' +
  String(s)
    .split('')
    .map((c) => hex(c.charCodeAt(0)))
    .join('');
function wrap(text, size, maxWidth) {
  return String(text)
    .split(/\r?\n/)
    .flatMap((paragraph) => {
      const lines = [];
      let line = '',
        lineWidth = 0;
      const limit = (maxWidth * 1000) / size,
        spaceWidth = lookup.get(' ').width;
      const measure = (s) => {
        let n = 0;
        for (const ch of s) {
          const found = lookup.get(ch);
          if (found) n += found.width;
          else for (const c of glyphs(ch)) n += charWidth(c);
        }
        return n;
      };
      for (const word of paragraph.trim().split(/\s+/)) {
        const w = measure(word);
        if (line && lineWidth + spaceWidth + w > limit) {
          lines.push(line);
          line = '';
          lineWidth = 0;
        }
        if (w <= limit) {
          if (line) {
            line += ' ';
            lineWidth += spaceWidth;
          }
          line += word;
          lineWidth += w;
          continue;
        }
        for (const ch of word) {
          const cw = measure(ch);
          if (line && lineWidth + cw > limit) {
            lines.push(line);
            line = '';
            lineWidth = 0;
          }
          line += ch;
          lineWidth += cw;
        }
      }
      lines.push(line);
      return lines;
    });
}
function storedAgreement(record) {
  if (typeof record.agreement !== 'string') return record.agreement;
  try {
    return JSON.parse(record.agreement);
  } catch {
    return record.agreement;
  }
}

// A small PDF 1.4 writer using precomputed font tables. The same saved snapshot
// produces the same document for email and the password-protected staff desk.
export function waiverPdf(record) {
  const agreement = storedAgreement(record);
  const stamp = record.signed_at;
  const { signedDate, expiresOn } = dates(stamp);
  const PAGE_W = 595.28,
    PAGE_H = 841.89,
    M = 48,
    W = PAGE_W - 2 * M;
  const DARK = '0.08 0.11 0.08',
    GOLD = '0.62 0.46 0.19',
    INK = '0.15 0.17 0.14',
    SOFT = '0.36 0.39 0.35';
  const pages = [];
  let current, y;
  const text = (s, size, x, at, color = INK) => {
    const display = glyphs(s);
    const actual = display === s ? '' : '/Span << /ActualText <' + utf16hex(s) + '> >> BDC ';
    current.push(
      actual +
        `${color} rg BT /F1 ${size} Tf 1 0 0 1 ${x.toFixed(2)} ${at.toFixed(2)} Tm <${encode(display)}> Tj ET` +
        (actual ? ' EMC' : ''),
    );
  };
  const rule = (at) => current.push(`${GOLD} RG 0.7 w ${M} ${at} m ${PAGE_W - M} ${at} l S`);
  const start = () => {
    current = [];
    pages.push(current);
    current.push(`${DARK} rg 0 ${PAGE_H - 83} ${PAGE_W} 83 re f`);
    text('PONDVIEW PICKLEBALL', 17, M, PAGE_H - 37, '0.95 0.84 0.60');
    text('RALLY. RECHARGE. REPEAT.', 9, M, PAGE_H - 57, '0.90 0.92 0.87');
    y = PAGE_H - 115;
  };
  function space(height) {
    if (y - height < 64) start();
  }
  function paragraph(s, size = 10.5, color = INK, after = 8) {
    const lines = wrap(s, size, W);
    for (const line of lines) {
      space(size + 4);
      text(line, size, M, y, color);
      y -= size + 4;
    }
    y -= after;
  }
  function section(s) {
    space(42);
    paragraph(s, 10, GOLD, 7);
  }
  start();
  paragraph('WAIVER AND RELEASE OF LIABILITY', 17, DARK, 4);
  paragraph('SIGNED PARTICIPANT AGREEMENT  |  ' + record.receipt, 10, SOFT, 14);
  rule(y + 4);
  y -= 15;
  section('PARTICIPANT DETAILS');
  paragraph('Participant: ' + record.participant, 11, INK, 3);
  paragraph('Signed electronically by: ' + record.signer, 11, INK, 3);
  paragraph(
    'Signing as: ' +
      (record.role === 'guardian'
        ? 'Parent or legal guardian'
        : record.role === 'adult'
          ? 'Adult participant'
          : record.role),
    10.5,
    INK,
    3,
  );
  paragraph('Email: ' + (record.email || 'Not recorded'), 10.5, INK, 3);
  paragraph(
    'Signed (PH): ' + signedDate + '    |    Valid through (PH): ' + expiresOn,
    10.5,
    INK,
    3,
  );
  paragraph('Signing timestamp (UTC): ' + stamp, 9, SOFT, 3);
  paragraph('Agreement version: ' + record.version, 9, SOFT, 16);
  section('AGREEMENT AS RECORDED');
  if (
    agreement &&
    typeof agreement === 'object' &&
    agreement.terms &&
    typeof agreement.terms === 'object'
  ) {
    for (const [heading, body] of Object.entries(agreement.terms)) {
      space(50);
      paragraph(heading, 10, GOLD, 2);
      paragraph(body);
    }
    if (agreement.privacy) {
      section('PRIVACY NOTICE');
      paragraph(agreement.privacy, 9.5, INK);
    }
    if (agreement.consent) {
      section('ELECTRONIC SIGNATURE CONSENT');
      paragraph(agreement.consent);
    }
  } else {
    // Older records may contain a plain-text snapshot. Never substitute new terms.
    paragraph(
      typeof agreement === 'string'
        ? agreement
        : JSON.stringify(agreement ?? 'No agreement text recorded'),
    );
  }
  space(90);
  rule(y + 2);
  y -= 18;
  section('ELECTRONIC SIGNATURE');
  paragraph(record.signer, 14, DARK, 3);
  paragraph('Recorded signing date (PH): ' + signedDate, 10, SOFT, 4);
  paragraph('Confirmation code: ' + record.receipt, 10, SOFT, 0);
  for (let i = 0; i < pages.length; i++) {
    current = pages[i];
    rule(45);
    text('Pondview Pickleball  |  ' + record.receipt + '  |  Signed agreement', 8, M, 30, SOFT);
    text(`Page ${i + 1} of ${pages.length}`, 8, PAGE_W - 100, 30, SOFT);
  }

  const chunks = [];
  const offsets = [0];
  let len = 0;
  const add = (b) => {
    if (typeof b === 'string') b = ascii(b);
    chunks.push(b);
    len += b.length;
  };
  add('%PDF-1.4\n');
  add(Uint8Array.of(37, 226, 227, 207, 211, 10));
  function object(n, body) {
    offsets[n] = len;
    add(n + ' 0 obj\n' + body + '\nendobj\n');
  }
  function stream(n, bytes, attrs = '') {
    offsets[n] = len;
    add(n + ' 0 obj\n<< /Length ' + bytes.length + ' ' + attrs + ' >>\nstream\n');
    add(bytes);
    add('\nendstream\nendobj\n');
  }
  const ids = pages.map((_, i) => 9 + 2 * i);
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(
    2,
    '<< /Type /Pages /Kids [' +
      ids.map((n) => n + ' 0 R').join(' ') +
      '] /Count ' +
      pages.length +
      ' >>',
  );
  object(
    3,
    '<< /Type /Font /Subtype /Type0 /BaseFont /DejaVuSans /Encoding /Identity-H /DescendantFonts [4 0 R] /ToUnicode 8 0 R >>',
  );
  object(
    4,
    '<< /Type /Font /Subtype /CIDFontType2 /BaseFont /DejaVuSans /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor 5 0 R /CIDToGIDMap 7 0 R /W [1 [' +
      widths +
      ']] >>',
  );
  object(
    5,
    '<< /Type /FontDescriptor /FontName /DejaVuSans /Flags 32 /FontBBox [' +
      font.bbox.join(' ') +
      '] /ItalicAngle 0 /Ascent ' +
      font.ascent +
      ' /Descent ' +
      font.descent +
      ' /CapHeight ' +
      font.ascent +
      ' /StemV 80 /FontFile2 6 0 R >>',
  );
  stream(6, fontBytes, '/Filter /FlateDecode /Length1 ' + font.length);
  stream(7, gidBytes, '/Filter /FlateDecode');
  stream(8, unicodeBytes, '/Filter /FlateDecode');
  for (let i = 0; i < pages.length; i++) {
    const n = ids[i];
    object(
      n,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${n + 1} 0 R >>`,
    );
    stream(n + 1, ascii(pages[i].join('\n')));
  }
  const xref = len;
  add('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n');
  for (const offset of offsets.slice(1)) add(String(offset).padStart(10, '0') + ' 00000 n \n');
  add('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  const result = new Uint8Array(len);
  let pos = 0;
  for (const part of chunks) {
    result.set(part, pos);
    pos += part.length;
  }
  return result;
}
export function encodePdf(bytes) {
  let binary = '';
  if (typeof bytes.toBase64 === 'function') return bytes.toBase64();
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
