/**
 * The content pages: the guides, written once and rendered here.
 *
 *   node scripts/build-content.mjs           write public/<slug>.html
 *   node scripts/build-content.mjs --check   fail if any file is out of date
 *
 * ## Why a generator rather than four hand-written pages
 *
 * They share a head, a mark, a nav, a footer and about a hundred lines of CSS,
 * and log.poker paints with no external request of any kind, not even a font,
 * so that CSS has to be inline on every one of them. Four copies of it is four
 * chances to change three. The same argument that put the icons in a script
 * puts these here, and `--check` is the test that the committed output is what
 * this file would produce.
 *
 * ## Why the numbers are computed
 *
 * Every figure in every table below is derived here rather than typed, from
 * the same formulas the app itself uses. A poker page that gets its own
 * arithmetic wrong is worse than no page, and a number typed from memory is
 * how that happens. `src/site/__tests__/content.test.ts` reads the published
 * HTML back and checks each one against `src/domain/variance.ts` and against
 * plain combinatorics, so the tables are verified as published rather than as
 * intended.
 *
 * ## What these pages are for
 *
 * Somebody searching "am I running bad or playing bad" has a real question
 * with a real answer, and the answer is the reason Log exists. The pages are
 * written to be worth the click on their own: each one answers the question in
 * full, with the arithmetic shown, and mentions the app that does it once at
 * the end. A page that withholds the answer to make you install something is
 * the genre this is trying not to be in.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buyIn } from './guides/buy-in.mjs';
import { chipValues } from './guides/chip-values.mjs';
import { gamblingLog } from './guides/gambling-log.mjs';
import { homeGame } from './guides/home-game.mjs';
import { BANKROLL_SCRIPT, bankrollCalculator } from './guides/bankroll-calc.mjs';
import { next, varianceLink } from './guides/kit.mjs';
import { SHEET_EXAMPLE, SHEET_FILES, SHEET_HEADERS, csv, spreadsheet } from './guides/spreadsheet.mjs';
import { trackerVsSpreadsheet } from './guides/tracker-vs-spreadsheet.mjs';
import { winRatePage } from './guides/win-rate.mjs';
import { APP_STORE_BANNER, APP_STORE_URL, GUIDES, GUIDE_CARDS, HOME_CARD, PLAY_URL } from './pages.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(ROOT, 'public');
const SITE = 'https://log.poker';

/* --------------------------------------------------------------- the math */

/**
 * Standard normal CDF (Abramowitz and Stegun 26.2.17). The same approximation
 * as `normalCdf` in src/domain/variance.ts, which the test holds it to.
 */
const normalCdf = (z) => {
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t *
      Math.exp(-x * x);
  return 0.5 * (1 + sign * y);
};

/** Two-sided 95%, as Z_SCORES[95] in src/domain/variance.ts has it. */
const Z95 = 1.96;

/** n choose k, exact for the small n this needs. */
const choose = (n, k) => {
  let result = 1;
  for (let i = 0; i < k; i += 1) result = (result * (n - i)) / (i + 1);
  return result;
};

/**
 * The example player. Five big blinds an hour with a standard deviation of
 * fifty is an ordinary live winner, and it is an *example*: the whole point of
 * the running-bad page is that these two numbers have to come from your own
 * results, so the page shows the shape of the answer rather than claiming to
 * know yours.
 */
const EXAMPLE = { winRate: 5, stdDev: 50 };

/** Expected result, 95% envelope and probability of being behind, after h hours. */
const afterHours = (hours, { winRate, stdDev } = EXAMPLE) => {
  const expected = winRate * hours;
  const spread = Z95 * stdDev * Math.sqrt(hours);
  return {
    hours,
    expected,
    lower: expected - spread,
    upper: expected + spread,
    behind: normalCdf(-(winRate * Math.sqrt(hours)) / stdDev),
  };
};

const VARIANCE_ROWS = [20, 50, 100, 250, 500, 1000].map((h) => afterHours(h));

/**
 * Exact equity for `outs` cards, from the flop with two cards to come and from
 * the turn with one. Forty-seven unseen cards on the flop and forty-six on the
 * turn: your two and the board are known to you, and everything else is not.
 */
const outsRow = (outs) => ({
  outs,
  byRiver: 1 - choose(47 - outs, 2) / choose(47, 2),
  onRiver: outs / 46,
  ruleOfFour: (4 * outs) / 100,
  ruleOfTwo: (2 * outs) / 100,
});

const OUTS_ROWS = [2, 4, 6, 8, 9, 12, 15, 21].map(outsRow);

/**
 * Risk of ruin for a bankroll of `buyIns` hundred-big-blind buy-ins.
 *
 * A winning player's results are a random walk with upward drift, and the
 * chance that such a walk ever touches zero from a starting height B is
 * exp(-2wB/s^2). It assumes the win rate and the swings stay what they are and
 * that the stake never changes, which is why the page says out loud that it is
 * a floor rather than a promise.
 */
const ruin = (buyIns, winRate, stdDev = EXAMPLE.stdDev) =>
  Math.exp((-2 * winRate * (buyIns * 100)) / (stdDev * stdDev));

const RUIN_BUY_INS = [5, 10, 20, 30, 40];
const RUIN_RATES = [
  { winRate: 2.5, label: 'A small winner, 2.5 bb/hour' },
  { winRate: 5, label: 'A solid winner, 5 bb/hour' },
  { winRate: 8, label: 'A strong winner, 8 bb/hour' },
];

/* ------------------------------------------------------------ formatting */

const bb = (value) => `${value >= 0 ? '+' : ''}${Math.round(value).toLocaleString('en-US')}`;
const pct = (value, places = 1) => `${(value * 100).toFixed(places)}%`;

/**
 * Three significant figures, whatever the magnitude, with the trailing zeros
 * trimmed and an honest floor.
 *
 * Fixed decimals printed exp(-8) as "0.03%", so a reader dividing the two
 * cells the prose compares got 61 where the prose said 55. The numbers are
 * exact; only the rounding was lying. The floor is where the model's own
 * assumptions swamp the digits, and printing more of them there would be a
 * different kind of lie.
 */
const pctSignificant = (value) => {
  if (value < 0.00001) return 'under 0.001%';
  const places = Math.min(6, Math.max(1, Math.ceil(-Math.log10(value * 100)) + 2));
  return `${(value * 100).toFixed(places).replace(/\.?0+$/, '')}%`;
};
/** "1 in 6" reads as a frequency; "15.9%" reads as a statistic. Both help. */
const oneIn = (value) => `1 in ${Math.round(1 / value).toLocaleString('en-US')}`;

const WORDS = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen', 'twenty',
];

/** The same frequency in prose, where digits read as a typo. */
const oneInWords = (value) => {
  const n = Math.round(1 / value);
  return `one time in ${WORDS[n] ?? n.toLocaleString('en-US')}`;
};

/* --------------------------------------------------------------- the shell */

/**
 * The family mark, on the 200 grid it is drawn on everywhere else. Nothing is
 * lit: an app icon turns exactly one ring gold, and this is every app.
 */
const MARK = `<svg class="mark" viewBox="0 0 200 200" role="img" aria-label="Three nested triangles sharing a baseline">
          <g fill="none" stroke-linejoin="round" stroke-linecap="round">
            <path d="M100 125 L100 163" stroke="#c9a86a" stroke-width="8" />
            <path d="M34 125 L166 125 L100 37 Z" stroke="#9aae80" stroke-width="6" />
            <path d="M56 125 L100 66 L144 125" stroke="#75886a" stroke-width="6" />
            <path d="M78 125 L100 96 L122 125" stroke="#55665e" stroke-width="6" />
          </g>
        </svg>`;

/**
 * The site's tokens and type, copied from public/home.html rather than shared
 * through a stylesheet, because a stylesheet is a request and the rule here is
 * that a page paints with none. What is added below the shared part is the
 * long-form typography these pages need and the front page does not: headings
 * inside an article, tables that scroll on a phone, and a callout.
 */
const STYLE = `      :root {
        --ground: #1c211f; --raised: #232a27; --rim: #2e3a35; --ring: #333f39;
        --gold: #c9a86a; --sage: #6b7a5e; --forest: #3d4a44;
        --cream: #e8e4da; --muted: #b7c0ba; --dim: #828e89;
        --serif: Georgia, "Times New Roman", "Nimbus Roman", serif;
        --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        color-scheme: dark;
      }
      * { box-sizing: border-box; }
      html { -webkit-text-size-adjust: 100%; }
      body {
        margin: 0; background: var(--ground); color: var(--cream);
        font-family: var(--sans); font-size: 16px; line-height: 1.62;
        -webkit-font-smoothing: antialiased;
      }
      .wrap {
        max-width: 40rem; margin: 0 auto;
        padding: clamp(1.75rem, 6vw, 3rem) clamp(1.25rem, 6vw, 2rem) 3rem;
        display: flex; flex-direction: column; gap: clamp(2rem, 6vw, 3rem);
      }
      .top { display: flex; align-items: center; gap: .7rem; }
      .top .mark { width: 34px; height: auto; flex: none; }
      .top a { color: var(--muted); text-decoration: none; font-size: .8rem; letter-spacing: .18em; text-transform: uppercase; }
      .top a:hover, .top a:focus-visible { color: var(--cream); }
      h1 {
        font-family: var(--serif); font-weight: normal; margin: 0;
        font-size: clamp(1.9rem, 7.5vw, 2.6rem); line-height: 1.1; text-wrap: balance;
      }
      h2 {
        font-family: var(--serif); font-weight: normal; margin: 0;
        font-size: clamp(1.3rem, 4vw, 1.5rem); line-height: 1.25;
      }
      h3 { font-family: var(--sans); font-weight: 600; margin: 0; font-size: 1rem; letter-spacing: .01em; }
      .eyebrow {
        margin: 0 0 .4rem; font-size: .68rem; letter-spacing: .22em;
        text-transform: uppercase; color: var(--dim);
      }
      .lede {
        margin: .9rem 0 0; color: var(--muted); font-family: var(--serif);
        font-size: clamp(1.04rem, 2.6vw, 1.18rem); line-height: 1.55;
      }
      section { display: flex; flex-direction: column; gap: 1.05rem; }
      p { margin: 0; }
      ul { margin: 0; padding-left: 1.15rem; display: flex; flex-direction: column; gap: .5rem; }
      li::marker { color: var(--forest); }
      strong { color: var(--cream); font-weight: 600; }
      em { color: var(--cream); font-style: italic; }
      code {
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: .92em; color: var(--gold); background: var(--raised);
        border: 1px solid var(--rim); border-radius: 2px; padding: .05em .35em;
      }
      .scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
      table { border-collapse: collapse; width: 100%; min-width: 30rem; font-size: .88rem; }
      /* Below the scroller rather than inside it: a <caption> inherits the
         table's min-width, so on a phone the note explaining the table could
         only be read by swiping the table sideways. */
      .caption { margin-top: .7rem; color: var(--dim); font-size: .78rem; line-height: 1.5; }
      th, td { padding: .5rem .65rem; text-align: right; border-bottom: 1px solid var(--rim); }
      th:first-child, td:first-child { text-align: left; white-space: nowrap; }
      thead th { color: var(--dim); font-weight: 600; font-size: .72rem; letter-spacing: .1em; text-transform: uppercase; white-space: nowrap; }
      tbody tr:last-child td { border-bottom: none; }
      td.num { font-variant-numeric: tabular-nums; }
      td.lit { color: var(--gold); }
      .note {
        border-left: 2px solid var(--forest); padding-left: 1.15rem;
        display: flex; flex-direction: column; gap: .7rem;
      }
      .note p { font-family: var(--serif); font-size: 1.02rem; color: var(--muted); line-height: 1.55; }
      .next {
        border: 1px solid var(--rim); border-radius: 3px; background: var(--raised);
        padding: 1.1rem 1.2rem; display: flex; flex-direction: column; gap: .55rem;
      }
      .next .verb { font-size: .67rem; letter-spacing: .22em; text-transform: uppercase; color: var(--gold); }
      .next .name { font-family: var(--serif); font-size: 1.24rem; }
      .next p { color: var(--muted); font-size: .93rem; }
      a { color: var(--gold); text-underline-offset: 2px; }
      :focus-visible { outline: 2px solid var(--gold); outline-offset: 3px; }
      footer {
        border-top: 1px solid var(--rim); padding-top: 1.5rem;
        color: var(--dim); font-size: .8rem; line-height: 1.55;
        display: flex; flex-direction: column; gap: .9rem;
      }
      footer nav { display: flex; flex-wrap: wrap; gap: .35rem 1rem; }
      footer strong { color: var(--muted); }
      td.text { text-align: left; white-space: normal; }
      /* A table of sentences fits a phone instead of scrolling: the comparison. */
      table.fit { min-width: 0; }
      table.fit td:first-child { white-space: normal; }
      .byline { margin: .9rem 0 0; color: var(--dim); font-size: .8rem; }
      .byline a { color: var(--muted); }
      .answer {
        border-left: 2px solid var(--gold); padding-left: 1.15rem;
        font-family: var(--serif); font-size: 1.06rem; line-height: 1.55;
      }
      .faq { display: flex; flex-direction: column; gap: .45rem; }
      .faq h3 { margin-top: .6rem; }
      .aside {
        border-left: 2px solid var(--gold); padding-left: 1.15rem;
        color: var(--muted); font-size: .95rem;
      }
      /* The calculators. Inputs on the page's own ground, answers in gold. */
      .calc {
        border: 1px solid var(--rim); border-radius: 3px; background: var(--raised);
        padding: 1.1rem 1.2rem; display: flex; flex-direction: column; gap: .95rem; margin: 0;
      }
      .fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr)); gap: .8rem; }
      .field { display: flex; flex-direction: column; gap: .3rem; font-size: .76rem; color: var(--muted); letter-spacing: .03em; }
      .field[hidden] { display: none; }
      input, select {
        font: inherit; font-size: 1rem; color: var(--cream); background: var(--ground);
        border: 1px solid var(--ring); border-radius: 2px; padding: .5rem .6rem; width: 100%; min-width: 0;
      }
      input:focus, select:focus { border-color: var(--gold); outline: none; }
      .modes { border: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: .4rem 1.4rem; }
      .modes legend { padding: 0; margin-bottom: .4rem; font-size: .76rem; color: var(--muted); }
      .modes label { display: flex; align-items: center; gap: .45rem; font-size: .95rem; }
      .modes input { width: auto; accent-color: var(--gold); }
      .hint { color: var(--dim); font-size: .82rem; }
      .chips { display: flex; flex-direction: column; gap: .6rem; }
      .chip-row { display: grid; grid-template-columns: 1.4fr 1fr; gap: .8rem; }
      .card { display: flex; flex-direction: column; gap: .8rem; }
      .card-head { color: var(--muted); }
      .warn { color: var(--gold); }
      .out { display: grid; grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr)); gap: .9rem; }
      .out div { display: flex; flex-direction: column; gap: .15rem; }
      .out .k { font-size: .66rem; letter-spacing: .18em; text-transform: uppercase; color: var(--dim); }
      .out .v { font-family: var(--serif); font-size: 1.55rem; color: var(--gold); font-variant-numeric: tabular-nums; line-height: 1.2; }
      .out .s { font-size: .78rem; color: var(--dim); }
      .button {
        font: inherit; font-size: .9rem; color: var(--ground); background: var(--gold);
        border: none; border-radius: 2px; padding: .6rem 1rem; cursor: pointer;
      }
      /* The chip card prints on its own, dark ink on white paper. */
      @media print {
        body { background: #fff; color: #000; }
        body * { visibility: hidden; }
        #card, #card * { visibility: visible; color: #000; }
        #card { position: absolute; left: 0; top: 0; width: 100%; }
        th, td { border-color: #999; }
      }`;

/** Every guide, in the order the footer lists them. */
/** The guides cross-link each other; the list itself lives in `pages.mjs`. */
const NAV = GUIDES;

const HELPLINE = `<p>
          These are record keeping and practice tools, not gambling advice. If
          poker has stopped being a choice: in the US, the National Problem
          Gambling Helpline is <strong>1-800-522-4700</strong>, 24/7, free and
          confidential. Anywhere else,
          <a href="https://gamblingtherapy.org">Gambling Therapy</a> is free,
          answers in any language, and is not a phone call.
        </p>`;

/**
 * Who built the site, the last line of every footer. The website only: the
 * native apps never bundle these pages, so there is no store build to hide it
 * from. The same words as the blog's footer and the hand-written pages.
 */
const CREDIT = `<p class="credit">Built by <a href="https://lunarwebstudio.com/">Lunar Web Studio</a></p>`;

/**
 * Who writes these pages, named the way Lunar Web Studio's own about page
 * names him: Kevin, who builds the studio's apps. `/about` says the rest.
 *
 * A byline is a claim like any other on these pages, so it names a real person
 * and links to a page that says who he is, rather than a pen name or "the Log
 * team", which is one person.
 */
const AUTHOR = {
  '@type': 'Person',
  name: 'Kevin',
  url: `${SITE}/about`,
  worksFor: { '@type': 'Organization', name: 'Lunar Web Studio', url: 'https://lunarwebstudio.com/' },
};

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** `2026-12-21` as `21 December 2026`, the way the privacy notice dates itself. */
const longDate = (iso) => {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
};

/**
 * The byline and the short answer, which every page opens on.
 *
 * The byline goes inside the page's header, under the lede, and carries the
 * same date as `dateModified`, so the date a reader sees and the date a crawler
 * reads are one value. The short answer goes straight after the header: forty
 * to sixty words that answer the question the page is named for before any of
 * the working, which is what an assistant quotes and what a reader in a hurry
 * wanted. `src/site/__tests__/answers.test.ts` holds both to that.
 */
const withAnswer = (body, { updated, answer, byline }) => {
  const close = '      </header>\n';
  const at = body.indexOf(close);
  if (at === -1) return body;
  const line = byline
    ? `        <p class="byline">By <a href="/about">Kevin</a>, who builds Log &middot; Last updated <time datetime="${updated}">${longDate(updated)}</time></p>\n`
    : '';
  const lead = answer === null ? '' : `\n      <p class="answer">${answer}</p>\n`;
  return `${body.slice(0, at)}${line}${close}${lead}${body.slice(at + close.length)}`;
};

/** Plain text of a fragment, for structured data that has to say what the page says. */
const plain = (html) =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/&middot;/g, '\u00b7')
    .replace(/&divide;/g, '\u00f7')
    .replace(/&times;/g, '\u00d7')
    .replace(/&sup2;/g, '\u00b2')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * The questions a page answers in so many words, as a visible block before its
 * closing card and as FAQPage data built from the same strings, so the two
 * cannot disagree.
 */
const withFaq = (body, faq) => {
  if (faq.length === 0) return body;
  const block = `      <section class="faq" id="faq">
        <h2>Frequently asked questions</h2>
${faq.map(({ q, a }) => `        <h3>${q}</h3>\n        <p>${a}</p>`).join('\n')}
      </section>

`;
  const at = body.indexOf('      <section>\n        <div class="next">');
  return at === -1 ? `${body}\n${block}` : `${body.slice(0, at)}${block}${body.slice(at)}`;
};

const faqData = (faq) => {
  if (faq.length === 0) return '';
  const data = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map(({ q, a }) => ({
      '@type': 'Question',
      name: plain(q),
      acceptedAnswer: { '@type': 'Answer', text: plain(a) },
    })),
  };
  return `
    <script type="application/ld+json">
${JSON.stringify(data, null, 2)
  .split('\n')
  .map((line) => `      ${line}`)
  .join('\n')}
    </script>`;
};

/**
 * One page.
 *
 * The JSON-LD is generated from the same title, description and slug as the
 * meta tags, so the two cannot disagree. It claims nothing that is not on the
 * page: no rating, an author who is the one named in the visible byline, and
 * a dateModified that is the date the byline shows, moved only when the page
 * really was revised.
 */
const render = ({
  slug,
  title,
  description,
  updated,
  body,
  script = '',
  type = 'Article',
  answer = null,
  faq = [],
  byline = true,
  data = {},
}) => {
  const url = `${SITE}${slug}`;
  body = withAnswer(body, { updated, answer, byline });
  body = withFaq(body, faq);
  // A guide's own card when it has one; the privacy notice keeps the front door's.
  const card = GUIDE_CARDS[slug];
  const image = card ? slug.slice(1) : HOME_CARD.name;
  const alt = card ? `${card.title}. ${card.subtitle}` : HOME_CARD.alt;
  const others = NAV.filter(([href]) => href !== slug);
  return `<!doctype html>
<!--
  Generated by scripts/build-content.mjs. Edit the page there, not here:
  "npm run build:content" rewrites this file, and "npm run build:content -- --check"
  fails if it has drifted.
-->
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="canonical" href="${url}" />
    <meta name="theme-color" content="#1c211f" />
    <meta name="color-scheme" content="dark" />
    ${APP_STORE_BANNER}
    <link rel="icon" href="/icons/icon-192.png" />
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
    <meta property="og:type" content="${type === 'Article' ? 'article' : 'website'}" />
    <meta property="og:site_name" content="Log" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${SITE}/og/${image}.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${alt}" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">
${JSON.stringify(
  {
    '@context': 'https://schema.org',
    '@type': type,
    headline: title,
    description,
    url,
    dateModified: updated,
    inLanguage: 'en',
    isAccessibleForFree: true,
    ...(byline ? { author: AUTHOR } : {}),
    publisher: { '@type': 'Organization', name: 'Log', url: SITE },
    ...data,
  },
  null,
  2,
)
  .split('\n')
  .map((line) => `      ${line}`)
  .join('\n')}
    </script>${faqData(faq)}
    <style>
${STYLE}
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="top">
        ${MARK}
        <a href="/">Log &middot; Learn, Observe, Ground</a>
      </div>

${body}

      <footer>
        <nav>
          <a href="/">The three apps</a>
${others.map(([href, label]) => `          <a href="${href}">${label}</a>`).join('\n')}
          <a href="/blog/">The Log Blog</a>
          <a href="/sitemap/">Sitemap</a>
${slug === '/about' ? '' : '          <a href="/about">About</a>\n'}${slug === '/privacy' ? '' : '          <a href="/privacy">Privacy</a>\n'}        </nav>
        ${HELPLINE}
        ${CREDIT}
      </footer>
    </div>
${script ? `${script}\n` : ''}  </body>
</html>
`;
};

/* ---------------------------------------------------------------- page 1 */

const runningBad = {
  slug: '/running-bad',
  title: 'Poker Downswing: Running Bad or Playing Bad?',
  description:
    'A winning poker player is behind after 100 hours about one time in six. The arithmetic that says whether a poker downswing is ordinary, and what it takes to know your own numbers.',
  updated: '2026-12-21',
  answer: `Most of the time, running bad. A live winner at 5 big blinds an hour
          with a standard deviation of 50 is still behind after a hundred hours
          ${oneInWords(VARIANCE_ROWS[2].behind)}, from variance alone. Whether
          your own stretch is ordinary depends on your own win rate and swings,
          and no amount of arithmetic can prove you are playing well.`,
  body: `      <header>
        <p class="eyebrow">Observe</p>
        <h1>Running bad, or playing bad?</h1>
        <p class="lede">
          It is the question every poker downswing provokes, and it has an
          answer. Not a certain one, but a useful one: whether a stretch like
          this is ordinary for a player with your win rate and your swings.
          For most rough stretches, it is.
        </p>
      </header>

      <section>
        <h2>Why do poker downswings happen?</h2>
        <p>
          Poker results are a random walk with a small drift. Over a stretch of
          <code>h</code> hours, a player who wins <code>w</code> big blinds an
          hour with a standard deviation of <code>s</code> big blinds an hour
          finishes with an expected <code>w &times; h</code> and a spread of
          about <code>s &times; &radic;h</code>.
        </p>
        <p>
          The drift grows with time. The spread grows with the square root of
          time. That single mismatch is the whole story of a downswing: over a
          weekend the spread dwarfs the drift, and over a year the drift wins.
        </p>
      </section>

      <section>
        <h2>How often is a winning player behind?</h2>
        <p>
          Take a live winner at 5 big blinds an hour with a standard deviation
          of 50. Those two numbers are an example and nothing more, but the
          shape they produce is the shape everyone's looks like.
        </p>
        <div class="scroll">
          <table aria-describedby="table-note">
            <thead>
              <tr>
                <th scope="col">After</th>
                <th scope="col">Expected</th>
                <th scope="col">95% band</th>
                <th scope="col">Chance of being behind</th>
              </tr>
            </thead>
            <tbody>
${VARIANCE_ROWS.map(
  (row) => `              <tr>
                <td>${row.hours.toLocaleString('en-US')} hours</td>
                <td class="num">${bb(row.expected)} bb</td>
                <td class="num">${bb(row.lower)} to ${bb(row.upper)} bb</td>
                <td class="num${row.hours <= 100 ? ' lit' : ''}">${pct(row.behind)} <span style="color:var(--dim)">(${oneIn(row.behind)})</span></td>
              </tr>`,
).join('\n')}
            </tbody>
          </table>
        </div>
        <p class="caption" id="table-note">
          The 95% band is where 19 stretches out of 20 finish. Anything
          inside it is unremarkable, which is a different claim from
          "good".
        </p>
        <p>
          Read the last column again. This player is a genuine winner, and
          after a hundred hours at the table they are still behind
          <strong>${oneInWords(VARIANCE_ROWS[2].behind)}</strong>. Not because
          anything went wrong. That is simply what ${VARIANCE_ROWS[2].hours}
          hours of this much variance looks like.
        </p>
        <p>
          A hundred hours is two or three months of playing a couple of nights
          a week. Most players have never had a sample long enough to be
          confident about their own win rate, and have had many samples long
          enough to feel certain they are broken.
        </p>
      </section>

      <section>
        <h2>Why does the answer depend on your own numbers?</h2>
        <p>
          The table above is somebody else's. Two players at the same stake can
          have standard deviations 40% apart, and the band scales directly with
          it: the loose aggressive player's ordinary month would be a crisis for
          the nit and the nit's would be a quiet week for them.
        </p>
        <p>
          There is no way around measuring your own. You need the result and
          the duration of each session, in big blinds so that stakes pool
          together, and you need enough of them that the estimate is not itself
          noise. Twenty hours and eight sessions is the floor where the numbers
          start to mean something, and it is a floor rather than a target.
        </p>
        <div class="note">
          <p>
            One thing the arithmetic cannot do: prove you are playing well. A
            stretch inside the band is consistent with running bad <em>and</em>
            with a leak that costs you less than the noise hides. What it rules
            out is the panic, which is worth a great deal on its own, because
            the panic is what makes the leak.
          </p>
        </div>
${varianceLink('Put in your own win rate and standard deviation and see the band for your own swings.')}
      </section>

      <section>
        <h2>What if a downswing is outside the band?</h2>
        <p>
          One stretch in forty finishes below a 95% band, so seeing one is not
          evidence of much. Two things are worth doing anyway, and neither is
          quitting.
        </p>
        <ul>
          <li>
            <strong>Check the sample, not the story.</strong> Was it one stake
            or four? One game type? A run of sessions that all started after
            midnight? A band computed across conditions you no longer play in
            is answering a question you did not ask.
          </li>
          <li>
            <strong>Protect the bankroll before the ego.</strong> A stretch this
            cold does not predict the next one, but it has already changed how
            much cushion you have. That is an arithmetic problem with an
            arithmetic answer.
          </li>
        </ul>
        <p>
          And the thing that is genuinely not variance: the decisions you make
          in the ten minutes after a hand goes wrong. Those are not in any
          band, and they are the only part of a downswing you control.
        </p>
      </section>

${next({
  verb: 'Observe',
  name: 'Log',
  href: '/app/',
  what:
    'Log estimates both numbers from your own completed sessions, draws the band around your real curve, and answers the question at the top of this page in a sentence. A session takes under ten seconds to record. All of it is free, it works offline, and it needs no account: nothing you log leaves your device unless you sign in to carry it to another one.',
})}
`,
};

/* ---------------------------------------------------------------- page 2 */

const bankroll = {
  slug: '/bankroll',
  title: 'Poker Bankroll Management: How Many Buy-Ins You Need',
  description:
    'Poker bankroll management by the numbers: risk of ruin has a closed form, the 20 buy-in rule depends more on your win rate than on the 20, and a calculator runs it for you.',
  updated: '2026-12-21',
  script: BANKROLL_SCRIPT,
  answer: `Twenty to thirty buy-ins is the common rule, but how safe it is depends
          on your win rate. At a standard deviation of 50 big blinds an hour, 20
          buy-ins gives a solid winner at 5 bb an hour a ${pctSignificant(ruin(20, 5))}
          risk of ruin, and a small winner at 2.5 bb an hour
          ${pctSignificant(ruin(20, 2.5))}, at the same stake.`,
  faq: [
    {
      q: 'How big should my poker bankroll be for live cash games?',
      a: `The common rule is twenty to thirty buy-ins for the stake you play,
          which at 1/3 with $300 buy-ins is $6,000 to $9,000. How safe that is
          depends far more on your win rate and your swings than on the number,
          so run your own figures through the calculator above.`,
    },
    {
      q: 'What is risk of ruin in poker?',
      a: `The chance that your bankroll ever falls to zero, given your win rate,
          your standard deviation and the bankroll you start with. Treating
          results as a random walk with upward drift, it is
          e<sup>-2wB/s&sup2;</sup>, with w and s in big blinds an hour and B the
          bankroll in big blinds.`,
    },
    {
      q: 'Is doubling my win rate worth as much as doubling my bankroll?',
      a: `Yes. Win rate and bankroll multiply each other in the risk of ruin
          formula, so doubling either one has exactly the same effect on your
          chance of going broke.`,
    },
  ],
  body: `      <header>
        <p class="eyebrow">Poker bankroll management</p>
        <h1>How big a bankroll?</h1>
        <p class="lede">
          Every rule of poker bankroll management says 20 buy-ins, or 30, or 50. The number by itself is
          useless, because the thing it protects against depends on two
          quantities nobody quotes alongside it. Here is the actual formula and
          what it says.
        </p>
      </header>

      <section>
        <h2>What is risk of ruin?</h2>
        <p>
          Treat results as the same random walk as before: drift <code>w</code>
          big blinds an hour, standard deviation <code>s</code> big blinds an
          hour. Starting from a bankroll of <code>B</code> big blinds, the
          chance that the walk ever touches zero is
        </p>
        <p><code>risk of ruin = e<sup>-2wB/s&sup2;</sup></code></p>
        <p>
          Three things fall straight out of that, and all three are worth more
          than the rule of thumb.
        </p>
        <ul>
          <li>
            Risk of ruin falls <em>exponentially</em> in bankroll. Each extra
            buy-in is worth more than the last one was, in proportion.
          </li>
          <li>
            It falls exponentially in win rate too, and in exactly the same way.
            Doubling your win rate does what doubling your bankroll does.
          </li>
          <li>
            It rises with the <em>square</em> of the standard deviation. A game
            with 40% more swing needs twice the roll for the same safety.
          </li>
        </ul>
      </section>

      <section>
        <h2>How many buy-ins do you need?</h2>
        <p>
          At a standard deviation of 50 big blinds an hour, with buy-ins of 100
          big blinds:
        </p>
        <div class="scroll">
          <table aria-describedby="table-note">
            <thead>
              <tr>
                <th scope="col">Win rate</th>
${RUIN_BUY_INS.map((n) => `                <th scope="col">${n} buy-ins</th>`).join('\n')}
              </tr>
            </thead>
            <tbody>
${RUIN_RATES.map(
  ({ winRate, label }) => `              <tr>
                <td>${label}</td>
${RUIN_BUY_INS.map((n) => {
  const value = ruin(n, winRate);
  return `                <td class="num${n === 20 ? ' lit' : ''}">${pctSignificant(value)}</td>`;
}).join('\n')}
              </tr>`,
).join('\n')}
            </tbody>
          </table>
        </div>
        <p class="caption" id="table-note">
          Chance of ever going broke, if the win rate and the swings stay
          what they are and you never move down. That last clause is doing
          a lot of work, and it is why these are floors rather than
          promises.
        </p>
        <p>
          Look along the 20 buy-in column. For the solid winner it is
          ${pctSignificant(ruin(20, 5))}, which is about as safe as anything in
          poker gets. For the small winner, the same 20 buy-ins is
          <strong>${pctSignificant(ruin(20, 2.5))}</strong>, roughly
          ${Math.round(ruin(20, 2.5) / ruin(20, 5))} times riskier, at the same
          stake with the same swings.
        </p>
        <p>
          The second bullet above is sitting in that table if you read it
          diagonally: ${pctSignificant(ruin(5, 5))} appears at 5 buy-ins for
          the solid winner and at 10 for the small one, and
          ${pctSignificant(ruin(10, 5))} appears at 10 and at 20. Doubling the
          win rate really does buy exactly what doubling the roll buys.
        </p>
        <p>
          That is the part the rule of thumb hides. Twenty buy-ins is not a
          property of the game. It is a property of the game <em>and</em> how
          much you beat it for, and most people quoting it have never measured
          the second half.
        </p>
      </section>

${bankrollCalculator()}

      <section>
        <h2>What does the formula leave out?</h2>
        <ul>
          <li>
            <strong>Moving down.</strong> Nobody actually plays their last buy-in
            at the same stake. Dropping a level partway through resets the walk
            in units that are twice as large, which is why real players survive
            rolls this model would ruin.
          </li>
          <li>
            <strong>Life.</strong> Bankroll leaving the table for rent is a
            second, steady, downward drift, and it belongs in <code>w</code>. A
            player who withdraws their whole win rate has a risk of ruin of one.
          </li>
          <li>
            <strong>Your win rate is an estimate.</strong> This is the big one.
            The formula wants a true win rate and you have a measurement, and
            over a few hundred hours that measurement is worth about as much as
            the band on the
            <a href="/running-bad">running bad page</a> suggests. Being wrong by
            2 bb an hour moves you between two rows of the table above.
          </li>
        </ul>
        <div class="note">
          <p>
            The honest use of this table is not to find the smallest roll you
            can survive on. It is to see how much of your safety comes from the
            number you know least well, and to keep enough cushion that being
            wrong about it is survivable.
          </p>
        </div>
${varianceLink('The same two numbers set how deep your downswings run.')}
        <p>
          A buy-in is the unit all of this is counted in:
          <a href="/buy-in">how much to buy in for</a> has the common buy-ins
          at 1/2, 1/3 and 2/5.
        </p>
      </section>

${next({
  verb: 'Observe',
  name: 'Log',
  href: '/app/',
  what:
    'Both inputs to the formula come out of a session log and nowhere else. Log estimates your win rate and your standard deviation from your own completed sessions, in big blinds, so sessions at different stakes pool into one answer instead of three guesses.',
})}
`,
};

/* ---------------------------------------------------------------- page 3 */

const potOdds = {
  slug: '/pot-odds',
  title: 'Pot odds, outs, and where the rule of 4 goes wrong',
  description:
    'The rule of 2 and 4 is close enough with eight outs and badly wrong with fifteen. The exact numbers, why the rule drifts, and the condition almost nobody states out loud.',
  updated: '2026-12-21',
  answer: `Pot odds are the share of the final pot your call pays for. Calling
          <code>c</code> into a pot of <code>p</code> breaks even at
          <code>c / (p + 2c)</code>, so a $20 call into $60 needs 20% equity. The
          rule of 4 overstates your equity past nine outs, and only holds when
          nobody can bet again before the river.`,
  body: `      <header>
        <p class="eyebrow">Learn</p>
        <h1>Pot odds, outs, and the rule that is nearly right</h1>
        <p class="lede">
          Count your outs, multiply by four on the flop and two on the turn.
          It is the best shortcut in poker and it has two failure modes, one of
          which costs money every session.
        </p>
      </header>

      <section>
        <h2>How do you calculate pot odds?</h2>
        <p>
          You are being asked to call <code>c</code> into a pot that already
          holds <code>p</code>. Calling wins <code>p + c</code> when it is good
          and loses <code>c</code> when it is not, so it breaks even when you
          are good <code>c / (p + 2c)</code> of the time.
        </p>
        <p>
          A $20 call into a $60 pot needs 20 / 100, so 20%. That is the number
          to compare your equity against, and everything below is about getting
          the equity right.
        </p>
      </section>

      <section>
        <h2>What are the exact odds of hitting your outs?</h2>
        <p>
          After the flop you have seen five cards, so 47 are unseen. Two of them
          are coming. The chance that none of your <code>k</code> outs
          arrives is the chance both cards come from the other
          <code>47 - k</code>, and everything else is the chance you hit.
        </p>
        <div class="scroll">
          <table aria-describedby="table-note">
            <thead>
              <tr>
                <th scope="col">Outs</th>
                <th scope="col">By the river</th>
                <th scope="col">Rule of 4</th>
                <th scope="col">River only</th>
                <th scope="col">Rule of 2</th>
              </tr>
            </thead>
            <tbody>
${OUTS_ROWS.map((row) => {
  const drift = row.ruleOfFour - row.byRiver;
  const bad = drift > 0.02;
  return `              <tr>
                <td>${row.outs}${row.outs === 9 ? ' (flush draw)' : row.outs === 8 ? ' (open-ended)' : row.outs === 4 ? ' (gutshot)' : ''}</td>
                <td class="num">${pct(row.byRiver)}</td>
                <td class="num${bad ? ' lit' : ''}">${pct(row.ruleOfFour, 0)}</td>
                <td class="num">${pct(row.onRiver)}</td>
                <td class="num">${pct(row.ruleOfTwo, 0)}</td>
              </tr>`;
}).join('\n')}
            </tbody>
          </table>
        </div>
        <p class="caption" id="table-note">
          Exact, by counting: 1 - C(47-k, 2) / C(47, 2) with two cards to
          come, and k / 46 with one.
        </p>
        <p>
          Through nine outs the rule is within a point, which is closer than
          your read is. Past twelve it drifts, and at fifteen outs it claims
          ${pct(OUTS_ROWS[6].ruleOfFour, 0)} against a real
          ${pct(OUTS_ROWS[6].byRiver)}, an overstatement of about
          ${Math.round((OUTS_ROWS[6].ruleOfFour - OUTS_ROWS[6].byRiver) * 100)}
          points. The reason is simple double counting: multiplying by four
          counts the runouts where you hit twice, once for each card.
        </p>
      </section>

      <section>
        <h2>When does the rule of 4 not apply?</h2>
        <p>
          The rule of 4 answers "how often do I get there by the river". You
          only get to use that answer if <strong>no further bet stands between
          you and the river</strong>, which in practice means one of you is
          all-in.
        </p>
        <p>
          Facing a flop bet with more money behind, the card you are about to
          see is the turn, and only the turn. The right number is the
          <em>river only</em> column, and the flush draw everyone calls a 36%
          shot is a ${pct(OUTS_ROWS[4].onRiver)} shot for the price in front of
          you. Using the by-the-river number for a call that only buys one card
          is the single most expensive habit this shortcut creates.
        </p>
        <div class="note">
          <p>
            Implied odds are the honest counter-argument, and they are real: the
            money you win on the turn when you hit can more than cover the gap.
            But implied odds are an estimate of somebody else's future behavior,
            and the two-card equity is an estimate of nothing. Do not let one
            quietly stand in for the other.
          </p>
        </div>
        <p class="aside">
          <strong>Practice it, or check a spot.</strong> TiltProof's
          <a href="https://tiltproof.poker/drills/pot-odds">pot odds drill</a>
          puts the price in front of you until the answer is automatic, and its
          <a href="https://tiltproof.poker/odds-calculator">poker odds calculator</a>
          gives the exact equity for any hand and board.
        </p>
      </section>

      <section>
        <h2>How do you count outs correctly?</h2>
        <p>
          The arithmetic above is exact, and the input to it usually is not.
          Two ways the count goes wrong more often than the multiplication does:
        </p>
        <ul>
          <li>
            <strong>Outs that lose anyway.</strong> The card that fills your
            straight also puts three to a flush out there. It is not an out, and
            counting it is how an 8-out draw becomes a 6-out draw with a story.
          </li>
          <li>
            <strong>Double counted overlaps.</strong> A flush draw plus an
            open-ended straight draw is 15 outs, not 17: two of the straight
            cards are already in the flush count.
          </li>
        </ul>
      </section>

${next({
  verb: 'Learn',
  name: 'TiltProof',
  href: 'https://tiltproof.poker',
  what:
    'Drills that make the count automatic: real spots, an answer marked against a hand evaluator rather than a table somebody typed up, and the exact equity shown next to what you said. The early levels and the whole glossary are free. The point is to stop needing the shortcut.',
})}
`,
};

/* ---------------------------------------------------------------- page 4 */

const tilt = {
  slug: '/tilt',
  title: 'Tilt is a state before it is a decision',
  description:
    'The hand that set you off costs one pot. The two hours after it cost more, and they are the only part of a downswing you actually control. What tilt does, and what works at the table.',
  updated: '2026-12-21',
  answer: `Tilt is a stress response that arrives before you have an opinion about
          it, and it costs more than the hand that set it off. You cannot argue
          your way out of it, so change the state instead: sit out an orbit,
          breathe out longer than you breathe in, and set your stop-loss before
          you play.`,
  body: `      <header>
        <p class="eyebrow">Ground</p>
        <h1>Tilt is a state before it is a decision</h1>
        <p class="lede">
          Everything on the other pages here is arithmetic about things you do
          not control. This is the one page about the part you do.
        </p>
      </header>

      <section>
        <h2>What does tilt cost?</h2>
        <p>
          A bad beat costs you the pot, and the pot is the small number. Say it
          takes two hours to come back to yourself, and over those two hours
          you play three big blinds an hour worse than usual: wider preflop,
          one more thin call, one bluff at somebody who was never folding.
        </p>
        <p>
          That is six big blinds, on top of the pot, off a hand that was already
          decided. Do it twice a month and you have given back the win rate the
          <a href="/bankroll">bankroll math</a> was counting on, and the
          <a href="/running-bad">band</a> will not show it to you as a leak,
          because it looks exactly like variance from the outside.
        </p>
        <div class="note">
          <p>
            This is the asymmetry worth sitting with. Variance is large,
            unavoidable and eventually neutral. Tilt is smaller, avoidable and
            never neutral. Almost all the attention goes to the first one.
          </p>
        </div>
      </section>

      <section>
        <h2>What is tilt, really?</h2>
        <p>
          Tilt gets discussed as a character failing, which is both unkind and
          useless. What it is closer to is a physiological state: a stress
          response, with a heart rate and a breathing pattern and a narrowed
          attention, that arrived before you had an opinion about it.
        </p>
        <p>
          That matters for one practical reason. You cannot reason your way out
          of a state you did not reason your way into. Telling yourself the call
          was correct does not work, because the part of you that needs
          convincing is not listening to arguments. What does work is changing
          the state directly, and the state has physical inputs.
        </p>
      </section>

      <section>
        <h2>How do you stop tilting at the table?</h2>
        <ul>
          <li>
            <strong>Sit out one orbit.</strong> Not as punishment. The single
            most reliable predictor of a tilt hand is that it came within a few
            minutes of the last one, and standing up breaks that.
          </li>
          <li>
            <strong>Breathe out longer than you breathe in.</strong> The
            crudest possible intervention, and the one that acts on the state
            rather than on the story about it. A long exhale is a direct lever
            on the system that is currently running you.
          </li>
          <li>
            <strong>Name the number.</strong> "That was a 4 big blind pot" is
            not a coping mechanism, it is a correction. Tilt inflates the size
            of what just happened, and saying the real figure out loud deflates
            it faster than reassurance does.
          </li>
          <li>
            <strong>Decide the stop-loss before the session.</strong> A limit
            set in advance is a decision by somebody who was not upset. A limit
            set at the time is a negotiation you will lose.
          </li>
        </ul>
        <p>
          And the one that is not a technique: notice it earlier. Almost nobody
          catches tilt at the start, because at the start it does not feel like
          tilt. It feels like clarity, and a sudden certainty about what
          somebody else has.
        </p>
      </section>

      <section>
        <h2>What does not work?</h2>
        <ul>
          <li>
            <strong>Playing through it to prove a point.</strong> The point gets
            proved to nobody and costs the six big blinds above.
          </li>
          <li>
            <strong>Reviewing the hand immediately.</strong> Do review it. Not
            now: the review you do while upset finds the answer you are already
            committed to.
          </li>
          <li>
            <strong>Moving up to get it back.</strong> Larger stakes have larger
            swings, and the
            <a href="/bankroll">risk of ruin formula</a> squares that term. This
            is the single fastest way to turn a bad night into a bad year.
          </li>
        </ul>
      </section>

${next({
  verb: 'Ground',
  name: 'Untilt',
  href: 'https://untilt.poker',
  what:
    'Short guided sessions written for poker players rather than adapted from something else: before you sit down, between the hands, and after the last one. The at-the-table resets are free, permanently, because the moment you need one is not the moment to be asked for a card.',
})}
`,
};

/* ---------------------------------------------------------- the legal page */

/**
 * The privacy policy.
 *
 * Generated here rather than hand-written for the reason at the top of this
 * file, plus one this page has of its own: **it is a submission requirement
 * with a URL attached.** App Store Connect will not accept a build without a
 * link to this page, and a reviewer follows the link. A document living
 * anywhere other than the deploy is a document that can go missing without
 * anybody noticing until the next review.
 *
 * It is not in the NAV list and not in either sitemap. The guides are there
 * because each one answers a question somebody typed into a search box; this
 * one is there because somebody went looking for it, which is what the footer
 * link on every page is for. `public/sitemap.xml` explains the same rule for
 * /chip and /apps, and `src/site/__tests__/content.test.ts` asserts the XML
 * list exactly, so adding it to either sitemap is a failing test rather than a
 * judgment call.
 *
 * ## The rule for editing it
 *
 * Every sentence below is a claim about what the code does, and each one is
 * checked against the code in `src/site/__tests__/privacy.test.ts`. If the
 * behavior changes, this page is wrong before it is out of date. That is the
 * same tripwire reasoning the front page needed when sync shipped and its
 * "no server to send anything to" line quietly became false.
 */
const privacy = {
  slug: '/privacy',
  title: 'Privacy policy for Log',
  description:
    'What Log stores, where it stores it, what leaves your device and when, who else can see it, and how to delete all of it. The short version is that almost nothing leaves.',
  updated: '2026-12-09',
  type: 'WebPage',
  byline: false,
  body: `      <header>
        <p class="eyebrow">Legal</p>
        <h1>Privacy policy for Log</h1>
        <p class="lede">
          Last updated 9 December 2026. Log is a session log for poker
          players. This page says what it stores, what leaves your device, and
          how to delete all of it.
        </p>
      </header>

      <section>
        <h2>The short version</h2>
        <p>
          Your log lives on your device. Nothing you log leaves it unless you
          sign in, and signing in is optional: every feature of Log works
          without an account. If you do sign in, Log carries your own log to
          your own other devices. Apart from that, Log sends one thing: a weekly
          count of how often it was opened and which of its screens were used,
          with nothing that says who you are, which you can turn off in
          Settings.
        </p>
        <div class="note">
          <p>
            There are no ads in Log, no analytics vendor, no third party
            trackers and no advertising identifiers. Nothing here is sold, rented or shared
            with anybody for marketing, because there is no such arrangement to
            share it under.
          </p>
        </div>
      </section>

      <section>
        <h2>What Log stores on your device</h2>
        <p>
          Everything you enter: your sessions, the hands you log, the mood
          check-ins, and the venues you have played at. On a phone that is a
          SQLite database inside the app. In a browser it is IndexedDB, which
          belongs to the site and to that browser.
        </p>
        <p>
          If you have signed in, the app also holds the sign-in token it was
          issued. On a phone that goes in the system keychain by way of
          <code>expo-secure-store</code>. In a browser it is in the site's own
          local storage.
        </p>
        <p>
          None of it is readable by us. It is on your device, and deleting the
          app deletes it.
        </p>
      </section>

      <section>
        <h2>What leaves your device, and only if you sign in</h2>
        <h3>Your email address, once</h3>
        <p>
          Signing in means typing an address and then the code mailed to it.
          The address is sent to log.poker so the mail can be sent, and it is
          not written down. The record that holds the code is keyed by a
          one-way fingerprint of the address rather than by the address, and
          what it holds is a fingerprint of the code rather than the code. It
          is deleted fifteen minutes later, whether you used it or not.
        </p>
        <p>
          The consequence is worth stating plainly, because it is unusual:
          there is no list of who uses Log, and no way to produce one. Nobody
          here can look up an address and find a log, or look at a log and find
          an address.
        </p>
        <h3>Your log, while you stay signed in</h3>
        <p>
          Once signed in, Log sends the sessions, hands, mood entries and
          venues you have recorded, so the same log is on your other devices.
          It is stored on Netlify, in a bucket named by a fingerprint derived
          the same one-way manner from your address. Nothing else about the
          device, the network or the person is sent with it.
        </p>
        <p>
          The sign-in token lasts thirty days and renews while you keep using
          the app. Signing out forgets the token on that device and leaves both
          copies where they are.
        </p>
      </section>

      <section>
        <h2>Usage counts</h2>
        <p>
          So we know how much Log actually gets used, the app counts how often
          it is opened. A launch is an open, and so is coming back to it after
          half an hour away. The times are kept on your device for a week. At
          most once a week the app sends one short message to untilt.poker,
          the server that keeps these numbers for all three of our apps.
        </p>
        <p>
          The message says that this is Log, and whether it is the iPhone,
          Android or web version. It says roughly how long you have had it:
          under a week, a month, three months, or longer. And it says how many
          times it was opened in the last seven days (up to 60), and on how
          many of those days.
        </p>
        <p>
          It also says which screens you used in those seven days: New
          session, Live session, logging or editing a hand, Add a past
          session, a saved session, Edit session, Sessions, Variance, Hands,
          Import and Settings. Only whether each was used, never how often,
          and never which session or hand. The app keeps the last time each
          screen was used, on your device, for a week.
        </p>
        <p>
          It also sends two one-line notes, each once: that the app was
          installed, the first time you open it, and that usage stats were
          turned off or back on. Those hold only which app and which version.
        </p>
        <p>
          None of these messages holds a name, an email, an account, a device
          id, a random id or a time of day. Nothing in them is about what is
          in your log: no session, hand, result or mood. No cookie or sign-in token goes
          with them. The server adds each one into a running total and keeps
          no message. To stop anyone flooding it, the server keeps a
          short-lived counter per network address, filed under a one-way keyed
          hash.
        </p>
        <p>
          <strong>It is on unless you turn it off</strong>, in Settings under
          Usage stats. Turned off, the app sends the one note saying so,
          forgets the open times and the screens it was keeping, and sends
          nothing else again.
        </p>
      </section>

      <section>
        <h2>Who else touches it</h2>
        <p>
          Two companies, both because Log has to use somebody for these jobs
          and neither for anything else:
        </p>
        <ul>
          <li>
            <strong>Netlify</strong> hosts log.poker and stores the synced log.
            Like any web host it records ordinary server logs, including IP
            addresses, for the requests your device makes.
          </li>
          <li>
            <strong>Resend</strong> sends the one mail with your sign-in code
            in it. Sending mail to an address means handing them the address.
          </li>
        </ul>
        <p>
          That is the whole list. There is no analytics vendor, no crash
          reporter, no advertising network and no data broker, so there is
          nothing further down the page about what they get.
        </p>
      </section>

      <section id="delete">
        <h2>Deleting it</h2>
        <p>
          This covers Log: Poker Session Tracker, from the App Store, from
          Google Play, and at log.poker/app.
        </p>
        <p>
          <strong>On your device.</strong> Settings has a control that clears
          every session, hand, mood entry and venue. Deleting the app does the
          same thing on a phone; clearing site data does it in a browser.
        </p>
        <p>
          <strong>On the server.</strong> Settings, under "Your other devices",
          has a control called "Delete your account and its data". It deletes
          the stored copy and signs that device out. It cannot be undone, and
          no device will put it back.
        </p>
        <p>
          <strong>Without the app.</strong> If Log is no longer on your phone,
          the same control works from any browser:
        </p>
        <ol>
          <li>Open <a href="/app/settings">log.poker/app/settings</a>.</li>
          <li>
            Under "Your other devices", sign in with the address you used
            before, and type the code it mails you.
          </li>
          <li>Choose "Delete your account and its data".</li>
        </ol>
        <p>
          Signing in brings your log into that browser first, as it would onto
          any device, so clear it afterwards with the first control above or by
          clearing the site's data.
        </p>
        <p>
          There is no account record left behind, because there was never one
          to begin with: no name, no profile and no stored address, only the
          bucket that control deletes. That is the whole of what is held, so
          deleting it is the whole of the deletion, and nothing is kept for a
          period afterwards. The one thing outside it is Netlify's ordinary
          server log of requests, described above, which holds no part of
          your log.
        </p>
      </section>

      <section>
        <h2>Moving between the three apps</h2>
        <p>
          Log is one of three apps that share a single pass, with
          tiltproof.poker and untilt.poker. When you open one of them from a
          link inside Log, the link can carry the hand you were looking at so
          the other app opens on the right thing. It carries no address and no
          part of your log. Those apps have their own policies and their own
          storage; nothing here reads theirs and nothing there reads this.
        </p>
      </section>

      <section>
        <h2>Children</h2>
        <p>
          Log is a record keeping tool for adults who play poker for money. It
          is not directed at children and is not intended for anybody under 18,
          and nothing here is knowingly collected from them.
        </p>
      </section>

      <section>
        <h2>Your rights over it</h2>
        <p>
          Depending on where you live you may have a right to see what is held
          about you, to correct it, to have it deleted, or to take it
          elsewhere. All four are already controls in the app rather than
          requests you have to make: your log is on your device to read, the
          export in Settings writes it out as a spreadsheet, and the two
          deletion controls above reach everything there is.
        </p>
        <p>
          If you would rather ask a person, the address below works. Bear in
          mind what the sign-in section says: an address on its own cannot be
          connected to a log, so a request to see what is held will need the
          app to be signed in on your device to answer at all.
        </p>
      </section>

      <section>
        <h2>Changes to this page</h2>
        <p>
          The date at the top is the date it last changed. A change that makes
          a real difference to what leaves your device will be said in the app
          as well, not left here to be discovered.
        </p>
      </section>

      <section>
        <h2>How to reach us</h2>
        <p>
          <a href="mailto:support@log.poker">support@log.poker</a>, which is
          also where to write when the app is wrong about something.
        </p>
      </section>
`,
};

/* ---------------------------------------------------------- the about page */

/**
 * Who makes Log, and how it is paid for.
 *
 * The byline on every page links here, so this is where "Kevin" has to turn
 * into somebody: the same person, described the same way, as Lunar Web
 * Studio's own about page. Every other line is something the rest of this
 * repository already says and tests (the creed on the front door, the dates in
 * `scripts/pages.mjs`, the checking described in the README), restated rather
 * than added to.
 */
const about = {
  slug: '/about',
  title: 'About Log: Who Builds log.poker and How It Is Paid For',
  description:
    'Log is a free poker session tracker built by Kevin at Lunar Web Studio. Who makes it and its two companion apps, how the guides are checked, how it is paid for, and how to reach us.',
  updated: '2026-12-21',
  type: 'AboutPage',
  answer: `Log is a free poker session tracker and hand journal for live cash
          game and home game players, built by Kevin, who runs Lunar Web Studio,
          a one-person studio in Austin, Texas. It runs on the web, iPhone and
          Android, works offline with no account, and carries no ads, no
          trackers and no poker room sponsorship.`,
  data: {
    mainEntity: {
      '@type': 'Organization',
      name: 'Log',
      url: `${SITE}/`,
      logo: `${SITE}/icons/icon-512.png`,
      email: 'support@log.poker',
      founder: AUTHOR,
      sameAs: [APP_STORE_URL, PLAY_URL],
    },
  },
  body: `      <header>
        <p class="eyebrow">About</p>
        <h1>About Log</h1>
        <p class="lede">
          Log is a poker session tracker, and log.poker is where it and its two
          companion apps live. This page says who makes them, how the guides
          are checked, and how any of it is paid for.
        </p>
      </header>

      <section>
        <h2>Who builds Log?</h2>
        <p>
          Kevin designs, builds and runs Log himself, along with its two
          companions, TiltProof and Untilt. He does it at
          <a href="https://lunarwebstudio.com/">Lunar Web Studio</a>, a
          one-person studio in Austin, Texas that builds websites and apps for
          the web, iPhone and Android. There is no larger team behind the
          name: the person behind these pages is the person who answers
          the support address.
        </p>
      </section>

      <section>
        <h2>What are the three apps?</h2>
        <ul>
          <li>
            <strong>TiltProof</strong>, at
            <a href="https://tiltproof.poker">tiltproof.poker</a>, is for
            learning: outs, pot odds and equity, every answer marked against a
            real hand evaluator. The early levels and the whole glossary are free.
          </li>
          <li>
            <strong>Log</strong>, <a href="/app/">here</a>, is for observing:
            sessions, hands, your bankroll, your hourly rate and whether a
            downswing is ordinary. All of it is free.
          </li>
          <li>
            <strong>Untilt</strong>, at
            <a href="https://untilt.poker">untilt.poker</a>, is for grounding:
            short guided sessions written for poker players. The at-the-table
            resets are free forever.
          </li>
        </ul>
      </section>

      <section>
        <h2>Where can you get Log?</h2>
        <p>
          In any browser at <a href="/app/">log.poker/app</a>, in the
          <a href="${APP_STORE_URL}">App Store</a> since 29 September 2026, and
          on <a href="${PLAY_URL}">Google Play</a> since 24 October 2026. It
          works offline with no account. Nothing you log leaves your device
          unless you sign in to carry it to another one.
        </p>
      </section>

      <section>
        <h2>How are the guides checked?</h2>
        <p>
          Every number in every table on the guides is computed from the same
          formulas the app uses, never typed. The test suite then reads each
          published page back and checks its figures against the app's own
          code and against plain combinatorics, so a table is verified as
          published rather than as intended. Each guide answers its question in
          full before it mentions an app.
        </p>
        <p>
          The guide to <a href="/gambling-log">a gambling log for taxes</a> is
          about record keeping and quotes the IRS pages it relies on. None of
          this site is tax, legal or gambling advice.
        </p>
      </section>

      <section>
        <h2>How is it paid for?</h2>
        <p>
          Not by you playing more. There is no rake, no affiliate deal and no
          poker room sponsorship, and there are no ads. Log is free in its
          entirety. TiltProof and Untilt keep their at-the-table tools free and
          sell their longer material with one payment rather than a
          subscription.
        </p>
      </section>

      <section>
        <h2>How do you reach us?</h2>
        <p>
          Write to <a href="mailto:support@log.poker">support@log.poker</a>.
          What Log stores and what leaves your device is in the
          <a href="/privacy">privacy policy</a>.
        </p>
      </section>

${next({
  verb: 'Observe',
  name: 'Log',
  href: '/app/',
  what:
    'A session in under ten seconds and a hand in fifteen, then an honest answer to the question every downswing provokes: are you running bad, or playing bad? Free, offline and with no account.',
})}
`,
};

/* ------------------------------------------------------------------ main */

/**
 * The guides, then the about page and the legal page.
 *
 * `about` and `privacy` are last and are not in `NAV`, so it links out to the guides and
 * they link to it from the footer without it joining their cross-link ring.
 */
const PAGES = [
  runningBad,
  bankroll,
  potOdds,
  tilt,
  winRatePage,
  buyIn,
  chipValues,
  homeGame,
  spreadsheet,
  gamblingLog,
  trackerVsSpreadsheet,
  about,
  privacy,
];

/** Every guide in `GUIDES` is a page here, and nothing else is. */
const missing = NAV.filter(([href]) => !PAGES.some((page) => page.slug === href));
if (missing.length > 0) throw new Error(`no page for ${missing.map(([href]) => href).join(', ')}`);

/**
 * Files that are not pages: the spreadsheet's two downloads. Written and
 * checked like the pages, so the file a reader downloads is the one the
 * generator describes.
 */
const FILES = [
  [SHEET_FILES.template, csv([SHEET_HEADERS])],
  [SHEET_FILES.example, csv([SHEET_HEADERS, ...SHEET_EXAMPLE])],
];

const OUTPUTS = [
  ...PAGES.map((page) => [`${page.slug}.html`, render(page), page.title]),
  ...FILES.map(([path, text]) => [path, text, 'download']),
];

const check = process.argv.includes('--check');
let stale = 0;

for (const [path, text, label] of OUTPUTS) {
  const target = join(PUBLIC, path.replace(/^\//, ''));
  let current = null;
  try {
    current = readFileSync(target, 'utf8');
  } catch {
    current = null;
  }

  if (check) {
    if (current !== text) {
      stale += 1;
      console.error(`${path} is out of date. Run: npm run build:content`);
    }
    continue;
  }

  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, text);
  console.log(`public/${path.replace(/^\//, '')}  ${Math.round(text.length / 102.4) / 10}KB  ${label}`);
}

if (check) {
  if (stale > 0) process.exit(1);
  console.log(`${PAGES.length} content pages and ${FILES.length} downloads are up to date.`);
}
