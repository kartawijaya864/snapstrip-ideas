/**
 * Pengaturan posisi manual foto di dalam bingkai.
 *  zoom : 1 .. 3   (1 = pas bingkai / sesuai mode fit)
 *  x, y : -1 .. 1  (0 = tengah; ±1 = geser sampai tepi foto menyentuh tepi bingkai)
 */
export const DEFAULT_VIEW = Object.freeze({ zoom: 1, x: 0, y: 0 });
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, fallback) => (Number.isFinite(v) ? v : fallback);

export function clampView(v) {
  const r = v && typeof v === 'object' ? v : {};
  return {
    zoom: clamp(num(r.zoom, 1), MIN_ZOOM, MAX_ZOOM),
    x: clamp(num(r.x, 0), -1, 1),
    y: clamp(num(r.y, 0), -1, 1),
  };
}

/**
 * Hitung posisi gambar di dalam kotak `r`. Dipakai renderer (preview + export)
 * DAN editor posisi, sehingga yang diatur = yang tersimpan.
 * Mengembalikan juga sisa ruang geser (ovX/ovY, dalam px logis) untuk drag.
 */
export function computePlacement(iw, ih, r, fit, view) {
  const v = clampView(view);
  const base = fit === 'contain' ? Math.min(r.w / iw, r.h / ih) : Math.max(r.w / iw, r.h / ih);
  const scale = base * v.zoom;
  const w = iw * scale;
  const h = ih * scale;
  const ovX = Math.max(0, (w - r.w) / 2);
  const ovY = Math.max(0, (h - r.h) / 2);
  return {
    x: r.x + (r.w - w) / 2 - v.x * ovX,
    y: r.y + (r.h - h) / 2 - v.y * ovY,
    w,
    h,
    ovX,
    ovY,
  };
}
