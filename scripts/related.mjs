/**
 * "Keep reading": the links every guide and every hand story ends on.
 *
 * In December 2026 Search Console held sixteen pages as "Discovered, currently
 * not indexed". Most hand stories were linked only from the blog index, and the
 * guides never linked a story at all. A page a site hardly links to is a page
 * it says hardly matters, so each guide now names the guides and the hands that
 * go with it, each story names its guides, and every story links the two either
 * side of it by date, which leaves no post without a link from another.
 *
 * The picks are by subject and written down. A post nobody has picked guides
 * for (GoSocially commits them without asking) falls back on the app it hands
 * off to, so a new post is never an orphan. Adding it to STORIES is a
 * refinement rather than a chore.
 */
import { GUIDES } from './pages.mjs';

/** For each guide: three other guides, then two hands. The hands are slugs. */
const FROM_GUIDE = {
  '/running-bad': [['/win-rate', '/bankroll', '/tilt'], ['i-fought-the-law', 'three-coolers-and-a-fold']],
  '/bankroll': [['/buy-in', '/running-bad', '/win-rate'], ['the-loss-is-complete', 'i-fought-the-law']],
  '/pot-odds': [['/buy-in', '/win-rate', '/running-bad'], ['seven-diamonds-left', 'she-told-me-she-had-queens']],
  '/tilt': [['/running-bad', '/bankroll', '/win-rate'], ['the-loss-is-complete', 'the-fold-that-wouldve-won']],
  '/win-rate': [['/running-bad', '/bankroll', '/spreadsheet'], ['i-fought-the-law', 'the-2-dollar-limp-that-cost-400']],
  '/buy-in': [['/bankroll', '/chip-values', '/win-rate'], ['the-loss-is-complete', 'the-2-dollar-limp-that-cost-400']],
  '/chip-values': [['/home-game', '/buy-in', '/pot-odds'], ['1-in-34700-bomb-pot-straight-flush', 'she-told-me-she-had-queens']],
  '/home-game': [['/chip-values', '/buy-in', '/spreadsheet'], ['1-in-34700-bomb-pot-straight-flush', 'kings-into-a-runner-runner-straight']],
  '/spreadsheet': [['/poker-tracker-vs-spreadsheet', '/gambling-log', '/win-rate'], ['i-won-it-and-tagged-it-misplayed', 'i-fought-the-law']],
  '/gambling-log': [['/spreadsheet', '/poker-tracker-vs-spreadsheet', '/bankroll'], ['three-coolers-and-a-fold', 'a-set-into-broadway']],
  '/poker-tracker-vs-spreadsheet': [['/spreadsheet', '/win-rate', '/gambling-log'], ['i-won-it-and-tagged-it-misplayed', 'a-set-into-broadway']],
};

/** For each hand story, the guides behind it. */
const STORIES = {
  '1-in-34700-bomb-pot-straight-flush': ['/pot-odds', '/home-game'],
  'the-fold-that-wouldve-won': ['/pot-odds', '/tilt'],
  'the-2-dollar-limp-that-cost-400': ['/buy-in', '/pot-odds'],
  'she-told-me-she-had-queens': ['/pot-odds', '/win-rate'],
  'seven-diamonds-left': ['/pot-odds', '/running-bad'],
  'i-won-it-and-tagged-it-misplayed': ['/pot-odds', '/spreadsheet'],
  'i-fought-the-law': ['/win-rate', '/running-bad'],
  'the-loss-is-complete': ['/bankroll', '/tilt'],
  'three-coolers-and-a-fold': ['/tilt', '/running-bad'],
  'a-set-into-broadway': ['/running-bad', '/gambling-log'],
  'kings-into-a-runner-runner-straight': ['/running-bad', '/bankroll'],
};

/** A post with no picks of its own, by the app it ends on. */
const FALLBACK = {
  log: ['/running-bad', '/win-rate'],
  tiltproof: ['/pot-odds', '/buy-in'],
  untilt: ['/tilt', '/bankroll'],
};

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const guide = (slug) => {
  const found = GUIDES.find(([href]) => href === slug);
  if (!found) throw new Error(`scripts/related.mjs names a guide that does not exist: ${slug}`);
  return found;
};
/**
 * A story by the question it answers, where it has one. "The loss is complete"
 * is the right headline over the story and tells nobody choosing a link, or a
 * crawler reading one, that it is about stop losses.
 */
export const linkTitle = (post) => post.searchTitle ?? post.title;
const story = (post) => [post.path, linkTitle(post)];

/** Styles for the block, on top of the shared ones. */
export const RELATED_STYLE = `
      .related { max-width: 44rem; display: block; }
      .related h2 { margin: 0; font: 600 clamp(1.4rem, 2.2vw, 1.75rem)/1.15 var(--serif); }
      .related ul { list-style: none; margin: .8rem 0 0; padding: 0; display: block; }
      .related li { border-top: 1px solid var(--rule); }
      .related li a { display: block; padding: .7rem 0; font-weight: 600; }`;

const render = (links) => `      <section class="related" aria-label="Keep reading">
        <h2>Keep reading</h2>
        <ul>
${links.map(([href, label]) => `          <li><a href="${href}">${escape(label)}</a></li>`).join('\n')}
        </ul>
      </section>`;

/** The block for a guide, or nothing for a page that is not one. `posts` are the live ones. */
export const relatedToGuide = (slug, posts) => {
  if (!GUIDES.some(([href]) => href === slug)) return '';
  if (!FROM_GUIDE[slug]) throw new Error(`scripts/related.mjs has no links for ${slug}`);
  const [guides, stories] = FROM_GUIDE[slug];
  return render([
    ...guides.map(guide),
    ...stories.map((name) => {
      const post = posts.find((candidate) => candidate.slug === name);
      if (!post) throw new Error(`scripts/related.mjs: ${slug} names a post that is not live: ${name}`);
      return story(post);
    }),
  ]);
};

/** The block for a post: its guides, then its neighbors by date, the ends joined up. */
export const relatedToPost = (post, posts) => {
  const at = posts.findIndex((candidate) => candidate.slug === post.slug);
  const around = [posts[(at + 1) % posts.length], posts[(at - 1 + posts.length) % posts.length]];
  const others = [...new Set(around)].filter((other) => other.slug !== post.slug);
  return render([...(STORIES[post.slug] ?? FALLBACK[post.next]).map(guide), ...others.map(story)]);
};
