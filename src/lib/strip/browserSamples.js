import { createSamplePhoto } from './samples.js';

let cache = null;

/** Foto contoh untuk thumbnail (dibuat sekali, dipakai ulang). */
export function getSamplePhotos() {
  if (!cache) {
    const make = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    };
    cache = [0, 1, 2, 3].map((i) => createSamplePhoto(i, make));
  }
  return cache;
}
