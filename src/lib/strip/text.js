/** Nama keluarga font yang dipakai canvas (di-host sendiri lewat @fontsource). */
export const FONT = {
  sans: '"DM Sans", system-ui, sans-serif',
  serif: '"Playfair Display", Georgia, serif',
  mono: '"DM Mono", ui-monospace, monospace',
};

/** Daftar font yang HARUS sudah termuat sebelum canvas digambar. */
export const REQUIRED_FONTS = [
  '400 20px "DM Sans"',
  '500 20px "DM Sans"',
  '700 20px "DM Sans"',
  'italic 500 20px "Playfair Display"',
  '400 20px "DM Mono"',
];

/** Lebar teks dengan letter-spacing manual (ctx.letterSpacing belum universal). */
export function measureSpaced(ctx, text, spacing) {
  let w = 0;
  for (const ch of text) w += ctx.measureText(ch).width + spacing;
  return Math.max(0, w - spacing);
}

/** Gambar teks dengan jarak antarhuruf. align: 'left' | 'center' | 'right'. */
export function spacedText(ctx, text, x, y, spacing = 0, align = 'left') {
  const total = measureSpaced(ctx, text, spacing);
  let cursor = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const prev = ctx.textAlign;
  ctx.textAlign = 'left';
  for (const ch of text) {
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + spacing;
  }
  ctx.textAlign = prev;
  return total;
}

function wrap(ctx, text, maxWidth) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth || !line) line = test;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Pas-kan caption ke lebar tertentu.
 * Urutan prioritas: (1) satu baris dengan ukuran terbesar yang muat,
 * (2) dua baris dengan ukuran terbesar yang muat, (3) potong dengan "…".
 * Caption panjang tidak akan pernah meluber keluar strip.
 */
export function fitText(ctx, text, { maxWidth, maxLines = 2, sizes = [42, 38, 34, 30, 26], singleLineMin = 32, font }) {
  for (const size of sizes) {
    if (size < singleLineMin) break;
    ctx.font = font(size);
    if (ctx.measureText(text).width <= maxWidth) return { size, lines: [text] };
  }
  for (const size of sizes) {
    ctx.font = font(size);
    const lines = wrap(ctx, text, maxWidth);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxWidth)) {
      return { size, lines };
    }
  }
  const size = sizes[sizes.length - 1];
  ctx.font = font(size);
  const lines = wrap(ctx, text, maxWidth).slice(0, maxLines);
  const last = lines.length - 1;
  while (last >= 0 && ctx.measureText(lines[last]).width > maxWidth && lines[last].length > 1) {
    lines[last] = lines[last].slice(0, -2) + '…';
  }
  return { size, lines };
}

/** Gambar beberapa baris teks terpusat; kembalikan y baris terakhir. */
export function drawLines(ctx, lines, x, y, lineHeight) {
  ctx.textAlign = 'center';
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
  return y + (lines.length - 1) * lineHeight;
}
