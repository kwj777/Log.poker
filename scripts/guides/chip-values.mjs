/**
 * /chip-values: what each chip is worth, and what every player starts with.
 *
 * "Poker chip values" is the biggest search this site can honestly answer,
 * and most people asking it are hosting a game tonight with a box of chips
 * that came with no instructions. So the page leads with the calculator and
 * prints a card for the table, then explains the conventions behind it.
 */
import { CHIP_FUNCTIONS, planCash, planHtml } from './chips.mjs';
import { next, source } from './kit.mjs';

/** The defaults: a 300 chip set, eight players, two spare buy-ins, $20 each. */
const DEFAULT = {
  players: 8,
  spare: 2,
  buyIn: 20,
  colors: [
    ['White', 100],
    ['Red', 100],
    ['Blue', 50],
    ['Green', 50],
    ['Black', 0],
    ['Purple', 0],
  ],
};

export const DEFAULT_PLAN = planCash(
  DEFAULT.colors.map(([color, count]) => ({ color, count })),
  DEFAULT.players,
  DEFAULT.spare,
  DEFAULT.buyIn * 100,
);

const colorRow = ([color, count], index) => `            <div class="chip-row">
              <label class="field"><span>Color ${index + 1}</span><input name="color" value="${color}" autocomplete="off" /></label>
              <label class="field"><span>How many</span><input name="count" type="number" inputmode="numeric" min="0" step="1" value="${count}" /></label>
            </div>`;

const SCRIPT = `    <script>
      (function () {
${source(...CHIP_FUNCTIONS)}
        let form = document.getElementById('chips');
        let card = document.getElementById('card');
        let num = function (name) { let v = parseFloat(form.elements[name].value); return isFinite(v) ? v : 0; };
        function update() {
          let mode = form.elements.mode.value;
          Array.prototype.forEach.call(form.querySelectorAll('[data-mode]'), function (el) {
            el.hidden = el.getAttribute('data-mode') !== mode;
          });
          let names = form.querySelectorAll('input[name=color]');
          let counts = form.querySelectorAll('input[name=count]');
          let colors = [];
          for (let i = 0; i < names.length; i += 1) {
            colors.push({ color: names[i].value.trim() || 'Color ' + (i + 1), count: Math.max(0, Math.floor(parseFloat(counts[i].value) || 0)) });
          }
          let players = Math.max(0, Math.floor(num('players')));
          let plan = mode === 'cash'
            ? planCash(colors, players, Math.max(0, Math.floor(num('spare'))), Math.round(num('buyin') * 100))
            : planTournament(colors, players, Math.floor(num('stack')));
          card.innerHTML = planHtml(plan, players, Math.max(1, Math.floor(num('minutes'))));
        }
        form.addEventListener('input', update);
        form.addEventListener('change', update);
        form.addEventListener('submit', function (event) { event.preventDefault(); update(); });
        document.getElementById('print').addEventListener('click', function () { window.print(); });
        update();
      })();
    </script>`;

export const chipValues = {
  slug: '/chip-values',
  title: 'Poker Chip Values and Distribution Calculator for Home Games',
  description:
    'What each poker chip color is worth and how many of each to give every player, for a home cash game or a tournament. Free calculator with a card to print.',
  updated: '2026-12-21',
  answer: `In an American casino set, white is $1, red $5, green $25 and black
          $100. A home game rarely plays for those values, so make the smallest
          chip the small blind, give each player eight to twelve of them, and
          aim for about a hundred big blinds a stack.`,
  script: SCRIPT,
  body: `      <header>
        <p class="eyebrow">Home games</p>
        <h1>Poker chip values for a home game</h1>
        <p class="lede">
          Tell it how many players, the buy-in and the chips in your box. It
          says what each color is worth, the stack every player starts with,
          and prints a card for the table. Nothing to sign up for, and it runs
          on this page.
        </p>
      </header>

      <section>
        <h2>Poker chip value calculator</h2>
        <form class="calc" id="chips" novalidate>
          <fieldset class="modes">
            <legend>Game</legend>
            <label><input type="radio" name="mode" value="cash" checked /> Cash game</label>
            <label><input type="radio" name="mode" value="tournament" /> Tournament</label>
          </fieldset>
          <div class="fields">
            <label class="field"><span>Players</span><input name="players" type="number" inputmode="numeric" min="2" step="1" value="${DEFAULT.players}" /></label>
            <label class="field" data-mode="cash"><span>Buy-in ($)</span><input name="buyin" type="number" inputmode="decimal" min="1" step="any" value="${DEFAULT.buyIn}" /></label>
            <label class="field" data-mode="cash"><span>Spare buy-ins</span><input name="spare" type="number" inputmode="numeric" min="0" step="1" value="${DEFAULT.spare}" /></label>
            <label class="field" data-mode="tournament" hidden><span>Starting stack</span>
              <select name="stack">
                <option value="1500">1,500</option>
                <option value="3000">3,000</option>
                <option value="5000">5,000</option>
                <option value="10000" selected>10,000</option>
                <option value="20000">20,000</option>
              </select>
            </label>
            <label class="field" data-mode="tournament" hidden><span>Minutes a level</span><input name="minutes" type="number" inputmode="numeric" min="5" step="5" value="20" /></label>
          </div>
          <p class="hint">Your chips, smallest value first. Leave a count at 0 for a color you do not have.</p>
          <div class="chips">
${DEFAULT.colors.map(colorRow).join('\n')}
          </div>
        </form>
        <div class="card" id="card" aria-live="polite">
${planHtml(DEFAULT_PLAN, DEFAULT.players, 20)}
        </div>
        <p><button type="button" class="button" id="print">Print this card</button></p>
        <p class="caption">
          Spare buy-ins are chips the box keeps back so a rebuy never means
          breaking up somebody's stack. The values come from the blinds: the
          smallest chip posts the small blind, and the buy-in lands as close to
          a hundred big blinds as these chips allow.
        </p>
      </section>

      <section>
        <h2>What are the standard poker chip colors worth?</h2>
        <p>
          There is no law of chip colors, but American casinos have settled on
          a common set and most home sets copy it. If your players have been
          to a card room, these are the values they will assume.
        </p>
        <div class="scroll">
          <table>
            <thead>
              <tr><th scope="col">Color</th><th scope="col">Casino value</th><th scope="col">In a home game</th></tr>
            </thead>
            <tbody>
              <tr><td>White</td><td class="num">$1</td><td class="num">The smallest chip</td></tr>
              <tr><td>Red</td><td class="num">$5</td><td class="num">Next up</td></tr>
              <tr><td>Green</td><td class="num">$25</td><td class="num">Middle</td></tr>
              <tr><td>Black</td><td class="num">$100</td><td class="num">Large</td></tr>
              <tr><td>Purple</td><td class="num">$500</td><td class="num">Rare at home</td></tr>
              <tr><td>Yellow or orange</td><td class="num">$1,000</td><td class="num">Rare at home</td></tr>
            </tbody>
          </table>
        </div>
        <p class="caption">
          Blue has no fixed value. Some rooms use it for $1 or $10, and home
          sets often slot it between red and green. Say what blue is worth out
          loud before the first hand.
        </p>
        <p>
          A home game rarely plays for casino values, so the order matters more
          than the numbers. White is always the smallest, then red, then green
          or blue, then black. Keep that order and nobody misreads a bet.
        </p>
      </section>

      <section>
        <h2>How do you split the chips?</h2>
        <ul>
          <li>
            <strong>Small chips post the blinds.</strong> Make the smallest
            chip the small blind, and give everyone eight to twelve of them.
            Fewer and the table runs out of change; more and the stacks are a
            mess.
          </li>
          <li>
            <strong>Aim for about a hundred big blinds.</strong> A $20 buy-in
            at 10¢ and 25¢ blinds is 80 big blinds, which plays like a real
            game. At $1 and $2 blinds it is ten, which is a lottery.
          </li>
          <li>
            <strong>Keep chips back for rebuys.</strong> A box that gives every
            chip away on the first deal has nothing to sell the player who
            busts. The calculator holds back spare buy-ins for exactly that.
          </li>
          <li>
            <strong>Tournaments count chips, not money.</strong> Everyone gets
            the same stack whatever the buy-in, and the blinds go up on a
            clock. The tournament setting gives you a stack and a schedule.
          </li>
        </ul>
        <p>
          How much to charge is its own question:
          <a href="/buy-in">how much to buy in for</a> covers home games and
          1/2 and 1/3 in a card room. Running the whole night, from the chips
          to settling up, is in <a href="/home-game">how to host a poker
          night</a>.
        </p>
      </section>

      <section>
        <h2>How many poker chips do you need?</h2>
        <p>
          Roughly twenty to thirty chips a player, plus a third again for
          rebuys. A 300 chip set covers six to eight players comfortably and
          ten at a pinch; a 500 chip set covers ten with room to spare. If the
          calculator cannot make the stack exactly, the fix is usually more of
          the small colors.
        </p>
      </section>

${next({
  verb: 'Observe',
  name: 'Log',
  href: '/app/',
  what:
    'When the night is over, Log keeps the result: a session in under ten seconds, your home game as its own venue, rebuys added as they happen. Free, offline and with no account.',
})}
`,
};
