/**
 * Chip values, starting stacks and a blind structure, for a home game.
 *
 * Every function here runs twice: once at build time, to put a worked answer
 * on the page for anyone (or anything) that never runs the script, and once in
 * the browser, as the inputs change. `source()` in kit.mjs hands the browser
 * these exact functions, so they must stand alone: no imports, nothing from
 * the module scope, and plain `function` declarations so `toString()` gives
 * back something the browser can define.
 *
 * Money is in cents throughout and tournament chips are whole chips, so every
 * sum is an integer sum and a stack either makes the buy-in exactly or it
 * does not.
 */

/**
 * The denomination ladders a cash game can use, in cents, smallest first.
 *
 * Each pairs a blind level with the chips that play it. The values are the
 * ones home game sets are printed with or easily marked as, and each chip is
 * worth enough more than the one below that a stack is not all small change.
 */
export function cashLadders() {
  return [
    { sb: 5, bb: 10, values: [5, 25, 100, 500, 2500, 10000] },
    { sb: 10, bb: 25, values: [10, 25, 100, 500, 2500, 10000] },
    { sb: 25, bb: 50, values: [25, 100, 500, 2500, 10000, 50000] },
    { sb: 50, bb: 100, values: [50, 100, 500, 2500, 10000, 50000] },
    { sb: 100, bb: 200, values: [100, 500, 2500, 10000, 50000, 100000] },
    { sb: 200, bb: 500, values: [100, 500, 2500, 10000, 50000, 100000] },
    { sb: 500, bb: 1000, values: [500, 2500, 10000, 50000, 100000, 500000] },
  ];
}

/** Tournament ladders, in chips, smallest first. */
export function tournamentLadders() {
  return [
    [1, 5, 25, 100, 500, 1000],
    [5, 25, 100, 500, 1000, 5000],
    [25, 100, 500, 1000, 5000, 25000],
    [100, 500, 1000, 5000, 25000, 100000],
  ];
}

/**
 * One player's stack: how many of each color make `target` exactly.
 *
 * `avail` is how many of each color one stack may use. The search fills the
 * small colors first, because a stack with no change in it cannot post a
 * blind, and never takes more than twenty of a color, because nobody wants to
 * stack sixty chips worth a dime. It returns null when no mix of the chips
 * makes the target exactly.
 */
export function makeStack(values, avail, target) {
  let k = values.length;
  let cap = [];
  for (let i = 0; i < k; i += 1) cap.push(Math.max(0, Math.min(avail[i], 20)));
  let room = [];
  room[k] = 0;
  for (let j = k - 1; j >= 0; j -= 1) room[j] = room[j + 1] + cap[j] * values[j];
  let counts = [];
  for (let z = 0; z < k; z += 1) counts.push(0);
  let steps = 0;
  function go(at, left) {
    if (left === 0) {
      for (let rest = at; rest < k; rest += 1) counts[rest] = 0;
      return true;
    }
    if (at === k || left > room[at] || (steps += 1) > 200000) return false;
    let most = Math.min(cap[at], Math.floor(left / values[at]));
    for (let c = most; c >= 0; c -= 1) {
      counts[at] = c;
      if (go(at + 1, left - c * values[at])) return true;
    }
    return false;
  }
  return go(0, target) ? counts : null;
}

/**
 * Chips per stack, after keeping some back.
 *
 * `stacks` is the players plus the rebuys the bank should be able to pay
 * without breaking a stack apart.
 */
export function perStack(counts, stacks) {
  return counts.map(function (n) {
    return Math.floor(Math.max(0, n) / Math.max(1, stacks));
  });
}

/**
 * A cash game: chip values, blinds and the stack, for a buy-in in cents.
 *
 * The ladder chosen is the one whose big blind leaves the buy-in nearest a
 * hundred big blinds deep, which is the depth most live games are built
 * around, among the ladders these chips can actually make the buy-in with.
 */
export function planCash(colors, players, spare, buyIn) {
  let used = colors.filter(function (c) { return c.count > 0; });
  if (used.length === 0 || players < 2 || buyIn <= 0) return null;
  let avail = perStack(used.map(function (c) { return c.count; }), players + spare);
  let best = null;
  cashLadders().forEach(function (ladder) {
    let values = ladder.values.slice(0, used.length);
    if (values.length < used.length) return;
    let stack = makeStack(values, avail, buyIn);
    if (stack === null) return;
    let depth = buyIn / ladder.bb;
    let score = Math.abs(Math.log(depth / 100));
    if (best === null || score < best.score) {
      best = { score: score, sb: ladder.sb, bb: ladder.bb, values: values, stack: stack, depth: depth };
    }
  });
  if (best === null) return null;
  return {
    kind: 'cash',
    sb: best.sb,
    bb: best.bb,
    depth: best.depth,
    rows: used.map(function (c, i) {
      return { color: c.color, count: c.count, value: best.values[i], each: best.stack[i] };
    }),
    total: buyIn,
  };
}

/**
 * The blind levels for a starting stack, scaled from one for ten thousand.
 *
 * The base starts a hundred big blinds deep and roughly doubles every two or
 * three levels, which brings a table of eight to ten to a finish in about four
 * hours at twenty minutes a level. Each small blind is rounded to the smallest
 * chip, so every level can be posted with the chips on the table.
 */
export function blindLevels(stack, smallest) {
  let base = [100, 200, 300, 400, 600, 800, 1000, 1200, 1600, 2000, 3000, 4000, 5000, 6000, 8000, 10000];
  let levels = [];
  base.forEach(function (bb) {
    let half = (bb * stack) / 10000 / 2;
    let sb = Math.max(smallest, Math.round(half / smallest) * smallest);
    let last = levels[levels.length - 1];
    if (!last || sb > last.sb) levels.push({ sb: sb, bb: sb * 2 });
  });
  return levels;
}

/**
 * When the smallest chip stops being needed: the first level from which
 * every blind is a whole number of the next chip up. Null if it never is.
 */
export function colorUpAt(levels, values) {
  if (values.length < 2) return null;
  let next = values[1];
  for (let i = 0; i < levels.length; i += 1) {
    let rest = levels.slice(i);
    if (rest.every(function (l) { return l.sb % next === 0; })) return i;
  }
  return null;
}

/** A tournament: chip values, the stack, and the levels to play it at. */
export function planTournament(colors, players, stack) {
  let used = colors.filter(function (c) { return c.count > 0; });
  if (used.length === 0 || players < 2 || stack <= 0) return null;
  let avail = perStack(used.map(function (c) { return c.count; }), players);
  let ladders = tournamentLadders();
  let order = [];
  for (let i = ladders.length - 1; i >= 0; i -= 1) {
    if (stack / ladders[i][0] >= 200) order.push(ladders[i]);
  }
  for (let j = 0; j < ladders.length; j += 1) {
    if (order.indexOf(ladders[j]) === -1) order.push(ladders[j]);
  }
  for (let o = 0; o < order.length; o += 1) {
    let values = order[o].slice(0, used.length);
    if (values.length < used.length) continue;
    let counts = makeStack(values, avail, stack);
    if (counts === null) continue;
    let levels = blindLevels(stack, values[0]);
    return {
      kind: 'tournament',
      rows: used.map(function (c, n) {
        return { color: c.color, count: c.count, value: values[n], each: counts[n] };
      }),
      total: stack,
      levels: levels,
      colorUp: colorUpAt(levels, values),
    };
  }
  return null;
}

/** Cents as dollars: `$0.25`, `$5`, `$1,000`. */
export function money(cents) {
  let whole = cents % 100 === 0;
  return '$' + (cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  });
}

/** Text a player typed, made safe to put in a page. */
export function esc(text) {
  return String(text).replace(/[&<>"]/g, function (ch) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch];
  });
}

/**
 * The printable card: what each color is worth, what each player starts with,
 * and for a tournament the levels. The same markup at build time and in the
 * browser, so the page a crawler reads is the page a host prints.
 */
export function planHtml(plan, players, minutes) {
  if (plan === null) {
    return '<p class="warn">These chips cannot make that stack exactly. Try a rounder buy-in, fewer spare buy-ins, or more of the small colors.</p>';
  }
  let cash = plan.kind === 'cash';
  let show = function (n) { return cash ? money(n) : n.toLocaleString('en-US'); };
  let chips = 0;
  let rows = plan.rows.map(function (r) {
    chips += r.each;
    return '<tr><td>' + esc(r.color) + '</td><td class="num">' + show(r.value) + '</td><td class="num">' +
      r.each + '</td><td class="num">' + show(r.each * r.value) + '</td><td class="num">' +
      (r.count - r.each * players) + '</td></tr>';
  }).join('');
  let head = cash
    ? '<p class="card-head"><strong>Cash game, ' + show(plan.sb) + '/' + show(plan.bb) + ' blinds.</strong> Buy-in ' +
      show(plan.total) + ', which is ' + Math.round(plan.depth) + ' big blinds.</p>'
    : '<p class="card-head"><strong>Tournament, ' + show(plan.total) + ' chips each.</strong> Blinds start at ' +
      show(plan.levels[0].sb) + '/' + show(plan.levels[0].bb) + '.</p>';
  let html = head +
    '<div class="scroll"><table><thead><tr><th scope="col">Color</th><th scope="col">Worth</th>' +
    '<th scope="col">Each player</th><th scope="col">Value</th><th scope="col">Left in the box</th></tr></thead><tbody>' +
    rows + '</tbody></table></div>' +
    '<p class="caption">' + chips + ' chips a player, worth ' + show(plan.total) + '. ' +
    (cash ? 'The box keeps the rest to sell as rebuys.' : 'The box keeps the rest for the color up.') + '</p>';
  if (!cash) {
    let levels = plan.levels.slice(0, 12).map(function (l, i) {
      let start = i * minutes;
      let clock = Math.floor(start / 60) + ':' + String(start % 60).padStart(2, '0');
      return '<tr><td>Level ' + (i + 1) + '</td><td class="num">' + show(l.sb) + '/' + show(l.bb) +
        '</td><td class="num">' + clock + '</td></tr>';
    }).join('');
    html += '<div class="scroll"><table class="levels"><thead><tr><th scope="col">Level</th><th scope="col">Blinds</th>' +
      '<th scope="col">Starts at</th></tr></thead><tbody>' + levels + '</tbody></table></div>' +
      '<p class="caption">' + minutes + ' minutes a level. ' +
      (plan.colorUp !== null && plan.colorUp > 0 && plan.colorUp < 12
        ? 'Color up the ' + esc(plan.rows[0].color.toLowerCase()) + ' chips at the break before level ' + (plan.colorUp + 1) + ': no blind after it needs them.'
        : 'Keep every color in play to the end.') +
      '</p>';
  }
  return html;
}

/** The functions above, in the order a page's script needs them defined. */
export const CHIP_FUNCTIONS = [
  cashLadders,
  tournamentLadders,
  makeStack,
  perStack,
  planCash,
  blindLevels,
  colorUpAt,
  planTournament,
  money,
  esc,
  planHtml,
];
