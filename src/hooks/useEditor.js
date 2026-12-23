import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { importImage } from '../lib/image/importImage.js';
import { IMAGE_ERROR_MESSAGES, ImageError } from '../lib/image/validate.js';
import { MAX_CAPTION, MAX_DATE, formatDate, sanitizeInput } from '../lib/sanitize.js';
import { PHOTO_COUNT } from '../lib/strip/layout.js';
import { DEFAULT_VIEW, clampView } from '../lib/strip/view.js';
import { templateIds } from '../data/templates.js';
import { clearDraft, getMemory, loadDraft, saveDraft } from '../lib/storage/db.js';
import { restorePhotos, sanitizeSettings, sanitizeViews } from '../lib/storage/restore.js';

export const DEFAULT_CAPTION = 'Little moments, big memories.';

const emptyPhotos = () => Array.from({ length: PHOTO_COUNT }, () => null);
const defaultViews = () => Array.from({ length: PHOTO_COUNT }, () => ({ ...DEFAULT_VIEW }));

let slotCounter = 0;
/** Bungkus hasil impor menjadi "slot" foto (dengan object URL untuk thumbnail panel). */
export function makeSlot(image) {
  return { id: `p${++slotCounter}`, ...image, url: URL.createObjectURL(image.blob) };
}

export function releaseSlot(slot) {
  if (!slot) return;
  URL.revokeObjectURL(slot.url);
  try {
    slot.bitmap.close();
  } catch {
    /* sudah ditutup */
  }
}

export function initialState(templateId = templateIds[0]) {
  return { templateId, caption: DEFAULT_CAPTION, dateText: formatDate(), fit: 'cover', photos: emptyPhotos(), views: defaultViews() };
}

function reducer(state, action) {
  switch (action.type) {
    case 'template':
      return templateIds.includes(action.id) ? { ...state, templateId: action.id } : state;
    case 'caption':
      return { ...state, caption: sanitizeInput(action.value, MAX_CAPTION) };
    case 'date':
      return { ...state, dateText: sanitizeInput(action.value, MAX_DATE).toUpperCase() };
    case 'fit':
      return { ...state, fit: action.value === 'contain' ? 'contain' : 'cover' };
    case 'photo': {
      const photos = [...state.photos];
      const views = [...state.views];
      photos[action.index] = action.slot;
      views[action.index] = { ...DEFAULT_VIEW }; // foto baru -> posisi dimulai dari tengah
      return { ...state, photos, views };
    }
    case 'remove': {
      const photos = [...state.photos];
      const views = [...state.views];
      photos[action.index] = null;
      views[action.index] = { ...DEFAULT_VIEW };
      return { ...state, photos, views };
    }
    case 'view': {
      const views = [...state.views];
      views[action.index] = clampView(action.view);
      return { ...state, views };
    }
    case 'swap': {
      const { a, b } = action;
      if (a < 0 || b < 0 || a >= PHOTO_COUNT || b >= PHOTO_COUNT) return state;
      const photos = [...state.photos];
      const views = [...state.views];
      [photos[a], photos[b]] = [photos[b], photos[a]];
      [views[a], views[b]] = [views[b], views[a]];
      return { ...state, photos, views };
    }
    case 'hydrate':
      return { ...state, ...action.state };
    case 'reset':
      return initialState(state.templateId);
    default:
      return state;
  }
}

/**
 * State editor + impor foto + persistensi.
 *  - memoryId ada  -> memuat memory itu; perubahan disimpan lewat tombol "Save"
 *  - memoryId null -> memuat draft terakhir dan AUTOSAVE (debounce) ke IndexedDB
 */
export function useEditor({ templateId, memoryId, notify }) {
  const [state, dispatch] = useReducer(reducer, templateId, initialState);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(() => emptyPhotos().map(() => false));
  const [activeMemoryId, setActiveMemoryId] = useState(memoryId ?? null);
  const [draftSavedAt, setDraftSavedAt] = useState(null);

  const tokens = useRef(emptyPhotos().map(() => 0)); // cegah race: impor lama menimpa impor baru
  const prevPhotos = useRef(state.photos);
  const alive = useRef(true);
  const storageWarned = useRef(false);
  const pending = useRef(new Set()); // slot yang sedang diisi dari kamera (cegah tabrakan jepretan beruntun)

  /* ---- bersihkan memori foto yang sudah tidak dipakai ---- */
  useEffect(() => {
    const prev = prevPhotos.current;
    prevPhotos.current = state.photos;
    prev.forEach((slot) => {
      if (slot && !state.photos.includes(slot)) releaseSlot(slot);
    });
    state.photos.forEach((slot, i) => slot && pending.current.delete(i));
  }, [state.photos]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      prevPhotos.current.forEach(releaseSlot);
    };
  }, []);

  /* ---- muat data awal (memory atau draft) ---- */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let record = null;
        let views = defaultViews();
        let photos = emptyPhotos();
        if (memoryId) {
          const found = await getMemory(memoryId);
          if (found) {
            record = { ...sanitizeSettings({ ...found.meta, fit: found.data.fit }) };
            views = sanitizeViews(found.data.views);
            photos = await restorePhotos(found.data.photos);
          } else {
            notify('That memory could not be found.', 'error');
            setActiveMemoryId(null);
          }
        }
        if (!record && !memoryId) {
          const draft = await loadDraft();
          if (draft) {
            record = sanitizeSettings(draft);
            views = sanitizeViews(draft.views);
            photos = await restorePhotos(draft.photos);
          }
        }
        if (cancelled) {
          photos.forEach((p) => p && p.bitmap.close());
          return;
        }
        if (record) {
          dispatch({
            type: 'hydrate',
            state: {
              ...record,
              // template pilihan di landing mengalahkan template draft
              templateId: !memoryId && templateId ? templateId : record.templateId,
              dateText: record.dateText || formatDate(),
              caption: record.caption || DEFAULT_CAPTION,
              photos: photos.map((p) => (p ? makeSlot(p) : null)),
              views,
            },
          });
        }
      } catch {
        /* penyimpanan tidak tersedia: editor tetap bisa dipakai tanpa persistensi */
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---- autosave draft (debounce) ---- */
  useEffect(() => {
    if (!ready || activeMemoryId) return undefined;
    const timer = setTimeout(() => {
      saveDraft({
        templateId: state.templateId,
        caption: state.caption,
        dateText: state.dateText,
        fit: state.fit,
        views: state.views,
        photos: state.photos.map((p) => p?.blob ?? null),
      })
        .then(() => alive.current && setDraftSavedAt(Date.now()))
        .catch(() => {
          if (!storageWarned.current) {
            storageWarned.current = true;
            notify('Autosave is unavailable in this browser. Download your strip before leaving.', 'error');
          }
        });
    }, 700);
    return () => clearTimeout(timer);
  }, [ready, activeMemoryId, state, notify]);

  /* ---- impor foto ---- */
  const importInto = useCallback(
    async (index, file) => {
      const token = ++tokens.current[index];
      setBusy((b) => b.map((v, i) => (i === index ? true : v)));
      try {
        const image = await importImage(file);
        if (!alive.current || tokens.current[index] !== token) {
          image.bitmap.close();
          return null;
        }
        dispatch({ type: 'photo', index, slot: makeSlot(image) });
        return null;
      } catch (err) {
        return err instanceof ImageError ? IMAGE_ERROR_MESSAGES[err.code] : IMAGE_ERROR_MESSAGES.decode;
      } finally {
        if (alive.current && tokens.current[index] === token) {
          setBusy((b) => b.map((v, i) => (i === index ? false : v)));
        }
      }
    },
    [],
  );

  /**
   * Tambah banyak file sekaligus.
   * startIndex ada -> mulai dari slot itu (ganti), lalu slot berikutnya yang kosong.
   * startIndex null -> isi slot kosong berurutan.
   */
  const addFiles = useCallback(
    async (fileList, startIndex = null) => {
      const files = Array.from(fileList ?? []);
      if (!files.length) return;

      const current = prevPhotos.current;
      let targets;
      if (startIndex !== null) {
        const rest = current.map((p, i) => (!p && i !== startIndex ? i : -1)).filter((i) => i >= 0 && i > startIndex);
        targets = [startIndex, ...rest];
      } else {
        targets = current.map((p, i) => (!p ? i : -1)).filter((i) => i >= 0);
      }
      if (!targets.length) {
        notify('All four frames are full. Remove or replace a photo first.', 'error');
        return;
      }
      const used = files.slice(0, targets.length);
      const results = await Promise.all(used.map((f, k) => importInto(targets[k], f)));
      const firstError = results.find(Boolean);
      if (firstError) notify(firstError, 'error');
      else if (files.length > used.length) notify(`Only ${used.length} photo(s) fit — the rest were skipped.`, 'info');
    },
    [importInto, notify],
  );

  /**
   * Masukkan hasil jepretan kamera ke slot kosong berikutnya.
   * @returns {{ index: number, remaining: number, error: string|null }}
   *   remaining = jumlah slot yang masih kosong SETELAH jepretan ini.
   */
  const addCapture = useCallback(
    async (blob) => {
      const current = prevPhotos.current;
      const index = current.findIndex((p, i) => !p && !pending.current.has(i));
      if (index < 0) return { index: -1, remaining: 0, error: 'All four frames are full.' };
      const freeBefore = current.filter((p, i) => !p && !pending.current.has(i)).length;
      pending.current.add(index);
      const error = await importInto(index, new File([blob], 'camera.jpg', { type: 'image/jpeg' }));
      if (error) pending.current.delete(index);
      return { index, remaining: error ? freeBefore : freeBefore - 1, error };
    },
    [importInto],
  );

  const actions = {
    addCapture,
    setTemplate: (id) => dispatch({ type: 'template', id }),
    setCaption: (value) => dispatch({ type: 'caption', value }),
    setDate: (value) => dispatch({ type: 'date', value }),
    setFit: (value) => dispatch({ type: 'fit', value }),
    removePhoto: (index) => {
      tokens.current[index]++;
      dispatch({ type: 'remove', index });
    },
    setView: (index, view) => dispatch({ type: 'view', index, view }),
    swapPhotos: (a, b) => dispatch({ type: 'swap', a, b }),
    addFiles,
    today: () => dispatch({ type: 'date', value: formatDate() }),
    reset: () => {
      dispatch({ type: 'reset' });
      setActiveMemoryId(null);
      clearDraft().catch(() => {});
    },
  };

  return { state, actions, ready, busy, activeMemoryId, setActiveMemoryId, draftSavedAt };
}
