import { useCallback, useEffect, useRef, useState } from 'react';
import { PAGE_SIZE, clearAll, deleteMemory, listMemories } from '../lib/storage/db.js';

/** Galeri "Memories" dari IndexedDB, dimuat per halaman (kursor). */
export function useMemories() {
  const [state, setState] = useState({ items: [], hasMore: false, nextBefore: null, loading: true, unavailable: false });
  const alive = useRef(true);
  const nextBefore = useRef(null);

  const loadFirst = useCallback(async () => {
    try {
      const page = await listMemories({ limit: PAGE_SIZE });
      if (!alive.current) return;
      nextBefore.current = page.nextBefore;
      setState({ items: page.items, hasMore: page.hasMore, nextBefore: page.nextBefore, loading: false, unavailable: false });
    } catch {
      if (alive.current) setState((s) => ({ ...s, loading: false, unavailable: true }));
    }
  }, []);

  const loadMore = useCallback(async () => {
    try {
      const page = await listMemories({ limit: PAGE_SIZE, before: nextBefore.current ?? undefined });
      if (!alive.current) return;
      nextBefore.current = page.nextBefore;
      setState((s) => ({ ...s, items: [...s.items, ...page.items], hasMore: page.hasMore }));
    } catch {
      /* diabaikan: tombol tetap bisa dicoba lagi */
    }
  }, []);

  const remove = useCallback(async (id) => {
    await deleteMemory(id);
    if (alive.current) setState((s) => ({ ...s, items: s.items.filter((m) => m.id !== id) }));
  }, []);

  const wipe = useCallback(async () => {
    await clearAll();
    if (alive.current) setState((s) => ({ ...s, items: [], hasMore: false }));
  }, []);

  useEffect(() => {
    alive.current = true;
    // oxlint-disable-next-line react/set-state-in-effect -- setState terjadi setelah await (async)
    loadFirst();
    return () => {
      alive.current = false;
    };
  }, [loadFirst]);

  return { ...state, loadMore, remove, wipe, reload: loadFirst };
}
