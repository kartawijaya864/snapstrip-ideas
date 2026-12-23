import { renderStrip } from './strip/renderStrip.js';
import { getLayout, EXPORT_SCALE } from './strip/layout.js';
import { loadFonts } from './fonts.js';

function makeCanvas(scale) {
  const L = getLayout();
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(L.width * scale);
  canvas.height = Math.round(L.height * scale);
  return canvas;
}

function toBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create image'))), type, quality);
  });
}

function drawables(state) {
  return state.photos.map((p) => p?.bitmap ?? null);
}

/**
 * Export PNG resolusi tinggi. Memakai renderStrip() yang SAMA dengan preview,
 * hanya skalanya lebih besar — itulah yang menjamin hasil = template yang dipilih.
 */
export async function exportStripPng(state) {
  await loadFonts();
  const canvas = makeCanvas(EXPORT_SCALE);
  renderStrip(canvas.getContext('2d'), { ...state, photos: drawables(state) }, EXPORT_SCALE);
  const blob = await toBlob(canvas, 'image/png');
  canvas.width = canvas.height = 0;
  return blob;
}

/** Thumbnail ringan (JPEG ~200px) untuk galeri. */
export async function makeThumbnail(state, scale = 0.25) {
  await loadFonts();
  const canvas = makeCanvas(scale);
  renderStrip(canvas.getContext('2d'), { ...state, photos: drawables(state) }, scale);
  const blob = await toBlob(canvas, 'image/jpeg', 0.82);
  canvas.width = canvas.height = 0;
  return blob;
}

export function exportFilename(templateId) {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `snapstrip-${templateId}-${stamp}.png`;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
