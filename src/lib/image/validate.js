/**
 * Validasi file gambar berdasarkan ISI file (magic bytes), bukan ekstensi/MIME
 * yang dikirim browser — keduanya bisa dipalsukan. SVG sengaja TIDAK diizinkan
 * karena dapat memuat skrip.
 */
export const LIMITS = {
  maxBytes: 15 * 1024 * 1024, // ukuran file maksimum
  maxPixels: 64_000_000, // ~64 MP: cegah "decompression bomb" yang menghabiskan RAM
  maxEdge: 1600, // sisi terpanjang setelah downscale
};

export class ImageError extends Error {
  constructor(code, message) {
    super(message ?? code);
    this.name = 'ImageError';
    this.code = code;
  }
}

export const IMAGE_ERROR_MESSAGES = {
  empty: 'That file is empty.',
  too_large: 'That file is too large (max 15 MB).',
  type: 'Only JPEG, PNG or WebP photos are supported.',
  corrupt: 'That image looks damaged and could not be read.',
  pixels: 'That photo has too many pixels (max ~64 MP). Try a smaller version.',
  decode: 'Your browser could not open that image.',
};

const ascii = (b, start, len) => String.fromCharCode(...b.subarray(start, start + len));
const u16be = (b, i) => (b[i] << 8) | b[i + 1];
const u32be = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const u16le = (b, i) => b[i] | (b[i + 1] << 8);
const u24le = (b, i) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);

/** @returns {'image/jpeg'|'image/png'|'image/webp'|null} */
export function sniffMime(b) {
  if (!b || b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && ascii(b, 1, 3) === 'PNG' && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) {
    return 'image/png';
  }
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return 'image/webp';
  return null;
}

const SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

function jpegSize(b) {
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    while (b[i] === 0xff) i++; // padding
    const marker = b[i];
    i++;
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (marker === 0xd9 || marker === 0xda) return null;
    const len = u16be(b, i);
    if (len < 2) return null;
    if (SOF.has(marker)) return { width: u16be(b, i + 5), height: u16be(b, i + 3) };
    i += len;
  }
  return null;
}

function pngSize(b) {
  if (b.length < 24 || ascii(b, 12, 4) !== 'IHDR') return null;
  return { width: u32be(b, 16), height: u32be(b, 20) };
}

function webpSize(b) {
  const kind = ascii(b, 12, 4);
  if (kind === 'VP8X' && b.length >= 30) return { width: u24le(b, 24) + 1, height: u24le(b, 27) + 1 };
  if (kind === 'VP8L' && b.length >= 25 && b[20] === 0x2f) {
    const bits = (b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24)) >>> 0;
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
  }
  if (kind === 'VP8 ' && b.length >= 30) return { width: u16le(b, 26) & 0x3fff, height: u16le(b, 28) & 0x3fff };
  return null;
}

/** Baca dimensi dari header file TANPA men-decode gambar. */
export function readDimensions(b, mime) {
  const size = mime === 'image/jpeg' ? jpegSize(b) : mime === 'image/png' ? pngSize(b) : webpSize(b);
  if (!size || !size.width || !size.height) return null;
  return size;
}

/** Validasi lengkap; melempar ImageError bila tidak lolos. */
export function inspectImageBytes(bytes, size = bytes.length) {
  if (size === 0) throw new ImageError('empty');
  if (size > LIMITS.maxBytes) throw new ImageError('too_large');
  const mime = sniffMime(bytes);
  if (!mime) throw new ImageError('type');
  const dims = readDimensions(bytes, mime);
  if (!dims) throw new ImageError('corrupt');
  if (dims.width * dims.height > LIMITS.maxPixels) throw new ImageError('pixels');
  return { mime, ...dims };
}
