/**
 * ID sesi tab. sessionStorage dihapus browser saat tab/jendela ditutup,
 * sehingga draft editor yang ditandai dengan ID ini otomatis "yatim" setelah
 * tab ditutup dan dibuang pada kunjungan berikutnya (lihat purgeStaleDraft).
 * Memories (galeri) TIDAK terkait ID ini — tetap tersimpan sampai dihapus.
 */
let memoryFallback = null;

export function getSessionId() {
  try {
    let id = sessionStorage.getItem('snapstrip-session');
    if (!id) {
      id = globalThis.crypto?.randomUUID?.() ?? `s-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      sessionStorage.setItem('snapstrip-session', id);
    }
    return id;
  } catch {
    memoryFallback ??= `s-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    return memoryFallback;
  }
}
