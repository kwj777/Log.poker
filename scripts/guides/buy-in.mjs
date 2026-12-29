/**
 * /buy-in: how much to sit down with, at 1/2, 1/3 and a home game.
 *
 * Room limits are the one thing on this page that is not arithmetic, and they
 * differ from room to room, so the quick answer at the top gives the range that
 * is common and says to check the room's own. It was read off card rooms'
 * published lists on 2026-12-29 (Turning Stone, The Orleans, Inn of the
 * Mountain Gods, and directory entries for a handful more). The second table is
 * big blinds, which are the same everywhere.
 */
import { dollars, next } from './kit.mjs';

/** Stakes as small blind and big blind, in dollars. */
const STAKES = [
  [1, 2],
  [1, 3],
  [2, 5],
  [5, 10],
];

/** 100 big blinds is the buy-in the bankroll guide counts in. */
export const BUY_IN_ROWS = STAKES.map(([sb, bb]) => ({
  stake: `${sb}/${bb}`,
  bb,
  short: 40 * bb,
  full: 100 * bb,
  deep: 150 * bb,
  roll: 30 * 100 * bb,
}));

/**
 * What rooms commonly post, in dollars. `max` is a pair because it is where
 * rooms differ most, and null is a game with no maximum. The sensible buy-in
 * is not typed: it is the hundred big blinds the short answer gives.
 */
const ROOMS = {
  '1/2': { min: 100, max: [200, 300] },
  '1/3': { min: 100, max: [300, 500] },
  '2/5': { min: 200, max: [500, 1000] },
  '5/10': { min: 500, max: [1000, null] },
};

const maximum = ([low, high]) => `${dollars(low)} to ${high === null ? 'no maximum' : dollars(high)}`;

export const buyIn = {
  slug: '/buy-in',
  title: 'How Much to Buy In at 1/2 and 1/3 Poker: Min and Max',
  description:
    'At 1/2, buy in for $200: many rooms take $100 to $300. At 1/3, buy in for $300, with $100 to $500 common. A quick table for 1/2 to 5/10, plus rebuys and bankroll.',
  updated: '2026-12-29',
  answer: `In a no limit cash game, buy in for a hundred big blinds, or the table
          maximum if that is less: $200 at 1/2, $300 at 1/3 and $500 at 2/5. Do
          it only if that is no more than one twentieth of your bankroll. A short
          stack is a different game, not a safer one.`,
  body: `      <header>
        <p class="eyebrow">Observe</p>
        <h1>How much to buy in at 1/2 and 1/3 poker</h1>
        <p class="lede">
          The usual minimum and maximum, a sensible buy-in for each stake, and
          the difference between a rebuy and a top-up.
        </p>
      </header>

      <section>
        <h2>What is the usual buy-in at 1/2, 1/3 and 2/5?</h2>
        <div class="scroll">
          <table class="fit" aria-describedby="quick-note">
            <thead>
              <tr>
                <th scope="col">Stakes</th>
                <th scope="col">Typical minimum</th>
                <th scope="col">Typical maximum</th>
                <th scope="col">Sensible buy-in</th>
              </tr>
            </thead>
            <tbody>
${BUY_IN_ROWS.map(
  (row) => `              <tr>
                <td>${row.stake}</td>
                <td class="text">${dollars(ROOMS[row.stake].min)}</td>
                <td class="text">${maximum(ROOMS[row.stake].max)}</td>
                <td class="text lit">${dollars(row.full)}</td>
              </tr>`,
).join('\n')}
            </tbody>
          </table>
        </div>
        <p class="caption" id="quick-note">
          No limit cash games. The minimum and maximum are what many US card
          rooms post, and each room sets its own, so check before you sit. The
          sensible buy-in is a hundred big blinds.
        </p>
      </section>

      <section>
        <h2>How much is a buy-in in big blinds?</h2>
        <p>
          A stake is named by its blinds, so 1/3 means a $1 small blind and a
          $3 big blind. Counting a buy-in in big blinds is what makes stakes
          comparable: a hundred big blinds plays the same at 1/2 as it does at
          5/10.
        </p>
        <div class="scroll">
          <table aria-describedby="buyin-note">
            <thead>
              <tr>
                <th scope="col">Stake</th>
                <th scope="col">40 bb (short)</th>
                <th scope="col">100 bb (full)</th>
                <th scope="col">150 bb (deep)</th>
                <th scope="col">30 buy-ins of 100 bb</th>
              </tr>
            </thead>
            <tbody>
${BUY_IN_ROWS.map(
  (row) => `              <tr>
                <td>${row.stake}</td>
                <td class="num">${dollars(row.short)}</td>
                <td class="num${row.stake === '1/3' ? ' lit' : ''}">${dollars(row.full)}</td>
                <td class="num">${dollars(row.deep)}</td>
                <td class="num">${dollars(row.roll)}</td>
              </tr>`,
).join('\n')}
            </tbody>
          </table>
        </div>
        <p class="caption" id="buyin-note">
          Every figure is the big blind times the count in the column heading.
          The last column is a bankroll, not a buy-in: see below.
        </p>
      </section>

      <section>
        <h2>What are the minimum and maximum buy-ins?</h2>
        <p>
          Every card room sets its own, and they are posted at the podium or on
          the room's own page. As a pattern, many 1/2 no limit games run from
          about 50 to 150 big blinds, which is $100 to $300, and 1/3 games
          commonly allow $100 to $300 or $500. Some rooms cap 1/3 lower, some
          let it play uncapped. Ask the floor before you sit, not after.
        </p>
        <ul>
          <li>
            <strong>Buy in for the maximum, if you can afford to lose it.</strong>
            A full stack lets you play every hand the way it should be played.
            A short stack is not a safer way to play the same game; it is a
            different game, built around shoving or folding.
          </li>
          <li>
            <strong>Do not buy in for more than the bankroll says.</strong> If
            the maximum is more than one twentieth of your poker money, the
            game is too big, whatever the stakes on the sign say.
          </li>
        </ul>
      </section>

      <section>
        <h2>How do rebuys, add-ons and top-ups work?</h2>
        <ul>
          <li>
            <strong>A rebuy</strong> is buying in again after you lose your
            stack. In a cash game you can usually rebuy any time, up to the
            maximum. In a tournament, rebuys are allowed only during the first
            levels, if at all.
          </li>
          <li>
            <strong>A top-up</strong> is adding chips between hands while you
            still have some, back up to the maximum. Most rooms allow it at any
            time; you cannot do it during a hand.
          </li>
          <li>
            <strong>An add-on</strong> is a tournament's one-time extra stack,
            usually at the first break, sold to everybody still in.
          </li>
          <li>
            <strong>You cannot take chips off the table.</strong> Removing part
            of a stack and staying seated is called going south, and it is
            against the rules nearly everywhere.
          </li>
        </ul>
        <p>
          For your own record, every rebuy and top-up is part of what the
          session cost. A night that started with $300 and took two more is a
          $900 night, whatever it felt like when you cashed out.
        </p>
      </section>

      <section>
        <h2>What about a home game buy-in?</h2>
        <p>
          A home game has no podium, so agree three things before the first
          hand: the buy-in, whether there is a maximum, and the last time
          anyone can rebuy. A $20 buy-in at 10¢ and 25¢ blinds is 80 big
          blinds, the same shape as a card room game for a fraction of the
          money. <a href="/chip-values">The chip calculator</a> turns any
          buy-in into the stack each player gets, and
          <a href="/home-game">hosting a poker night</a> covers the rest of the
          evening.
        </p>
      </section>

      <section>
        <h2>What does a buy-in mean for your bankroll?</h2>
        <p>
          A buy-in is the unit a bankroll is counted in. The common rule is
          twenty to thirty buy-ins for the stake you play, which is where the
          last column of the table comes from: ${dollars(BUY_IN_ROWS[1].roll)}
          for 1/3 at thirty buy-ins of ${dollars(BUY_IN_ROWS[1].full)}.
        </p>
        <p>
          That rule depends on how much you beat the game for, far more than on
          the number thirty.
          <a href="/bankroll">How big a bankroll</a> has the formula, the
          table, and a calculator for your own numbers.
        </p>
      </section>

${next({
  verb: 'Observe',
  name: 'Log',
  href: '/app/',
  what:
    'Log adds every rebuy and top-up to the session as it happens, so the result you see at the end is the real one. A session takes under ten seconds. Free, offline and with no account.',
})}
`,
};
