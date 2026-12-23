import { getLayout } from './layout.js';
import { getTheme } from './themes/index.js';
import { FONT, spacedText } from './text.js';
import { roundRectPath } from './draw.js';
import { computePlacement } from './view.js';
import { MAX_CAPTION, MAX_DATE, normalizeForRender } from '../sanitize.js';

/**
 * Menggambar placeholder untuk bingkai kosong (ikon kamera + "PHOTO 01").
 */
function paintPlaceholder(ctx, r, index, palette) {
  ctx.fillStyle = palette.placeholderBg;
  ctx.fillRect(r.x, r.y, r.w, r.h);

  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2 - 16;
  ctx.save();
  ctx.strokeStyle = palette.placeholderInk;
  ctx.fillStyle = palette.placeholderInk;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  roundRectPath(ctx, cx - 44, cy - 26, 88, 62, 12);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy - 26);
  ctx.lineTo(cx - 14, cy - 38);
  ctx.lineTo(cx + 14, cy - 38);
  ctx.lineTo(cx + 20, cy - 26);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy + 5, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = `500 20px ${FONT.sans}`;
  spacedText(ctx, `PHOTO 0${index + 1}`, cx, cy + 84, 6, 'center');
  ctx.restore();
}

/**
 * Menggambar foto ke dalam kotak `r`.
 *  - 'cover'   : memenuhi bingkai (sisi berlebih terpotong) — default
 *  - 'contain' : seluruh foto terlihat (ada latar di sisi kosong)
 * `view` = zoom + geser manual dari pengguna. Dipakai preview & export.
 */
export function paintPhoto(ctx, img, r, fit, bg, view) {
  const iw = img.width;
  const ih = img.height;
  if (!iw || !ih) return false; // ImageBitmap sudah di-close / belum siap

  const p = computePlacement(iw, ih, r, fit, view);
  if (fit === 'contain') {
    ctx.fillStyle = bg;
    ctx.fillRect(r.x, r.y, r.w, r.h);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  try {
    ctx.drawImage(img, p.x, p.y, p.w, p.h);
  } catch {
    return false;
  }
  return true;
}

/**
 * RENDERER TUNGGAL.
 * Dipakai oleh preview, thumbnail template, galeri, dan file PNG hasil download.
 *
 * @param ctx   CanvasRenderingContext2D
 * @param state { templateId, photos: (drawable|null)[], caption, dateText, fit }
 * @param scale faktor skala terhadap koordinat logis (800 px lebar)
 */
export function renderStrip(ctx, state, scale = 1) {
  const L = getLayout();
  const theme = getTheme(state.templateId);
  const s = {
    caption: normalizeForRender(state.caption, MAX_CAPTION),
    dateText: normalizeForRender(state.dateText, MAX_DATE),
  };

  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  theme.paintBackground(ctx, L, s);
  theme.paintHeader(ctx, L, s);

  L.photos.forEach((rect, i) => {
    theme.paintFrame(ctx, rect, i, (c, r) => {
      const img = state.photos?.[i];
      if (!img || !paintPhoto(c, img, r, state.fit, theme.palette.photoBg, state.views?.[i])) {
        paintPlaceholder(c, r, i, theme.palette);
      }
    });
  });

  theme.paintFooter(ctx, L, s);
  theme.paintForeground(ctx, L, s);
  ctx.restore();
}
