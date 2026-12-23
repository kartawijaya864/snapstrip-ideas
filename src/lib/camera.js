/**
 * Pengambilan foto langsung dari kamera (webcam laptop / kamera HP) lewat getUserMedia.
 * Logika murni dipisah di sini supaya mudah diuji; komponen UI ada di CameraCapture.jsx.
 *
 * Privasi: gambar kamera hanya diproses di perangkat (video -> canvas -> Blob),
 * tidak pernah dikirim ke server. Stream selalu dimatikan saat dialog ditutup.
 */
import { FRAME_RATIO } from './strip/layout.js';

export function cameraSupport() {
  const hasApi = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
  const secure = typeof window === 'undefined' ? true : window.isSecureContext !== false;
  return { supported: hasApi && secure, hasApi, secure };
}

export const CAMERA_ERRORS = {
  insecure: 'The camera needs a secure connection (https). It works on localhost and on your deployed site.',
  unsupported: 'This browser cannot open the camera.',
  denied: 'Camera access is blocked. Allow the camera for this site in your browser settings, then try again.',
  none: 'No camera was found on this device.',
  busy: 'The camera is in use by another app. Close it and try again.',
  unknown: 'Could not start the camera.',
};

/** Ubah error getUserMedia menjadi kode yang bisa ditampilkan ke pengguna. */
export function describeCameraError(err) {
  switch (err?.name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return 'denied';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'none';
    case 'NotSupportedError':
      return 'unsupported';
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return 'busy';
    default:
      return 'unknown';
  }
}

/** Buka kamera. facing: 'user' (depan/webcam) atau 'environment' (belakang). */
export async function openCamera(facing = 'user') {
  const { hasApi, secure } = cameraSupport();
  if (!hasApi) throw Object.assign(new Error('unsupported'), { cameraCode: 'unsupported' });
  if (!secure) throw Object.assign(new Error('insecure'), { cameraCode: 'insecure' });

  const base = { width: { ideal: 1280 }, height: { ideal: 960 } };
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { ...base, facingMode: { ideal: facing } },
    });
  } catch (err) {
    if (err?.name === 'OverconstrainedError' || err?.name === 'ConstraintNotSatisfiedError') {
      try {
        return await navigator.mediaDevices.getUserMedia({ audio: false, video: true }); // webcam sederhana
      } catch (err2) {
        const wrapped = new Error(err2?.message ?? 'camera error');
        wrapped.cameraCode = describeCameraError(err2);
        throw wrapped;
      }
    }
    const wrapped = new Error(err?.message ?? 'camera error');
    wrapped.cameraCode = describeCameraError(err);
    throw wrapped;
  }
}

/** Matikan semua track (lampu kamera padam). */
export function stopStream(stream) {
  stream?.getTracks().forEach((t) => t.stop());
}

/**
 * Kotak panduan 4:3 (area yang akan tampil di bingkai strip) di dalam tampilan video,
 * dalam persen. videoRatio = lebar/tinggi video.
 */
export function computeGuide(videoRatio) {
  if (!Number.isFinite(videoRatio) || videoRatio <= 0) return { width: 100, height: 100 };
  if (videoRatio >= FRAME_RATIO) return { width: (FRAME_RATIO / videoRatio) * 100, height: 100 };
  return { width: 100, height: (videoRatio / FRAME_RATIO) * 100 };
}

/** Ambil frame video saat ini sebagai Blob JPEG (opsional dicerminkan). */
export function captureFrame(video, { mirror = false, maxEdge = 1600, quality = 0.92 } = {}) {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return Promise.reject(new Error('Camera is not ready yet'));
  const scale = Math.min(1, maxEdge / Math.max(vw, vh));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(vw * scale);
  canvas.height = Math.round(vh * scale);
  const ctx = canvas.getContext('2d');
  if (mirror) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => {
      canvas.width = canvas.height = 0;
      if (b) resolve(b);
      else reject(new Error('Could not capture the frame'));
    }, 'image/jpeg', quality);
  });
}
