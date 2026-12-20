import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORIES, getCategory, getArticlesIn } from "@/lib/articles";

export const dynamicParams = false;
export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.slug }));
}
export async function generateMetadata({ params }) {
  const { category } = await params;
  return { title: getCategory(category)?.name };
}

export default async function CategoryPage({ params }) {
  const { category } = await params;
  const cat = getCategory(category);
  if (!cat) notFound();
  const list = getArticlesIn(category);
  return (
    <>
      <p className="crumbs"><Link href="/help">Help Center</Link> › {cat.name}</p>
      <h1>{cat.name}</h1>
      <p className="muted">{cat.blurb}</p>
      <ul className="article-list">
        {list.map((a) => (
          <li key={a.slug} lang={a.lang}>
            <Link href={`/articles/${category}/${a.slug}`}>{a.title}</Link>
            {a.audience === "copper-club" && <span className="badge">Copper Club</span>}
            <div className="muted small">{a.summary}</div>
          </li>
        ))}
      </ul>
    </>
  );
}
