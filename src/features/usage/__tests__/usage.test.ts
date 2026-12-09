import { freshRecord, onOpen, onSwitch, parseRecord, rowOf, shellOf, tenureOf } from '../counts';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse('2026-12-02T12:00:00Z');

describe('usage counts', () => {
  it('says "installed" on the first open, and nothing more that day', () => {
    const first = onOpen(freshRecord(NOW), NOW, 'ios');
    expect(first.notes).toEqual(['install']);
    expect(first.row).toBeNull();
    const again = onOpen(first.record, NOW + 60_000, 'ios');
    expect(again.notes).toEqual([]);
    expect(again.row).toBeNull();
  });

  // Six fields since 2026-12-09: `features`, the screens used that week,
  // joined the five (see usageScreens.test.ts). It is [] when none were.
  it('reports a day after install, then weekly, with only the six fields', () => {
    let rec = freshRecord(NOW - 3 * DAY);
    rec = { ...rec, installed: true, opens: [NOW - 2 * DAY, NOW - 2 * DAY + 1000, NOW - DAY] };
    const out = onOpen(rec, NOW, 'android');
    expect(out.row).toEqual({ app: 'log', shell: 'android', tenure: 'week', opens: 4, days: 3, features: [] });
    expect(Object.keys(out.row ?? {}).sort()).toEqual(['app', 'days', 'features', 'opens', 'shell', 'tenure']);
    expect(out.record.reportedAt).toBe(NOW);
    expect(onOpen(out.record, NOW + 6 * DAY, 'android').row).toBeNull();
    expect(onOpen(out.record, NOW + 7 * DAY, 'android').row).not.toBeNull();
  });

  it('counts only the last seven days, and caps the opens', () => {
    const rec = { ...freshRecord(NOW - 100 * DAY), opens: [NOW - 8 * DAY, ...Array.from({ length: 80 }, (_, i) => NOW - i * 1000)] };
    const row = rowOf(rec, NOW, 'web');
    expect(row?.opens).toBe(60);
    expect(row?.days).toBe(1);
    expect(row?.tenure).toBe('older');
  });

  it('turned off: one "off" note, the opens forgotten, then silence', () => {
    const base = { ...freshRecord(NOW - 30 * DAY), installed: true, opens: [NOW - DAY] };
    const off = onSwitch(base, false);
    expect(off.notes).toEqual(['off']);
    expect(off.record.opens).toEqual([]);
    const later = onOpen(off.record, NOW + 30 * DAY, 'ios');
    expect(later.notes).toEqual([]);
    expect(later.row).toBeNull();
    expect(later.record.opens).toEqual([]);
    expect(onSwitch(off.record, false).notes).toEqual([]);
    expect(onSwitch(off.record, true).notes).toEqual(['on']);
  });

  it('reads a damaged record as a fresh one, and bands tenure', () => {
    expect(parseRecord('not json', NOW)).toEqual(freshRecord(NOW));
    expect(parseRecord(JSON.stringify({ on: false, installed: true, said: 'off' }), NOW).on).toBe(false);
    expect(tenureOf(NOW - 6 * DAY, NOW)).toBe('week');
    expect(tenureOf(NOW - 29 * DAY, NOW)).toBe('month');
    expect(tenureOf(NOW - 89 * DAY, NOW)).toBe('quarter');
    expect(shellOf('ios')).toBe('ios');
    expect(shellOf('android')).toBe('android');
    expect(shellOf('web')).toBe('web');
  });
});
