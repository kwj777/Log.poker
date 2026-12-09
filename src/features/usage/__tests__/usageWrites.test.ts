/**
 * The writes, with the device's storage stood in for: usage.ts loads the
 * record, changes it and saves it, and two of those in the same moment must not
 * undo each other.
 */
import { parseRecord } from '../counts';
import { usageFeature, usageOpened } from '../usage';
import { usageStore } from '../usageStore';

// Hoisted above the imports by ts-jest, as jest.mock always is.
jest.mock('react-native', () => ({ Platform: { OS: 'web' } }));
jest.mock('../usageStore', () => {
  let held: string | null = null;
  // Every call waits a turn, like the real stores, so two writes in the same
  // moment can actually interleave.
  const later = <T,>(value: () => T) => new Promise<T>((resolve) => setTimeout(() => resolve(value()), 0));
  return {
    usageStore: {
      read: () => later(() => ({ ok: true, value: held })),
      write: (value: string) => later(() => { held = value; return true; }),
      clear: () => { held = null; },
    },
  };
});

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse('2026-12-09T12:00:00Z');

const stored = async () => parseRecord((await usageStore.read()).value, NOW);

beforeEach(() => {
  (usageStore as unknown as { clear: () => void }).clear();
});

it('keeps both an open and a screen noted in the same moment', async () => {
  const sent: object[] = [];
  await Promise.all([
    usageOpened(NOW, 'ios', (body) => sent.push(body)),
    usageFeature('history', NOW),
    usageFeature('variance', NOW),
  ]);
  const record = await stored();
  expect(record.opens).toEqual([NOW]);
  expect(record.features).toEqual({ history: NOW, variance: NOW });
  expect(sent).toEqual([{ app: 'log', shell: 'ios', event: 'install' }]);
});

it('sends nothing when a screen is noted: the name waits for the weekly row', async () => {
  const sent: object[] = [];
  await usageOpened(NOW - 2 * DAY, 'android', (body) => sent.push(body));
  await usageFeature('hands', NOW - DAY);
  expect(sent).toEqual([{ app: 'log', shell: 'android', event: 'install' }]);
  await usageOpened(NOW, 'android', (body) => sent.push(body));
  expect(sent[1]).toEqual({ app: 'log', shell: 'android', tenure: 'week', opens: 2, days: 2, features: ['hands'] });
});
