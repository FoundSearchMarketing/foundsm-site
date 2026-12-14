import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { buildSync } from 'esbuild';

const { groupEventsByDate } = await loadModule();

const comingUp = [
  { title: '2026 AMA Indy MARCON', meta: 'OCT · 1 · 8:00 AM ET', lead: 'Exhibitor · Indianapolis' },
  { title: '2026 Invest In Women Founders Summit', meta: 'NOV · 5 · 12:00 PM ET', lead: 'Sponsor · Indianapolis' },
  { title: 'Getting AI Initiatives Over the Finish Line', meta: 'NOV · 6 · 11:30 AM ET', lead: 'AI Meetup, Hosted by Found' },
];

const past = [
  { title: 'Boston University Digital Marketing Summit', meta: 'KEYNOTE · SEPTEMBER 2026' },
  { title: 'Startup Study Hall: Before You Spend Another Dollar on Marketing', meta: 'HOSTED BY FOUND · AUGUST 2026' },
  { title: 'The Startup Ladies Podcast', meta: 'GUEST FEATURE · 2024' },
];

test('on Dec 14 2026, October and November coming-up cards move to past, newest first', () => {
  const grouped = groupEventsByDate(comingUp, past, new Date('2026-12-14T15:00:00-05:00'));
  assert.deepEqual(grouped.upcoming.map((card) => card.title), []);
  assert.deepEqual(grouped.past.map((card) => card.title), [
    'Getting AI Initiatives Over the Finish Line',
    '2026 Invest In Women Founders Summit',
    '2026 AMA Indy MARCON',
    'Boston University Digital Marketing Summit',
    'Startup Study Hall: Before You Spend Another Dollar on Marketing',
    'The Startup Ladies Podcast',
  ]);
  assert.equal(grouped.past[2], comingUp[0]);
  assert.equal(grouped.past[2].lead, 'Exhibitor · Indianapolis');
  assert.equal(grouped.past[2].meta, 'OCT · 1 · 8:00 AM ET');
});

test('an event dated today stays in Coming up, and earlier dates do not', () => {
  const grouped = groupEventsByDate(comingUp, past, new Date('2026-11-06T10:00:00-05:00'));
  assert.deepEqual(grouped.upcoming.map((card) => card.title), [
    'Getting AI Initiatives Over the Finish Line',
  ]);
  assert.equal(grouped.past[0].title, '2026 Invest In Women Founders Summit');
});

test('a month-only date stays upcoming until that month ends', () => {
  const grouped = groupEventsByDate(
    [],
    [{ title: 'Boston University Digital Marketing Summit', meta: 'KEYNOTE · SEPTEMBER 2026' }],
    new Date('2026-09-01T12:00:00-04:00'),
  );
  assert.deepEqual(grouped.upcoming.map((card) => card.title), [
    'Boston University Digital Marketing Summit',
  ]);
});

test('cards without a date stay in the section they were published in', () => {
  const grouped = groupEventsByDate(
    [{ title: 'Untitled salon', meta: 'Hosted by Found' }],
    [{ title: 'Old note', meta: 'Recap' }],
    new Date('2026-12-14T15:00:00-05:00'),
  );
  assert.deepEqual(grouped.upcoming.map((card) => card.title), ['Untitled salon']);
  assert.deepEqual(grouped.past.map((card) => card.title), ['Old note']);
});

function loadModule() {
  const tempDir = mkdtempSync(join(tmpdir(), 'foundsm-events-'));
  const outputPath = join(tempDir, 'eventSchedule.mjs');
  buildSync({
    entryPoints: [new URL('../src/lib/eventSchedule.ts', import.meta.url).pathname],
    outfile: outputPath,
    bundle: true,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
  });
  return import(pathToFileURL(outputPath)).finally(() => {
    rmSync(tempDir, { force: true, recursive: true });
  });
}
