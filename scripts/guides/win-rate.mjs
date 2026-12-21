/**
 * /win-rate: bb/100 and hourly rate, what they are and how little a short
 * sample says about them.
 *
 * The calculator's arithmetic is the definition, and the honest part of the
 * page is the margin beside it: the same 95% interval the running-bad page
 * draws, turned around to ask how well a number of hours pins a win rate.
 */
import { dollars, next, one, source, varianceLink, whole } from './kit.mjs';

/** The standard deviation the other guides use for their example player. */
export const EXAMPLE_SD = 50;

/** Two-sided 95%, as everywhere else on the site. */
const Z95 = 1.96;

/**
 * Win rate from a result. Hours and hands are each optional; a figure that
 * needs one that is missing comes back null.
 */
export function winRate(profit, bigBlind, hours, hands, sd) {
  if (!(bigBlind > 0)) return null;
  let bbs = profit / bigBlind;
  return {
    bbs: bbs,
    perHour: hours > 0 ? bbs / hours : null,
    dollarsPerHour: hours > 0 ? profit / hours : null,
    per100: hands > 0 ? (bbs / hands) * 100 : null,
    handsPerHour: hours > 0 && hands > 0 ? hands / hours : null,
    margin: hours > 0 ? (1.96 * sd) / Math.sqrt(hours) : null,
  };
}

/** The answer, as the page shows it. */
export function winHtml(r) {
  if (r === null) return '<p class="warn">Enter the big blind to work out a win rate.</p>';
  let fix = function (n) { return (Math.round(n * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 }); };
  let cash = function (n) { return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  let cell = function (k, v, s) { return '<div><span class="k">' + k + '</span><span class="v">' + v + '</span>' + (s ? '<span class="s">' + s + '</span>' : '') + '</div>'; };
  let out = cell('Big blinds won', fix(r.bbs));
  out += cell('bb/100', r.per100 === null ? '&middot;' : fix(r.per100), r.per100 === null ? 'needs hands' : '');
  out += cell('bb an hour', r.perHour === null ? '&middot;' : fix(r.perHour), r.perHour === null ? 'needs hours' : '');
  out += cell('Per hour', r.dollarsPerHour === null ? '&middot;' : cash(r.dollarsPerHour), r.handsPerHour === null ? '' : Math.round(r.handsPerHour) + ' hands an hour');
  let note = r.margin === null
    ? ''
    : '<p class="caption">After this many hours the true rate is, with 95% confidence, somewhere within <strong>' +
      fix(r.margin) + ' bb an hour</strong> either side of ' + fix(r.perHour) + ': between ' + fix(r.perHour - r.margin) +
      ' and ' + fix(r.perHour + r.margin) + ', at a standard deviation of the size the box below says.</p>';
  return '<div class="out">' + out + '</div>' + note;
}

const DEFAULT = { profit: 1500, bigBlind: 2, hours: 200, hands: 6000, sd: EXAMPLE_SD };

export const DEFAULT_RESULT = winRate(DEFAULT.profit, DEFAULT.bigBlind, DEFAULT.hours, DEFAULT.hands, DEFAULT.sd);

/** How far either side of a measured rate the true one could be, after h hours. */
export const MARGIN_ROWS = [50, 100, 200, 500, 1000, 2000].map((hours) => ({
  hours,
  margin: (Z95 * EXAMPLE_SD) / Math.sqrt(hours),
}));

/** What a bb/hour rate is in dollars at the common live stakes. */
const RATES = [2.5, 5, 10];
const STAKE_BB = [
  ['1/2', 2],
  ['1/3', 3],
  ['2/5', 5],
];

const SCRIPT = `    <script>
      (function () {
${source(winRate, winHtml)}
        let form = document.getElementById('rate');
        let out = document.getElementById('rate-out');
        let num = function (name) { let v = parseFloat(form.elements[name].value); return isFinite(v) ? v : 0; };
        function update() {
          out.innerHTML = winHtml(winRate(num('profit'), num('bb'), num('hours'), num('hands'), num('sd') || ${EXAMPLE_SD}));
        }
        form.addEventListener('input', update);
        form.addEventListener('submit', function (event) { event.preventDefault(); update(); });
        update();
      })();
    </script>`;

export const winRatePage = {
  slug: '/win-rate',
  title: 'Poker Win Rate: bb/100 and Hourly Rate, Explained',
  description:
    'How to calculate bb/100 and your hourly rate, a free poker win rate calculator, honest ranges for live players, and how many hours it takes before the number means anything.',
  updated: '2026-12-21',
  script: SCRIPT,
  answer: `Your win rate is profit divided by how much you played, in big blinds
          so stakes compare. bb/100 is profit &divide; big blind &divide; hands
          &times; 100; hourly rate is profit &divide; big blind &divide; hours. A
          live table deals about thirty hands an hour, so 10 bb/100 is roughly 3
          bb an hour.`,
  faq: [
    {
      q: 'How do I calculate my hourly rate in live poker?',
      a: `Add up your profit across your sessions, rebuys included, and divide
          it by the hours you played. Divide by the big blind as well to get big
          blinds an hour, which lets sessions at different stakes pool into one
          number.`,
    },
    {
      q: 'What is a good win rate for live poker?',
      a: `Players commonly quote 2 to 5 big blinds an hour for a real winner and
          5 to 10 for a strong winner in a good game. Nobody publishes measured
          live win rates, so those are reported ranges, and most players lose
          after the rake.`,
    },
    {
      q: 'How do I convert bb/100 to big blinds an hour?',
      a: `Multiply bb/100 by the hands dealt in an hour and divide by 100. A live
          table deals about thirty hands an hour, so 10 bb/100 is roughly 3 big
          blinds an hour.`,
    },
  ],
  body: `      <header>
        <p class="eyebrow">Observe</p>
        <h1>bb/100 and hourly rate, explained</h1>
        <p class="lede">
          Your poker win rate is what you win, divided by how much you played,
          in big blinds so stakes compare. Working it out takes one line.
          Knowing whether it is real takes hundreds of hours, and this page
          shows why.
        </p>
      </header>

      <section>
        <h2>How do you calculate bb/100 and hourly rate?</h2>
        <p>
          <code>bb/100 = profit &divide; big blind &divide; hands &times; 100</code>
        </p>
        <p>
          <code>bb an hour = profit &divide; big blind &divide; hours</code>
        </p>
        <p>
          Online players count hands, because the software counts them for
          them. Live players count hours, because nobody counts hands at a
          live table. A live table deals about thirty hands an hour, so
          <code>bb an hour &asymp; bb/100 &times; 0.3</code> and 10 bb/100 is
          roughly 3 bb an hour.
        </p>
      </section>

      <section>
        <h2>Poker win rate calculator</h2>
        <form class="calc" id="rate" novalidate>
          <div class="fields">
            <label class="field"><span>Profit ($)</span><input name="profit" type="number" inputmode="decimal" step="any" value="${DEFAULT.profit}" /></label>
            <label class="field"><span>Big blind ($)</span><input name="bb" type="number" inputmode="decimal" min="0" step="any" value="${DEFAULT.bigBlind}" /></label>
            <label class="field"><span>Hours</span><input name="hours" type="number" inputmode="decimal" min="0" step="any" value="${DEFAULT.hours}" /></label>
            <label class="field"><span>Hands (optional)</span><input name="hands" type="number" inputmode="numeric" min="0" step="1" value="${DEFAULT.hands}" /></label>
            <label class="field"><span>Std dev (bb an hour)</span><input name="sd" type="number" inputmode="decimal" min="1" step="any" value="${DEFAULT.sd}" /></label>
          </div>
        </form>
        <div id="rate-out" aria-live="polite">
${winHtml(DEFAULT_RESULT)}
        </div>
        <p class="caption">
          Use a loss as a negative profit. Leave the standard deviation at
          ${EXAMPLE_SD} if you do not know yours; a session log measures it.
        </p>
      </section>

      <section>
        <h2>What is a good win rate in poker?</h2>
        <p>
          Nobody publishes a survey of live win rates, so every number you will
          read, here included, is what players report rather than what was
          measured. With that said, these are the ranges players commonly quote
          for live no limit cash games:
        </p>
        <ul>
          <li><strong>Losing after the rake:</strong> most players, at most stakes.</li>
          <li><strong>2 to 5 bb an hour:</strong> a real winner.</li>
          <li><strong>5 to 10 bb an hour:</strong> a strong winner in a good game.</li>
          <li><strong>Over 10 bb an hour:</strong> rarely sustained for long, and usually a short sample.</li>
        </ul>
        <p>
          Online, where more hands meet tougher players, small stakes winners
          usually talk about 2 to 5 bb/100 and anything over 10 is unusual.
        </p>
        <div class="scroll">
          <table aria-describedby="dollars-note">
            <thead>
              <tr>
                <th scope="col">Rate</th>
${STAKE_BB.map(([stake]) => `                <th scope="col">At ${stake}</th>`).join('\n')}
              </tr>
            </thead>
            <tbody>
${RATES.map(
  (rate) => `              <tr>
                <td>${one(rate)} bb an hour</td>
${STAKE_BB.map(([, bb]) => `                <td class="num">${dollars(rate * bb)} an hour</td>`).join('\n')}
              </tr>`,
).join('\n')}
            </tbody>
          </table>
        </div>
        <p class="caption" id="dollars-note">The rate times the big blind. Before tips and before the hours you spent driving.</p>
      </section>

      <section>
        <h2>How many hours before a win rate means anything?</h2>
        <p>
          A win rate is a measurement, and it comes with an error bar. With a
          standard deviation of ${EXAMPLE_SD} big blinds an hour, ordinary for
          live no limit, this is how far the true rate could sit from the one
          you measured:
        </p>
        <div class="scroll">
          <table aria-describedby="margin-note">
            <thead>
              <tr><th scope="col">After</th><th scope="col">95% margin</th><th scope="col">A measured 5 bb an hour is really</th></tr>
            </thead>
            <tbody>
${MARGIN_ROWS.map(
  (row) => `              <tr>
                <td>${whole(row.hours)} hours</td>
                <td class="num${row.hours === 200 ? ' lit' : ''}">&plusmn;${one(row.margin)} bb</td>
                <td class="num">${one(5 - row.margin)} to ${one(5 + row.margin)} bb</td>
              </tr>`,
).join('\n')}
            </tbody>
          </table>
        </div>
        <p class="caption" id="margin-note">
          1.96 &times; ${EXAMPLE_SD} &divide; &radic;hours. The margin halves
          only when the hours quadruple.
        </p>
        <p>
          Two hundred hours is a year of weekly sessions, and it cannot tell a
          small winner from a small loser. That is not a reason to stop
          measuring. It is the reason to measure everything, and to read
          <a href="/running-bad">running bad or playing bad</a> before deciding
          anything from a month.
        </p>
${varianceLink('A win rate and a standard deviation together say how wide your swings should be.')}
      </section>

      <section>
        <h2>How does win rate change your bankroll?</h2>
        <p>
          Your win rate is the number the bankroll formula leans on hardest:
          doubling it does what doubling your bankroll does. The
          <a href="/bankroll">bankroll guide</a> has the formula and a
          calculator, and <a href="/buy-in">how much to buy in for</a> turns
          stakes into buy-ins.
        </p>
      </section>

${next({
  verb: 'Observe',
  name: 'Log',
  href: '/app/',
  what:
    'Log works out your hourly rate and your standard deviation from your own sessions, in big blinds, so different stakes pool into one number, and draws the error bar around it. Free, offline and with no account.',
})}
`,
};
