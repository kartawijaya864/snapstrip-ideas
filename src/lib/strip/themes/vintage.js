import {
  deg, mulberry32, notchRectPath, sparklePath, diamondPath, roundRectPath, speckle,
} from '../draw.js';
import { FONT, spacedText, measureSpaced, fitText, drawLines } from '../text.js';

/**
 * SUNDAY ARCHIVE — album foto keluarga tahun 70-an.
 * Ciri: kertas krem berbutir, bingkai sertifikat bersudut gigitan,
 * foto ala polaroid yang agak miring + selotip, matahari kecil, cap tanggal tinta.
 */
const C = {
  paper: '#f3e7d2',
  paperEdge: '#dcc7a2',
  ink: '#5b4333',
  rust: '#b0502e',
  mat: '#fffaf0',
  tape: 'rgba(226,200,142,0.82)',
  tapeEdge: 'rgba(160,125,70,0.35)',
};

const TILT = [-1.1, 0.9, -0.7, 1.2];
// posisi selotip per bingkai: [x relatif (0..1), y relatif (0..1), sudut]
const TAPES = [
  [[0, 0, -40], [1, 0, 40]],
  [[0.5, 0, 0]],
  [[1, 0, 40], [0, 0, -40]],
  [[1, 0, 40], [0.5, 1, 0]],
];

function paintTape(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(deg(angle));
  const w = 104;
  const h = 32;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(w / 2, -h / 2);
  for (let i = 0; i <= 4; i++) ctx.lineTo(w / 2 + (i % 2 ? -3 : 3), -h / 2 + (h / 4) * i);
  ctx.lineTo(-w / 2, h / 2);
  for (let i = 4; i >= 0; i--) ctx.lineTo(-w / 2 + (i % 2 ? 3 : -3), -h / 2 + (h / 4) * i);
  ctx.closePath();
  ctx.shadowColor = 'rgba(60,40,15,0.25)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = C.tape;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = C.tapeEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  // kilap serat selotip
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(-w / 2 + 6, -h / 2 + 5, w - 12, 4);
  ctx.restore();
}

const theme = {
  id: 'vintage',
  palette: { placeholderBg: '#d8c3a2', placeholderInk: '#8a7156', photoBg: '#2b221b' },

  paintBackground(ctx, L) {
    const { width: W, height: H } = L;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#f6ead6');
    g.addColorStop(0.5, C.paper);
    g.addColorStop(1, '#eddcc0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // butiran kertas + serat
    const rand = mulberry32(1970);
    speckle(ctx, { x: 0, y: 0, w: W, h: H }, 2600, rand, (r) => `rgba(110,78,45,${0.05 + r * 0.14})`, 0.6, 1.8);
    ctx.lineWidth = 1;
    for (let i = 0; i < 70; i++) {
      const x = rand() * W;
      const y = rand() * H;
      ctx.strokeStyle = `rgba(130,95,55,${0.04 + rand() * 0.06})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 10 + rand() * 18, y + 6 - rand() * 12, x + 26 + rand() * 30, y + rand() * 10 - 5);
      ctx.stroke();
    }

    // tepi menua
    const hg = ctx.createLinearGradient(0, 0, W, 0);
    hg.addColorStop(0, 'rgba(120,80,35,0.28)');
    hg.addColorStop(0.07, 'rgba(120,80,35,0)');
    hg.addColorStop(0.93, 'rgba(120,80,35,0)');
    hg.addColorStop(1, 'rgba(120,80,35,0.28)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, W, H);

    // bingkai ganda bersudut gigitan
    ctx.strokeStyle = C.ink;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 3.5;
    notchRectPath(ctx, 22, 22, W - 44, H - 44, 28);
    ctx.stroke();
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.5;
    notchRectPath(ctx, 36, 36, W - 72, H - 72, 18);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // kilau kecil di sudut
    ctx.fillStyle = C.rust;
    for (const [x, y] of [[62, 62], [W - 62, 62], [62, H - 62], [W - 62, H - 62]]) {
      sparklePath(ctx, x, y, 9, 0.18);
      ctx.fill();
    }
  },

  paintHeader(ctx, L) {
    const cx = L.cx;
    // matahari
    ctx.save();
    ctx.translate(cx, 84);
    ctx.strokeStyle = C.rust;
    ctx.fillStyle = C.rust;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const r1 = 21;
      const r2 = i % 2 ? 27 : 31;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = C.ink;
    ctx.font = `700 27px ${FONT.sans}`;
    spacedText(ctx, 'SNAPSTRIP', cx, 146, 11, 'center');

    // pembatas dengan tulisan tengah
    ctx.font = `italic 500 17px ${FONT.serif}`;
    const label = 'Sunday Archive';
    const lw = ctx.measureText(label).width;
    ctx.fillStyle = C.rust;
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, 172);
    ctx.strokeStyle = C.ink;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * (lw / 2 + 16), 167);
      ctx.lineTo(cx + dir * (lw / 2 + 150), 167);
      ctx.stroke();
      diamondPath(ctx, cx + dir * (lw / 2 + 160), 167, 4);
      ctx.fillStyle = C.ink;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  },

  paintFrame(ctx, r, i, paintContent) {
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(deg(TILT[i % TILT.length]));
    ctx.translate(-cx, -cy);

    // kertas foto (mat) + bayangan
    const m = 14;
    ctx.shadowColor = 'rgba(70,42,15,0.38)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 9;
    ctx.fillStyle = C.mat;
    ctx.fillRect(r.x - m, r.y - m, r.w + m * 2, r.h + m * 2);
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(120,90,50,0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(r.x - m + 0.5, r.y - m + 0.5, r.w + m * 2 - 1, r.h + m * 2 - 1);

    // isi foto
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    paintContent(ctx, r);
    // warna sepia lembut + vinyet
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(190,140,80,0.2)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.globalCompositeOperation = 'source-over';
    const vg = ctx.createRadialGradient(cx, cy, r.h * 0.35, cx, cy, r.w * 0.62);
    vg.addColorStop(0, 'rgba(60,30,5,0)');
    vg.addColorStop(1, 'rgba(60,30,5,0.34)');
    ctx.fillStyle = vg;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.restore();

    // garis dalam
    ctx.strokeStyle = 'rgba(60,35,10,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);

    // selotip
    for (const [rx, ry, ang] of TAPES[i % TAPES.length]) {
      paintTape(ctx, r.x + r.w * rx + (rx === 0 ? 6 : rx === 1 ? -6 : 0), r.y + r.h * ry + (ry === 0 ? 4 : -4), ang);
    }
    ctx.restore();
  },

  paintFooter(ctx, L, s) {
    const { cx } = L;
    const y0 = L.footer.y;

    ctx.fillStyle = C.ink;
    const fit = fitText(ctx, s.caption, { maxWidth: 560, maxLines: 2, font: (n) => `italic 500 ${n}px ${FONT.serif}` });
    ctx.font = `italic 500 ${fit.size}px ${FONT.serif}`;
    const lh = fit.size * 1.2;
    const capY = y0 + (fit.lines.length > 1 ? 74 : 88);
    const lastY = drawLines(ctx, fit.lines, cx, capY, lh);

    // pembatas
    const dy = lastY + 24;
    ctx.strokeStyle = C.ink;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 90, dy);
    ctx.lineTo(cx - 14, dy);
    ctx.moveTo(cx + 14, dy);
    ctx.lineTo(cx + 90, dy);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.rust;
    diamondPath(ctx, cx, dy, 5);
    ctx.fill();

    // cap tanggal tinta
    const stampY = y0 + 190;
    ctx.save();
    ctx.translate(cx, stampY);
    ctx.rotate(deg(-3.5));
    ctx.font = `700 24px ${FONT.sans}`;
    const tw = measureSpaced(ctx, s.dateText, 5);
    const bw = Math.max(220, tw + 70);
    ctx.globalAlpha = 0.88;
    ctx.strokeStyle = C.rust;
    ctx.lineWidth = 3.5;
    roundRectPath(ctx, -bw / 2, -30, bw, 60, 6);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, -bw / 2 + 7, -23, bw - 14, 46, 3);
    ctx.stroke();
    ctx.fillStyle = C.rust;
    spacedText(ctx, s.dateText, 0, 9, 5, 'center');
    ctx.restore();

    ctx.fillStyle = C.ink;
    ctx.globalAlpha = 0.65;
    ctx.font = `500 13px ${FONT.sans}`;
    spacedText(ctx, 'A MOMENT WORTH KEEPING', cx, y0 + 268, 6, 'center');
    ctx.globalAlpha = 1;
  },

  paintForeground() {},
};

export default theme;
