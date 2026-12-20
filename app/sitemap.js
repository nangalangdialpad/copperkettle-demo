import { SITE_URL } from "@/lib/site";
import { CATEGORIES, getAllArticles } from "@/lib/articles";
export default function sitemap() {
  const base = SITE_URL;
  return [
    { url: `${base}/` }, { url: `${base}/help` }, { url: `${base}/shop` }, { url: `${base}/plans` },
    ...CATEGORIES.map((c) => ({ url: `${base}/articles/${c.slug}` })),
    ...getAllArticles().map((a) => ({ url: `${base}/articles/${a.category}/${a.slug}`, lastModified: a.updated || undefined })),
  ];
}
