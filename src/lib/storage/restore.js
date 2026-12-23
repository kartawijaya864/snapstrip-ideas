import { templateIds } from '../../data/templates.js';
import { MAX_CAPTION, MAX_DATE, sanitizeInput } from '../sanitize.js';
import { restoreImage } from '../image/importImage.js';
import { PHOTO_COUNT } from '../strip/layout.js';
import { clampView } from '../strip/view.js';

/**
 * Data dari IndexedDB diperlakukan sebagai input TIDAK dipercaya
 * (bisa rusak/diubah lewat devtools/ekstensi): semua field divalidasi ulang
 * sebelum masuk ke state aplikasi.
 */
export function sanitizeSettings(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  return {
    templateId: templateIds.includes(r.templateId) ? r.templateId : templateIds[0],
    caption: sanitizeInput(typeof r.caption === 'string' ? r.caption : '', MAX_CAPTION),
    dateText: sanitizeInput(typeof r.dateText === 'string' ? r.dateText : '', MAX_DATE),
    fit: r.fit === 'contain' ? 'contain' : 'cover',
  };
}

export async function restorePhotos(blobs) {
  const list = Array.isArray(blobs) ? blobs.slice(0, PHOTO_COUNT) : [];
  const slots = await Promise.all(Array.from({ length: PHOTO_COUNT }, (_, i) => restoreImage(list[i])));
  return slots;
}

export function sanitizeViews(raw) {
  const list = Array.isArray(raw) ? raw : [];
  return Array.from({ length: PHOTO_COUNT }, (_, i) => clampView(list[i]));
}
