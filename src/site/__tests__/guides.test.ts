import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { SESSION_HEADERS } from '../../domain/export/sessionExport';
import { parseSessionCsv } from '../../domain/import/sessionImport';

/**
 * The SEO update of 2026-12-06: six new guides, three calculators, the
 * spreadsheet downloads, and the refreshed titles, checked as published.
 *
 * `content.test.ts` holds every guide to the shared rules (one h1, a canonical,
 * a share card, no price). This file checks what is particular to the new
 * pages: that each calculator's worked answer is right, that the script the
 * browser runs is the arithmetic the build ran, that the spreadsheet is a file
 * Log's own importer reads, and that the cross-links Kevin asked for are there.
 */

const ROOT = join(__dirname, '..', '..', '..');
const read = (...parts: string[]): string => readFileSync(join(ROOT, ...parts), 'utf8');
const page = (slug: string): string => read('public', `${slug}.html`);

const text = (html: string): string =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&middot;/g, '.')
    .replace(/&plusmn;/g, '±')
    .replace(/\s+/g, ' ')
    .trim();

/** The page between its header and its footer, without the footer's links. */
const body = (html: string): string => html.slice(html.indexOf('<header>'), html.indexOf('<footer>'));

/** Every row of the first table inside `html`, as arrays of cell text. */
function rows(html: string): string[][] {
  const tbody = /<tbody>([\s\S]*?)<\/tbody>/.exec(html);
  if (tbody === null) throw new Error('no table body');
  return [...(tbody[1] as string).matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((row) =>
    [...(row[1] as string).matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((cell) => text(cell[1] as string)),
  );
}

/** "$1,498" or "-$3.50" as a number. */
const amount = (cell: string): number => Number(cell.replace(/[$,]/g, ''));

/**
 * The function definitions a page's inline script carries, defined for real.
 *
 * They sit between the script's opening and the line that reaches for the
 * form, because `source()` in scripts/guides/kit.mjs puts them there.
 */
function pageFunctions<T>(html: string, names: string[]): T {
  const script = /<script>\s*\(function \(\) \{([\s\S]*?)(?:var|let|const) form =/.exec(html);
  if (script === null) throw new Error('no calculator script on this page');
  return new Function(`${script[1]}\nreturn { ${names.join(', ')} };`)() as T;
}

const NEW = ['/win-rate', '/buy-in', '/chip-values', '/home-game', '/spreadsheet', '/gambling-log'];

describe('the front door', () => {
  const home = read('public', 'home.html');

  it('has the title and description Kevin chose', () => {
    expect(home).toContain('<title>Log: Free Poker Session Tracker and Bankroll Log</title>');
    expect(home).toContain(
      'content="Log a live or home-game session in 10 seconds. Bankroll, hourly rate, variance and a hand journal, offline with no account."',
    );
  });

  it('keeps Be the LOG. as the h1, with one plain line under it', () => {
    const hero = home.slice(home.indexOf('<h1>'), home.indexOf('class="verbs"'));
    expect(hero).toContain('Be the <span class="caps">LOG</span>.');
    expect(text(hero)).toMatch(/poker session tracker and bankroll/i);
  });

  it('links every new guide', () => {
    for (const slug of NEW) expect(home).toContain(`href="${slug}"`);
  });
});

describe('every page says something different in search results', () => {
  const all = [
    read('public', 'home.html'),
    ...['running-bad', 'bankroll', 'pot-odds', 'tilt', 'privacy', 'about', 'poker-tracker-vs-spreadsheet', ...NEW.map((s) => s.slice(1))].map((name) =>
      read('public', `${name}.html`),
    ),
  ];
  const titles = all.map((html) => /<title>([^<]+)<\/title>/.exec(html)?.[1]);
  const descriptions = all.map((html) => /<meta\s+name="description"\s+content="([^"]+)"/.exec(html)?.[1]);

  it('has a unique title and a unique description', () => {
    expect(titles.every(Boolean)).toBe(true);
    expect(descriptions.every(Boolean)).toBe(true);
    expect(new Set(titles).size).toBe(all.length);
    expect(new Set(descriptions).size).toBe(all.length);
  });
});

describe('the refreshed guides', () => {
  it('/running-bad works "poker downswing" into the title and the first lines', () => {
    const html = page('running-bad');
    expect(/<title>([^<]+)<\/title>/.exec(html)?.[1]).toMatch(/poker downswing/i);
    expect(text(html.slice(html.indexOf('<header>'), html.indexOf('</header>')))).toMatch(/poker downswing/i);
  });

  it('/bankroll is titled for poker bankroll management', () => {
    expect(/<title>([^<]+)<\/title>/.exec(page('bankroll'))?.[1]).toContain('Poker Bankroll Management');
  });

  it.each(['running-bad', 'bankroll', 'win-rate'])('/%s links to the variance calculator on untilt.poker', (name) => {
    const html = body(page(name));
    expect(html).toContain('href="https://untilt.poker/variance-calculator/"');
    expect(text(html)).toContain('Check your variance');
  });

  it('/pot-odds sends practice and odds questions to TiltProof rather than competing', () => {
    const html = body(page('pot-odds'));
    expect(html).toContain('href="https://tiltproof.poker/drills/pot-odds"');
    expect(html).toContain('href="https://tiltproof.poker/odds-calculator"');
  });

  it('/buy-in links to /bankroll, and /bankroll back to /buy-in', () => {
    expect(body(page('buy-in'))).toContain('href="/bankroll"');
    expect(body(page('bankroll'))).toContain('href="/buy-in"');
  });
});

describe('the new guides', () => {
  it.each(NEW)('%s links to the app and to another new guide in its own text', (slug) => {
    const html = body(page(slug.slice(1)));
    expect(html).toContain('href="/app/"');
    expect(NEW.filter((other) => other !== slug).some((other) => html.includes(`href="${other}"`))).toBe(true);
  });

  it('/home-game links to /chip-values and /buy-in', () => {
    const html = body(page('home-game'));
    expect(html).toContain('href="/chip-values"');
    expect(html).toContain('href="/buy-in"');
  });

  it.each(NEW)('%s loads nothing from anywhere else', (slug) => {
    const html = page(slug.slice(1));
    expect(html).not.toMatch(/<script[^>]+\ssrc=/i);
    expect(html).not.toMatch(/<link[^>]+stylesheet/i);
  });
});

describe('/chip-values', () => {
  const html = page('chip-values');
  type Plan = {
    kind: string;
    sb: number;
    bb: number;
    total: number;
    rows: { color: string; count: number; value: number; each: number }[];
    levels: { sb: number; bb: number }[];
  } | null;
  type Colors = { color: string; count: number }[];
  const fns = pageFunctions<{
    planCash: (colors: Colors, players: number, spare: number, buyIn: number) => Plan;
    planTournament: (colors: Colors, players: number, stack: number) => Plan;
    planHtml: (plan: Plan, players: number, minutes: number) => string;
  }>(html, ['planCash', 'planTournament', 'planHtml']);

  const SET: Colors = [
    { color: 'White', count: 100 },
    { color: 'Red', count: 100 },
    { color: 'Blue', count: 50 },
    { color: 'Green', count: 50 },
    { color: 'Black', count: 0 },
    { color: 'Purple', count: 0 },
  ];

  it('prints a worked answer that makes the $20 buy-in exactly, from chips the box has', () => {
    const card = html.slice(html.indexOf('id="card"'));
    const table = rows(card);
    expect(table.map((row) => row[0])).toEqual(['White', 'Red', 'Blue', 'Green']);
    let total = 0;
    for (const [, worth, each, value, left] of table) {
      expect(amount(value as string)).toBeCloseTo(amount(worth as string) * Number(each), 6);
      expect(Number(left)).toBeGreaterThanOrEqual(0);
      total += amount(value as string);
    }
    expect(total).toBeCloseTo(20, 6);
    expect(text(card)).toContain('$0.10/$0.25 blinds');
  });

  it('runs in the browser the same arithmetic the build printed', () => {
    const prerendered = html.slice(html.indexOf('<div class="card" id="card" aria-live="polite">') + 47);
    const rendered = fns.planHtml(fns.planCash(SET, 8, 2, 2000), 8, 20);
    expect(prerendered.trimStart().startsWith(rendered)).toBe(true);
  });

  it.each([1000, 2000, 5000, 10000, 20000, 50000])('makes a $%s-cent buy-in exactly, never using more chips than there are', (cents) => {
    const plan = fns.planCash(SET, 8, 2, cents);
    expect(plan).not.toBeNull();
    const rows = plan?.rows ?? [];
    expect(rows.reduce((sum, r) => sum + r.each * r.value, 0)).toBe(cents);
    for (const r of rows) expect(r.each * 10).toBeLessThanOrEqual(r.count);
    // The small blind is the smallest chip, so the blinds can always be posted.
    expect(plan?.sb).toBeGreaterThanOrEqual(rows[0]?.value ?? Infinity);
    expect((plan?.sb ?? 0) % (rows[0]?.value ?? 1)).toBe(0);
  });

  it.each([1500, 3000, 5000, 10000, 20000])('builds a %s chip tournament stack with blinds the chips can post', (stack) => {
    const plan = fns.planTournament(SET, 8, stack);
    expect(plan).not.toBeNull();
    const rows = plan?.rows ?? [];
    expect(rows.reduce((sum, r) => sum + r.each * r.value, 0)).toBe(stack);
    const smallest = rows[0]?.value ?? 1;
    for (const level of plan?.levels ?? []) {
      expect(level.sb % smallest).toBe(0);
      expect(level.bb).toBe(level.sb * 2);
    }
    const levels = plan?.levels ?? [];
    for (let i = 1; i < levels.length; i += 1) expect(levels[i]?.sb).toBeGreaterThan(levels[i - 1]?.sb ?? 0);
  });

  it('says so, rather than printing a wrong stack, when the chips cannot make it', () => {
    expect(fns.planCash([{ color: 'White', count: 3 }], 8, 0, 2000)).toBeNull();
    expect(fns.planHtml(null, 8, 20)).toMatch(/cannot make that stack exactly/);
  });

  it('escapes a color name somebody typed', () => {
    const plan = fns.planCash([{ color: '<b>Red</b>', count: 400 }, { color: 'Blue', count: 400 }], 8, 0, 2000);
    expect(fns.planHtml(plan, 8, 20)).toContain('&lt;b&gt;Red&lt;/b&gt;');
  });

  it('prints only the card', () => {
    expect(html).toMatch(/@media print \{[\s\S]*#card, #card \* \{ visibility: visible;/);
    expect(html).toContain('window.print()');
  });
});

describe('/win-rate', () => {
  const html = page('win-rate');

  it('works the default example out correctly', () => {
    // $1,500 at a $2 big blind over 200 hours and 6,000 hands.
    const out = text(html.slice(html.indexOf('id="rate-out"'), html.indexOf('</section>', html.indexOf('id="rate-out"'))));
    expect(out).toContain('Big blinds won 750');
    expect(out).toContain('bb/100 12.5');
    expect(out).toContain('bb an hour 3.8');
    expect(out).toContain('Per hour $7.50');
    expect(out).toContain(`within ${(Math.round(((1.96 * 50) / Math.sqrt(200)) * 10) / 10).toFixed(1)} bb an hour`);
  });

  it('prints the margin table from 1.96 s / sqrt(h)', () => {
    const marginTable = html.slice(html.indexOf('<h2>How many hours'));
    for (const [after, margin, range] of rows(marginTable)) {
      const hours = Number((after as string).replace(/[^\d]/g, ''));
      const expected = (1.96 * 50) / Math.sqrt(hours);
      expect(Number((margin as string).replace(/[^\d.]/g, ''))).toBeCloseTo(expected, 1);
      const [low, high] = (range as string).replace(' bb', '').split(' to ').map(Number);
      expect(low).toBeCloseTo(5 - expected, 1);
      expect(high).toBeCloseTo(5 + expected, 1);
    }
  });

  it('converts bb an hour to dollars at each stake', () => {
    const table = html.slice(html.indexOf('<h2>What is a good win rate'));
    for (const row of rows(table)) {
      const rate = Number((row[0] as string).split(' ')[0]);
      expect(row.slice(1).map((cell) => amount(cell.replace(' an hour', '')))).toEqual(
        [2, 3, 5].map((bb) => rate * bb),
      );
    }
  });

  it('shares its arithmetic with the browser', () => {
    const { winRate } = pageFunctions<{ winRate: (...args: number[]) => { per100: number; perHour: number } }>(html, ['winRate']);
    expect(winRate(1500, 2, 200, 6000, 50).per100).toBeCloseTo(12.5, 10);
    expect(winRate(-300, 3, 30, 0, 50).perHour).toBeCloseTo(-10 / 3, 10);
  });
});

describe('/bankroll calculator', () => {
  const html = page('bankroll');

  it('works the default out from exp(-2wB/s^2) and its inverse', () => {
    // $4,000 at a $2 big blind is 2,000 bb, at 5 bb an hour and a 50 bb deviation.
    const out = text(html.slice(html.indexOf('id="roll-out"'), html.indexOf('</section>', html.indexOf('id="roll-out"'))));
    const ruin = Math.exp((-2 * 5 * 2000) / 2500);
    expect(out).toContain('Buy-ins of 100 bb 20');
    expect(out).toContain(`Risk of ruin ${(ruin * 100).toFixed(4).replace(/\.?0+$/, '')}%`);
    const need5 = (-2500 * Math.log(0.05)) / 10;
    const need1 = (-2500 * Math.log(0.01)) / 10;
    expect(out).toContain(`For 5% risk ${(Math.round(need5 / 10) / 10).toFixed(1)} buy-ins $${Math.round(need5 * 2).toLocaleString('en-US')}`);
    expect(out).toContain(`For 1% risk ${(Math.round(need1 / 10) / 10).toFixed(1)} buy-ins $${Math.round(need1 * 2).toLocaleString('en-US')}`);
  });

  it('keeps the risk of ruin table first, where content.test.ts reads it', () => {
    expect(html.indexOf('<table')).toBeLessThan(html.indexOf('id="roll"'));
  });

  it('calls a win rate at or below zero certain ruin', () => {
    const { bankrollRisk } = pageFunctions<{ bankrollRisk: (...args: number[]) => { ruin: number; need5: number | null } }>(html, ['bankrollRisk']);
    expect(bankrollRisk(4000, 2, 0, 50).ruin).toBe(1);
    expect(bankrollRisk(4000, 2, -1, 50).need5).toBeNull();
  });
});

describe('/buy-in', () => {
  it('answers the 1/2 search in its title and in a table straight after the short answer', () => {
    const html = page('buy-in');
    expect(/<title>([^<]+)<\/title>/.exec(html)?.[1]).toBe('How Much to Buy In at 1/2 and 1/3 Poker: Min and Max');
    expect(html.indexOf('class="answer"')).toBeLessThan(html.indexOf('<table'));
    const table = rows(html);
    expect(table.map((row) => row[0])).toEqual(['1/2', '1/3', '2/5', '5/10']);
    for (const [stake, min, max, sensible] of table) {
      const buyIn = amount(sensible as string);
      expect(buyIn).toBe(100 * Number((stake as string).split('/')[1]));
      // A sensible buy-in is one the room would take.
      const [low, high] = (max as string).split(' to ');
      expect(buyIn).toBeGreaterThanOrEqual(amount(min as string));
      expect(buyIn).toBeLessThanOrEqual(high === 'no maximum' ? Infinity : amount(high as string));
      expect(amount(low as string)).toBeGreaterThan(amount(min as string));
    }
  });

  it('prints each stake in big blinds, from the big blind', () => {
    const html = page('buy-in');
    const table = rows(html.slice(html.indexOf('<h2>How much is a buy-in in big blinds?')));
    expect(table.map((row) => row[0])).toEqual(['1/2', '1/3', '2/5', '5/10']);
    for (const [stake, short, full, deep, roll] of table) {
      const bb = Number((stake as string).split('/')[1]);
      expect([short, full, deep, roll].map((cell) => amount(cell as string))).toEqual([40 * bb, 100 * bb, 150 * bb, 3000 * bb]);
    }
  });
});

describe('/home-game', () => {
  it('prints a blind structure the chips can post, at the stack depth it claims', () => {
    const table = rows(page('home-game').slice(page('home-game').indexOf('blind structure</h2>')));
    expect(table.length).toBe(12);
    let previous = 0;
    for (const [, blinds, , depth] of table) {
      const [sb, bb] = (blinds as string).split('/').map((n) => Number(n.replace(/,/g, '')));
      expect((sb as number) % 25).toBe(0);
      expect(bb).toBe((sb as number) * 2);
      expect(sb).toBeGreaterThan(previous);
      previous = sb as number;
      expect(Number((depth as string).replace(/,/g, ''))).toBe(Math.round(10000 / (bb as number)));
    }
  });
});

describe('/spreadsheet', () => {
  const template = read('public', 'files', 'log-poker-sessions-template.csv');
  const example = read('public', 'files', 'log-poker-sessions-example.csv');
  const html = page('spreadsheet');

  it("uses Log's own export headings, word for word", () => {
    expect(template).toBe(`${SESSION_HEADERS.join(',')}\r\n`);
    expect(example.split('\r\n')[0]).toBe(SESSION_HEADERS.join(','));
  });

  it('links both downloads from the page', () => {
    expect(html).toContain('href="/files/log-poker-sessions-template.csv" download');
    expect(html).toContain('href="/files/log-poker-sessions-example.csv" download');
  });

  it("imports through Log's real importer with nothing to fix", () => {
    const result = parseSessionCsv(example, { now: Date.parse('2026-12-06T12:00:00Z') });
    expect(result.error ?? null).toBeNull();
    expect(result.warnings.filter((w) => w.line !== null)).toEqual([]);
    expect(result.sessions).toHaveLength(3);
    expect(result.columns?.unmapped).toEqual([]);
    const [night, home, tournament] = result.sessions.map((s) => s.draft);
    expect(night?.cashOut).toBe(45500);
    expect(home?.stakes?.bigBlind).toBe(25);
    expect(tournament?.format).toBe('tournament');
    expect(tournament?.fee).toBe(2000);
    expect(tournament?.finishPosition).toBe(6);
  });

  it('still imports the same sessions with the Result and Hours columns the page suggests', () => {
    const lines = example.trim().split('\r\n');
    const results = ['155', '-27.5', '230'];
    const hours = ['4.25', '4.5', '5.25'];
    const widened = [
      `${lines[0]},Result,Hours,Bankroll`,
      ...lines.slice(1).map((line, i) => `${line},${results[i]},${hours[i]},0`),
    ].join('\r\n');
    const before = parseSessionCsv(example, { now: Date.parse('2026-12-06T12:00:00Z') });
    const after = parseSessionCsv(widened, { now: Date.parse('2026-12-06T12:00:00Z') });
    expect(after.error ?? null).toBeNull();
    expect(after.sessions.map((s) => s.draft)).toEqual(before.sessions.map((s) => s.draft));
  });

  it('spells out the formulas in the right columns', () => {
    // Buy-in is G, Fee is H, Cash-out is I; Started is A and Ended is B.
    expect(html).toContain('<code>=I2-G2-H2</code>');
    expect(html).toContain('<code>=(B2-A2)*24</code>');
  });
});

describe('/gambling-log', () => {
  const html = page('gambling-log');

  it('cites the IRS rather than giving advice', () => {
    expect(html).toContain('href="https://www.irs.gov/publications/p529"');
    expect(html).toContain('href="https://www.irs.gov/taxtopics/tc419"');
    expect(text(html)).toMatch(/not tax advice/i);
  });

  it('lists what Publication 529 asks a diary to show', () => {
    const asks = rows(html).map((row) => row[0]);
    expect(asks.join(' ')).toMatch(/date and type/);
    expect(asks.join(' ')).toMatch(/address or location/);
    expect(asks.join(' ')).toMatch(/other people present/);
    expect(asks.join(' ')).toMatch(/won or lost/);
  });
});
