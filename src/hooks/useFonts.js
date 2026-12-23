import { useEffect, useState } from 'react';
import { loadFonts } from '../lib/fonts.js';

/** true setelah semua font canvas siap. */
export function useFonts() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    loadFonts().then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}
