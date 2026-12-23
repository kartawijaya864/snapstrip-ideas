# Snapstrip Ideas

Photobooth strip maker di browser. React 19 + Vite. **Tanpa server** — foto tidak pernah meninggalkan perangkat.

```bash
npm install
npm run dev      # pengembangan
npm test         # 21 unit test (validasi gambar, sanitasi, IndexedDB)
npm run lint
npm run build    # produksi (CSP otomatis disuntikkan)
```

## UI

Mobile-first: navbar kaca, carousel template geser, editor dengan tab Edit/Preview + bilah aksi bawah, dialog Adjust berupa bottom sheet, area sentuh >= 44px, aman untuk notch (safe-area). Sudah diuji di Chromium pada lebar 320-1280 px.

## Kamera langsung (laptop & HP)

Tombol **Take photos** membuka kamera lewat `getUserMedia`: kotak panduan 4:3 (= area yang tampil di bingkai), timer 0/3/5 detik,
mode **Auto-shoot** (memotret semua bingkai kosong berurutan dengan countdown), mirror, dan ganti kamera depan/belakang.
Frame kamera diproses di perangkat (video → canvas → JPEG → pipeline impor yang sama: validasi, resize, EXIF dibuang) dan **kamera
selalu dimatikan saat dialog ditutup**. Jika izin ditolak / tidak ada kamera / bukan HTTPS, muncul pesan jelas + tombol
*Use camera app* (atribut `capture`) sebagai cadangan.

> Kamera hanya bisa dipakai di **HTTPS atau localhost**. Netlify/Cloudflare/Vercel otomatis HTTPS. Mengakses `npm run dev`
> dari HP lewat IP jaringan (`http://192.168.x.x`) akan diblokir browser; gunakan tombol *Use camera app* atau deploy dulu.

## Perbaikan utama: hasil simpan = template

Sebelumnya preview dibuat dengan CSS, sedangkan download dengan kode canvas terpisah (ukuran, rasio foto, dan dekorasi berbeda).
Sekarang **satu renderer** (`src/lib/strip/renderStrip.js`) dipakai untuk preview, thumbnail, galeri, dan export PNG (2×, 1600 px).
Font dimuat lebih dulu sebelum menggambar, jadi teks di file hasil sama dengan di layar.

## Tiga tema, tiga desain berbeda (`src/lib/strip/themes/`)

| Tema | Desain |
|---|---|
| Sunday Archive | Kertas berbutir, bingkai sertifikat bersudut gigitan, polaroid miring + selotip (posisi beda tiap frame), matahari, cap tanggal tinta |
| Soft Crush | Tepi renda scallop + jahitan, pola hati, pita, kartu membulat bertitik, **stiker berbeda di tiap frame** (hati, bunga, bintang, pita) |
| After Hours | Film 35mm: lubang sprocket, kode tepi, bulan sabit neon, light-leak, **HUD viewfinder berbeda tiap frame** (REC, exposure, meter, fokus) |

Tema baru: buat file di `themes/`, daftarkan di `themes/index.js` dan `data/templates.js`.

## Peta ke rubrik penilaian

**Arsitektur kode (20%)** — `lib/` (logika murni, tanpa React/DOM), `hooks/` (state & efek), `components/` (landing, editor, common), `data/`. Renderer murni Canvas API sehingga bisa diuji di Node. Editor di-*lazy load*. Tema = plugin.

**Fungsionalitas (30%)** — preview WYSIWYG; unggah klik/drag-drop/banyak file; tukar urutan foto; mode *Fill* / *Show whole photo*; caption otomatis menyusut/2 baris; tanggal default hari ini; download PNG; simpan ke galeri, buka, perbarui, hapus; autosave draft; tombol Back browser berfungsi.

**Basis data & performa (15%)** — IndexedDB: metadata ringan + thumbnail dipisah dari payload foto berat (galeri tidak membaca foto), pagination kursor, batas 30 item ditegakkan atomik di dalam transaksi, draft autosave ber-debounce. Foto diperkecil ke 1600 px & disimpan sebagai Blob (bukan base64), `ImageBitmap` di-cache dan di-`close()`, object URL di-revoke, render digabung lewat `requestAnimationFrame`.

**Keamanan (15%)** — validasi file lewat *magic bytes* (SVG/HTML/GIF ditolak walau berekstensi .jpg), dimensi dibaca dari header sebelum decode (anti *decompression bomb*), batas 15 MB & 64 MP, re-encode JPEG (**EXIF/GPS terhapus**), sanitasi teks (karakter kontrol & bidi-override), data dari IndexedDB divalidasi ulang, tanpa `innerHTML`, font di-host sendiri (tanpa pihak ketiga), CSP + `_headers`, tombol "Clear my data".

**UI/UX (10%)** — preview besar & sticky, status draft, toast, loading per slot, ARIA (radiogroup, label, live region), fokus keyboard, `prefers-reduced-motion`, responsif.

**Presentasi (10%)** — alur demo yang disarankan: (1) tunjukkan bug lama: preview ≠ hasil; (2) jelaskan satu renderer; (3) ganti 3 tema dan tunjukkan detail per-frame; (4) unggah file palsu `.svg`→ditolak; (5) simpan ke galeri, reload, data tetap ada; (6) jalankan `npm test`.
