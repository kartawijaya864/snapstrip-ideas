import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, FlipHorizontal, LoaderCircle, SwitchCamera, Timer } from 'lucide-react';
import {
  CAMERA_ERRORS, captureFrame, cameraSupport, computeGuide, describeCameraError, openCamera, stopStream,
} from '../../lib/camera.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TIMERS = [0, 3, 5];

/**
 * Ambil foto langsung dari webcam/kamera HP.
 * - Pratinjau memakai kotak panduan 4:3 = area yang akan tampil di bingkai.
 * - Timer 0/3/5 detik, atau mode "Auto" yang memotret semua bingkai kosong berurutan.
 * - Kamera SELALU dimatikan saat dialog ditutup.
 */
export default function CameraCapture({ freeSlots, onCapture, onClose, onFull }) {
  const dialogRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const seq = useRef(0); // token pembatal untuk countdown / mode auto
  const mounted = useRef(true);

  const [facing, setFacing] = useState('user');
  const [mirror, setMirror] = useState(true);
  const [status, setStatus] = useState('starting'); // starting | live | error
  const [errorCode, setErrorCode] = useState(null);
  const [ratio, setRatio] = useState(4 / 3);
  const [multiCam, setMultiCam] = useState(false);
  const [timer, setTimer] = useState(0);
  const [count, setCount] = useState(null);
  const [busy, setBusy] = useState(false); // sedang countdown / memotret
  const [flashKey, setFlashKey] = useState(0);
  const [taken, setTaken] = useState(0);
  const [retry, setRetry] = useState(0);

  // buka dialog sekali (JANGAN close di cleanup: StrictMode menjalankan efek 2x)
  useEffect(() => {
    const d = dialogRef.current;
    if (!d.open) d.showModal();
  }, []);

  // nyalakan kamera; matikan saat facing berubah / unmount
  useEffect(() => {
    let cancelled = false;
    mounted.current = true;
    setStatus('starting');
    setErrorCode(null);

    (async () => {
      try {
        const stream = await openCamera(facing);
        if (cancelled) {
          stopStream(stream);
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        video.srcObject = stream;
        await video.play().catch(() => {});
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        if (cancelled) return;
        setMultiCam(devices.filter((d) => d.kind === 'videoinput').length > 1);
        setStatus('live');
      } catch (err) {
        if (cancelled) return;
        setErrorCode(err?.cameraCode ?? describeCameraError(err));
        setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
      stopStream(streamRef.current);
      streamRef.current = null;
    };
  }, [facing, retry]);

  // pembersihan akhir: batalkan countdown & pastikan kamera mati
  useEffect(
    () => () => {
      mounted.current = false;
      seq.current += 1;
      stopStream(streamRef.current);
    },
    [],
  );

  const shoot = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return { remaining: freeSlots, error: 'Camera is not ready yet.' };
    const blob = await captureFrame(video, { mirror });
    if (!mounted.current) return { remaining: 0, error: null };
    setFlashKey((k) => k + 1);
    navigator.vibrate?.(25);
    const result = await onCapture(blob);
    if (!result.error) setTaken((n) => n + 1);
    return result;
  }, [mirror, onCapture, freeSlots]);

  const countdown = useCallback(async (seconds, token) => {
    for (let s = seconds; s > 0; s--) {
      if (!mounted.current || token !== seq.current) return false;
      setCount(s);
      await sleep(1000);
    }
    setCount(null);
    return mounted.current && token === seq.current;
  }, []);

  async function finishIfFull(remaining) {
    if (remaining <= 0) {
      await sleep(700);
      if (mounted.current) onFull?.();
    }
  }

  async function takeOne() {
    if (busy || status !== 'live') return;
    if (timer === 0) {
      // tanpa timer: langsung potret, tombol tetap bisa ditekan lagi (jepretan beruntun aman)
      try {
        const res = await shoot();
        if (!res.error) await finishIfFull(res.remaining);
      } catch {
        /* gagal memotret: coba lagi */
      }
      return;
    }
    const token = ++seq.current;
    setBusy(true);
    try {
      if (timer > 0 && !(await countdown(timer, token))) return;
      const res = await shoot();
      if (!res.error) await finishIfFull(res.remaining);
    } catch {
      /* gagal memotret: pengguna bisa mencoba lagi */
    } finally {
      if (mounted.current) {
        setCount(null);
        setBusy(false);
      }
    }
  }

  async function takeAuto() {
    if (busy || status !== 'live') return;
    const token = ++seq.current;
    setBusy(true);
    try {
      let remaining = freeSlots;
      while (remaining > 0 && token === seq.current) {
        if (!(await countdown(timer || 3, token))) break;
        const res = await shoot();
        if (res.error) break;
        remaining = res.remaining;
        if (remaining > 0) await sleep(900);
      }
      await finishIfFull(remaining);
    } catch {
      /* dibatalkan */
    } finally {
      if (mounted.current) {
        setCount(null);
        setBusy(false);
      }
    }
  }

  function cancelSequence() {
    seq.current += 1;
    setCount(null);
    setBusy(false);
  }

  function flipCamera() {
    setFacing((f) => (f === 'user' ? 'environment' : 'user'));
    setMirror(facing !== 'user'); // kamera depan -> cermin; belakang -> tidak
  }

  const guide = computeGuide(ratio);
  const support = cameraSupport();
  const message = errorCode ? CAMERA_ERRORS[errorCode] ?? CAMERA_ERRORS.unknown : null;

  return (
    <dialog
      ref={dialogRef}
      className="adjuster camera"
      aria-labelledby="camera-title"
      onClose={onClose}
      onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
    >
      <div className="adjuster-body">
        <h3 id="camera-title">Take your photos</h3>
        <p className="adjuster-hint">
          {freeSlots > 0
            ? `${freeSlots} empty ${freeSlots === 1 ? 'frame' : 'frames'} left. Keep your face inside the dotted frame.`
            : 'All frames are filled.'}
          {taken > 0 && ` · ${taken} taken`}
        </p>

        <div className="cam-stage" style={{ aspectRatio: ratio }}>
          <video
            ref={videoRef}
            className={mirror ? 'mirrored' : ''}
            muted
            playsInline
            autoPlay
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (v.videoWidth && v.videoHeight) setRatio(v.videoWidth / v.videoHeight);
            }}
          />
          {status === 'live' && (
            <div className="cam-guide" style={{ width: `${guide.width}%`, height: `${guide.height}%` }} aria-hidden="true" />
          )}
          {count !== null && <div className="cam-count" aria-live="assertive">{count}</div>}
          {flashKey > 0 && <div key={flashKey} className="cam-flash" aria-hidden="true" />}

          {status === 'starting' && (
            <div className="cam-overlay">
              <LoaderCircle className="spin" size={28} aria-hidden="true" />
              <span>Starting camera…</span>
            </div>
          )}
          {status === 'error' && (
            <div className="cam-overlay cam-error" role="alert">
              <CameraOff size={30} aria-hidden="true" />
              <span>{message}</span>
              <div className="cam-error-actions">
                {errorCode !== 'insecure' && errorCode !== 'unsupported' && errorCode !== 'none' && (
                  <button type="button" className="ghost-button" onClick={() => setRetry((n) => n + 1)}>Try again</button>
                )}
                <label className="ghost-button cam-fallback">
                  <Camera size={15} aria-hidden="true" /> Use camera app
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="user"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) {
                        const res = await onCapture(file);
                        if (!res.error) finishIfFull(res.remaining);
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        <div className="cam-controls">
          <button type="button" className={`cam-side${mirror ? ' on' : ''}`} onClick={() => setMirror((m) => !m)} aria-pressed={mirror} aria-label="Mirror preview" disabled={status !== 'live'}>
            <FlipHorizontal size={20} aria-hidden="true" />
            <small>Mirror</small>
          </button>

          {busy ? (
            <button type="button" className="shutter stop" onClick={cancelSequence} aria-label="Cancel">
              <span aria-hidden="true">✕</span>
            </button>
          ) : (
            <button type="button" className="shutter" onClick={takeOne} disabled={status !== 'live' || freeSlots <= 0} aria-label="Take photo">
              <span aria-hidden="true"></span>
            </button>
          )}

          <button type="button" className="cam-side" onClick={flipCamera} aria-label="Switch camera" disabled={status !== 'live' || !multiCam}>
            <SwitchCamera size={20} aria-hidden="true" />
            <small>Flip</small>
          </button>
        </div>

        <div className="cam-options">
          <div className="cam-timer" role="radiogroup" aria-label="Self-timer">
            <Timer size={15} aria-hidden="true" />
            {TIMERS.map((t) => (
              <button key={t} type="button" role="radio" aria-checked={timer === t} className={timer === t ? 'active' : ''} onClick={() => setTimer(t)} disabled={busy}>
                {t === 0 ? 'Off' : `${t}s`}
              </button>
            ))}
          </div>
          <button type="button" className="ghost-button" onClick={takeAuto} disabled={busy || status !== 'live' || freeSlots <= 0}>
            Auto-shoot {freeSlots > 0 ? `×${freeSlots}` : ''}
          </button>
        </div>

        <button type="button" className="preview-download cam-done" onClick={() => dialogRef.current.close()}>
          Done
        </button>
        {!support.supported && status !== 'error' && <p className="adjuster-hint">{CAMERA_ERRORS.insecure}</p>}
      </div>
    </dialog>
  );
}
