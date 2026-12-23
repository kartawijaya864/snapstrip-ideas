/**
 * Metadata template untuk UI (nama, deskripsi, warna panggung).
 * Desain gambar tiap bingkai ada di src/lib/strip/themes/<id>.js
 */
export const templates = [
  {
    id: 'vintage',
    name: 'Sunday Archive',
    description: 'Warm · Vintage',
    number: '01',
    stage: '#e6d6c4',
    blurb: 'Taped polaroids on aged paper, with an ink date stamp.',
  },
  {
    id: 'pink',
    name: 'Soft Crush',
    description: 'Pink · Romantic',
    number: '02',
    stage: '#ead2d0',
    blurb: 'Lace edges, hearts and a different sticker on every frame.',
  },
  {
    id: 'film',
    name: 'After Hours',
    description: 'Dark · Film',
    number: '03',
    stage: '#2a231f',
    blurb: '35mm film with sprocket holes and a camera viewfinder per frame.',
  },
];

export const templateIds = templates.map((t) => t.id);
export const getTemplate = (id) => templates.find((t) => t.id === id) ?? templates[0];
