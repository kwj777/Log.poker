/**
 * What a blog post is, for everything that has to agree about one.
 *
 * `scripts/build-blog.mjs` renders the pages and `scripts/build-og.mjs` draws
 * the share cards, and both need the same answers: where a post lives, what it
 * is called, when it went out, and what URL it will be read at. That is a
 * model rather than a detail of either build, so it lives here and neither one
 * gets to have its own opinion about a date or a slug.
 *
 * The file name carries the date and the URL, and the front matter carries the
 * rest. Every complaint names the file it came from, because these are read at
 * build time by somebody who has just written a post and wants to know which
 * line of it is wrong.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const SITE = 'https://log.poker';

/**
 * Who writes the guides and the blog, named the way Lunar Web Studio's own about page
 * names him: Kevin, who builds the studio's apps. `/about` says the rest.
 *
 * A byline is a claim like any other on these pages, so it names a real person
 * and links to a page that says who he is, rather than a pen name or "the Log
 * team", which is one person.
 */
export const AUTHOR = {
  '@type': 'Person',
  name: 'Kevin',
  url: `${SITE}/about`,
  worksFor: { '@type': 'Organization', name: 'Lunar Web Studio', url: 'https://lunarwebstudio.com/' },
};
/**
 * The blog index, with its trailing slash, and every post under it gets one
 * too. Each is a directory with an index.html in it, and Netlify answers the
 * bare form of a directory with a 301 to the slashed one before any rule in
 * netlify.toml is read. So `/blog` and `/blog/<slug>` were never the pages,
 * only redirects to them, and a canonical, a sitemap entry or a link naming
 * them pointed every crawler at a redirect first. (In November 2026 Search
 * Console listed every post as discovered but not yet crawled.)
 */
export const BLOG = `${SITE}/blog/`;
export const TITLE = 'The Log Blog';
export const TAGLINE =
  'Notes from the three apps: what the numbers can tell you, what they cannot, and the part of the game that is not the cards.';

/**
 * `<YYYY-MM-DD>-<slug>.md`, or `<slug>.md` with a `date:` line in the front
 * matter. The first is how posts here were written by hand; the second is how
 * GoSocially commits the weekly posts it drafts and Kevin approves, the same
 * shape it writes to every other product blog. Either way the slug is the URL.
 */
const FILENAME = /^(?:(\d{4}-\d{2}-\d{2})-)?([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Every front matter key a post may set. An unknown one is a typo, and throws.
 *
 * searchTitle and searchDescription are what a search result shows: the <title>,
 * the meta description and the share card. A story title ("She told me she had
 * queens") is the right h1 for somebody already reading and matches nothing
 * anybody types, so a post can name the question the hand answers for search
 * and keep the story on the page. Both fall back to title and description.
 */
const FIELDS = new Set(['title', 'description', 'date', 'searchTitle', 'searchDescription', 'updated', 'draft', 'next']);

/**
 * The one app each post hands off to, after it has finished its argument.
 *
 * The guides settled this shape first and the blog follows it: one call to
 * action per page, chosen to match what the page is actually about, rather
 * than a row of three on everything. A post that hands off to TiltProof is a
 * post with a mistake in it worth drilling, and a post that hands off to
 * Untilt is one about the walk back to baseline. Most posts are neither, and
 * the honest answer for those is Log, which is also the default.
 *
 * The copy is the guides' copy, word for word, because it already says how
 * much of each app is free, which is the half of the price rule that is easy
 * to lose. See README, "The copy rule, and its second half".
 */
export const HANDOFFS = {
  log: {
    verb: 'Observe',
    name: 'Log',
    href: '/app/',
    what:
      'Log is free, all of it, and works offline with no account. Nothing you log leaves your device unless you sign in to carry it to another one.',
  },
  tiltproof: {
    verb: 'Learn',
    name: 'TiltProof',
    href: 'https://tiltproof.poker',
    what:
      'Drills that make the count automatic: real spots, an answer marked against a hand evaluator rather than a table somebody typed up, and the exact equity shown next to what you said. The early levels and the whole glossary are free. The point is to stop needing the shortcut.',
  },
  untilt: {
    verb: 'Ground',
    name: 'Untilt',
    href: 'https://untilt.poker',
    what:
      'Short guided sessions written for poker players rather than adapted from something else: before you sit down, between the hands, and after the last one. The at-the-table resets are free, permanently, because the moment you need one is not the moment to be asked for a card.',
  },
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT_MONTHS = MONTHS.map((month) => month.slice(0, 3));
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** A date is a day, so it becomes a moment at noon UTC and no reader shifts it. */
export const at = (date) => new Date(`${date}T12:00:00Z`);

/** 3 September 2026. Spelled out here rather than left to a host's locale data. */
export const longDate = (date) => {
  const day = at(date);
  return `${day.getUTCDate()} ${MONTHS[day.getUTCMonth()]} ${day.getUTCFullYear()}`;
};

/** RFC 822, which is what a feed reader parses. */
export const feedDate = (date) => {
  const day = at(date);
  const dayOfMonth = String(day.getUTCDate()).padStart(2, '0');
  return `${SHORT_DAYS[day.getUTCDay()]}, ${dayOfMonth} ${SHORT_MONTHS[day.getUTCMonth()]} ${day.getUTCFullYear()} 12:00:00 GMT`;
};

/**
 * One file in, one post out. `render` turns the Markdown body into HTML, and
 * is left out by anything that only needs to know what the post is: the share
 * cards do not care how a paragraph is marked up.
 */
export const parsePost = (filename, source, render) => {
  const named = FILENAME.exec(filename);
  if (!named) throw new Error(`${filename}: name a post <YYYY-MM-DD>-<slug>.md or <slug>.md, lowercase`);
  const [, dateInName, slug] = named;

  const split = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(source);
  if (!split) throw new Error(`${filename}: needs a --- front matter block, then the post`);

  const fields = {};
  for (const line of split[1].split('\n')) {
    if (!line.trim()) continue;
    const field = /^([a-zA-Z]+):\s*(.*)$/.exec(line);
    if (!field) throw new Error(`${filename}: cannot read front matter line "${line}"`);
    if (!FIELDS.has(field[1])) throw new Error(`${filename}: unknown front matter "${field[1]}"`);
    fields[field[1]] = field[2].trim().replace(/^(['"])([\s\S]*)\1$/, '$2');
  }
  if (dateInName && fields.date && fields.date !== dateInName) {
    throw new Error(`${filename}: the name says ${dateInName} and the front matter says ${fields.date}`);
  }
  const date = dateInName ?? fields.date;
  if (!date) throw new Error(`${filename}: needs a date, in the name or as date: YYYY-MM-DD`);
  if (!DAY.test(date) || at(date).toISOString().slice(0, 10) !== date) throw new Error(`${filename}: ${date} is not a real date`);
  for (const required of ['title', 'description']) {
    if (!fields[required]) throw new Error(`${filename}: needs a ${required}`);
  }
  if (fields.updated && at(fields.updated).toISOString().slice(0, 10) !== fields.updated) {
    throw new Error(`${filename}: updated ${fields.updated} is not a real date`);
  }
  if (fields.next && !HANDOFFS[fields.next]) {
    throw new Error(`${filename}: next must be one of ${Object.keys(HANDOFFS).join(', ')}`);
  }

  return {
    file: filename,
    slug,
    date,
    updated: fields.updated ?? null,
    title: fields.title,
    description: fields.description,
    searchTitle: fields.searchTitle ?? null,
    searchDescription: fields.searchDescription ?? null,
    draft: fields.draft === 'true',
    next: fields.next ?? 'log',
    url: `${BLOG}${slug}/`,
    path: `/blog/${slug}/`,
    markdown: split[2],
    body: render ? render(split[2], filename) : null,
  };
};

/**
 * Today in US Central, which is the day a post dated today goes live.
 *
 * GoSocially commits a month of posts at once, each dated for its Tuesday, so
 * a post with a later date is in the repository before it is on the site. The
 * build leaves it out until its day, and the daily publish-blog workflow
 * redeploys on that morning so it appears. BLOG_TODAY pins the day, for the
 * tests and for reading next week's post before it ships:
 *
 *     BLOG_TODAY=2027-01-05 npm run build:blog -- .preview
 */
export const today = () =>
  process.env.BLOG_TODAY ||
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

/** Newest first, which is the order the index and the feed both want. */
export const readPosts = (dir, render) => {
  if (!existsSync(dir)) return [];
  const due = today();
  const posts = readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .map((name) => parsePost(name, readFileSync(join(dir, name), 'utf8'), render))
    .filter((post) => !post.draft && post.date <= due)
    .sort((a, b) => (a.date === b.date ? (a.slug < b.slug ? 1 : -1) : a.date < b.date ? 1 : -1));

  const slugs = new Set();
  for (const post of posts) {
    if (slugs.has(post.slug)) throw new Error(`two posts claim /blog/${post.slug}`);
    slugs.add(post.slug);
  }
  return posts;
};

/** The figure a post inlines, which is also the hand its share card opens on. */
export const figureOf = (post) => /^:::\s*figure\s+(\S+)\s*$/m.exec(post.markdown)?.[1] ?? null;

/** The first stat a post sets, which is what a card with no hand opens on instead. */
export const statOf = (post) => /^:::\s*stat\s+(.+?)\s*$/m.exec(post.markdown)?.[1] ?? null;
