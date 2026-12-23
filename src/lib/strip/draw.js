/**
 * Primitif gambar murni (tanpa DOM) — dipakai semua tema.
 * Semua fungsi hanya memakai API CanvasRenderingContext2D standar
 * sehingga bisa dijalankan di browser maupun di Node (untuk pengujian).
 */
export const TAU = Math.PI * 2;
export const deg = (d) => (d * Math.PI) / 180;

/** PRNG deterministik: motif acak selalu sama pada preview dan export. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Persegi dengan sudut "digigit" ke dalam — gaya sertifikat/tiket jadul. */
export function notchRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w, y, r, Math.PI, Math.PI / 2, true);
  ctx.lineTo(x + w, y + h - r);
  ctx.arc(x + w, y + h, r, -Math.PI / 2, Math.PI, true);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x, y + h, r, 0, -Math.PI / 2, true);
  ctx.lineTo(x, y + r);
  ctx.arc(x, y, r, Math.PI / 2, 0, true);
  ctx.closePath();
}

/** Tepi bergelombang (scallop) seperti renda/kue. */
export function scallopRectPath(ctx, x, y, w, h, r) {
  const nx = Math.max(1, Math.round(w / (2 * r)));
  const ny = Math.max(1, Math.round(h / (2 * r)));
  const rx = w / (2 * nx);
  const ry = h / (2 * ny);
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let k = 0; k < nx; k++) ctx.arc(x + rx + 2 * rx * k, y, rx, Math.PI, 0, false);
  for (let k = 0; k < ny; k++) ctx.arc(x + w, y + ry + 2 * ry * k, ry, -Math.PI / 2, Math.PI / 2, false);
  for (let k = 0; k < nx; k++) ctx.arc(x + w - rx - 2 * rx * k, y + h, rx, 0, Math.PI, false);
  for (let k = 0; k < ny; k++) ctx.arc(x, y + h - ry - 2 * ry * k, ry, Math.PI / 2, (3 * Math.PI) / 2, false);
  ctx.closePath();
}

export function heartPath(ctx, cx, cy, size) {
  const s = size / 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.95);
  ctx.bezierCurveTo(cx - s * 1.45, cy + s * 0.05, cx - s * 1.15, cy - s * 1.1, cx - s * 0.5, cy - s * 0.85);
  ctx.bezierCurveTo(cx - s * 0.2, cy - s * 0.75, cx, cy - s * 0.5, cx, cy - s * 0.3);
  ctx.bezierCurveTo(cx, cy - s * 0.5, cx + s * 0.2, cy - s * 0.75, cx + s * 0.5, cy - s * 0.85);
  ctx.bezierCurveTo(cx + s * 1.15, cy - s * 1.1, cx + s * 1.45, cy + s * 0.05, cx, cy + s * 0.95);
  ctx.closePath();
}

/** Kilau 4 sudut (✦) dengan sisi cekung. */
export function sparklePath(ctx, cx, cy, r, pinch = 0.14) {
  const k = r * pinch;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + k, cy - k, cx + r, cy);
  ctx.quadraticCurveTo(cx + k, cy + k, cx, cy + r);
  ctx.quadraticCurveTo(cx - k, cy + k, cx - r, cy);
  ctx.quadraticCurveTo(cx - k, cy - k, cx, cy - r);
  ctx.closePath();
}

export function starPath(ctx, cx, cy, r, points = 5, inner = 0.48) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * inner;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function diamondPath(ctx, cx, cy, rx, ry = rx) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
}

export function circlePath(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
}

/** Bunga 5 kelopak. Mengisi petal, lalu pusat. */
export function drawFlower(ctx, cx, cy, r, petal, center) {
  ctx.fillStyle = petal;
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5 - Math.PI / 2;
    circlePath(ctx, cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.5);
    ctx.fill();
  }
  ctx.fillStyle = center;
  circlePath(ctx, cx, cy, r * 0.3);
  ctx.fill();
}

/** Pita. w = lebar total simpul-ke-ujung. */
export function drawBow(ctx, cx, cy, w, fill, shade, stroke) {
  const k = w / 120;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(k, k);
  ctx.lineJoin = 'round';

  // ekor pita
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx * 4, 4);
    ctx.lineTo(sx * 34, 56);
    ctx.lineTo(sx * 22, 50);
    ctx.lineTo(sx * 14, 62);
    ctx.lineTo(sx * -2, 6);
    ctx.closePath();
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // dua lengkung
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(sx * 26, -46, sx * 70, -44, sx * 62, 0);
    ctx.bezierCurveTo(sx * 70, 44, sx * 26, 46, 0, 0);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 3;
    ctx.stroke();
    // lipatan
    ctx.beginPath();
    ctx.moveTo(sx * 14, 0);
    ctx.quadraticCurveTo(sx * 40, -14, sx * 52, -2);
    ctx.strokeStyle = shade;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // simpul
  roundRectPath(ctx, -12, -15, 24, 30, 9);
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** Stiker: isi + garis tepi tebal berwarna (gaya stiker kertas). */
export function sticker(ctx, pathFn, { fill, outline = '#ffffff', outlineWidth = 8, shadow = 'rgba(0,0,0,0.18)' }) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.shadowColor = shadow;
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  pathFn();
  ctx.strokeStyle = outline;
  ctx.lineWidth = outlineWidth;
  ctx.stroke();
  ctx.shadowColor = 'transparent';
  pathFn();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

/** Bintik-bintik tekstur (butiran kertas / grain film). */
export function speckle(ctx, area, count, rand, colorFn, minR = 0.5, maxR = 1.5) {
  for (let i = 0; i < count; i++) {
    const x = area.x + rand() * area.w;
    const y = area.y + rand() * area.h;
    const r = minR + rand() * (maxR - minR);
    ctx.fillStyle = colorFn(rand());
    ctx.fillRect(x, y, r, r);
  }
}

/** Garis zig-zag/gelombang horizontal. */
export function wavePath(ctx, x1, x2, y, amp, wavelength) {
  ctx.beginPath();
  ctx.moveTo(x1, y);
  const steps = Math.max(2, Math.round((x2 - x1) / (wavelength / 2)));
  const dx = (x2 - x1) / steps;
  for (let i = 0; i < steps; i++) {
    const sign = i % 2 === 0 ? -1 : 1;
    ctx.quadraticCurveTo(x1 + dx * i + dx / 2, y + sign * amp * 2, x1 + dx * (i + 1), y);
  }
}
