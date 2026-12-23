import test from 'node:test';
import assert from 'node:assert/strict';
import { clampView, computePlacement } from '../src/lib/strip/view.js';

const R = { x: 80, y: 190, w: 640, h: 480 };

test('clampView membatasi zoom & offset dan menolak NaN', () => {
  assert.deepEqual(clampView({ zoom: 99, x: -5, y: 5 }), { zoom: 3, x: -1, y: 1 });
  assert.deepEqual(clampView({ zoom: NaN, x: 'a' }), { zoom: 1, x: 0, y: 0 });
  assert.deepEqual(clampView(null), { zoom: 1, x: 0, y: 0 });
});

test('foto potret mode cover: selalu menutup bingkai, dapat digeser vertikal saja', () => {
  const p = computePlacement(900, 1600, R, 'cover', { zoom: 1, x: 0, y: 0 });
  assert.ok(p.w >= R.w - 1e-6 && p.h >= R.h);
  assert.equal(p.ovX, 0);
  assert.ok(p.ovY > 0);
  const top = computePlacement(900, 1600, R, 'cover', { zoom: 1, x: 0, y: 1 });
  assert.ok(Math.abs(top.y + top.h - (R.y + R.h)) < 1e-6, 'y=1 -> tepi bawah foto rata dengan bingkai');
  const bottom = computePlacement(900, 1600, R, 'cover', { zoom: 1, x: 0, y: -1 });
  assert.ok(Math.abs(bottom.y - R.y) < 1e-6, 'y=-1 -> tepi atas foto rata dengan bingkai');
});

test('zoom tidak pernah membuat celah kosong di mode cover', () => {
  for (const zoom of [1, 1.5, 3]) for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) {
    const p = computePlacement(1600, 1200, R, 'cover', { zoom, x, y });
    assert.ok(p.x <= R.x + 1e-6 && p.y <= R.y + 1e-6);
    assert.ok(p.x + p.w >= R.x + R.w - 1e-6 && p.y + p.h >= R.y + R.h - 1e-6);
  }
});

import { computeGuide, describeCameraError } from '../src/lib/camera.js';

test('computeGuide: kotak 4:3 di dalam video lebar/sempit', () => {
  assert.deepEqual(computeGuide(4 / 3), { width: 100, height: 100 });
  const wide = computeGuide(16 / 9); // video lebih lebar -> sisi kiri/kanan dipotong
  assert.equal(wide.height, 100);
  assert.ok(Math.abs(wide.width - 75) < 0.01);
  const tall = computeGuide(3 / 4); // potret (HP) -> atas/bawah dipotong
  assert.equal(tall.width, 100);
  assert.ok(Math.abs(tall.height - 56.25) < 0.01);
  assert.deepEqual(computeGuide(NaN), { width: 100, height: 100 });
});

test('describeCameraError memetakan error getUserMedia', () => {
  assert.equal(describeCameraError({ name: 'NotAllowedError' }), 'denied');
  assert.equal(describeCameraError({ name: 'NotFoundError' }), 'none');
  assert.equal(describeCameraError({ name: 'NotReadableError' }), 'busy');
  assert.equal(describeCameraError(new Error('x')), 'unknown');
});

test('NotSupportedError dipetakan ke pesan "tidak didukung"', () => {
  assert.equal(describeCameraError({ name: 'NotSupportedError' }), 'unsupported');
});
