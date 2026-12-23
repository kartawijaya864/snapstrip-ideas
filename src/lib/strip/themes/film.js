import {
  mulberry32, roundRectPath, sparklePath, speckle, circlePath,
} from '../draw.js';
import { FONT, spacedText, measureSpaced, fitText, drawLines } from '../text.js';

/**
 * AFTER HOURS — rol film 35mm yang dipotret larut malam.
 * Ciri: lubang sprocket + kode tepi film, bulan sabit neon, vinyet & light-leak,
 * dan antarmuka viewfinder kamera yang BERBEDA di tiap frame (REC, ISO, fokus, dst).
 */
const C = {
  base: '#14100e',
  amber: '#f2a33a',
  cream: '#efe2c8',
  red: '#e5493a',
  green: '#6fd08c',
};

function triangle(ctx, x, y, s, dir = 1) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.lineTo(x + dir * s * 1.5, y);
  ctx.lineTo(x, y + s);
  ctx.closePath();
}

function brackets(ctx, r, inset, len, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'square';
  const x1 = r.x + inset;
  const y1 = r.y + inset;
  const x2 = r.x + r.w - inset;
  const y2 = r.y + r.h - inset;
  ctx.beginPath();
  ctx.moveTo(x1, y1 + len); ctx.lineTo(x1, y1); ctx.lineTo(x1 + len, y1);
  ctx.moveTo(x2 - len, y1); ctx.lineTo(x2, y1); ctx.lineTo(x2, y1 + len);
  ctx.moveTo(x1, y2 - len); ctx.lineTo(x1, y2); ctx.lineTo(x1 + len, y2);
  ctx.moveTo(x2 - len, y2); ctx.lineTo(x2, y2); ctx.lineTo(x2, y2 - len);
  ctx.stroke();
}

function hudText(ctx, text, x, y, align = 'left', color = C.cream) {
  ctx.save();
  ctx.font = `500 20px ${FONT.mono}`;
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 6;
  ctx.fillStyle = color;
  spacedText(ctx, text, x, y, 2, align);
  ctx.restore();
}

// HUD viewfinder berbeda untuk tiap frame
const huds = [
  // 0 — merekam
  (ctx, r) => {
    ctx.fillStyle = C.red;
    circlePath(ctx, r.x + 46, r.y + 53, 9);
    ctx.fill();
    hudText(ctx, 'REC  00:00:01', r.x + 66, r.y + 60);
    hudText(ctx, 'ISO 400', r.x + 40, r.y + r.h - 40);
    hudText(ctx, 'AWB', r.x + r.w - 40, r.y + r.h - 40, 'right');
  },
  // 1 — eksposur + baterai
  (ctx, r) => {
    hudText(ctx, 'f/1.8   1/125', r.x + 40, r.y + 60);
    const bx = r.x + r.w - 98;
    const by = r.y + 42;
    ctx.strokeStyle = C.cream;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(bx, by, 50, 22);
    ctx.fillStyle = C.cream;
    ctx.fillRect(bx + 50, by + 7, 5, 8);
    for (let k = 0; k < 3; k++) ctx.fillRect(bx + 4 + k * 15, by + 4, 12, 14);
    hudText(ctx, '35MM', r.x + 40, r.y + r.h - 40);
  },
  // 2 — skala exposure meter
  (ctx, r) => {
    hudText(ctx, 'NIGHT MODE', r.x + 40, r.y + 60);
    const y = r.y + r.h - 52;
    const cx = r.x + r.w / 2;
    ctx.strokeStyle = C.cream;
    ctx.lineWidth = 2;
    for (let k = -6; k <= 6; k++) {
      ctx.beginPath();
      ctx.moveTo(cx + k * 22, y);
      ctx.lineTo(cx + k * 22, y - (k % 3 === 0 ? 20 : 11));
      ctx.stroke();
    }
    ctx.fillStyle = C.amber;
    triangle(ctx, cx - 7, y + 12, 8, 0);
    ctx.beginPath();
    ctx.moveTo(cx - 8, y + 20);
    ctx.lineTo(cx + 8, y + 20);
    ctx.lineTo(cx, y + 6);
    ctx.closePath();
    ctx.fill();
  },
  // 3 — kotak fokus
  (ctx, r) => {
    hudText(ctx, 'FRAME 04 / 04', r.x + 40, r.y + 60);
    hudText(ctx, 'AF', r.x + r.w - 88, r.y + 60, 'left', C.green);
    ctx.fillStyle = C.green;
    circlePath(ctx, r.x + r.w - 46, r.y + 53, 8);
    ctx.fill();
    brackets(ctx, { x: r.x + r.w / 2 - 54, y: r.y + r.h / 2 - 54, w: 108, h: 108 }, 0, 24, C.green);
  },
];

const theme = {
  id: 'film',
  palette: { placeholderBg: '#2a231e', placeholderInk: '#8f7d68', photoBg: '#0c0a09' },

  paintBackground(ctx, L) {
    const { width: W, height: H } = L;
    ctx.fillStyle = C.base;
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W / 2, H * 0.3, 0, W / 2, H * 0.3, H * 0.7);
    glow.addColorStop(0, 'rgba(255,160,60,0.07)');
    glow.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const rand = mulberry32(35);
    speckle(ctx, { x: 0, y: 0, w: W, h: H }, 3200, rand, (r) => (r > 0.5 ? `rgba(255,235,200,${0.03 + r * 0.06})` : `rgba(0,0,0,${0.2 + r * 0.2})`), 0.6, 1.6);

    // lubang sprocket
    for (const x of [30, W - 56]) {
      for (let y = 22; y < H - 40; y += 54) {
        roundRectPath(ctx, x, y, 26, 34, 8);
        ctx.fillStyle = 'rgba(239,226,200,0.93)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // kode tepi film vertikal
    ctx.fillStyle = C.amber;
    ctx.globalAlpha = 0.75;
    ctx.font = `400 12px ${FONT.mono}`;
    const edge = 'SNAPSTRIP 400   >   SAFETY FILM   >   36 EXP   >   ';
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side === -1 ? 17 : W - 17, 40);
      ctx.rotate((Math.PI / 2) * (side === -1 ? -1 : 1));
      if (side === -1) ctx.translate(-(H - 80), 0);
      let text = '';
      while (text.length < 300) text += edge;
      spacedText(ctx, text.slice(0, 268), 0, 4, 2, 'left');
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  },

  paintHeader(ctx, L) {
    const cx = L.cx;
    // bulan sabit neon: halo radial + sabit (tanpa shadowBlur, agar bagian bolong tetap bolong)
    const halo = ctx.createRadialGradient(cx, 72, 10, cx, 72, 70);
    halo.addColorStop(0, 'rgba(242,163,58,0.38)');
    halo.addColorStop(1, 'rgba(242,163,58,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(cx - 80, 0, 160, 150);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, 72, 24, 0, Math.PI * 2);
    ctx.clip();
    ctx.beginPath();
    ctx.rect(cx - 40, 30, 80, 80);
    ctx.arc(cx + 12, 64, 20, 0, Math.PI * 2, true);
    ctx.fillStyle = C.amber;
    ctx.fill('evenodd');
    ctx.restore();

    // bintang kecil
    for (const [x, y, s] of [[cx - 70, 60, 7], [cx + 66, 82, 9], [cx + 98, 54, 5], [cx - 104, 88, 5]]) {
      ctx.fillStyle = C.cream;
      sparklePath(ctx, x, y, s, 0.14);
      ctx.fill();
    }

    // judul neon
    ctx.save();
    ctx.font = `700 28px ${FONT.sans}`;
    ctx.fillStyle = C.amber;
    ctx.shadowColor = 'rgba(242,163,58,0.85)';
    ctx.shadowBlur = 16;
    spacedText(ctx, 'AFTER HOURS', cx, 138, 13, 'center');
    ctx.restore();

    ctx.font = `400 12px ${FONT.mono}`;
    ctx.fillStyle = C.cream;
    ctx.globalAlpha = 0.6;
    spacedText(ctx, 'SNAPSTRIP 400  ·  36 EXP  ·  NIGHT', cx, 164, 3, 'center');
    ctx.globalAlpha = 1;
  },

  paintFrame(ctx, r, i, paintContent) {
    // garis amber di luar foto
    ctx.strokeStyle = C.amber;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(r.x - 9, r.y - 9, r.w + 18, r.h + 18);
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    paintContent(ctx, r);

    // vinyet
    const vg = ctx.createRadialGradient(r.x + r.w / 2, r.y + r.h / 2, r.h * 0.3, r.x + r.w / 2, r.y + r.h / 2, r.w * 0.66);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(r.x, r.y, r.w, r.h);

    // warna film + light leak berselang-seling
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(255,200,140,0.12)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.globalCompositeOperation = 'screen';
    const left = i % 2 === 0;
    const lx = left ? r.x : r.x + r.w;
    const leak = ctx.createRadialGradient(lx, r.y + r.h * 0.2, 0, lx, r.y + r.h * 0.2, r.w * 0.55);
    leak.addColorStop(0, left ? 'rgba(255,120,40,0.42)' : 'rgba(255,70,90,0.34)');
    leak.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = leak;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.globalCompositeOperation = 'source-over';

    // grain pada foto
    const rand = mulberry32(900 + i);
    speckle(ctx, r, 900, rand, (v) => `rgba(255,240,215,${0.04 + v * 0.07})`, 0.7, 1.7);

    // viewfinder
    brackets(ctx, r, 20, 40, 'rgba(239,226,200,0.9)');
    ctx.strokeStyle = 'rgba(239,226,200,0.55)';
    ctx.lineWidth = 2;
    const cxm = r.x + r.w / 2;
    const cym = r.y + r.h / 2;
    ctx.beginPath();
    ctx.moveTo(cxm - 12, cym); ctx.lineTo(cxm + 12, cym);
    ctx.moveTo(cxm, cym - 12); ctx.lineTo(cxm, cym + 12);
    ctx.stroke();
    huds[i % huds.length](ctx, r);
    ctx.restore();

    // nomor frame di tepi film
    ctx.fillStyle = C.amber;
    ctx.font = `500 17px ${FONT.mono}`;
    const ny = r.y + r.h + 33;
    triangle(ctx, r.x + 2, ny - 6, 6);
    ctx.fill();
    spacedText(ctx, String(i + 1), r.x + 22, ny, 2, 'left');
    spacedText(ctx, `${i + 1}A`, r.x + r.w, ny, 2, 'right');
  },

  paintFooter(ctx, L, s) {
    const { cx } = L;
    const y0 = L.footer.y;

    ctx.save();
    ctx.fillStyle = C.cream;
    ctx.shadowColor = 'rgba(242,163,58,0.55)';
    ctx.shadowBlur = 14;
    const fit = fitText(ctx, s.caption, { maxWidth: 560, maxLines: 2, font: (n) => `italic 500 ${n}px ${FONT.serif}` });
    ctx.font = `italic 500 ${fit.size}px ${FONT.serif}`;
    const lh = fit.size * 1.2;
    const last = drawLines(ctx, fit.lines, cx, y0 + (fit.lines.length > 1 ? 106 : 124), lh);
    ctx.restore();

    ctx.font = `500 22px ${FONT.mono}`;
    ctx.fillStyle = C.amber;
    const dy = last + 52;
    const tw = measureSpaced(ctx, s.dateText, 8);
    spacedText(ctx, s.dateText, cx, dy, 8, 'center');
    ctx.strokeStyle = C.amber;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1.5;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * (tw / 2 + 20), dy - 7);
      ctx.lineTo(cx + dir * (tw / 2 + 80), dy - 7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // langit malam: bintang menghindari area caption & tanggal
    const rs = mulberry32(2026);
    for (let k = 0; k < 40; k++) {
      const x = 96 + rs() * 608;
      const y = y0 + 30 + rs() * 220;
      const r = 3 + rs() * 6;
      const tone = rs() > 0.5 ? C.cream : C.amber;
      const alpha = 0.3 + rs() * 0.45;
      const insideText = x > 96 && x < 704 && y > y0 + 40 && y < dy + 22;
      if (insideText) continue;
      ctx.fillStyle = tone;
      ctx.globalAlpha = alpha;
      sparklePath(ctx, x, y, r, 0.14);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // barcode film
    const rb = mulberry32(7);
    let x = cx - 150;
    ctx.fillStyle = C.amber;
    ctx.globalAlpha = 0.75;
    while (x < cx + 150) {
      const w = 2 + Math.floor(rb() * 4);
      ctx.fillRect(x, y0 + 262, w, 26);
      x += w + 2 + Math.floor(rb() * 4);
    }
    ctx.globalAlpha = 0.6;
    ctx.font = `400 11px ${FONT.mono}`;
    spacedText(ctx, 'SNAPSTRIP · ISO 400 · DX 123456', cx, y0 + 308, 3, 'center');
    ctx.globalAlpha = 1;
  },

  paintForeground(ctx, L) {
    // vinyet halus di seluruh strip
    const { width: W, height: H } = L;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(0,0,0,0.25)');
    g.addColorStop(0.12, 'rgba(0,0,0,0)');
    g.addColorStop(0.88, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  },
};

export default theme;
