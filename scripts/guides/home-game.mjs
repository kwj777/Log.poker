/**
 * /home-game: how to host a poker night, from the chips to settling up.
 *
 * The blind structure is the same function the chip calculator runs, so the
 * schedule printed here and the one a host prints from /chip-values cannot
 * disagree.
 */
import { blindLevels, colorUpAt, tournamentLadders } from './chips.mjs';
import { next, whole } from './kit.mjs';

const STACK = 10000;
const MINUTES = 20;
const LADDER = tournamentLadders()[2];
export const HOME_LEVELS = blindLevels(STACK, LADDER[0]).slice(0, 12);
const COLOR_UP = colorUpAt(HOME_LEVELS, LADDER);

const clock = (minutes) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

/** One common way to split a home tournament's prize pool, by field size. */
const PAYOUTS = [
  ['2 to 5 players', [65, 35]],
  ['6 to 10 players', [50, 30, 20]],
  ['11 to 20 players', [45, 27, 18, 10]],
];

export const homeGame = {
  slug: '/home-game',
  title: 'How to Host a Poker Night: Home Game Rules, Chips and Blinds',
  description:
    'Everything a poker home game needs: chips and buy-ins, a home tournament blind structure, house rules to agree before the first hand, and how to settle up at the end.',
  updated: '2026-12-21',
  answer: `Settle the money before anyone sits down: the buy-in, any maximum and
          the last rebuy. You need a table for six to ten, two decks, 300 to 500
          chips, a dealer button and one banker who lists every buy-in. Agree
          the house rules out loud before the first deal, then settle up from
          the list.`,
  body: `      <header>
        <p class="eyebrow">Home games</p>
        <h1>How to host a poker night</h1>
        <p class="lede">
          A good poker home game is mostly decided before anybody sits down:
          what it costs, what the chips are worth, the rules everyone agreed
          to, and who holds the money. Here is all of it, in the order you
          need it.
        </p>
      </header>

      <section>
        <h2>What do you need to host a poker night?</h2>
        <ul>
          <li><strong>A table and chairs</strong> for six to ten. A felt topper on a dining table is plenty.</li>
          <li><strong>Two decks of cards</strong> in different colors, so one is shuffled while the other is dealt.</li>
          <li><strong>A chip set.</strong> 300 chips covers six to eight players; 500 covers ten.</li>
          <li><strong>A dealer button</strong>, or anything that can sit in front of a player and move left.</li>
          <li><strong>A banker</strong>: one person who takes the money and hands out the chips, all night.</li>
        </ul>
      </section>

      <section>
        <h2>Cash game or tournament?</h2>
        <p>
          <strong>A cash game</strong> lets people arrive late, leave early and
          rebuy. Chips are money: a red chip is worth what you said it was all
          night. Blinds never change.
        </p>
        <p>
          <strong>A tournament</strong> starts everyone together with the same
          stack, raises the blinds on a clock, and ends when one player has
          every chip. It has a fixed cost and a fixed finish time,
          which suits a group that would rather know both in advance.
        </p>
        <p>
          Either way, settle the money first.
          <a href="/buy-in">How much to buy in for</a> covers the amount, and
          <a href="/chip-values">the chip calculator</a> turns it into a stack
          for each player, with a card to print.
        </p>
      </section>

      <section>
        <h2>A home game tournament blind structure</h2>
        <p>
          For ${whole(STACK)} chips each and ${MINUTES} minute levels, with the
          smallest chip worth ${LADDER[0]}. Eight to ten players usually finish
          in three and a half to four hours.
        </p>
        <div class="scroll">
          <table aria-describedby="levels-note">
            <thead>
              <tr><th scope="col">Level</th><th scope="col">Blinds</th><th scope="col">Starts at</th><th scope="col">Stack in big blinds</th></tr>
            </thead>
            <tbody>
${HOME_LEVELS.map(
  (level, index) => `              <tr>
                <td>Level ${index + 1}</td>
                <td class="num">${whole(level.sb)}/${whole(level.bb)}</td>
                <td class="num">${clock(index * MINUTES)}</td>
                <td class="num">${whole(STACK / level.bb)}</td>
              </tr>`,
).join('\n')}
            </tbody>
          </table>
        </div>
        <p class="caption" id="levels-note">
          The last column is a starting stack at each level, which is how deep
          the game still is for somebody who has not won a pot. Take a break
          after level ${COLOR_UP} and color up the ${LADDER[0]} chips: from
          level ${COLOR_UP + 1} on, no blind needs them.
        </p>
        <p>
          To color up, trade each player's small chips for larger ones at the
          same value. Any leftover small chips that do not make a whole large
          chip are usually raced off: one card per leftover chip, high card
          wins the odd chip.
        </p>
      </section>

      <section>
        <h2>How do you pay the winners?</h2>
        <p>
          One common split of the prize pool. Whatever you choose, announce it
          before the first hand.
        </p>
        <div class="scroll">
          <table>
            <thead>
              <tr><th scope="col">Field</th><th scope="col">1st</th><th scope="col">2nd</th><th scope="col">3rd</th><th scope="col">4th</th></tr>
            </thead>
            <tbody>
${PAYOUTS.map(
  ([field, split]) => `              <tr>
                <td>${field}</td>
${[0, 1, 2, 3].map((place) => `                <td class="num">${split[place] === undefined ? '&middot;' : `${split[place]}%`}</td>`).join('\n')}
              </tr>`,
).join('\n')}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>What home poker game rules should you agree first?</h2>
        <p>
          Most arguments at a home game are about a rule nobody stated. Say
          these out loud before the first deal:
        </p>
        <ul>
          <li><strong>The game and the limit.</strong> No limit hold'em is the default; say so if it is pot limit Omaha or dealer's choice.</li>
          <li><strong>Buy-in, maximum, and the last rebuy.</strong> "Rebuys until 10 o'clock" ends a lot of late night trouble.</li>
          <li><strong>Cards speak.</strong> The best hand wins when the cards are on the table, whatever anybody called it.</li>
          <li><strong>Verbal is binding.</strong> Say "raise" and you are raising. A single chip pushed forward without a word is a call.</li>
          <li><strong>No string bets.</strong> Put a raise out in one motion, or say the amount first.</li>
          <li><strong>Show one, show all.</strong> A hand shown to one player can be seen by everyone at the table.</li>
          <li><strong>One player to a hand.</strong> No advice to somebody in a pot, and no talking about folded cards until it is over.</li>
          <li><strong>Who deals.</strong> The button deals, or the player to its right; the deal moves left every hand.</li>
        </ul>
      </section>

      <section>
        <h2>How do you settle up at the end?</h2>
        <ul>
          <li>
            <strong>Write down every buy-in as it happens.</strong> The banker
            keeps one list: name, amount, time. Rebuys go on it too.
          </li>
          <li>
            <strong>Count each stack at the end</strong> by color, times the
            value of each color. That is what each player is paid.
          </li>
          <li>
            <strong>Check that money in equals money out.</strong> Add every
            buy-in, add every payout. If they differ, recount before anybody is
            paid, because the difference is a miscount, not a mystery.
          </li>
          <li>
            <strong>Pay in cash or settle in one round of transfers</strong>,
            with the banker paying the winners. Nobody should leave owing
            somebody other than the banker.
          </li>
        </ul>
      </section>

${next({
  verb: 'Observe',
  name: 'Log',
  href: '/app/',
  what:
    'Every player can keep their own record of the night in Log: the home game as a venue, each rebuy as it happens, and the result in under ten seconds. Free, offline and with no account.',
})}
`,
};
