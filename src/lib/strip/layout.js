/**
 * Geometri strip — SATU-SATUNYA sumber kebenaran ukuran.
 * Preview, thumbnail, dan file PNG hasil download memakai angka yang sama,
 * sehingga hasil simpan selalu identik dengan yang terlihat di layar.
 */
export const STRIP_WIDTH = 800;
export const PHOTO_COUNT = 4;

const PHOTO_X = 80;
const PHOTO_W = 640;
const PHOTO_H = 480; // rasio 4:3
const PHOTO_GAP = 48;
const HEADER_H = 190;
const FOOTER_H = 330;

export const STRIP_HEIGHT =
  HEADER_H + PHOTO_COUNT * PHOTO_H + (PHOTO_COUNT - 1) * PHOTO_GAP + FOOTER_H;

export const FRAME_RATIO = PHOTO_W / PHOTO_H; // 4:3

export const EXPORT_SCALE = 2; // PNG hasil download = 1600 x 5168 px

export function getLayout() {
  const photos = Array.from({ length: PHOTO_COUNT }, (_, i) => ({
    x: PHOTO_X,
    y: HEADER_H + i * (PHOTO_H + PHOTO_GAP),
    w: PHOTO_W,
    h: PHOTO_H,
  }));

  const footerY = HEADER_H + PHOTO_COUNT * PHOTO_H + (PHOTO_COUNT - 1) * PHOTO_GAP;

  return {
    width: STRIP_WIDTH,
    height: STRIP_HEIGHT,
    cx: STRIP_WIDTH / 2,
    header: { y: 0, h: HEADER_H },
    photos,
    footer: { y: footerY, h: FOOTER_H },
  };
}
