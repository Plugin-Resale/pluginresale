import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { marked } from "marked";

// Blog posts live in content/blog/<slug>.md. Each file starts with a front matter block:
//
// ---
// title: Is it legal to resell a plugin license?
// description: One or two sentences, used for search engines and the blog index.
// date: 2026-09-24
// updated: 2026-10-02   (optional)
// image: /blog/<slug>/photo.jpg   (optional, a photo in public/: used for the link preview)
// focus: 50% 72%   (optional, a CSS object-position: which part of the photo the blog cards keep
//                    when they crop it to their 3:2 frame; default 50% 30%)
// developer: fabfilter   (optional, a developer slug: the post is linked from that developer page)
// ---
//
// Photos inside a post are plain Markdown images, or a <figure> with a <figcaption>,
// pointing at files in public/blog/<slug>/.
//
// Blog cards show a small copy of `image`, made at build time by scripts/blog-thumbs.mjs, which
// writes public/blog-thumbs/<slug>.jpg and lists them in content/blog/thumbs.json (neither is
// committed). A post without a thumbnail there has `thumb: null`.
//
// Files whose name starts with "_" are drafts and are not published.
// A post with a date in the future is scheduled: it stays hidden (404, not in the index)
// until that day, Paris time, then appears on its own without a redeploy.

const BLOG_DIR = path.join(process.cwd(), "content", "blog");
const THUMBS_FILE = path.join(BLOG_DIR, "thumbs.json");

export type PostMeta = {
  slug: string;
  title: string;
  description: string;
  date: string;
  updated: string | null;
  image: string | null;
  thumb: string | null;
  focus: string | null;
  developer: string | null;
  readingMinutes: number;
};

export type Post = PostMeta & { html: string };

function parseFrontMatter(file: string, source: string) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source);
  if (!match) throw new Error(`${file}: missing front matter`);

  const fields: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const sep = line.indexOf(":");
    if (sep === -1) continue;
    fields[line.slice(0, sep).trim()] = line
      .slice(sep + 1)
      .trim()
      .replace(/^(["'])(.*)\1$/, "$2");
  }

  for (const key of ["title", "description", "date"]) {
    if (!fields[key]) throw new Error(`${file}: missing "${key}" in front matter`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fields.date)) {
    throw new Error(`${file}: date must be YYYY-MM-DD`);
  }
  if (fields.image && !/^\/blog\/[a-z0-9-]+\/[a-z0-9-]+\.(jpg|jpeg|png)$/.test(fields.image)) {
    throw new Error(`${file}: image must be a path like /blog/<slug>/photo.jpg`);
  }
  if (fields.focus && !/^\d{1,3}% \d{1,3}%$/.test(fields.focus)) {
    throw new Error(`${file}: focus must be two percentages like 50% 72%`);
  }

  return { fields, body: source.slice(match[0].length) };
}

type Thumbs = Record<string, string>;

// The thumbnail manifest, { "<slug>": "/blog-thumbs/<slug>.jpg" }. Missing or unreadable (the
// build script did not run, or sharp was not there) means no thumbnails, never an error.
async function readThumbs(): Promise<Thumbs> {
  try {
    const parsed: unknown = JSON.parse(await readFile(THUMBS_FILE, "utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const thumbs: Thumbs = {};
    for (const [slug, file] of Object.entries(parsed)) {
      if (typeof file === "string" && /^\/blog-thumbs\/[a-z0-9-]+\.jpg$/.test(file)) {
        thumbs[slug] = file;
      }
    }
    return thumbs;
  } catch {
    return {};
  }
}

async function readPost(
  slug: string,
  thumbs: Thumbs,
): Promise<{ meta: PostMeta; body: string } | null> {
  let source: string;
  try {
    source = await readFile(path.join(BLOG_DIR, `${slug}.md`), "utf8");
  } catch {
    return null;
  }

  const { fields, body } = parseFrontMatter(`${slug}.md`, source);
  const words = body.split(/\s+/).filter(Boolean).length;

  return {
    meta: {
      slug,
      title: fields.title,
      description: fields.description,
      date: fields.date,
      updated: fields.updated || null,
      image: fields.image || null,
      thumb: thumbs[slug] ?? null,
      focus: fields.focus || null,
      developer: fields.developer || null,
      readingMinutes: Math.max(1, Math.round(words / 230)),
    },
    body,
  };
}

// Today's date in Paris, as YYYY-MM-DD.
function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
}

async function readAllPosts() {
  const [files, thumbs] = await Promise.all([readdir(BLOG_DIR), readThumbs()]);
  const slugs = files
    .filter((file) => file.endsWith(".md") && !file.startsWith("_"))
    .map((file) => file.slice(0, -3));
  const posts = await Promise.all(slugs.map((slug) => readPost(slug, thumbs)));
  return posts.filter((post) => post !== null).map((post) => post.meta);
}

// Publication depends on today's date. The pages that call this are regenerated at most every
// 10 minutes (`export const revalidate` in each of them), so a scheduled post appears within
// that; do not call it from a route without `revalidate`, which would freeze the date at build.
export async function getAllPosts(): Promise<PostMeta[]> {
  const now = today();
  return (await readAllPosts())
    .filter((post) => post.date <= now)
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

// Published posts about one developer (front matter `developer:`), newest first.
export async function getPostsForDeveloper(developerSlug: string): Promise<PostMeta[]> {
  return (await getAllPosts()).filter((post) => post.developer === developerSlug);
}

export async function getPost(slug: string): Promise<Post | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const now = today();
  const post = await readPost(slug, await readThumbs());
  if (!post || post.meta.date > now) return null;

  // Links to posts that aren't published yet become plain text until they are.
  const scheduled = new Set(
    (await readAllPosts()).filter((p) => p.date > now).map((p) => p.slug),
  );
  const html = (await marked.parse(post.body)).replace(
    /<a href="\/blog\/([a-z0-9-]+)">([\s\S]*?)<\/a>/g,
    (link, target: string, text: string) => (scheduled.has(target) ? text : link),
  );
  return { ...post.meta, html };
}

export function formatPostDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
