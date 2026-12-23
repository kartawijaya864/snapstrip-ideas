import test from 'node:test';
import assert from 'node:assert/strict';
import { sniffMime, readDimensions, inspectImageBytes, ImageError, LIMITS } from '../src/lib/image/validate.js';
import { sanitizeInput, normalizeForRender, formatDate } from '../src/lib/sanitize.js';

const pad = (arr, n = 40) => Uint8Array.from([...arr, ...new Array(Math.max(0, n - arr.length)).fill(0)]);

function png(w, h) {
  const b = pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52], 33);
  new DataView(b.buffer).setUint32(16, w);
  new DataView(b.buffer).setUint32(20, h);
  return b;
}
function jpeg(w, h) {
  // SOI, APP0 (len 4), SOF0
  return pad([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x0b, 0x08, h >> 8, h & 255, w >> 8, w & 255, 0x01], 40);
}
function webpVP8X(w, h) {
  const b = pad([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x58], 40);
  const wm = w - 1, hm = h - 1;
  b[24] = wm & 255; b[25] = (wm >> 8) & 255; b[26] = (wm >> 16) & 255;
  b[27] = hm & 255; b[28] = (hm >> 8) & 255; b[29] = (hm >> 16) & 255;
  return b;
}

test('sniffMime mengenali JPEG, PNG, WebP dari isi file', () => {
  assert.equal(sniffMime(jpeg(10, 10)), 'image/jpeg');
  assert.equal(sniffMime(png(10, 10)), 'image/png');
  assert.equal(sniffMime(webpVP8X(10, 10)), 'image/webp');
});

test('SVG / HTML / GIF / teks biasa ditolak walau berekstensi .jpg', () => {
  const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  const html = new TextEncoder().encode('<!doctype html><script>alert(1)</script>');
  const gif = pad([0x47, 0x49, 0x46, 0x38, 0x39, 0x61], 40);
  for (const f of [svg, html, gif]) assert.equal(sniffMime(f), null);
  assert.throws(() => inspectImageBytes(svg), (e) => e instanceof ImageError && e.code === 'type');
});

test('readDimensions membaca ukuran dari header', () => {
  assert.deepEqual(readDimensions(png(1234, 567), 'image/png'), { width: 1234, height: 567 });
  assert.deepEqual(readDimensions(jpeg(4000, 3000), 'image/jpeg'), { width: 4000, height: 3000 });
  assert.deepEqual(readDimensions(webpVP8X(800, 600), 'image/webp'), { width: 800, height: 600 });
});

test('decompression bomb (piksel terlalu banyak) ditolak sebelum decode', () => {
  assert.throws(() => inspectImageBytes(png(30000, 30000)), (e) => e.code === 'pixels');
  assert.doesNotThrow(() => inspectImageBytes(png(4000, 3000)));
});

test('file kosong, terlalu besar, dan header rusak ditolak', () => {
  assert.throws(() => inspectImageBytes(new Uint8Array(0)), (e) => e.code === 'empty');
  assert.throws(() => inspectImageBytes(png(10, 10), LIMITS.maxBytes + 1), (e) => e.code === 'too_large');
  const broken = pad([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0x12, 0x34], 40); // tanpa SOF
  assert.throws(() => inspectImageBytes(broken), (e) => e.code === 'corrupt');
});

test('sanitizeInput membuang karakter kontrol & bidi override, membatasi panjang', () => {
  assert.equal(sanitizeInput('Hai\u202Eevil\u0000\u200B', 50), 'Haievil');
  assert.equal(sanitizeInput('a'.repeat(80), 50).length, 50);
  assert.equal(Array.from(sanitizeInput('😀'.repeat(60), 50)).length, 50); // tidak memotong emoji
  assert.equal(sanitizeInput('<script>x</script>', 50), '<script>x</script>'); // teks tetap teks (React/canvas tidak mengeksekusi)
});

test('normalizeForRender merapikan spasi', () => {
  assert.equal(normalizeForRender('  halo   dunia \n ', 50), 'halo dunia');
});

test('formatDate menghasilkan format "DD MON YYYY"', () => {
  assert.equal(formatDate(new Date(2026, 11, 20)), '20 DEC 2026');
});
