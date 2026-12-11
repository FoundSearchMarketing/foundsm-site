export type SectionBand = 'white' | 'gray' | 'mint' | 'ink';

const ACCENTS: SectionBand[] = ['gray', 'mint', 'ink'];

/**
 * Page background flow.
 * Index 0 is always a white hero. After that, white alternates with an accent,
 * and the accents rotate gray, mint, black. The footer is white, so a closing
 * section that would also be white takes the next accent that is not the same
 * as the section before it.
 *
 * Green on sections that contain photos is intentionally still allowed.
 * Fixed templates that paint their own bands (About values, capability callouts)
 * are not run through this function.
 */
export function assignBands(types: string[]): SectionBand[] {
  const count = types.length;
  const tones: SectionBand[] = [];
  for (let index = 0; index < count; index += 1) {
    if (index % 2 === 0) {
      tones.push('white');
      continue;
    }
    tones.push(ACCENTS[Math.floor(index / 2) % ACCENTS.length]);
  }
  if (count > 1 && tones[count - 1] === 'white') {
    const previous = tones[count - 2];
    tones[count - 1] = ACCENTS.find((tone) => tone !== previous) || 'gray';
  }
  return tones;
}

export function patternForPath(path: string): 'paid' | 'da' | 'topo' {
  if (path.includes('paid-media') || path.includes('performance-creative')) return 'paid';
  if (path.includes('data-activation')) return 'da';
  return 'topo';
}
