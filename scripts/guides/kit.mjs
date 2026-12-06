/**
 * What the guides share beyond the page shell: the closing card, the link out
 * to the variance calculator, and the formatting the calculators print with.
 *
 * The shell itself (head, mark, footer, styles) stays in
 * `scripts/build-content.mjs`, which renders every page. This file exists so
 * the guide modules beside it can be written without importing that script,
 * which runs as soon as it is loaded.
 */

/** The one call to action each page ends on, after it has answered the question. */
export const next = ({ verb, name, href, what }) => `      <section>
        <div class="next">
          <span class="verb">${verb}</span>
          <span class="name">${name}</span>
          <p>${what}</p>
          <p><a href="${href}">${href.startsWith('/') ? `log.poker${href.replace(/\/$/, '')}` : href.replace('https://', '')}</a></p>
        </div>
      </section>`;

/**
 * Untilt's variance calculator, which is the one this family has.
 *
 * Kevin chose untilt.poker as its home (2026-12-06), so Log links to it rather
 * than building a second one to compete with it in search. The address carries
 * the slash because that page is a directory and its canonical names it so.
 */
export const VARIANCE_CALCULATOR = 'https://untilt.poker/variance-calculator/';

export const varianceLink = (what) => `        <p class="aside">
          <strong>Check your variance.</strong> ${what}
          <a href="${VARIANCE_CALCULATOR}">The poker variance calculator</a>
          on untilt.poker draws it for your own win rate and swings.
        </p>`;

/** `1,234` */
export const whole = (value) => Math.round(value).toLocaleString('en-US');

/** `$1,234` or `$0.25`: cents only when there are cents. */
export const dollars = (value) => {
  const cents = Math.round(value * 100);
  const fixed = cents % 100 === 0 ? 0 : 2;
  return `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: fixed, maximumFractionDigits: fixed })}`;
};

/** One decimal place, trimmed: `3.8`, `12`. */
export const one = (value) => {
  const text = (Math.round(value * 10) / 10).toFixed(1);
  return text.endsWith('.0') ? text.slice(0, -2) : text;
};

/**
 * A function's own source, for a page's inline script.
 *
 * The calculators prerender their default answer here, at build time, and
 * recompute it in the browser as the inputs change. Both must be the same
 * arithmetic, so the browser gets the very functions the build ran rather than
 * a second copy typed into a string.
 */
export const source = (...fns) => fns.map((fn) => fn.toString()).join('\n');
