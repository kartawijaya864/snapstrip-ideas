import 'fake-indexeddb/auto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  saveMemory, listMemories, getMemory, deleteMemory, saveDraft, loadDraft, clearDraft, clearAll, purgeStaleDraft, MAX_MEMORIES,
} from '../src/lib/storage/db.js';
import { sanitizeSettings } from '../src/lib/storage/restore.js';

const blob = () => new Blob([new Uint8Array(8)], { type: 'image/jpeg' });
const rec = (n) => ({
  templateId: 'pink', caption: `c${n}`, dateText: 'D', fit: 'cover',
  photos: [blob(), null, null, null], thumb: blob(),
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test('draft: simpan, baca, hapus', async () => {
  assert.equal(await loadDraft(), null);
  await saveDraft({ templateId: 'film', caption: 'hai', photos: [null, null, null, null] });
  const d = await loadDraft();
  assert.equal(d.templateId, 'film');
  await clearDraft();
  assert.equal(await loadDraft(), null);
});

test('memory: simpan -> daftar ringan -> buka data berat -> hapus', async () => {
  const id = await saveMemory(rec(1));
  const { items } = await listMemories();
  assert.equal(items.length, 1);
  assert.equal(items[0].id, id);
  assert.ok(!('photos' in items[0]), 'daftar galeri tidak boleh memuat payload foto');
  const full = await getMemory(id);
  assert.equal(full.data.photos.length, 4);
  await deleteMemory(id);
  assert.equal(await getMemory(id), null);
  assert.equal((await listMemories()).items.length, 0);
});

test('memory: update memakai id yang sama (tidak menambah baris, createdAt tetap)', async () => {
  const id = await saveMemory(rec(1));
  const before = (await listMemories()).items[0].createdAt;
  await wait(5);
  await saveMemory({ ...rec(2), id });
  const { items } = await listMemories();
  assert.equal(items.length, 1);
  assert.equal(items[0].caption, 'c2');
  assert.equal(items[0].createdAt, before);
  await clearAll();
});

test('pagination kursor: terbaru dulu, tanpa duplikat', async () => {
  for (let i = 0; i < 7; i++) {
    await saveMemory(rec(i));
    await wait(3);
  }
  const p1 = await listMemories({ limit: 3 });
  assert.deepEqual(p1.items.map((m) => m.caption), ['c6', 'c5', 'c4']);
  assert.equal(p1.hasMore, true);
  const p2 = await listMemories({ limit: 3, before: p1.nextBefore });
  assert.deepEqual(p2.items.map((m) => m.caption), ['c3', 'c2', 'c1']);
  const p3 = await listMemories({ limit: 3, before: p2.nextBefore });
  assert.deepEqual(p3.items.map((m) => m.caption), ['c0']);
  assert.equal(p3.hasMore, false);
  await clearAll();
});

test('batas galeri ditegakkan secara atomik', async () => {
  for (let i = 0; i < MAX_MEMORIES; i++) await saveMemory(rec(i));
  await assert.rejects(() => saveMemory(rec(99)), (e) => e.code === 'limit');
  assert.equal((await listMemories({ limit: 100 })).items.length, MAX_MEMORIES);
  await clearAll();
  assert.equal((await listMemories()).items.length, 0);
});

test('sanitizeSettings menolak data rusak dari penyimpanan', () => {
  const s = sanitizeSettings({ templateId: '../../etc', caption: 'x\u202E'.repeat(100), dateText: 5, fit: 'evil' });
  assert.equal(s.templateId, 'vintage');
  assert.ok(Array.from(s.caption).length <= 50 && !s.caption.includes('\u202E'));
  assert.equal(s.dateText, '');
  assert.equal(s.fit, 'cover');
  assert.equal(sanitizeSettings(null).templateId, 'vintage');
});

test('draft sesi lain dibuang; draft sesi yang sama tetap ada; memories tidak tersentuh', async () => {
  await clearAll();
  await saveMemory(rec(1));
  await saveDraft({ templateId: 'pink', caption: 'rahasia', photos: [blob(), null, null, null] });

  assert.ok(await loadDraft(), 'sesi yang sama masih melihat draft (reload aman)');

  await purgeStaleDraft('tab-orang-lain'); // simulasi: tab lama sudah ditutup, orang baru datang
  assert.equal(await loadDraft('tab-orang-lain'), null);
  assert.equal((await listMemories()).items.length, 1, 'memories tetap ada');
  await clearAll();
});
