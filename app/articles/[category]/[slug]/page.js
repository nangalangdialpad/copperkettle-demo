import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllArticles, getArticle, getCategory, renderMarkdown } from "@/lib/articles";

export const dynamicParams = false;
export function generateStaticParams() {
  return getAllArticles().map((a) => ({ category: a.category, slug: a.slug }));
}
export async function generateMetadata({ params }) {
  const { category, slug } = await params;
  const a = getArticle(category, slug);
  return a ? { title: a.title, description: a.summary } : {};
}

export default async function ArticlePage({ params }) {
  const { category, slug } = await params;
  const a = getArticle(category, slug);
  if (!a) notFound();
  const cat = getCategory(category);
  return (
    <article lang={a.lang} className="article">
      <p className="crumbs"><Link href="/help">Help Center</Link> › <Link href={`/articles/${category}`}>{cat.name}</Link></p>
      <h1>{a.title}</h1>
      <p className="meta">
        {a.audience === "copper-club" && <span className="badge">For Copper Club members</span>}
        {a.updated && <span>Last updated {a.updated}</span>}
      </p>
      <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(a.body) }} />
    </article>
  );
}
