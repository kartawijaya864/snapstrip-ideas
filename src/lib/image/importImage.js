import { ImageError, LIMITS, inspectImageBytes } from './validate.js';

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new ImageError('decode'))), type, quality);
  });
}

/**
 * Pipeline impor foto:
 *  1. validasi isi file (magic bytes, ukuran, dimensi dari header)
 *  2. decode + terapkan orientasi EXIF
 *  3. perkecil ke maksimum 1600px  -> RAM & IndexedDB hemat, render cepat
 *  4. encode ulang sebagai JPEG     -> metadata EXIF/GPS terbuang (privasi)
 *
 * @returns {{ blob: Blob, bitmap: ImageBitmap, width: number, height: number }}
 */
export async function importImage(file) {
  if (!(file instanceof Blob)) throw new ImageError('type');
  if (file.size > LIMITS.maxBytes) throw new ImageError('too_large');

  const bytes = new Uint8Array(await file.arrayBuffer());
  const { mime } = inspectImageBytes(bytes, file.size);

  let source;
  try {
    source = await createImageBitmap(new Blob([bytes], { type: mime }), { imageOrientation: 'from-image' });
  } catch {
    throw new ImageError('decode');
  }

  try {
    const scale = Math.min(1, LIMITS.maxEdge / Math.max(source.width, source.height));
    const width = Math.max(1, Math.round(source.width * scale));
    const height = Math.max(1, Math.round(source.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; // PNG/WebP transparan -> latar putih
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, width, height);

    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.9);
    const bitmap = await createImageBitmap(canvas);
    canvas.width = canvas.height = 0; // lepas memori canvas
    return { blob, bitmap, width, height };
  } finally {
    source.close();
  }
}

/** Pulihkan foto dari Blob yang tersimpan (IndexedDB), dengan validasi ulang. */
export async function restoreImage(blob) {
  if (!(blob instanceof Blob) || blob.size === 0 || blob.size > LIMITS.maxBytes) return null;
  try {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const { mime } = inspectImageBytes(bytes, blob.size);
    if (mime !== 'image/jpeg') return null; // data internal selalu JPEG
    const bitmap = await createImageBitmap(blob);
    return { blob, bitmap, width: bitmap.width, height: bitmap.height };
  } catch {
    return null;
  }
}
