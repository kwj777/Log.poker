/**
 * Writes content/blog/published.txt: the posts that are live today, one per
 * line, oldest first.
 *
 * The file is not read by the build. It exists so the daily publish-blog
 * workflow has something to commit on the morning a post comes due, because a
 * commit to main is what makes Netlify rebuild, and the rebuild is what puts a
 * post dated today on the site (`readPosts` leaves later dates out). On a day
 * with no new post the file is unchanged and nothing is committed.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { readPosts } from './posts.mjs';

const POSTS = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'content', 'blog');
const live = readPosts(POSTS).reverse().map((post) => `${post.date} ${post.slug}`);
writeFileSync(join(POSTS, 'published.txt'), `${live.join('\n')}\n`);
console.log(`${live.length} posts live`);
