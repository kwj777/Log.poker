import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { FEATURES, featureOfPath, freshRecord, onFeature, onOpen, onSwitch, parseRecord, rowOf } from '../counts';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const NOW = Date.parse('2026-12-09T12:00:00Z');

/** Every screen file under app/, as the route a player would see. */
function appRoutes(): string[] {
  const root = join(__dirname, '..', '..', '..', '..', 'app');
  const routes: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) {
        if (entry !== '__tests__') walk(path);
        continue;
      }
      if (!/\.tsx$/.test(entry) || /^[_+]/.test(entry)) continue;
      const route = relative(root, path)
        .replace(/\.tsx$/, '')
        .split('/')
        .filter((part) => !/^\(.*\)$/.test(part))
        .map((part) => (part === 'index' ? '' : part.replace(/^\[.+\]$/, 'some-session-id')))
        .join('/');
      routes.push('/' + route.replace(/\/$/, ''));
    }
  };
  walk(root);
  return routes.map((route) => (route === '/' ? '/' : route.replace(/\/+$/, ''))).sort();
}

describe('which screens the weekly row names', () => {
  it('names every screen in the app but the Dashboard and the claim screen, and every name is reachable', () => {
    const routes = appRoutes();
    const left = routes.filter((route) => featureOfPath(route) === null);
    // A new screen fails here until somebody decides whether it is counted
    // (add it to FEATURES, and to Untilt's list first) or not (add it here).
    expect(left).toEqual(['/', '/claim']);
    const named = new Set(routes.map(featureOfPath).filter((name) => name !== null));
    expect([...named].sort()).toEqual([...FEATURES].sort());
  });

  it('reads only the route: never a query, and never which session', () => {
    expect(featureOfPath('/session/hand?id=42')).toBe('log_hand');
    expect(featureOfPath('/session/hand?sessionId=7')).toBe('log_hand');
    expect(featureOfPath('/session/edit?id=7')).toBe('edit_session');
    expect(featureOfPath('/session/0b9f2c1e')).toBe('session_detail');
    expect(featureOfPath('/history/')).toBe('history');
    expect(featureOfPath('/session/7/extra')).toBeNull();
    expect(featureOfPath('/nowhere')).toBeNull();
  });

  it('keeps every name in the shape the server accepts', () => {
    for (const name of FEATURES) expect(name).toMatch(/^[a-z][a-z0-9_]{0,31}$/);
    expect(new Set(FEATURES).size).toBe(FEATURES.length);
  });
});

describe('noting a screen as used', () => {
  it('keeps the last time each screen was used, and only that', () => {
    expect(onFeature(freshRecord(NOW - DAY), 'variance', NOW)?.features).toEqual({ variance: NOW });
  });

  it('writes nothing while the switch is off', () => {
    const off = onSwitch(freshRecord(NOW - DAY), false).record;
    expect(onFeature(off, 'variance', NOW)).toBeNull();
  });

  it('skips the write when the same screen was noted in the last hour', () => {
    const rec = onFeature(freshRecord(NOW - DAY), 'hands', NOW);
    expect(rec).not.toBeNull();
    expect(onFeature(rec!, 'hands', NOW + HOUR - 1)).toBeNull();
    expect(onFeature(rec!, 'hands', NOW + HOUR)?.features.hands).toBe(NOW + HOUR);
  });

  it('drops screens last used more than a week ago when it writes', () => {
    const rec = { ...freshRecord(NOW - 30 * DAY), features: { import: NOW - 8 * DAY, history: NOW - DAY } };
    expect(onFeature(rec, 'settings', NOW)?.features).toEqual({ history: NOW - DAY, settings: NOW });
  });
});

describe('the screens in the weekly row', () => {
  const opened = { ...freshRecord(NOW - 30 * DAY), installed: true, opens: [NOW - DAY] };

  it('lists the screens used in the last seven days, in a fixed order, once each', () => {
    const rec = { ...opened, features: { settings: NOW - DAY, start_session: NOW - 2 * DAY, hands: NOW - 8 * DAY } };
    expect(rowOf(rec, NOW, 'ios')?.features).toEqual(['start_session', 'settings']);
  });

  it('goes out with the weekly row and is trimmed to the week when the app opens', () => {
    const rec = { ...opened, features: { variance: NOW - DAY, import: NOW - 9 * DAY } };
    const out = onOpen(rec, NOW, 'web');
    expect(out.row?.features).toEqual(['variance']);
    expect(out.record.features).toEqual({ variance: NOW - DAY });
  });

  it('fits inside the 512 bytes the server reads, with every screen named', () => {
    const all = Object.fromEntries(FEATURES.map((name) => [name, NOW - HOUR]));
    const opens = Array.from({ length: 60 }, (_, i) => NOW - i * HOUR);
    const row = rowOf({ ...opened, opens, features: all }, NOW, 'android');
    expect(row?.features).toEqual([...FEATURES]);
    expect(Buffer.byteLength(JSON.stringify(row))).toBeLessThan(512);
  });

  it('keeps the whole record small enough for the phone keychain', () => {
    // expo-secure-store warns that a value over 2048 bytes may not be stored.
    const all = Object.fromEntries(FEATURES.map((name) => [name, NOW - HOUR]));
    const opens = Array.from({ length: 60 }, (_, i) => NOW - i * HOUR);
    expect(Buffer.byteLength(JSON.stringify({ ...opened, opens, features: all }))).toBeLessThan(2048);
  });

  it('is forgotten when usage stats are turned off', () => {
    const rec = { ...opened, features: { history: NOW - DAY } };
    expect(onSwitch(rec, false).record.features).toEqual({});
    const offAtOpen = onOpen({ ...rec, on: false }, NOW, 'ios');
    expect(offAtOpen.record.features).toEqual({});
    expect(offAtOpen.row).toBeNull();
  });

  it('reads only known names with a time from a stored record', () => {
    const raw = JSON.stringify({ installed: true, features: { hands: NOW, session_42: NOW, history: 'today' } });
    expect(parseRecord(raw, NOW).features).toEqual({ hands: NOW });
    expect(parseRecord(JSON.stringify({ features: ['hands'] }), NOW).features).toEqual({});
  });
});
