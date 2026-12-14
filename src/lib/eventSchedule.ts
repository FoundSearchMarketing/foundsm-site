export type EventCard = {
  title?: string;
  meta?: string;
};

export type ParsedEventDate = {
  year: number | null;
  /** 1–12 when a month name is present. */
  month: number | null;
  day: number | null;
};

export type CalendarDay = {
  year: number;
  month: number;
  day: number;
};

const MONTHS: Record<string, number> = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  sept: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

const MONTH_PATTERN =
  'january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec';

const monthRe = new RegExp(`\\b(${MONTH_PATTERN})\\b`, 'i');
const yearRe = /\b(?:19|20)\d{2}\b/;

export function calendarDay(now: Date, timeZone = 'America/New_York'): CalendarDay {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(now);
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { year: value('year'), month: value('month'), day: value('day') };
}

/** Read a calendar date from a card label. The card's own words are not changed. */
export function parseEventDate(card: EventCard): ParsedEventDate | null {
  const meta = card.meta ?? '';
  const title = card.title ?? '';
  const yearMatch = meta.match(yearRe) ?? title.match(yearRe);
  const monthMatch = meta.match(monthRe) ?? title.match(monthRe);
  const year = yearMatch ? Number(yearMatch[0]) : null;
  const month = monthMatch ? MONTHS[monthMatch[1].toLowerCase()] : null;

  let day: number | null = null;
  if (monthMatch && month != null) {
    const source = meta.includes(monthMatch[0]) ? meta : title;
    const start = source.toLowerCase().indexOf(monthMatch[1].toLowerCase());
    const after = source.slice(start + monthMatch[0].length);
    const dayMatch = after.match(/^[^\d]{0,8}(\d{1,2})(?!\d|:)/);
    if (dayMatch) {
      const value = Number(dayMatch[1]);
      if (value >= 1 && value <= 31) day = value;
    }
  }

  if (year == null && month == null) return null;
  return { year, month, day };
}

function resolved(parsed: ParsedEventDate, today: CalendarDay): CalendarDay {
  return {
    year: parsed.year ?? today.year,
    month: parsed.month ?? 1,
    day: parsed.day ?? 1,
  };
}

function compareDays(a: CalendarDay, b: CalendarDay): number {
  return a.year - b.year || a.month - b.month || a.day - b.day;
}

/** True when the event is today or still ahead. Month-only dates last through that month. */
export function isUpcoming(parsed: ParsedEventDate, today: CalendarDay): boolean {
  const year = parsed.year ?? today.year;
  if (parsed.month == null) return year >= today.year;
  if (parsed.day == null) return year > today.year || (year === today.year && parsed.month >= today.month);
  return compareDays({ year, month: parsed.month, day: parsed.day }, today) >= 0;
}

type Dated<T> = { card: T; key: number | null; index: number };

function byDate<T>(items: Dated<T>[], direction: 'asc' | 'desc'): T[] {
  return [...items]
    .sort((a, b) => {
      if (a.key == null && b.key == null) return a.index - b.index;
      if (a.key == null) return 1;
      if (b.key == null) return -1;
      const delta = a.key - b.key;
      return direction === 'asc' ? delta || a.index - b.index : -delta || a.index - b.index;
    })
    .map((item) => item.card);
}

/**
 * Move dated cards between Coming up and the past section.
 * Undated cards stay in the section they were published in.
 */
export function groupEventsByDate<T extends EventCard>(
  upcoming: T[],
  past: T[],
  now: Date = new Date(),
): { upcoming: T[]; past: T[] } {
  const today = calendarDay(now);
  const coming: Dated<T>[] = [];
  const earlier: Dated<T>[] = [];

  const place = (card: T, source: 'upcoming' | 'past', index: number) => {
    const parsed = parseEventDate(card);
    if (!parsed) {
      (source === 'upcoming' ? coming : earlier).push({ card, key: null, index });
      return;
    }
    const when = resolved(parsed, today);
    const key = when.year * 10000 + when.month * 100 + when.day;
    (isUpcoming(parsed, today) ? coming : earlier).push({ card, key, index });
  };

  upcoming.forEach((card, index) => place(card, 'upcoming', index));
  past.forEach((card, index) => place(card, 'past', upcoming.length + index));

  return {
    upcoming: byDate(coming, 'asc'),
    past: byDate(earlier, 'desc'),
  };
}
