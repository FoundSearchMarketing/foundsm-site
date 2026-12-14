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

/** Headings in rendered rich text (h2 to h4), including a closing inline tag such as </strong>. */
export function tieHeadingWordsHtml(html: string, max = 18): string {
  if (typeof html !== 'string' || !html) return html;
  return html.replace(/([^\s<>]+) +([^\s<>]+)((?:\s*<\/(?:strong|em|b|i|a|span)>)*\s*<\/h[2-4]>)/g, (all, prev: string, last: string, end: string) =>
    prev.length + 1 + last.length > max ? all : prev + '&nbsp;' + last + end,
  );
}
