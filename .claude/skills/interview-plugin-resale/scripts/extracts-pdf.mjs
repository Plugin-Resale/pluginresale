// One preview PDF of the short posts made from an interview (the "instagram-extract-*" folders),
// for the guest to approve: each post = its slides + its Instagram caption. Same look as preview-pdf.mjs.
//
// Usage (from the repo root), topics in the order to show them:
//   node .claude/skills/interview-plugin-resale/scripts/extracts-pdf.mjs <slug> <topic> <topic> ...
// Reads public/blog/<slug>/instagram-extract-<topic>/slide-N.jpg + caption.txt, writes
// ~/Downloads/<Name>-short-posts-Plugin-Resale-preview.pdf
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const [slug, ...topics] = process.argv.slice(2);
if (!slug || !topics.length) throw new Error("usage: extracts-pdf.mjs <slug> <topic> ...");
const esc = (t) => t.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const posts = topics.map((topic, i) => {
  const dir = path.join(process.cwd(), "public", "blog", slug, `instagram-extract-${topic}`);
  const slides = fs.readdirSync(dir).filter((f) => /^slide-\d+\.jpg$/.test(f)).sort((a, b) => parseInt(a.slice(6)) - parseInt(b.slice(6)));
  const caption = fs.readFileSync(path.join(dir, "caption.txt"), "utf8").trim();
  return `<section><h2>Post ${i + 1} of ${topics.length}</h2><div class="meta">${slides.length} slides, Instagram / Facebook</div><div class="grid">${slides
    .map((f, k) => `<div><img src="file://${dir}/${f}"><span>${k + 1}/${slides.length}</span></div>`)
    .join("")}</div><h3>Instagram caption</h3><div class="caption">${esc(caption)}</div></section>`;
});
const name = slug.replace(/-interview$/, "").split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("-");
// Name with its accents for the header, from the article title ("<Name> on ...")
const md = [`content/blog/_${slug}.md`, `content/blog/${slug}.md`].find((p) => fs.existsSync(p));
const shown = (md && fs.readFileSync(md, "utf8").match(/^title: "?(.+?) on /m)?.[1]) || name.replaceAll("-", " ");
const page = `<!doctype html><html><head><meta charset="utf-8"><style>
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700&family=IBM+Plex+Sans:wght@400&family=IBM+Plex+Mono:wght@500&display=block');
@page{size:A4;margin:16mm}
body{font-family:'IBM Plex Sans';color:#17171B;font-size:10.5pt;line-height:1.5;margin:0}
.brand{font-family:'Bricolage Grotesque';font-weight:700;font-size:15pt}.brand span{color:#C2410C}
.meta{font-family:'IBM Plex Mono';font-size:8.5pt;color:#55545C;letter-spacing:1px;text-transform:uppercase;margin:2px 0 12px}
h2{font-family:'Bricolage Grotesque';font-size:17pt;margin:14px 0 2px;color:#C2410C}h3{font-family:'Bricolage Grotesque';font-size:12pt;margin:12px 0 6px;break-after:avoid}
section+section{break-before:page}.grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
.grid div{break-inside:avoid}.grid img{box-sizing:border-box;width:100%;border-radius:4px;border:1px solid #D9D4C9}.grid span{font-family:'IBM Plex Mono';font-size:8pt;color:#55545C}
.caption{white-space:pre-wrap;font-size:9.5pt;border:1px solid #D9D4C9;border-radius:8px;padding:10px 14px;background:#F2EFE8;break-inside:avoid}
</style></head><body><div class="brand">plugin<span>resale</span></div><div class="meta">Preview · Short posts · ${esc(shown)}</div>${posts.join("")}</body></html>`;
const html = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "extracts-")), "preview.html");
fs.writeFileSync(html, page);
const out = path.join(os.homedir(), "Downloads", `${name}-short-posts-Plugin-Resale-preview.pdf`);
execFileSync("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
  "--headless=new", "--disable-gpu", "--allow-file-access-from-files", "--no-pdf-header-footer",
  "--virtual-time-budget=8000", `--print-to-pdf=${out}`, `file://${html}`,
], { stdio: "ignore" });
console.log(`${out} (${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
