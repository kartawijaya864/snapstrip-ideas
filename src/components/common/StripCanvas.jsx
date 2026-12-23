import { memo, useEffect, useMemo, useRef } from 'react';
import { renderStrip } from '../../lib/strip/renderStrip.js';
import { getLayout } from '../../lib/strip/layout.js';
import { getSamplePhotos } from '../../lib/strip/browserSamples.js';
import { useFonts } from '../../hooks/useFonts.js';

/**
 * Menampilkan strip lewat renderStrip() — fungsi yang SAMA dengan export PNG.
 * Itu sebabnya preview selalu persis seperti hasil simpan.
 */
function StripCanvas({ templateId, photos, views, caption, dateText, fit = 'cover', scale = 1, sample = false, className, label }) {
  const canvasRef = useRef(null);
  // thumbnail contoh diberi teks bawaan agar cap tanggal/caption tidak kosong
  const text = sample ? { caption: caption ?? 'Little moments, big memories.', dateText: dateText ?? '21 DEC 2026' } : { caption, dateText };
  const fontsReady = useFonts();

  const drawables = useMemo(
    () => (sample ? getSamplePhotos() : (photos ?? []).map((p) => p?.bitmap ?? null)),
    [sample, photos],
  );

  useEffect(() => {
    if (!fontsReady) return undefined;
    const canvas = canvasRef.current;
    const frame = requestAnimationFrame(() => {
      const L = getLayout();
      const w = Math.round(L.width * scale);
      const h = Math.round(L.height * scale);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      renderStrip(ctx, { templateId, photos: drawables, views, caption: text.caption, dateText: text.dateText, fit }, scale);
    });
    return () => cancelAnimationFrame(frame);
  }, [fontsReady, templateId, drawables, views, text.caption, text.dateText, fit, scale]);

  const L = getLayout();
  return (
    <canvas
      ref={canvasRef}
      className={className}
      width={Math.round(L.width * scale)}
      height={Math.round(L.height * scale)}
      role="img"
      aria-label={label}
    />
  );
}

export default memo(StripCanvas);
