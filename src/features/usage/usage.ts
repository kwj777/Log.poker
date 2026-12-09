/**
 * The side of the usage counts that touches the device and the network. The
 * rules are in counts.ts, which is plain TypeScript so the node suite can test
 * them; this file only loads, saves and sends.
 */
import { Platform } from 'react-native';

import {
  type Feature,
  type Shell,
  type UsageEvent,
  type UsageRecord,
  type UsageRow,
  USAGE_ENDPOINT,
  onFeature,
  onOpen,
  onSwitch,
  parseRecord,
  shellOf as shellFor,
} from './counts';
import { usageStore } from './usageStore';

export { AWAY_MS, featureOfPath } from './counts';

const shellOf = (): Shell => shellFor(Platform.OS);


type Send = (body: object) => void;

function post(body: object): void {
  if (typeof fetch !== 'function') return;
  // No credentials, no retry: a lost row is a lost row.
  fetch(USAGE_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    credentials: 'omit',
  }).catch(() => undefined);
}

async function load(now: number): Promise<{ record: UsageRecord; readable: boolean }> {
  const held = await usageStore.read();
  return { record: parseRecord(held.value, now), readable: held.ok };
}

/** True only when the write stuck: a device that cannot remember must not send. */
function save(record: UsageRecord): Promise<boolean> {
  return usageStore.write(JSON.stringify(record));
}

function sendAll(shell: Shell, notes: UsageEvent[], row: UsageRow | null, send: Send): void {
  for (const event of notes) send({ app: 'log', shell, event });
  if (row) send(row);
}

/**
 * One read-change-write of the record at a time. An open and a screen noted in
 * the same moment would otherwise both read the old record, and whichever
 * wrote second would undo the other.
 */
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(work: () => Promise<T>): Promise<T> {
  const run = queue.then(work, work);
  queue = run.catch(() => undefined);
  return run;
}

/** Record an open, and send whatever it owes. */
export function usageOpened(now: number = Date.now(), shell: Shell = shellOf(), send: Send = post): Promise<void> {
  return serial(async () => {
    const { record, readable } = await load(now);
    if (!readable) return;
    const out = onOpen(record, now, shell);
    if (!(await save(out.record))) return;
    sendAll(shell, out.notes, out.row, send);
  });
}

/** Note that a screen was used. Nothing is sent: the name waits for the weekly row. */
export function usageFeature(name: Feature, now: number = Date.now()): Promise<void> {
  return serial(async () => {
    const { record, readable } = await load(now);
    if (!readable) return;
    const next = onFeature(record, name, now);
    if (next) await save(next);
  });
}

export async function usageIsOn(): Promise<boolean> {
  return (await load(Date.now())).record.on;
}

export function setUsageOn(on: boolean, shell: Shell = shellOf(), send: Send = post): Promise<void> {
  return serial(async () => {
    const { record, readable } = await load(Date.now());
    if (!readable) return;
    const out = onSwitch(record, on);
    if (!(await save(out.record))) return;
    sendAll(shell, out.notes, null, send);
  });
}
