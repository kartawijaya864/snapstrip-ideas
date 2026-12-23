import vintage from './vintage.js';
import pink from './pink.js';
import film from './film.js';

/** Registri tema: id -> definisi gambar. Tambah tema baru cukup di sini. */
export const themes = { vintage, pink, film };

export function getTheme(id) {
  return themes[id] ?? themes.vintage;
}
