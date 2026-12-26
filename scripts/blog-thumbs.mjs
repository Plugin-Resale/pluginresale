// Makes the small cover images shown on blog cards (blog index, home page).
//
// For every post in content/blog (drafts and scheduled posts included), takes the `image:` of
// its front matter, resizes public<image> to 720 px wide and writes
// public/blog-thumbs/<slug>.jpg, then lists what was written in content/blog/thumbs.json,
// which src/lib/blog.ts reads. Both outputs are generated, not committed.
//
// Runs before `next build`. It never fails the build: if sharp is missing or a photo cannot be
// read, that is logged and skipped, and the cards simply show no thumbnail.

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const BLOG_DIR = path.join(ROOT, "content", "blog");
const PUBLIC_DIR = path.join(ROOT, "public");
const OUT_DIR = path.join(PUBLIC_DIR, "blog-thumbs");
const MANIFEST = path.join(BLOG_DIR, "thumbs.json");
const WIDTH = 720;

// The `image:` line of the front matter, or null.
function coverOf(source) {
  const frontMatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source);
  if (!frontMatter) return null;
  const line = /^image:\s*(.+?)\s*$/m.exec(frontMatter[1]);
  if (!line) return null;
  const image = line[1].replace(/^(["'])(.*)\1$/, "$2");
  // Same shape as src/lib/blog.ts accepts, so the path cannot leave public/blog.
  return /^\/blog\/[a-z0-9-]+\/[a-z0-9-]+\.(jpg|jpeg|png)$/.test(image) ? image : null;
}

async function main() {
  let sharp;
  try {
    sharp = (await import("sharp")).default;
  } catch (error) {
    console.warn(`blog-thumbs: sharp is not available, no thumbnails (${error.message})`);
    return;
  }

  const files = (await readdir(BLOG_DIR)).filter((file) => file.endsWith(".md")).sort();
  await mkdir(OUT_DIR, { recursive: true });

  const manifest = {};
  for (const file of files) {
    // A draft (_name.md) is published by dropping the "_", so its thumbnail is keyed without it.
    const slug = file.slice(0, -3).replace(/^_/, "");
    try {
      const image = coverOf(await readFile(path.join(BLOG_DIR, file), "utf8"));
      if (!image) continue;
      await sharp(path.join(PUBLIC_DIR, image))
        .rotate() // honour the EXIF orientation
        .resize({ width: WIDTH, withoutEnlargement: true })
        .jpeg({ quality: 72, mozjpeg: true })
        .toFile(path.join(OUT_DIR, `${slug}.jpg`));
      manifest[slug] = `/blog-thumbs/${slug}.jpg`;
    } catch (error) {
      console.warn(`blog-thumbs: ${file} skipped (${error.message})`);
    }
  }

  await writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`blog-thumbs: ${Object.keys(manifest).length} thumbnails`);
}

try {
  await main();
} catch (error) {
  console.warn(`blog-thumbs: failed, no thumbnails (${error.message})`);
}
process.exitCode = 0;
