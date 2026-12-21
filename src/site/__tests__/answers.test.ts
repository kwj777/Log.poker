import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Answer-ready pages, checked as published.
 *
 * An assistant quoting log.poker quotes the first thing a page says, believes
 * the date it is given, and wants to know who said it. So every guide opens on
 * a short answer of forty to sixty words, carries a byline that names a real
 * person and links to the page that says who he is, and shows the same "last
 * updated" date its structured data and the sitemap give. Where a page has a
 * questions section, its FAQPage data is that section, word for word.
 *
 * Each of those is a pair of things that can drift apart quietly: a date
 * moved in one place and not the other, or an answer edited on the page and
 * left stale in the data. Reading the published HTML back is what catches it.
 */

const ROOT = join(__dirname, '..', '..', '..');
const read = (...parts: string[]): string => readFileSync(join(ROOT, ...parts), 'utf8');

const GUIDES = [
  '/running-bad',
  '/bankroll',
  '/pot-odds',
  '/tilt',
  '/win-rate',
  '/buy-in',
  '/chip-values',
  '/home-game',
  '/spreadsheet',
  '/gambling-log',
  '/poker-tracker-vs-spreadsheet',
] as const;

/** Every generated page that carries a byline: the guides and the about page. */
const BYLINED = [...GUIDES, '/about'] as const;

const page = (slug: string): string => read('public', `${slug.slice(1)}.html`);
const home = read('public', 'home.html');
const sitemap = read('public', 'sitemap.xml');

const text = (html: string): string =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/&middot;/g, '\u00b7')
    .replace(/&divide;/g, '\u00f7')
    .replace(/&times;/g, '\u00d7')
    .replace(/&sup2;/g, '\u00b2')
    .replace(/&cent;/g, '\u00a2')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

const words = (html: string): number => text(html).split(' ').length;

type Json = Record<string, unknown>;

const blocks = (html: string): Json[] =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
    (match) => JSON.parse(match[1] as string) as Json,
  );

/** Every node, whether the page wrote one object per block or an @graph. */
const nodes = (html: string): Json[] =>
  blocks(html).flatMap((block) => (Array.isArray(block['@graph']) ? (block['@graph'] as Json[]) : [block]));

const lastmod = (url: string): string | undefined => {
  const entry = sitemap.split('<url>').find((chunk) => chunk.includes(`<loc>${url}</loc>`));
  return entry === undefined ? undefined : /<lastmod>([^<]+)<\/lastmod>/.exec(entry)?.[1];
};

/** The questions section and its FAQPage node, compared question by question. */
const expectFaqMatches = (html: string): void => {
  const section = /<section class="faq" id="faq">([\s\S]*?)<\/section>/.exec(html)?.[1] as string;
  expect(section).toBeDefined();
  const visible = [...section.matchAll(/<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)].map((match) => ({
    q: text(match[1] as string),
    a: text(match[2] as string),
  }));
  const faq = nodes(html).find((node) => node['@type'] === 'FAQPage');
  expect(faq).toBeDefined();
  const data = (faq?.mainEntity as Json[]).map((question) => ({
    q: question.name,
    a: (question.acceptedAnswer as Json).text,
  }));
  expect(visible.length).toBeGreaterThanOrEqual(3);
  expect(data).toEqual(visible);
};

describe('every guide opens on a short answer', () => {
  it.each(GUIDES)('%s answers in forty to sixty words, straight after its header', (slug) => {
    const html = page(slug);
    const after = html.slice(html.indexOf('</header>'));
    const answer = /^<\/header>\s*<p class="answer">([\s\S]*?)<\/p>/.exec(after);
    expect(answer).not.toBeNull();
    const count = words(answer?.[1] as string);
    expect(count).toBeGreaterThanOrEqual(40);
    expect(count).toBeLessThanOrEqual(60);
  });

  it.each(GUIDES)('%s asks its section headings as questions, mostly', (slug) => {
    const headings = [...page(slug).matchAll(/<h2>([^<]+)<\/h2>/g)].map((match) => match[1] as string);
    const questions = headings.filter((heading) => heading.endsWith('?'));
    expect(questions.length).toBeGreaterThanOrEqual(Math.ceil(headings.length / 2));
  });

  it('and so does the front door, before the three apps', () => {
    const answer = /<div class="answer">([\s\S]*?)<\/div>/.exec(home);
    expect(answer).not.toBeNull();
    expect(home.indexOf('<div class="answer">')).toBeLessThan(home.indexOf('<section id="apps">'));
    const count = words(answer?.[1] as string);
    expect(count).toBeGreaterThanOrEqual(40);
    expect(count).toBeLessThanOrEqual(60);
  });
});

describe('every page says who wrote it and when', () => {
  it.each(BYLINED)('%s names Kevin and links to the about page', (slug) => {
    const html = page(slug);
    expect(html).toContain('<p class="byline">By <a href="/about">Kevin</a>');
    const article = blocks(html)[0] as Json;
    expect(article.author).toMatchObject({ '@type': 'Person', name: 'Kevin', url: 'https://log.poker/about' });
  });

  it.each(BYLINED)('%s shows the date its data and the sitemap give', (slug) => {
    const html = page(slug);
    const shown = /<p class="byline">[\s\S]*?<time datetime="([^"]+)">([^<]+)<\/time>/.exec(html);
    const modified = (blocks(html)[0] as Json).dateModified;
    expect(shown?.[1]).toBe(modified);
    expect(lastmod(`https://log.poker${slug}`)).toBe(modified);
    // And in words a person reads the same way: 21 December 2026.
    const [year, month, day] = (modified as string).split('-').map(Number);
    const long = new Date(Date.UTC(year as number, (month as number) - 1, day)).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
    expect(shown?.[2]).toBe(long);
  });

  it('the front door too, in its footer', () => {
    const webpage = nodes(home).find((node) => node['@type'] === 'WebPage') as Json;
    expect(webpage).toBeDefined();
    expect(home).toContain(`Last updated <time datetime="${webpage.dateModified as string}">`);
    expect(lastmod('https://log.poker/')).toBe(webpage.dateModified);
    expect(webpage.author).toMatchObject({ name: 'Kevin', url: 'https://log.poker/about' });
    expect(home).toContain('<a href="/about">Kevin</a>');
  });

  it('every guide links the about page from its footer', () => {
    for (const slug of GUIDES) expect(page(slug)).toContain('<a href="/about">About</a>');
  });

  it('the about page says who Kevin is, as Lunar Web Studio does', () => {
    const about = page('/about');
    expect(about).toContain('<link rel="canonical" href="https://log.poker/about" />');
    expect(about).toMatch(/Lunar Web Studio/);
    expect(about).toMatch(/Austin, Texas/);
    expect(about).toContain('mailto:support@log.poker');
    const data = blocks(about)[0] as Json;
    expect(data['@type']).toBe('AboutPage');
    expect(data.mainEntity).toMatchObject({ '@type': 'Organization', name: 'Log', founder: { name: 'Kevin' } });
  });
});

describe('a questions section is its FAQPage data, word for word', () => {
  it.each(['/bankroll', '/win-rate', '/spreadsheet', '/poker-tracker-vs-spreadsheet'])('%s', (slug) => {
    expectFaqMatches(page(slug));
  });

  it('on the front door', () => {
    expectFaqMatches(home);
  });

  it('and the front door keeps its structured data in one block', () => {
    // site.test.ts reads the Organization and WebSite from this block; the
    // FAQPage, WebPage and SoftwareApplication sit in the same @graph.
    expect(blocks(home)).toHaveLength(1);
    const app = nodes(home).find((node) => node['@type'] === 'SoftwareApplication') as Json;
    expect(app).toMatchObject({ name: 'Log', url: 'https://log.poker/app/' });
  });
});

describe('the comparison names no other app', () => {
  it('compares Log with a spreadsheet, which this repository can check', () => {
    const html = page('/poker-tracker-vs-spreadsheet');
    expect(html).toContain('href="/spreadsheet"');
    // Every link out is to this site, the family, or the helpline.
    const hosts = [...html.matchAll(/href="https?:\/\/([^/"]+)/g)].map((match) => match[1]);
    for (const host of hosts) {
      expect(['log.poker', 'apps.apple.com', 'play.google.com', 'tiltproof.poker', 'untilt.poker', 'lunarwebstudio.com', 'gamblingtherapy.org']).toContain(host);
    }
  });
});
