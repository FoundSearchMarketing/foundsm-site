export type SectionBand = 'white' | 'mint' | 'ink';

/**
 * white, homepage green, white, black, and so on.
 * The hero is index 0. The last band is never white, because the footer is white.
 */
export function sectionSequence(count: number): SectionBand[] {
  const tones: SectionBand[] = [];
  for (let index = 0; index < count; index += 1) {
    if (index % 2 === 0) tones.push('white');
    else tones.push(index % 4 === 1 ? 'mint' : 'ink');
  }
  if (count > 0 && tones[count - 1] === 'white') {
    const previous = count > 1 ? tones[count - 2] : null;
    tones[count - 1] = previous === 'mint' ? 'ink' : 'mint';
  }
  return tones;
}

export function assignBands(types: string[]): SectionBand[] {
  return sectionSequence(types.length);
}

export function patternForPath(_path: string): 'paid' | 'da' | 'topo' {
  return 'topo';
}
