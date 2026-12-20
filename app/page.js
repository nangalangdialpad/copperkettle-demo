import Link from "next/link";
import { COFFEES, PLANS, money } from "@/lib/ops";

export default function Home() {
  return (
    <>
      <section className="hero big-hero">
        <p className="eyebrow">Small-batch coffee, roasted Monday and Wednesday</p>
        <h1>Fresh coffee at your door, on your schedule.</h1>
        <p>Pick a plan, choose your grind, and skip, pause or swap whenever you like.</p>
        <p className="cta-row"><Link className="btn" href="/plans">See subscription plans</Link> <Link className="btn ghost" href="/shop">Shop coffee &amp; gear</Link></p>
      </section>
      <section>
        <h2>Our coffees</h2>
        <div className="cat-grid">
          {Object.entries(COFFEES).map(([name, c]) => (
            <div key={name} className="cat-card"><h3>{name}</h3><p className="muted">{c.origin} · {c.roast} roast</p><p>Tastes like {c.notes}.</p><p><b>{money(c.price)}</b> / 12 oz bag</p></div>
          ))}
        </div>
      </section>
      <section className="split-band">
        <div><h2>Subscriptions from {money(PLANS.Starter.price)}</h2><p>Starter, Explorer or Roaster&apos;s Choice. Free shipping in the US.</p><Link href="/plans">Compare plans →</Link></div>
        <div><h2>Copper Club</h2><p>$59 a year: free shipping on shop orders, 10% off gear, early access and unlimited skips.</p><Link href="/articles/copper-club/what-is-copper-club">Learn more →</Link></div>
        <div><h2>Need help?</h2><p>Over 100 answers in our Help Center, or chat with Kettle, our assistant.</p><Link href="/help">Visit the Help Center →</Link></div>
      </section>
    </>
  );
}
