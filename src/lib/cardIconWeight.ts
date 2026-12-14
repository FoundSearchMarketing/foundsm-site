/* Six card icons in the Sanity library are drawn with hairline strokes, so at
   chip size (32px, white on #8DC63F) they read faint next to the solid icons.
   These local copies are the same glyphs with a matching-colour stroke added
   (viewBox padded by half the stroke so nothing clips). Sanity asset IDs are
   content hashes, so they match in every dataset. */
const HEAVIER_CARD_ICONS: Record<string, string> = {
  '170c639162ef3a3801a225eff2d512ff7805f620': '/images/icons/card-weight/170c639162ef3a3801a225eff2d512ff7805f620.svg',
  '56d982b4581483d2d88c863061c646ca15610f96': '/images/icons/card-weight/56d982b4581483d2d88c863061c646ca15610f96.svg',
  'a5d10111c41b054f74c4e9807344ee3a25e1ebbf': '/images/icons/card-weight/a5d10111c41b054f74c4e9807344ee3a25e1ebbf.svg',
  '911fb607f285333c7a6c449ec92936555653f0cf': '/images/icons/card-weight/911fb607f285333c7a6c449ec92936555653f0cf.svg',
  'bfdb8886bb55e55f397963833693da12d81c59f1': '/images/icons/card-weight/bfdb8886bb55e55f397963833693da12d81c59f1.svg',
  '06f9d1c7caa8e7c965cfc8703a90ed1d9d12597a': '/images/icons/card-weight/06f9d1c7caa8e7c965cfc8703a90ed1d9d12597a.svg',
};

export function cardIconSrc(src: string): string {
  const id = src.match(/\/([0-9a-f]{40})-\d+x\d+\.svg(?:$|\?)/)?.[1];
  return (id && HEAVIER_CARD_ICONS[id]) || src;
}
