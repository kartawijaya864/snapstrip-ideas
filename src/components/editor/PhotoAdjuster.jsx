import { useEffect, useRef } from 'react';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { getLayout } from '../../lib/strip/layout.js';
import { getTheme } from '../../lib/strip/themes/index.js';
import { paintPhoto } from '../../lib/strip/renderStrip.js';
import { DEFAULT_VIEW, MAX_ZOOM, MIN_ZOOM, clampView, computePlacement } from '../../lib/strip/view.js';

const FRAME = { x: 0, y: 0, w: getLayout().photos[0].w, h: getLayout().photos[0].h };

/**
 * Atur posisi foto di dalam bingkai: geser (drag / tombol panah) + zoom.
 * Memakai paintPhoto() & computePlacement() yang sama dengan renderer strip,
 * jadi apa yang terlihat di sini = apa yang tampil di preview & file download.
 */
export default function PhotoAdjuster({ index, photo, view, fit, templateId, onChange, onClose }) {
  const dialogRef = useRef(null);
  const canvasRef = useRef(null);
  const drag = useRef(null);
  const bg = getTheme(templateId).palette.photoBg;

  useEffect(() => {
    // Buka sekali saat mount. JANGAN menutup di cleanup: StrictMode menjalankan efek dua kali,
    // dan close() akan memicu onClose -> komponen langsung dilepas (dialog "muncul lalu hilang").
    // Saat komponen dilepas, elemen <dialog> ikut hilang dari DOM dengan sendirinya.
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  useEffect(() => {
    const ctx = canvasRef.current.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, FRAME.w, FRAME.h);
    paintPhoto(ctx, photo.bitmap, FRAME, fit, bg, view);
    // garis bantu sepertiga
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let k = 1; k < 3; k++) {
      ctx.moveTo((FRAME.w / 3) * k, 0);
      ctx.lineTo((FRAME.w / 3) * k, FRAME.h);
      ctx.moveTo(0, (FRAME.h / 3) * k);
      ctx.lineTo(FRAME.w, (FRAME.h / 3) * k);
    }
    ctx.stroke();
  }, [photo, view, fit, bg]);

  const place = () => computePlacement(photo.bitmap.width, photo.bitmap.height, FRAME, fit, view);

  function onPointerDown(e) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, view };
  }
  function onPointerMove(e) {
    if (!drag.current) return;
    const k = FRAME.w / canvasRef.current.clientWidth; // px layar -> px logis
    const dx = (e.clientX - drag.current.x) * k;
    const dy = (e.clientY - drag.current.y) * k;
    const start = drag.current.view;
    const p = computePlacement(photo.bitmap.width, photo.bitmap.height, FRAME, fit, start);
    onChange(index, {
      ...start,
      x: p.ovX > 0 ? start.x - dx / p.ovX : 0,
      y: p.ovY > 0 ? start.y - dy / p.ovY : 0,
    });
  }
  function onPointerUp() {
    drag.current = null;
  }
  function onKeyDown(e) {
    const step = 0.06;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) {
      e.preventDefault();
      onChange(index, { ...view, x: view.x + moves[e.key][0], y: view.y + moves[e.key][1] });
    } else if (e.key === '+' || e.key === '=') {
      onChange(index, { ...view, zoom: view.zoom + 0.1 });
    } else if (e.key === '-') {
      onChange(index, { ...view, zoom: view.zoom - 0.1 });
    }
  }

  const canPan = place().ovX > 0 || place().ovY > 0;

  return (
    <dialog
      ref={dialogRef}
      className="adjuster"
      aria-labelledby="adjuster-title"
      onClose={onClose}
      onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
    >
      <div className="adjuster-body">
        <h3 id="adjuster-title">Adjust photo {index + 1}</h3>
        <p className="adjuster-hint">
          {canPan ? 'Drag the photo to reposition it. ' : 'Zoom in to reposition the photo. '}
          <span className="kbd-hint">Keyboard: arrow keys move, + / − zoom.</span>
        </p>

        <canvas
          ref={canvasRef}
          className="adjuster-canvas"
          width={FRAME.w}
          height={FRAME.h}
          tabIndex={0}
          role="img"
          aria-label={`Photo ${index + 1} position editor`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
        />

        <div className="adjuster-zoom">
          <ZoomOut size={16} aria-hidden="true" />
          <input
            type="range"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step="0.01"
            value={view.zoom}
            aria-label="Zoom"
            onChange={(e) => onChange(index, { ...view, zoom: Number(e.target.value) })}
          />
          <ZoomIn size={16} aria-hidden="true" />
          <span className="zoom-value">{Math.round(view.zoom * 100)}%</span>
        </div>

        <div className="adjuster-actions">
          <button type="button" className="ghost-button" onClick={() => onChange(index, clampView(DEFAULT_VIEW))}>
            <RotateCcw size={14} aria-hidden="true" /> Reset
          </button>
          <button type="button" className="preview-download" onClick={() => dialogRef.current.close()}>
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
}
