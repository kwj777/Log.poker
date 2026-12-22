/**
 * What every page on log.poker shares: the type, the colors, the bar at the
 * top, the river and the dark footer.
 *
 * `build-content.mjs` (the guides, about, privacy, and the marked block inside
 * the two hand-written pages, `home.html` and `404.html`) and `build-blog.mjs`
 * both read it from here. It is inlined into each page rather than linked,
 * because a stylesheet is a request the first paint has to wait for.
 *
 * ## The fonts
 *
 * Until December 2026 the rule was no font at all. There are two now, both
 * served from this origin, 27KB together, and `font-display: swap` keeps what
 * the old rule was protecting: on one bar of signal the page paints at once in
 * Georgia and the system sans, and changes over if the files arrive. Nothing
 * waits for them and nothing third party is asked. `public/fonts/OFL.txt` says
 * what they are and how they were cut down.
 *
 * ## The colors
 *
 * The website stands on Log's own tile, the cream of its icon, rather than on
 * the dark ground the app stands on. See "The websites stand on their tiles"
 * in BRAND.md. The names below say what a color does on this page, because
 * "cream" was the text and is now the ground.
 */

/** Goes in the head before the styles, so the files start with the document. */
export const FONT_LINKS = `<link rel="preload" href="/fonts/log-display.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/fonts/hanken-grotesk.woff2" as="font" type="font/woff2" crossorigin />`;

export const THEME = `<meta name="theme-color" content="#e8e4da" />
    <meta name="color-scheme" content="light" />`;

/** The mark on cream: Log's icon colors, darkest ring outermost. */
export const MARK = `<svg class="mark" viewBox="24 27 152 146" aria-hidden="true">
          <g fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="8">
            <path d="M100 125 L100 163" stroke="#94702e" />
            <path d="M56 125 L100 66 L144 125" stroke="#94702e" />
            <path d="M78 125 L100 96 L122 125" stroke="#7f8e76" />
            <path d="M34 125 L166 125 L100 37 Z" stroke="#3d4a44" />
          </g>
        </svg>`;

export const BAR = `<div class="bar">
      <div class="in">
        <a class="logo" href="/">
          ${MARK.replace(/\n/g, '\n  ')}
          Log
        </a>
        <nav aria-label="Main">
          <a href="/#guides">Guides</a>
          <a href="/#home-games">Home games</a>
          <a href="/blog/">Blog</a>
          <a class="get" href="/app/">Get the log</a>
        </nav>
      </div>
    </div>`;

/**
 * The river: how far ordinary luck can carry a steady winner, widening as the
 * hours add up. It is the variance view drawn as the family's own image, and
 * the front door draws it large with a player's line inside it. Everywhere
 * else it is a strip above the footer.
 */
const HOURS = 24;
export const riverBand = (sigmas) => {
  const edge = (side) =>
    Array.from({ length: HOURS + 1 }, (_, i) => {
      const t = i / HOURS;
      const y = 322 - 112 * t + side * sigmas * 98 * Math.sqrt(t);
      return `${Math.round(1440 * t)} ${Math.round(y)}`;
    });
  return `M${[...edge(-1), ...edge(1).reverse()].join('L')}Z`;
};

export const RIVER = `<svg class="river" viewBox="0 0 1440 440" preserveAspectRatio="none" aria-hidden="true">
      <path d="${riverBand(1.96)}" fill="#3d4a44" />
      <path d="${riverBand(1.45)}" fill="#4a5a4b" />
      <path d="${riverBand(1)}" fill="#5b6c52" />
      <path d="${riverBand(0.5)}" fill="#677a5d" />
    </svg>`;

export const SHARED = `      @font-face {
        font-family: "Log Display"; src: url("/fonts/log-display.woff2") format("woff2");
        font-weight: 400 700; font-style: normal; font-display: swap;
      }
      @font-face {
        font-family: "Hanken Grotesk"; src: url("/fonts/hanken-grotesk.woff2") format("woff2");
        font-weight: 400 700; font-style: normal; font-display: swap;
      }
      :root {
        --ground: #e8e4da; --panel: #d8d3c3; --paper: #fbfaf4; --rule: #b9b6a6;
        --ink: #1c211f; --soft: #3d4a44; --quiet: #4a5650;
        --link: #6e5019; --gold: #94702e; --lit: #d9bd84;
        --deep: #2c3832; --moss: #5b6c52;
        --serif: "Log Display", Georgia, "Times New Roman", "Nimbus Roman", serif;
        --sans: "Hanken Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        --side: clamp(1.25rem, 5.5vw, 5rem);
        color-scheme: light;
      }
      * { box-sizing: border-box; }
      html { -webkit-text-size-adjust: 100%; scroll-padding-top: 1rem; }
      body {
        margin: 0; background: var(--ground); color: var(--ink);
        font-family: var(--sans); font-size: 1.0625rem; line-height: 1.58;
        -webkit-font-smoothing: antialiased; overflow-wrap: break-word;
      }
      a { color: var(--link); text-underline-offset: 3px; }
      a:hover { color: var(--ink); }
      :focus-visible { outline: 3px solid var(--gold); outline-offset: 3px; }
      .in { max-width: 77.5rem; margin: 0 auto; }
      .bar { padding: 1.2rem var(--side) .6rem; }
      .bar .in { display: flex; flex-wrap: wrap; align-items: center; gap: .2rem 1.9rem; }
      .bar a { color: var(--ink); text-decoration: none; }
      .bar a:hover { text-decoration: underline; }
      .logo { display: flex; align-items: center; gap: .6rem; margin-right: auto; font: 600 1.75rem/1 var(--serif); }
      .logo .mark { width: 42px; height: 40px; flex: none; }
      .bar nav { display: flex; flex-wrap: wrap; gap: 0 1.5rem; }
      .bar nav a { padding: .7rem 0; font-weight: 500; }
      .bar nav .get { font-weight: 700; }
      .btn {
        display: inline-flex; align-items: center; min-height: 3.25rem; padding: .4rem 1.75rem;
        background: var(--ink); color: #f6f3ea; font-weight: 600; font-size: 1.125rem;
        text-decoration: none; border-radius: 4px;
      }
      .btn:hover { background: var(--soft); color: #fff; }
      .stores { display: flex; flex-wrap: wrap; gap: 12px; margin: 0; }
      .store { display: block; line-height: 0; }
      .store img { display: block; width: auto; height: 48px; }
      .river { display: block; width: 100%; height: clamp(5rem, 13vw, 11rem); margin-bottom: -1px; }
      .foot {
        background: var(--ink); color: #c9d0c8; font-size: .94rem;
        padding: 3rem var(--side) 3.5rem;
      }
      .foot .in { display: flex; flex-direction: column; gap: 1.4rem; }
      .foot a { color: inherit; }
      .foot a:hover { color: #fff; }
      .foot p { margin: 0; max-width: 72ch; }
      .foot strong { color: #fff; white-space: nowrap; }
      .foot nav { display: flex; flex-wrap: wrap; gap: .1rem 1.6rem; padding-bottom: 1.2rem; border-bottom: 1px solid var(--soft); }
      .foot nav a { padding: .4rem 0; }
      @media (max-width: 30rem) {
        .bar nav { gap: 0 1.15rem; font-size: 1rem; }
      }`;

/**
 * The hand-written pages (`home.html`, `404.html`) carry the shared styles and
 * the bar between marker comments, and `npm run build:content` keeps both
 * current, the same way it keeps every generated page current.
 */
const REGIONS = [
  ['      /* shared: scripts/site-style.mjs writes this block */\n', '\n      /* end shared */', () => SHARED],
  ['    <!-- bar: scripts/site-style.mjs writes this block -->\n', '\n    <!-- end bar -->', () => `    ${BAR}`],
];
export const withShared = (html, name) =>
  REGIONS.reduce((page, [open, close, text]) => {
    const from = page.indexOf(open);
    const to = page.indexOf(close);
    if (from === -1 || to < from - 1) throw new Error(`${name} has lost a marker: ${open.trim()}`);
    return page.slice(0, from + open.length) + text() + page.slice(to);
  }, html);
