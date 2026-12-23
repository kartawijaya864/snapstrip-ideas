import { mulberry32 } from './draw.js';

/**
 * Foto contoh prosedural (gradasi langit + matahari + bukit) untuk thumbnail
 * template di landing page, supaya desain bingkai terlihat jelas tanpa unggahan.
 * `createCanvas(w, h)` disuntikkan agar modul ini tidak bergantung pada DOM.
 */
const SCENES = [
  { sky: ['#ffd9a8', '#f58f6b'], sun: '#fff3d1', hills: ['#8f5a4a', '#5c3a38'], sunX: 0.7, sunY: 0.42 },
  { sky: ['#a9d4f5', '#e9f4ff'], sun: '#ffffff', hills: ['#6aa07a', '#3e7a58'], sunX: 0.28, sunY: 0.3 },
  { sky: ['#3b3a78', '#e98d9a'], sun: '#ffe1b0', hills: ['#2a2450', '#17142e'], sunX: 0.5, sunY: 0.55 },
  { sky: ['#f9c6d4', '#fde9c8'], sun: '#fffaf0', hills: ['#d38a98', '#a65a74'], sunX: 0.78, sunY: 0.36 },
];

export function createSamplePhoto(index, createCanvas) {
  const W = 640;
  const H = 480;
  const sc = SCENES[index % SCENES.length];
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, sc.sky[0]);
  g.addColorStop(1, sc.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const sg = ctx.createRadialGradient(W * sc.sunX, H * sc.sunY, 0, W * sc.sunX, H * sc.sunY, 150);
  sg.addColorStop(0, sc.sun);
  sg.addColorStop(0.25, sc.sun);
  sg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, W, H);

  const rand = mulberry32(index + 11);
  sc.hills.forEach((color, layer) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, H);
    const base = H * (0.62 + layer * 0.14);
    for (let x = 0; x <= W; x += 40) {
      ctx.lineTo(x, base - Math.sin(x / 90 + rand() * 2 + layer) * 34 - rand() * 12);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
  });
  return canvas;
}
