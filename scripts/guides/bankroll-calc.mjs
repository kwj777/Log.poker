/**
 * The bankroll guide's calculator: risk of ruin for your own numbers, and the
 * bankroll a target risk takes.
 *
 * The formula is the one the guide derives, exp(-2wB/s^2), and its inverse
 * B = -s^2 ln(r) / 2w. Like the chip calculator, these run at build time for
 * the worked answer and again in the browser, so they stand alone.
 */
import { source } from './kit.mjs';

export function bankrollRisk(bankroll, bigBlind, winRate, sd) {
  if (!(bigBlind > 0) || !(sd > 0) || !(bankroll >= 0)) return null;
  let bbs = bankroll / bigBlind;
  let need = function (risk) { return winRate > 0 ? (-sd * sd * Math.log(risk)) / (2 * winRate) : null; };
  return {
    bbs: bbs,
    buyIns: bbs / 100,
    ruin: winRate > 0 ? Math.exp((-2 * winRate * bbs) / (sd * sd)) : 1,
    need5: need(0.05),
    need1: need(0.01),
    bigBlind: bigBlind,
  };
}

export function bankrollHtml(r) {
  if (r === null) return '<p class="warn">Enter a big blind and a standard deviation above zero.</p>';
  let pct = function (p) {
    if (p >= 0.9995) return '100%';
    if (p < 0.00001) return 'under 0.001%';
    let places = Math.min(6, Math.max(1, Math.ceil(-Math.log10(p * 100)) + 2));
    return (p * 100).toFixed(places).replace(/\.?0+$/, '') + '%';
  };
  let fix = function (n) { return (Math.round(n * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 }); };
  let cash = function (bbs) { return '$' + Math.round(bbs * r.bigBlind).toLocaleString('en-US'); };
  let cell = function (k, v, s) { return '<div><span class="k">' + k + '</span><span class="v">' + v + '</span>' + (s ? '<span class="s">' + s + '</span>' : '') + '</div>'; };
  let out = cell('Buy-ins of 100 bb', fix(r.buyIns));
  out += cell('Risk of ruin', pct(r.ruin), r.need5 === null ? 'a win rate at or below zero always goes broke' : '');
  out += cell('For 5% risk', r.need5 === null ? '&middot;' : fix(r.need5 / 100) + ' buy-ins', r.need5 === null ? '' : cash(r.need5));
  out += cell('For 1% risk', r.need1 === null ? '&middot;' : fix(r.need1 / 100) + ' buy-ins', r.need1 === null ? '' : cash(r.need1));
  return '<div class="out">' + out + '</div>';
}

export const DEFAULT_BANKROLL = { bankroll: 4000, bigBlind: 2, winRate: 5, sd: 50 };

export const DEFAULT_RISK = bankrollRisk(
  DEFAULT_BANKROLL.bankroll,
  DEFAULT_BANKROLL.bigBlind,
  DEFAULT_BANKROLL.winRate,
  DEFAULT_BANKROLL.sd,
);

/** The calculator's form, its worked answer, and the script that keeps it live. */
export const bankrollCalculator = () => `      <section>
        <h2>Poker bankroll calculator</h2>
        <p>
          Your own numbers in the same formula. The win rate and the standard
          deviation are per hour, in big blinds; if you do not know yours,
          ${DEFAULT_BANKROLL.winRate} and ${DEFAULT_BANKROLL.sd} are the example above.
        </p>
        <form class="calc" id="roll" novalidate>
          <div class="fields">
            <label class="field"><span>Bankroll ($)</span><input name="bankroll" type="number" inputmode="decimal" min="0" step="any" value="${DEFAULT_BANKROLL.bankroll}" /></label>
            <label class="field"><span>Big blind ($)</span><input name="bb" type="number" inputmode="decimal" min="0" step="any" value="${DEFAULT_BANKROLL.bigBlind}" /></label>
            <label class="field"><span>Win rate (bb an hour)</span><input name="rate" type="number" inputmode="decimal" step="any" value="${DEFAULT_BANKROLL.winRate}" /></label>
            <label class="field"><span>Std dev (bb an hour)</span><input name="sd" type="number" inputmode="decimal" min="1" step="any" value="${DEFAULT_BANKROLL.sd}" /></label>
          </div>
        </form>
        <div id="roll-out" aria-live="polite">
${bankrollHtml(DEFAULT_RISK)}
        </div>
        <p class="caption">
          The same floor as the table: it assumes you never move down and the
          win rate is your true one. Measure the win rate before trusting the
          answer; <a href="/win-rate">bb/100 and hourly rate</a> shows how.
        </p>
      </section>`;

export const BANKROLL_SCRIPT = `    <script>
      (function () {
${source(bankrollRisk, bankrollHtml)}
        let form = document.getElementById('roll');
        let out = document.getElementById('roll-out');
        let num = function (name) { let v = parseFloat(form.elements[name].value); return isFinite(v) ? v : 0; };
        function update() { out.innerHTML = bankrollHtml(bankrollRisk(num('bankroll'), num('bb'), num('rate'), num('sd'))); }
        form.addEventListener('input', update);
        form.addEventListener('submit', function (event) { event.preventDefault(); update(); });
        update();
      })();
    </script>`;
