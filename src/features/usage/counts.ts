/**
 * Usage counts: how often Log is opened, per install, and which parts of it
 * get used, and nothing else.
 *
 * The questions are the owner's: "how often is it used, on average, per
 * install?" and "which parts get used?" They are answered without giving this
 * install an identity. The device keeps the times it was opened, and the last
 * time each part was used, for a week, on the device. At most once a week it
 * posts one small row to Untilt's `/api/usage`, which every app in the family
 * reports to and which keeps only sums:
 *
 *     { app: 'log', shell: 'ios' | 'android' | 'web',
 *       tenure: 'week' | 'month' | 'quarter' | 'older',
 *       opens: 1..60, days: 1..7, features: [...] }
 *
 * plus two one-line notes, each sent once: `install`, the first time the app
 * is opened, and `off` / `on` when the switch in Settings changes. Those carry
 * only `app`, `shell` and `event`. No identifier, no timestamp, no cookie,
 * and nothing about sessions, hands, money, moods or the pass. Untilt's
 * `netlify/edge-functions/lib/usage.js` refuses anything else.
 *
 * `features` names the screens used in those seven days (see FEATURES below).
 * Only whether each was used: never how often, and never which session or
 * hand, a result, a mood or anything typed.
 *
 * On by default with a switch to turn it off (the owner's decision,
 * 2026-12-02). Turned off, the install sends one `off` note and then nothing,
 * forgets its open times and the screens it used, and is counted as an install
 * and in no usage number. `public/privacy.html` says all of this. Stored with the sync cursors' store:
 * the keychain on a phone, local storage in a browser.
 */

export const USAGE_ENDPOINT = 'https://untilt.poker/api/usage';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;
/** Coming back after this long away counts as a new open. */
export const AWAY_MS = 30 * 60 * 1000;
export const MAX_OPENS = 60;

export type Shell = 'ios' | 'android' | 'web';
export type UsageEvent = 'install' | 'off' | 'on';

/**
 * The screens the weekly row may name. The Dashboard is left out, since every
 * open lands on it, and so is the claim screen, since the counts say nothing
 * about the pass.
 *
 * The same names, with the words shown for them, are Untilt's `FEATURES.log`
 * in `netlify/edge-functions/lib/usage.js`. A name added here is counted only
 * once it is on that list too, so add it there first.
 */
export const FEATURES = [
  'start_session',
  'live_session',
  'log_hand',
  'past_session',
  'session_detail',
  'edit_session',
  'history',
  'variance',
  'hands',
  'import',
  'settings',
] as const;
export type Feature = (typeof FEATURES)[number];

const ROUTES: Readonly<Record<string, Feature>> = {
  '/session/new': 'start_session',
  '/session/active': 'live_session',
  '/session/hand': 'log_hand',
  '/session/past': 'past_session',
  '/session/edit': 'edit_session',
  '/history': 'history',
  '/variance': 'variance',
  '/hands': 'hands',
  '/import': 'import',
  '/settings': 'settings',
};

const isFeature = (name: string): name is Feature => (FEATURES as readonly string[]).includes(name);

/**
 * Which screen a route is, or null for one that is not counted. Only the
 * route is read: a query (a hand's or a session's id) never is, and a saved
 * session is `session_detail` whichever session it is.
 */
export function featureOfPath(pathname: string): Feature | null {
  const path = (pathname.split(/[?#]/)[0] ?? '').replace(/\/+$/, '');
  const named = ROUTES[path];
  if (named !== undefined) return named;
  return /^\/session\/[^/]+$/.test(path) ? 'session_detail' : null;
}

export interface UsageRecord {
  /** The switch. On unless the player turned it off. */
  on: boolean;
  /** Whether the `install` note has been sent. */
  installed: boolean;
  /** What the server was last told about the switch. */
  said: 'on' | 'off';
  /** When this install first opened the app, for the tenure band. */
  firstOpenAt: number;
  /** When the last weekly row went, or 0. */
  reportedAt: number;
  /** Open times in the last week, kept only while the switch is on. */
  opens: number[];
  /** The last time each screen was used, kept only while the switch is on. */
  features: Partial<Record<Feature, number>>;
}

export interface UsageRow {
  app: 'log';
  shell: Shell;
  tenure: 'week' | 'month' | 'quarter' | 'older';
  opens: number;
  days: number;
  features: Feature[];
}

export function freshRecord(now: number): UsageRecord {
  return { on: true, installed: false, said: 'on', firstOpenAt: now, reportedAt: 0, opens: [], features: {} };
}

/** Only known names with a time, whatever was stored. */
function readFeatures(value: unknown): UsageRecord['features'] {
  const out: UsageRecord['features'] = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  for (const name of FEATURES) {
    const t = (value as Record<string, unknown>)[name];
    if (typeof t === 'number' && Number.isFinite(t)) out[name] = t;
  }
  return out;
}

export function shellOf(os: string): Shell {
  if (os === 'ios') return 'ios';
  if (os === 'android') return 'android';
  return 'web';
}

/** A stored record, or a fresh one when it is missing or not readable. */
export function parseRecord(raw: string | null, now: number): UsageRecord {
  if (!raw) return freshRecord(now);
  try {
    const v = JSON.parse(raw) as Partial<UsageRecord>;
    if (!v || typeof v !== 'object') return freshRecord(now);
    return {
      on: v.on !== false,
      installed: v.installed === true,
      said: v.said === 'off' ? 'off' : 'on',
      firstOpenAt: typeof v.firstOpenAt === 'number' && v.firstOpenAt > 0 ? v.firstOpenAt : now,
      reportedAt: typeof v.reportedAt === 'number' ? v.reportedAt : 0,
      opens: Array.isArray(v.opens) ? v.opens.filter((t): t is number => typeof t === 'number') : [],
      features: readFeatures(v.features),
    };
  } catch {
    return freshRecord(now);
  }
}

export function tenureOf(firstOpenAt: number, now: number): UsageRow['tenure'] {
  const days = Math.floor((now - firstOpenAt) / DAY_MS);
  if (days < 7) return 'week';
  if (days < 30) return 'month';
  if (days < 90) return 'quarter';
  return 'older';
}

/** The opens of the last seven days, oldest dropped, capped. */
function recent(opens: readonly number[], now: number): number[] {
  return opens.filter((t) => t > now - WEEK_MS && t <= now).slice(-MAX_OPENS);
}

/** The screens used in the last seven days, with the times kept. */
function recentFeatures(features: UsageRecord['features'], now: number): UsageRecord['features'] {
  const out: UsageRecord['features'] = {};
  for (const name of FEATURES) {
    const t = features[name];
    if (t !== undefined && t > now - WEEK_MS && t <= now) out[name] = t;
  }
  return out;
}

/** The weekly row this record describes, or null if there is nothing to say. */
export function rowOf(record: UsageRecord, now: number, shell: Shell): UsageRow | null {
  const opens = recent(record.opens, now);
  if (!opens.length) return null;
  const days = new Set(opens.map((t) => new Date(t).toDateString())).size;
  const used = recentFeatures(record.features, now);
  return {
    app: 'log',
    shell,
    tenure: tenureOf(record.firstOpenAt, now),
    opens: opens.length,
    days: Math.min(7, days),
    features: FEATURES.filter((name) => used[name] !== undefined),
  };
}

/** Writing the same name again within this long changes nothing worth a write. */
const FEATURE_REWRITE_MS = 60 * 60 * 1000;

/**
 * Noting that a screen was used: the record to keep, or null when there is
 * nothing to write (the switch is off, or it was noted just now). Pure, like
 * onOpen.
 */
export function onFeature(record: UsageRecord, name: Feature, now: number): UsageRecord | null {
  if (!record.on || !isFeature(name)) return null;
  const was = record.features[name];
  if (was !== undefined && was <= now && now - was < FEATURE_REWRITE_MS) return null;
  return { ...record, features: { ...recentFeatures(record.features, now), [name]: now } };
}

/**
 * Everything one open decides: the record to keep, the notes to send and,
 * when a week has passed (a day, the first time), the row.
 *
 * Pure, so the tests can walk a week through it without a clock or a network.
 */
export function onOpen(
  record: UsageRecord,
  now: number,
  shell: Shell,
): { record: UsageRecord; notes: UsageEvent[]; row: UsageRow | null } {
  const notes: UsageEvent[] = [];
  let next: UsageRecord = { ...record };
  if (!next.installed) {
    next.installed = true;
    notes.push('install');
  }
  if (!next.on) {
    if (next.said !== 'off') { next.said = 'off'; notes.push('off'); }
    return { record: { ...next, opens: [], features: {} }, notes, row: null };
  }
  if (next.said === 'off') { next.said = 'on'; notes.push('on'); }

  next.opens = [...recent(next.opens, now), now].slice(-MAX_OPENS);
  next.features = recentFeatures(next.features, now);

  const ripe = next.reportedAt
    ? now - next.reportedAt >= WEEK_MS
    : now - next.firstOpenAt >= DAY_MS;
  const row = ripe ? rowOf(next, now, shell) : null;
  if (row) next = { ...next, reportedAt: now };
  return { record: next, notes, row };
}

/** Turning the switch, as a record and the note it owes. */
export function onSwitch(record: UsageRecord, on: boolean): { record: UsageRecord; notes: UsageEvent[] } {
  const next: UsageRecord = { ...record, on };
  const notes: UsageEvent[] = [];
  if (!on) {
    next.opens = [];
    next.features = {};
    if (next.said !== 'off') { next.said = 'off'; notes.push('off'); }
  } else if (next.said === 'off') {
    next.said = 'on';
    notes.push('on');
  }
  return { record: next, notes };
}
