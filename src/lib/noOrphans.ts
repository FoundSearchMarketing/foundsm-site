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
 * heading text sits inside inline tags such as <strong>. */
export function tieLastWordsHeadingsHtml(html: string, max = 24): string {
  if (typeof html !== 'string' || !html) return html;
  return html.replace(/(<h([2-4])\b[^>]*>)([\s\S]*?)(<\/h\2>)/gi, (all, open: string, _level: string, inner: string, close: string) => {
    const tied = inner.replace(/([^\s<>]+) +([^\s<>]+)((?:\s*<\/[a-z]+>)*\s*)$/i, (pair, prev: string, last: string, end: string) =>
      prev.length + 1 + last.length > max ? pair : prev + '&nbsp;' + last + end,
    );
    return open + tied + close;
  });
}
