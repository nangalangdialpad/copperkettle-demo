import Link from "next/link";
import { PLANS, COFFEES, GRINDS, money } from "@/lib/ops";
import { currentCustomer } from "@/lib/session";
import { startSubscriptionAction } from "@/app/account/actions";

export const metadata = { title: "Subscription plans" };
export const dynamic = "force-dynamic";

export default async function Plans({ searchParams }) {
  const sp = await searchParams;
  let me = null; try { me = await currentCustomer(); } catch {}
  return (
    <>
      <h1>Subscription plans</h1>
      {sp.msg && <p className="flash">{sp.msg}</p>}
      <div className="cat-grid">
        {Object.entries(PLANS).map(([name, p]) => (
          <div key={name} className="cat-card"><h2>{name}</h2><p className="price">{money(p.price)} <span className="muted small">per delivery</span></p>
            <p>{p.bags} bag{p.bags > 1 ? "s" : ""} per delivery, every {p.freqs.join(", ")} weeks.</p>
            <p className="muted small">{name === "Starter" ? "You choose the coffee." : name === "Explorer" ? "You choose one, our roaster picks the other." : "Our roaster picks all three, including the Limited Release."}</p></div>
        ))}
      </div>
      <p className="muted">Free US shipping on subscriptions ($6 per delivery to Canada). Skip, pause or cancel anytime before the cutoff. <Link href="/articles/subscriptions/renewal-dates-and-cutoff">How renewals work</Link></p>
      <div className="panel">
        <h2>Start a subscription (demo)</h2>
        {me ? (
          <form action={startSubscriptionAction} className="form-grid">
            <label>Plan <select name="plan">{Object.keys(PLANS).map((p) => <option key={p}>{p}</option>)}</select></label>
            <label>Coffee <select name="coffee">{Object.keys(COFFEES).map((c) => <option key={c}>{c}</option>)}</select></label>
            <label>Grind <select name="grind">{GRINDS.map((g) => <option key={g}>{g}</option>)}</select></label>
            <label>Every <select name="frequency_weeks"><option value="2">2 weeks</option><option value="4">4 weeks</option><option value="1">1 week (Starter only)</option></select></label>
            <button className="btn">Start for {me.first_name}</button>
          </form>
        ) : <p><Link href="/account">Sign in as a demo customer</Link> to start a subscription.</p>}
      </div>
    </>
  );
}
