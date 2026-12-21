/**
 * /poker-tracker-vs-spreadsheet: the comparison page.
 *
 * The question people put to a search engine or an assistant is "what is the
 * best poker tracker", and the honest comparison for a live or home game
 * player is not one app against another but an app against the spreadsheet
 * they would otherwise keep. Every claim in the table is about Log or about
 * the spreadsheet on `/spreadsheet`, both of which this repository can check.
 * No other app is named: a line about somebody else's product is a line this
 * page cannot keep true when they ship an update.
 */
import { next } from './kit.mjs';

/** What each one does, row by row. The middle column is the spreadsheet. */
const ROWS = [
  ['Cost', 'Free, in a spreadsheet app you already have', 'Free, all of it'],
  [
    'Account',
    'None for a file on your device; an online sheet needs that service\'s account',
    'None. Signing in is optional, and only carries your log to your other devices',
  ],
  ['Offline', 'A file on your device works offline', 'Everything works offline, on the web, iPhone and Android'],
  [
    'Logging a session',
    'Typing a row: the times, stakes, venue, buy-in and cash-out',
    'Under ten seconds, pre-filled from your last session',
  ],
  ['Rebuys mid-session', 'Added to the buy-in by hand', 'Added as they happen'],
  ['Profit and hourly rate', 'Formulas you add yourself', 'Worked out for you, in dollars and in big blinds'],
  ['Bankroll graph', 'A chart you build from a running total', 'Built in'],
  [
    'Is this downswing normal?',
    'Needs your standard deviation and a confidence band, which most sheets never get to',
    'The variance view places your recent stretch inside the band your own numbers predict',
  ],
  ['Hands', 'A notes column', 'Cards in two taps each, position, a note, and tags like bad beat and misplayed?'],
  [
    'Tournaments',
    'Extra columns for the fee, the field and your finish',
    'Entry and fee kept apart, re-entries, and an ROI with a confidence interval',
  ],
  ['Your own columns', 'Anything you like', "Log's own fields, plus notes"],
];

export const trackerVsSpreadsheet = {
  slug: '/poker-tracker-vs-spreadsheet',
  title: 'Poker Tracker App vs Spreadsheet: Which Should You Use?',
  description:
    'A poker session tracker app or a spreadsheet? What each one does for a live or home game player, side by side, what to look for in a tracker, and when a free spreadsheet is enough.',
  updated: '2026-12-21',
  answer: `For totals and an hourly rate, a spreadsheet is enough. A tracker app
          is better once you want to log at the table in seconds, keep hands, or
          know whether a downswing is ordinary for your numbers. Log does all
          three, free, offline and with no account, and imports and exports the
          same spreadsheet.`,
  faq: [
    {
      q: 'What is the best free poker session tracker for live players?',
      a: `Look for one that works offline, needs no account, logs a session in
          seconds, counts rebuys as they happen, works in big blinds so stakes
          pool together, and exports your record to a spreadsheet so it stays
          yours. Log does all of that and is free in its entirety.`,
    },
    {
      q: 'Which poker tracking apps work offline without an account?',
      a: `Log works fully offline with no account, on the web, iPhone and
          Android, because everything you enter is stored on your device.
          Signing in is optional and only carries your own log to your other
          devices.`,
    },
    {
      q: 'Is a spreadsheet good enough to track poker results?',
      a: `For profit, hours, an hourly rate and a running bankroll, yes. It falls
          short on the harder question, whether your results are inside ordinary
          variance, unless you also work out your standard deviation and a
          confidence band.`,
    },
  ],
  body: `      <header>
        <p class="eyebrow">Observe</p>
        <h1>A poker tracker app or a spreadsheet?</h1>
        <p class="lede">
          Both keep the same record. The difference is how long a session takes
          to write down, what gets worked out for you, and whether you can do
          it on your phone between hands.
        </p>
      </header>

      <section>
        <h2>What does each one do?</h2>
        <div class="scroll">
          <table class="fit" aria-describedby="compare-note">
            <thead>
              <tr>
                <th scope="col"></th>
                <th scope="col">A spreadsheet</th>
                <th scope="col">Log</th>
              </tr>
            </thead>
            <tbody>
${ROWS.map(
  ([what, sheet, log]) => `              <tr>
                <td>${what}</td>
                <td class="text">${sheet}</td>
                <td class="text">${log}</td>
              </tr>`,
).join('\n')}
            </tbody>
          </table>
        </div>
        <p class="caption" id="compare-note">
          The spreadsheet is the free one on
          <a href="/spreadsheet">the spreadsheet page</a>, with its formulas
          added.
        </p>
      </section>

      <section>
        <h2>When is a spreadsheet the better choice?</h2>
        <ul>
          <li>You want columns of your own, or formulas Log does not have.</li>
          <li>You already keep the rest of your money in one, and want poker beside it.</li>
          <li>You write your sessions up at a desk afterward rather than at the table.</li>
        </ul>
        <p>
          <a href="/spreadsheet">The free poker spreadsheet</a> has the columns,
          the formulas for profit, hours and a running bankroll, and a version
          with three example sessions in it.
        </p>
      </section>

      <section>
        <h2>When is a tracker app the better choice?</h2>
        <ul>
          <li>You want to log the session at the table, on your phone, before you forget the rebuy.</li>
          <li>You want to know whether a bad month is ordinary, which needs your standard deviation, not just your total. <a href="/running-bad">Running bad or playing bad</a> shows why.</li>
          <li>You want the hands that went wrong written down while you still remember them.</li>
          <li>You play at more than one stake, and want results in big blinds so they pool.</li>
        </ul>
      </section>

      <section>
        <h2>What should you look for in a poker session tracker?</h2>
        <ul>
          <li><strong>It works offline.</strong> Plenty of card rooms have no signal, and a tracker that needs one fails at the table.</li>
          <li><strong>It needs no account.</strong> Your results are your own, and a tracker should not need to know who you are to keep them.</li>
          <li><strong>It exports to a spreadsheet.</strong> The record should outlive the app. If you cannot take it with you, it is not yours.</li>
          <li><strong>It counts in big blinds.</strong> So a night at 1/2 and a night at 2/5 add up to one honest win rate.</li>
          <li><strong>It tells you about variance, not only totals.</strong> A total says what happened; a band says whether it means anything.</li>
        </ul>
      </section>

      <section>
        <h2>Can you use both?</h2>
        <p>
          Yes. Log's export writes the same columns as the spreadsheet, word for
          word, and its import reads them back with nothing to map: open
          Settings, choose Import sessions or hands, and pick the file. Start in
          one and move to the other whenever you like.
        </p>
      </section>

${next({
  verb: 'Observe',
  name: 'Log',
  href: '/app/',
  what:
    'A session in under ten seconds, your bankroll graph, hourly rate and variance worked out for you, a hand journal, and an export back to a spreadsheet whenever you want it. Free, offline and with no account.',
})}
`,
};
