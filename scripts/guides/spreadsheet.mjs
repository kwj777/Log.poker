/**
 * /spreadsheet: a free poker results spreadsheet, in Log's own columns.
 *
 * The file's headers are Log's export headers, so a spreadsheet kept by hand
 * for a year imports into the app without mapping a single column. That is
 * the honest reason to offer it here: it is a way in, not a way to keep
 * people out. `src/site/__tests__/guides.test.ts` holds the headers to
 * `SESSION_HEADERS` and runs the example file through the real importer.
 */
import { next } from './kit.mjs';

/** The same list as `SESSION_HEADERS` in src/domain/export/sessionExport.ts. */
export const SHEET_HEADERS = [
  'Started',
  'Ended',
  'Format',
  'Game',
  'Stakes',
  'Venue',
  'Buy-in',
  'Fee',
  'Cash-out',
  'Entrants',
  'Finish position',
  'Currency',
  'Notes',
];

/** Three sessions, in the shapes the export itself writes. */
export const SHEET_EXAMPLE = [
  ['2026-11-07 19:30', '2026-11-07 23:45', 'cash', 'NLHE', '1/2', 'Riverside Card Room', '300.00', '', '455.00', '', '', 'USD', ''],
  ['2026-11-14 19:00', '2026-11-14 23:30', 'cash', 'NLHE', '0.1/0.25', 'Tuesday Home Game', '40.00', '', '12.50', '', '', 'USD', 'One rebuy'],
  ['2026-11-21 12:00', '2026-11-21 17:15', 'tournament', 'NLHE', '', 'Downtown Poker Club', '100.00', '20.00', '350.00', '64', '6', 'USD', ''],
];

/** Where the two files are served from, and what they are called when saved. */
export const SHEET_FILES = {
  template: '/files/log-poker-sessions-template.csv',
  example: '/files/log-poker-sessions-example.csv',
};

/** A CSV cell, quoted only when it has to be. */
const cell = (value) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

/** CRLF, which is what RFC 4180 and every spreadsheet expects. */
export const csv = (rows) => `${rows.map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;

/** Spreadsheet columns by position: A for the first, M for the thirteenth. */
const col = (header) => String.fromCharCode(65 + SHEET_HEADERS.indexOf(header));

const DESCRIBE = {
  Started: 'When you sat down. 2026-11-07 19:30 is the safest way to write it.',
  Ended: 'When you got up.',
  Format: '<code>cash</code> or <code>tournament</code>.',
  Game: '<code>NLHE</code>, <code>PLO</code>, or anything else, which Log files as Other.',
  Stakes: 'The blinds, like <code>1/2</code>. Empty for a tournament.',
  Venue: 'The card room, the site, or the home game.',
  'Buy-in': 'Everything you put in, rebuys and top-ups included.',
  Fee: 'A tournament entry fee. Empty for a cash game.',
  'Cash-out': 'What you left with. Zero if you busted.',
  Entrants: 'Tournament field size.',
  'Finish position': 'Where you finished, 1 for first.',
  Currency: '<code>USD</code>, or another three letter code.',
  Notes: 'Anything: who was there, how you played, what you ate.',
};

export const spreadsheet = {
  slug: '/spreadsheet',
  title: 'Free Poker Spreadsheet: Track Your Results and Bankroll',
  description:
    'A free poker results spreadsheet to download, with the columns a session log needs and the formulas for profit, hourly rate and a running bankroll. Opens in Excel or Google Sheets.',
  updated: '2026-12-21',
  answer: `Keep one row a session: when you started and stopped, the game, the
          stakes, the venue, everything you bought in for including rebuys, and
          what you cashed out. The result is the cash-out minus the buy-in and
          any fee, and a running total of results is your bankroll. The free
          download below uses the same headings Log imports and exports.`,
  faq: [
    {
      q: 'How do I track my live poker winnings?',
      a: `Write down every session the day you play it: when you started and
          stopped, the game and stakes, the venue, everything you bought in for
          including rebuys, and what you cashed out. Keep the losing nights too.
          A spreadsheet with the columns above does it, and so does Log, in under
          ten seconds a session.`,
    },
    {
      q: 'Can I move my poker spreadsheet into Log?',
      a: `Yes. Save it as a CSV with the headings above, open Log's Settings,
          choose Import sessions or hands, and pick the file. Extra columns such
          as Result and Hours are fine, and Log's export writes the same file
          back out.`,
    },
    {
      q: 'Does it work in Google Sheets?',
      a: `Yes. The download is a CSV, which opens in Excel, Numbers and Google
          Sheets. In Google Sheets, choose File, then Import, then Upload, and
          save it as a sheet so the formulas are kept.`,
    },
  ],
  body: `      <header>
        <p class="eyebrow">Observe</p>
        <h1>A free poker results spreadsheet</h1>
        <p class="lede">
          A poker tracking spreadsheet is the simplest record there is: one row
          a session, a few formulas, and a running bankroll at the bottom. Here
          is one to download, with the columns worth having and the formulas
          to put beside them.
        </p>
      </header>

      <section>
        <h2>Where do you get the spreadsheet?</h2>
        <ul>
          <li>
            <a href="${SHEET_FILES.template}" download>The empty spreadsheet</a>
            (CSV): the column headings and nothing else.
          </li>
          <li>
            <a href="${SHEET_FILES.example}" download>The same with three example sessions</a>
            (CSV): a cash night, a home game and a tournament, to see the
            shape of each.
          </li>
        </ul>
        <p>
          A CSV opens in anything. In Excel or Numbers, double click it. In
          Google Sheets, choose File, then Import, then Upload, and pick the
          file. Then save it in your spreadsheet's own format so the formulas
          below are kept.
        </p>
      </section>

      <section>
        <h2>What columns should a poker spreadsheet have?</h2>
        <div class="scroll">
          <table>
            <thead>
              <tr><th scope="col">Column</th><th scope="col">Heading</th><th scope="col">What goes in it</th></tr>
            </thead>
            <tbody>
${SHEET_HEADERS.map(
  (header) => `              <tr>
                <td>${col(header)}</td>
                <td>${header}</td>
                <td class="text">${DESCRIBE[header]}</td>
              </tr>`,
).join('\n')}
            </tbody>
          </table>
        </div>
        <p class="caption">
          The headings are the ones Log writes when it exports, word for word.
        </p>
      </section>

      <section>
        <h2>Which formulas work out profit, hours and bankroll?</h2>
        <p>
          Add three columns to the right of Notes and fill these down from row
          2. They work the same in Excel and Google Sheets.
        </p>
        <ul>
          <li><strong>N, Result:</strong> <code>=${col('Cash-out')}2-${col('Buy-in')}2-${col('Fee')}2</code></li>
          <li><strong>O, Hours:</strong> <code>=(${col('Ended')}2-${col('Started')}2)*24</code></li>
          <li><strong>P, Bankroll:</strong> <code>=SUM(N$2:N2)</code>, plus whatever you started with</li>
        </ul>
        <p>
          Your hourly rate is then <code>=SUM(N:N)/SUM(O:O)</code>, and a chart
          of column P is your bankroll graph. To turn that into big blinds and
          bb/100, see <a href="/win-rate">bb/100 and hourly rate, explained</a>.
        </p>
      </section>

      <section>
        <h2>What will a spreadsheet not tell you?</h2>
        <p>
          A total and an hourly rate are the easy part. The harder question is
          whether the number is real: how wide your swings are, whether a bad
          month is ordinary, and how many hours it takes before a win rate
          means anything. That needs the standard deviation of your sessions,
          which is a formula most poker bankroll spreadsheets never get to.
          <a href="/running-bad">Running bad or playing bad</a> shows what it
          takes.
        </p>
      </section>

      <section>
        <h2>Can you move into an app later?</h2>
        <p>
          Because the headings match, the file imports into Log as it is, with
          nothing to map: open Log's Settings, choose Import sessions or hands,
          and pick the file. Extra columns like Result and Hours are fine; Log
          works those out itself. Log's export writes the same file back out,
          so the spreadsheet stays yours whichever you use.
        </p>
      </section>

${next({
  verb: 'Observe',
  name: 'Log',
  href: '/app/',
  what:
    'The same record, without the formulas: a session in under ten seconds, your bankroll graph, hourly rate and variance worked out for you, and an export back to this spreadsheet whenever you want it. Free, offline and with no account.',
})}
`,
};
