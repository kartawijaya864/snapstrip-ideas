// Font di-host sendiri (tanpa Google Fonts): lebih cepat, privat, dan cocok dengan CSP ketat.
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-700.css';
import '@fontsource/playfair-display/latin-500.css';
import '@fontsource/playfair-display/latin-500-italic.css';
import '@fontsource/dm-mono/latin-400.css';
import '@fontsource/dm-mono/latin-500.css';
import { REQUIRED_FONTS } from './strip/text.js';

let promise = null;

/**
 * Canvas TIDAK menunggu font web. Jika digambar sebelum font siap, teks memakai
 * font cadangan dan hasil download berbeda dari preview. Fungsi ini memastikan
 * semua font termuat lebih dulu (hasilnya di-cache).
 */
export function loadFonts() {
  if (!promise) {
    promise = Promise.all(REQUIRED_FONTS.map((f) => document.fonts.load(f)))
      .then(() => document.fonts.ready)
      .then(() => true)
      .catch(() => false);
  }
  return promise;
}
