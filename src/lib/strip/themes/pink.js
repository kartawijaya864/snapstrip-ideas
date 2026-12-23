import {
  heartPath, sparklePath, starPath, drawFlower, drawBow, sticker,
  roundRectPath, scallopRectPath, wavePath,
} from '../draw.js';
import { FONT, spacedText, measureSpaced, fitText, drawLines } from '../text.js';

/**
 * SOFT CRUSH — buku harian remaja yang manis.
 * Ciri: gradasi pink + pola hati, tepi renda (scallop) dengan jahitan,
 * pita di atas, bingkai membulat bertitik, dan stiker BERBEDA di tiap bingkai.
 */
const C = {
  top: '#ffeaf0',
  bottom: '#fbcad8',
  rose: '#e0607e',
  deep: '#a63f5b',
  blush: '#f6b3c3',
  white: '#ffffff',
  butter: '#ffd978',
};

const stickers = [
  // 0: hati besar kanan-atas + kilau di sisi kiri
  (ctx, r) => {
    sticker(ctx, () => heartPath(ctx, r.x + r.w - 6, r.y - 4, 74), { fill: C.rose });
    sticker(ctx, () => sparklePath(ctx, r.x - 4, r.y + r.h * 0.55, 26, 0.16), { fill: C.butter, outlineWidth: 7 });
  },
  // 1: bunga kiri-atas + hati kecil di sisi kanan
  (ctx, r) => {
    ctx.save();
    ctx.shadowColor = 'rgba(166,63,91,0.25)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    drawFlower(ctx, r.x + 4, r.y - 2, 40, C.white, C.white);
    ctx.restore();
    drawFlower(ctx, r.x + 4, r.y - 2, 34, C.blush, C.butter);
    sticker(ctx, () => heartPath(ctx, r.x + r.w + 2, r.y + r.h * 0.62, 44), { fill: C.deep });
  },
  // 2: bintang kanan-atas + tiga hati di sisi kiri
  (ctx, r) => {
    sticker(ctx, () => starPath(ctx, r.x + r.w - 4, r.y - 2, 36, 5, 0.5), { fill: C.butter });
    sticker(ctx, () => heartPath(ctx, r.x - 2, r.y + r.h * 0.5, 42), { fill: C.rose });
    sticker(ctx, () => heartPath(ctx, r.x + 6, r.y + r.h * 0.5 + 42, 26), { fill: C.blush, outlineWidth: 6 });
    sticker(ctx, () => heartPath(ctx, r.x - 14, r.y + r.h * 0.5 - 40, 20), { fill: C.deep, outlineWidth: 5 });
  },
  // 3: pita kiri-atas + hati besar kanan-bawah + kilau
  (ctx, r) => {
    ctx.save();
    ctx.shadowColor = 'rgba(166,63,91,0.28)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    drawBow(ctx, r.x + 28, r.y - 4, 78, C.rose, C.deep, C.deep);
    ctx.restore();
    sticker(ctx, () => heartPath(ctx, r.x + r.w - 2, r.y + r.h + 4, 66), { fill: C.rose });
    sticker(ctx, () => sparklePath(ctx, r.x + r.w - 62, r.y - 6, 20, 0.16), { fill: C.butter, outlineWidth: 6 });
  },
];

const theme = {
  id: 'pink',
  palette: { placeholderBg: '#f7c5d2', placeholderInk: '#c3607c', photoBg: '#ffeaf0' },

  paintBackground(ctx, L) {
    const { width: W, height: H } = L;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, C.top);
    g.addColorStop(1, C.bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // pola hati berselang-seling
    for (let row = 0, y = 34; y < H; row++, y += 64) {
      for (let x = row % 2 ? 62 : 30; x < W; x += 64) {
        ctx.fillStyle = row % 3 === 0 ? 'rgba(224,96,126,0.16)' : 'rgba(224,96,126,0.09)';
        heartPath(ctx, x, y, row % 3 === 0 ? 18 : 12);
        ctx.fill();
      }
    }

    // renda scallop putih
    ctx.lineJoin = 'round';
    scallopRectPath(ctx, 30, 30, W - 60, H - 60, 12);
    ctx.strokeStyle = C.white;
    ctx.lineWidth = 12;
    ctx.stroke();
    scallopRectPath(ctx, 30, 30, W - 60, H - 60, 12);
    ctx.strokeStyle = C.rose;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // jahitan
    roundRectPath(ctx, 54, 54, W - 108, H - 108, 18);
    ctx.setLineDash([10, 9]);
    ctx.lineCap = 'round';
    ctx.strokeStyle = C.white;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.setLineDash([]);

    // hati di sudut
    for (const [x, y] of [[34, 34], [W - 34, 34], [34, H - 34], [W - 34, H - 34]]) {
      sticker(ctx, () => heartPath(ctx, x, y, 34), { fill: C.rose, outlineWidth: 6, shadow: 'rgba(166,63,91,0.25)' });
    }
  },

  paintHeader(ctx, L) {
    const cx = L.cx;
    ctx.save();
    ctx.shadowColor = 'rgba(166,63,91,0.28)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    drawBow(ctx, cx, 88, 104, C.rose, C.deep, C.deep);
    ctx.restore();

    ctx.fillStyle = C.deep;
    ctx.font = `700 26px ${FONT.sans}`;
    const label = 'SNAPSTRIP';
    const tw = measureSpaced(ctx, label, 11);
    spacedText(ctx, label, cx, 170, 11, 'center');
    ctx.fillStyle = C.rose;
    for (const dir of [-1, 1]) {
      heartPath(ctx, cx + dir * (tw / 2 + 34), 162, 16);
      ctx.fill();
    }
    for (const [x, y, s] of [[170, 96, 14], [632, 84, 18], [196, 128, 9], [604, 130, 10]]) {
      sparklePath(ctx, x, y, s, 0.16);
      ctx.fillStyle = C.white;
      ctx.fill();
      ctx.strokeStyle = C.blush;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  },

  paintFrame(ctx, r, i, paintContent) {
    const m = 16;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;

    // kartu putih membulat
    ctx.save();
    ctx.shadowColor = 'rgba(166,63,91,0.32)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 9;
    roundRectPath(ctx, r.x - m, r.y - m, r.w + m * 2, r.h + m * 2, 38);
    ctx.fillStyle = C.white;
    ctx.fill();
    ctx.restore();

    // cincin titik-titik
    ctx.save();
    roundRectPath(ctx, r.x - 8, r.y - 8, r.w + 16, r.h + 16, 30);
    ctx.setLineDash([1, 9]);
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(224,96,126,0.6)';
    ctx.stroke();
    ctx.restore();

    // foto
    ctx.save();
    roundRectPath(ctx, r.x, r.y, r.w, r.h, 24);
    ctx.clip();
    paintContent(ctx, r);
    // semburat pink lembut
    const lg = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
    lg.addColorStop(0, 'rgba(255,190,210,0.22)');
    lg.addColorStop(0.5, 'rgba(255,190,210,0)');
    lg.addColorStop(1, 'rgba(255,150,180,0.18)');
    ctx.fillStyle = lg;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    const rg = ctx.createRadialGradient(cx - r.w * 0.25, cy - r.h * 0.3, 0, cx - r.w * 0.25, cy - r.h * 0.3, r.w * 0.5);
    rg.addColorStop(0, 'rgba(255,255,255,0.18)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.restore();

    stickers[i % stickers.length](ctx, r);
  },

  paintFooter(ctx, L, s) {
    const { cx } = L;
    const y0 = L.footer.y;

    ctx.fillStyle = C.deep;
    const fit = fitText(ctx, s.caption, { maxWidth: 540, maxLines: 2, font: (n) => `italic 500 ${n}px ${FONT.serif}` });
    ctx.font = `italic 500 ${fit.size}px ${FONT.serif}`;
    const lh = fit.size * 1.2;
    const capY = y0 + (fit.lines.length > 1 ? 66 : 82);
    const last = drawLines(ctx, fit.lines, cx, capY, lh);

    // garis gelombang
    ctx.strokeStyle = C.rose;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    wavePath(ctx, cx - 70, cx + 70, last + 24, 4, 22);
    ctx.stroke();

    // pil tanggal
    ctx.font = `700 20px ${FONT.sans}`;
    const tw = measureSpaced(ctx, s.dateText, 5);
    const pw = tw + 64;
    const py = y0 + 168;
    ctx.save();
    ctx.shadowColor = 'rgba(166,63,91,0.2)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    roundRectPath(ctx, cx - pw / 2, py - 24, pw, 48, 24);
    ctx.fillStyle = C.white;
    ctx.fill();
    ctx.restore();
    roundRectPath(ctx, cx - pw / 2, py - 24, pw, 48, 24);
    ctx.strokeStyle = C.rose;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = C.rose;
    spacedText(ctx, s.dateText, cx, py + 7, 5, 'center');

    // untaian hati
    const colors = [C.blush, C.rose, C.deep, C.rose, C.blush];
    const sizes = [20, 28, 36, 28, 20];
    colors.forEach((col, k) => {
      ctx.fillStyle = col;
      heartPath(ctx, cx + (k - 2) * 52, y0 + 232, sizes[k]);
      ctx.fill();
    });

    ctx.fillStyle = C.deep;
    ctx.globalAlpha = 0.7;
    ctx.font = `500 12px ${FONT.sans}`;
    spacedText(ctx, 'KEEP THIS MOMENT', cx, y0 + 274, 7, 'center');
    ctx.globalAlpha = 1;
  },

  paintForeground() {},
};

export default theme;
