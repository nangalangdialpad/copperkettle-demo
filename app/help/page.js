import Link from "next/link";
import { CATEGORIES, getArticlesIn } from "@/lib/articles";

export const metadata = { title: "Help Center" };
export default function HelpHome() {
  return (
    <>
      <section className="hero">
        <h1>How can we help?</h1>
        <p>Answers about your coffee subscription, shop orders, billing and Copper Club membership.</p>
      </section>
      <div className="cat-grid">
        {CATEGORIES.map((c) => {
          const list = getArticlesIn(c.slug);
          return (
            <section key={c.slug} className="cat-card">
              <h2><Link href={`/articles/${c.slug}`}>{c.name}</Link></h2>
              <p className="muted">{c.blurb}</p>
              <ul>
                {list.slice(0, 5).map((a) => (
                  <li key={a.slug} lang={a.lang}><Link href={`/articles/${c.slug}/${a.slug}`}>{a.title}</Link></li>
                ))}
              </ul>
              <Link className="more" href={`/articles/${c.slug}`}>All {list.length} articles →</Link>
            </section>
          );
        })}
      </div>
    </>
  );
}
