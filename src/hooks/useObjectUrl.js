import { useEffect, useState } from 'react';

/** Object URL untuk Blob; otomatis di-revoke agar tidak bocor memori. */
export function useObjectUrl(blob) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!(blob instanceof Blob)) return undefined;
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return blob instanceof Blob ? url : null;
}
