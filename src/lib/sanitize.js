/**
 * Sanitasi teks buatan pengguna.
 * React sudah meng-escape output DOM, dan canvas.fillText tidak mengeksekusi markup,
 * namun karakter kontrol & karakter pembalik arah (bidi override) tetap bisa dipakai
 * untuk memalsukan tampilan teks, jadi dibuang di sini.
 */
// sengaja mencocokkan karakter kontrol
// oxlint-disable-next-line no-control-regex
const UNSAFE_CHARS = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g;

function limit(text, max) {
  // Array.from menghitung per code point sehingga emoji tidak terpotong setengah
  const chars = Array.from(text);
  return chars.length > max ? chars.slice(0, max).join('') : text;
}

/** Dipakai saat mengetik: buang karakter berbahaya + batasi panjang (tanpa trim). */
export function sanitizeInput(value, max) {
  return limit(String(value ?? '').normalize('NFC').replace(UNSAFE_CHARS, ''), max);
}

/** Dipakai saat menggambar: rapikan spasi berlebih. */
export function normalizeForRender(value, max) {
  return limit(sanitizeInput(value, max * 2).replace(/\s+/g, ' ').trim(), max);
}

export const MAX_CAPTION = 50;
export const MAX_DATE = 16;

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** "20 DEC 2026" */
export function formatDate(date = new Date()) {
  return `${String(date.getDate()).padStart(2, '0')} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}
