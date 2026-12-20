// Checks every article: required front matter, size under Ada's 100KB limit, and internal links that resolve.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const root = path.join(process.cwd(), "content", "articles");
const files = [];
for (const cat of fs.readdirSync(root)) for (const f of fs.readdirSync(path.join(root, cat))) if (f.endsWith(".md")) files.push([cat, f]);
const slugs = new Set(files.map(([c, f]) => `/articles/${c}/${f.replace(/\.md$/, "")}`));
let problems = 0;
const warn = (m) => { problems++; console.log("✗ " + m); };
for (const [cat, f] of files) {
  const p = path.join(root, cat, f);
  const raw = fs.readFileSync(p, "utf8");
  const { data, content } = matter(raw);
  for (const k of ["title", "category", "summary", "audience", "lang", "updated"]) if (!data[k]) warn(`${cat}/${f}: missing ${k}`);
  if (data.category && data.category !== cat) warn(`${cat}/${f}: category "${data.category}" ≠ folder`);
  if (Buffer.byteLength(raw) > 90_000) warn(`${cat}/${f}: ${Buffer.byteLength(raw)} bytes (Ada limit is 100KB)`);
  for (const m of content.matchAll(/\]\((\/articles\/[^)#\s]+)\)/g)) {
    const target = m[1].replace(/\/$/, "");
    if (!slugs.has(target) && !/^\/articles\/[^/]+$/.test(target)) warn(`${cat}/${f}: broken link ${target}`);
  }
}
console.log(`${files.length} articles checked, ${problems} problem(s).`);
process.exit(problems ? 1 : 0);
