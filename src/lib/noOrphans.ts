/**
 * Keeps a short last word from sitting alone on its own line by joining it to
 * the word before with a non-breaking space. Text is unchanged; only the
 * break between the last two words is held. Pairs longer than `max`
 * characters are left alone so a narrow column never overflows.
 */
const NBSP = '\u00a0';

export function tieLastWords(text: string, max = 20): string {
  if (typeof text !== 'string' || !text) return text;
  const match = text.match(/^([\s\S]*?)(\S+) +(\S+)\s*$/);
  if (!match) return text;
  const [, head, prev, last] = match;
  if (prev.length + 1 + last.length > max) return text;
  return `${head}${prev}${NBSP}${last}`;
}

/** Same rule for rendered rich text: the last two words of each paragraph or list item. */
export function tieLastWordsHtml(html: string, max = 20): string {
  if (typeof html !== 'string' || !html) return html;
  return html.replace(/([^\s<>]+) +([^\s<>]+)(\s*<\/(?:p|li)>)/g, (all, prev: string, last: string, end: string) =>
    prev.length + 1 + last.length > max ? all : `${prev}&nbsp;${last}${end}`,
  );
}

/** Same rule for H2 to H4 headings in rendered rich text, even when the
 * heading text sits inside inline tags such as <strong>. The pair limit is per
 * level and was measured on every blog post at 375px (H2 32px, H3 and H4 24px
 * in a 343px column) so a tied pair never overflows. A hyphenated last word is
 * kept whole instead (wrapped in .no-break) so it cannot split at the hyphen,
 * and it is not tied to the word before. A pair over the mobile limit but
 * within the desktop limit is tied only at 900px and up, where the body column
 * is 736px wide (nb-desktop / nb-mobile spaces in blog-post.css). */
export function tieLastWordsHeadingsHtml(
  html: string,
  maxByLevel: Record<string, number> = { '2': 17, '3': 22, '4': 22 },
  desktopMaxByLevel: Record<string, number> = { '2': 28, '3': 40, '4': 40 },
): string {
  if (typeof html !== 'string' || !html) return html;
  return html.replace(/(<h([2-4])\b[^>]*>)([\s\S]*?)(<\/h\2>)/gi, (all, open: string, level: string, inner: string, close: string) => {
    const max = maxByLevel[level] ?? 17;
    const desktopMax = desktopMaxByLevel[level] ?? max;
    const tied = inner.replace(/([^\s<>]+) +([^\s<>]+)((?:\s*<\/[a-z]+>)*\s*)$/i, (pair, prev: string, last: string, end: string) =>
      /\w-\w/.test(last)
        ? prev + ' <span class="no-break">' + last + '</span>' + end
        : prev.length + 1 + last.length <= max
          ? prev + '&nbsp;' + last + end
          : prev.length + 1 + last.length <= desktopMax
            ? prev + '<span class="nb-desktop">&nbsp;</span><span class="nb-mobile"> </span>' + last + end
            : pair,
    );
    return open + tied + close;
  });
}

/**
 * Keeps a hyphenated compound ("call-to-revenue", "first-party") whole so a
 * line can never break after its hyphen. Text is unchanged: each compound in
 * the text nodes of rendered HTML is wrapped in a .keep-hyphen span
 * (white-space: nowrap). Tags and attributes are left alone.
 */
const COMPOUND = /[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+/gu;

export function keepHyphenatedHtml(html: string): string {
  if (typeof html !== 'string' || !html) return html;
  return html
    .split(/(<[^>]*>)/)
    .map((part) => (part.startsWith('<') ? part : part.replace(COMPOUND, (word) => `<span class="keep-hyphen">${word}</span>`)))
    .join('');
}
