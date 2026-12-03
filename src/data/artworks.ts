export type SeriesCategory =
  | 'all'
  | 'one-piece'
  | 'attack-on-titan'
  | 'anime-classics'
  | 'cosplay-other';

export interface ArtworkItem {
  id: string;
  index: number;
  title: string;
  series: string;
  category: Exclude<SeriesCategory, 'all'>;
  filename: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export const ARTWORKS: ArtworkItem[] = [
  {
    id: 'luffy-one-piece',
    index: 1,
    title: 'Monkey D. Luffy',
    series: 'One Piece',
    category: 'one-piece',
    filename: 'Monkey D_ Luffy _ One Piece.jpg',
    width: 736,
    height: 1307,
    sizeBytes: 130257,
  },
  {
    id: 'roronoa-zoro',
    index: 2,
    title: 'Roronoa Zoro',
    series: 'One Piece',
    category: 'one-piece',
    filename: 'ronoroa zoro.jpg',
    width: 736,
    height: 1246,
    sizeBytes: 121192,
  },
  {
    id: 'one-piece-crew',
    index: 3,
    title: 'Straw Hat Pirates Illustration',
    series: 'One Piece',
    category: 'one-piece',
    filename: 'One Piece.jpg',
    width: 736,
    height: 1104,
    sizeBytes: 47998,
  },
  {
    id: 'mikasa-ackerman',
    index: 4,
    title: 'Mikasa Ackerman — Wings of Freedom',
    series: 'Attack on Titan',
    category: 'attack-on-titan',
    filename: 'Mikasa Ackerman Art - Attack on Titan_ Wings of Freedom Art Gallery.jpg',
    width: 735,
    height: 1000,
    sizeBytes: 76559,
  },
  {
    id: 'ereri-aot',
    index: 5,
    title: 'Eren & Levi Portrait',
    series: 'Attack on Titan',
    category: 'attack-on-titan',
    filename: 'Why is Ereri canon_.jpg',
    width: 640,
    height: 957,
    sizeBytes: 64559,
  },
  {
    id: 'giorno-giovanna',
    index: 6,
    title: 'Giorno Giovanna',
    series: "JoJo's Bizarre Adventure",
    category: 'anime-classics',
    filename: 'giorno giovanna png.jpg',
    width: 735,
    height: 1219,
    sizeBytes: 66076,
  },
  {
    id: 'ryuk-death-note',
    index: 7,
    title: 'Ryuk — Shinigami Illustration',
    series: 'Death Note',
    category: 'anime-classics',
    filename: 'Riuk - Death note Illustration L_Vu.jpg',
    width: 594,
    height: 1035,
    sizeBytes: 89721,
  },
  {
    id: 'rick-and-morty',
    index: 8,
    title: 'Rick and Morty HQ Render',
    series: 'Rick and Morty',
    category: 'cosplay-other',
    filename: 'Rick and Morty HQ Resource, Rick and Morty,  png.jpg',
    width: 735,
    height: 816,
    sizeBytes: 117211,
  },
  {
    id: 'cosplay-showcase',
    index: 9,
    title: 'Cosplay Costume Reference',
    series: 'CosplayClass',
    category: 'cosplay-other',
    filename: 'Cosplay Costumes, Cosplay Shoes, Cosplay Wigs Latest & Greatest - CosplayClass_.jpg',
    width: 236,
    height: 526,
    sizeBytes: 27816,
  },
  {
    id: 'character-study-5949',
    index: 10,
    title: 'Character Study 5949678',
    series: 'Archive Study',
    category: 'cosplay-other',
    filename: '594967800810709392.jpg',
    width: 735,
    height: 742,
    sizeBytes: 81192,
  },
];

export const CATEGORY_OPTIONS: { id: SeriesCategory; label: string }[] = [
  { id: 'all', label: 'All Works' },
  { id: 'one-piece', label: 'One Piece' },
  { id: 'attack-on-titan', label: 'Attack on Titan' },
  { id: 'anime-classics', label: 'JoJo & Death Note' },
  { id: 'cosplay-other', label: 'Cosplay & Other' },
];

export function getArtworkUrl(filename: string): string {
  return `/gallery/${encodeURIComponent(filename)}`;
}

export function formatFileSize(bytes: number): string {
  const kb = Math.round(bytes / 1024);
  return `${kb} KB`;
}
