/**
 * The pages the site has, named once.
 *
 * Two generators need this list and they used to have half of it each:
 * `build-content.mjs` carried the guide titles for the cross-links at the foot
 * of every guide, and nothing else knew them. The sitemap page needs the same
 * four with the same names, and a second copy of a list is a list that goes
 * wrong in one place -- which is the argument that put the guides in a
 * generator to begin with.
 *
 * **What is here is what a person can be sent to.** The addresses that exist
 * and are not pages stay out, on the same reasoning `public/sitemap.xml`
 * gives for leaving them out of the XML: `/chip` is noindex, `/apps` is a 301,
 * and the prerendered routes under `/app/` are one document canonicalizing onto
 * `/app/`. The blog is not here either, because its posts are read from
 * `content/blog` at build time and a list of them typed here would be stale
 * the next time somebody published one.
 */

/**
 * The front door, the app and who makes them, in the order somebody arriving
 * wants them.
 *
 * The app's address carries its trailing slash because the app is a directory:
 * Netlify answers `/app` with a 301 to `/app/` before netlify.toml is read, so
 * `/app/` is the page and `/app` only a way to it.
 */
export const TOP = [
  ['/', 'The three apps'],
  ['/app/', 'Log, the session log'],
  ['/about', 'About Log'],
];

/**
 * The guides.
 *
 * The first four are the original guides, in the order somebody meets the
 * questions: whether the last month means anything, then how much money it
 * takes, then the arithmetic at the table, then what it costs to lose your
 * temper. The six after them came with the SEO update of 2026-12-06: the
 * numbers a player tracks, then the home game, then the record itself. The
 * last, the comparison with a spreadsheet (2026-12-21), answers the question
 * people ask an assistant before any of these: which tracker to use at all.
 */
export const GUIDES = [
  ['/running-bad', 'Running bad or playing bad'],
  ['/bankroll', 'How big a bankroll'],
  ['/pot-odds', 'Pot odds and outs'],
  ['/tilt', 'Tilt'],
  ['/win-rate', 'bb/100 and hourly rate'],
  ['/buy-in', 'How much to buy in for'],
  ['/chip-values', 'Poker chip values'],
  ['/home-game', 'How to host a poker night'],
  ['/spreadsheet', 'Free poker spreadsheet'],
  ['/gambling-log', 'A gambling log for taxes'],
  ['/poker-tracker-vs-spreadsheet', 'Tracker app or spreadsheet'],
];

/**
 * Each guide's share card, drawn by `scripts/build-og.mjs` into
 * `public/og/<slug>.png` in the style of the front door's.
 *
 * Until 2026-12-06 every guide shared the front door's card, so a link to the
 * chip calculator unfurled as a picture about three apps. A card of its own
 * says what the link is.
 */
export const GUIDE_CARDS = {
  '/running-bad': {
    title: 'Running bad, or playing bad?',
    subtitle: 'How to read a poker downswing, with the arithmetic shown.',
  },
  '/bankroll': {
    title: 'Poker bankroll management',
    subtitle: 'How many buy-ins you need, and why it depends on your win rate.',
  },
  '/pot-odds': {
    title: 'Pot odds, outs, and the rule of 4',
    subtitle: 'The exact equities, and the condition almost nobody states.',
  },
  '/tilt': {
    title: 'Tilt is a state before it is a decision',
    subtitle: 'The hand costs one pot. The two hours after it cost more.',
  },
  '/win-rate': {
    title: 'bb/100 and hourly rate, explained',
    subtitle: 'A win rate calculator, and how many hours before the number means anything.',
  },
  '/buy-in': {
    title: 'How much to buy in for',
    subtitle: 'At 1/2, 1/3 and a home game, plus rebuys, top-ups and your bankroll.',
  },
  '/chip-values': {
    title: 'Poker chip values for a home game',
    subtitle: 'What each color is worth, and the stack every player starts with.',
  },
  '/home-game': {
    title: 'How to host a poker night',
    subtitle: 'Chips, buy-ins, a blind structure, house rules, and settling up.',
  },
  '/spreadsheet': {
    title: 'A free poker results spreadsheet',
    subtitle: 'Download it, track every session, and move into the app when you want to.',
  },
  '/gambling-log': {
    title: 'A gambling log for taxes',
    subtitle: 'What the IRS asks you to record for each session, and an easy way to keep it.',
  },
  '/poker-tracker-vs-spreadsheet': {
    title: 'A poker tracker app or a spreadsheet?',
    subtitle: 'What each one does, side by side, and when a spreadsheet is enough.',
  },
};

/**
 * Log's App Store ID, the number every App Store address carries.
 *
 * It is the same number `eas.json` submits under, and a test holds the two
 * together. It is a fact about the app rather than about whoever submits it,
 * so it is public in every link to the listing and belongs here, where the
 * generated pages can reach it.
 *
 * It went on the site the day Log 1.0 was approved (2026-09-29) and not
 * before, because App Review opens the marketing URL and a download link to
 * an app that is not in the store yet is an easy rejection.
 */
export const APP_STORE_ID = '6814843842';

/** The listing itself. apps.apple.com resolves the bare ID to it. */
export const APP_STORE_URL = `https://apps.apple.com/app/id${APP_STORE_ID}`;

/**
 * Safari's Smart App Banner: on an iPhone it offers the app from the top of
 * the page, and says Open instead once the app is installed. Every other
 * browser ignores it.
 *
 * It goes on the marketing pages only, never on the app under `/app`. That is
 * where `/claim` spends a single-use handoff code for the family pass, and a
 * banner whose Open button leaves the page for the native app would leave the
 * code unspent and the pass on the web.
 */
export const APP_STORE_BANNER = `<meta name="apple-itunes-app" content="app-id=${APP_STORE_ID}" />`;

/**
 * Log's Google Play package, which is also its address on Play.
 *
 * It is `expo.android.package` in `app.json`, and a test holds the two
 * together. Play never lets a package name change, so this is permanent.
 *
 * It went on the site once Log was live in production on Google Play
 * (2026-10-24), for the same reason the App Store ID waited for approval.
 *
 * There is no Android counterpart to the Safari banner here. Chrome's nearest
 * thing is `related_applications` with `prefer_related_applications` in the web
 * manifest, and that manifest belongs to the app under `/app`: it would swap
 * the app's own install prompt for a trip to Play, the same stranding the
 * banner is kept off `/app` to avoid.
 */
export const PLAY_PACKAGE = 'poker.log.app';

/** The listing itself. */
export const PLAY_URL = `https://play.google.com/store/apps/details?id=${PLAY_PACKAGE}`;

/**
 * The two store badges, side by side under "Get the log". Each is the store's
 * own artwork, unaltered, served from /badges so the page fetches nothing from
 * anywhere else. They render at the same height, as Google's badge guidelines
 * ask, and the gap between them is the clear space both guidelines want.
 */
export const STORE_BADGES = `<p class="stores">
          <a class="store" href="${APP_STORE_URL}">
            <img src="/badges/app-store.svg" width="144" height="48" alt="Download on the App Store" />
          </a>
          <a class="store" href="${PLAY_URL}">
            <img src="/badges/google-play.svg" width="162" height="48" alt="Get it on Google Play" />
          </a>
        </p>`;

/**
 * The share card for the front door and the privacy notice. The guides have
 * cards of their own, in `GUIDE_CARDS` above.
 *
 * The blog index and every post have a card of their own. These pages had
 * none, so a link to the front door or to a guide unfurled with no picture at
 * all. `scripts/build-og.mjs` draws this one from the words below, and the PNG
 * is committed under `public/og` like the others, for the same reason: a
 * deploy never depends on a rasterizer.
 */
export const HOME_CARD = {
  name: 'home',
  title: 'Be the LOG. Learn, Observe, Ground.',
  subtitle: 'Three poker apps for the part that is not the cards: the odds, the record, and the tilt.',
  alt: 'Log: three poker apps for the part that is not the cards',
};
