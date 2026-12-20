import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";

const ROOT = path.join(process.cwd(), "content", "articles");

export const CATEGORIES = [
  { slug: "getting-started", name: "Getting started", blurb: "How Copperkettle works, choosing coffee, brewing guides." },
  { slug: "subscriptions", name: "Subscriptions", blurb: "Skip, pause, swap, change plan or cancel." },
  { slug: "orders-shipping", name: "Orders & shipping", blurb: "Shop orders, delivery times, tracking and problems." },
  { slug: "returns-refunds", name: "Returns & refunds", blurb: "Love It Guarantee, gear returns, warranty and refunds." },
  { slug: "billing-payments", name: "Billing & payments", blurb: "Charges, payment methods, promo codes and receipts." },
  { slug: "account", name: "Your account", blurb: "Sign-in, security, addresses, privacy." },
  { slug: "copper-club", name: "Copper Club membership", blurb: "Our premium membership and its perks." },
  { slug: "shop-gifts-rewards", name: "Shop, gifts & rewards", blurb: "Gear, gift cards, gift subscriptions, Beans and referrals." },
  { slug: "multilingual", name: "Español · Français", blurb: "Artículos en español · Articles en français." },
];

let cache;
export function getAllArticles() {
  if (cache) return cache;
  const out = [];
  for (const cat of CATEGORIES) {
    const dir = path.join(ROOT, cat.slug);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort()) {
      const raw = fs.readFileSync(path.join(dir, file), "utf8");
      const { data, content } = matter(raw);
      out.push({
        slug: file.replace(/\.md$/, ""),
        category: cat.slug,
        title: data.title,
        summary: data.summary || "",
        audience: data.audience || "everyone",
        lang: data.lang || "en",
        updated: data.updated ? String(data.updated instanceof Date ? data.updated.toISOString().slice(0, 10) : data.updated) : "",
        body: content,
      });
    }
  }
  cache = out;
  return out;
}

export function getCategory(slug) {
  return CATEGORIES.find((c) => c.slug === slug);
}
export function getArticlesIn(category) {
  return getAllArticles().filter((a) => a.category === category);
}
export function getArticle(category, slug) {
  return getAllArticles().find((a) => a.category === category && a.slug === slug);
}
export function renderMarkdown(md) {
  return marked.parse(md, { gfm: true });
}
