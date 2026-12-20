import { db } from "@/lib/db";
import { money } from "@/lib/ops";
import { currentCustomer } from "@/lib/session";
import * as A from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Account", robots: { index: false, follow: false } };

const SCENARIOS = [
  ["maya.testwell@example.com", "Copper Club; Explorer plan; a shop order on its way"],
  ["jordan.sample@example.com", "Starter plan; order shows Delivered but they say it never arrived"],
  ["priya.demoson@example.com", "Subscription on hold after failed payments"],
  ["luc.exempleau@example.com", "Canada; order already Roasting (too late to change address)"],
  ["sam.placeholder@example.com", "Copper Club; one refund issued, one requested; store credit"],
  ["avery.fictional@example.com", "Cancelled subscription"],
  ["noor.mockley@example.com", "Order just Placed (address change and cancel still possible)"],
  ["theo.trialson@example.com", "Canada; Copper Club; paused subscription"],
];

export default async function Account({ searchParams }) {
  const sp = await searchParams;
  let me;
  try { me = await currentCustomer(); } catch { return <><h1>My Account</h1><p>The database isn&apos;t connected yet (see README).</p></>; }

  if (!me) return (
    <div className="article">
      <h1>My Account</h1>
      {sp.msg && <p className="flash">{sp.msg}</p>}
      <p>This is a <b>demo sign-in</b>: there are no passwords because every customer is fictional. Enter a demo customer&apos;s email, or pick one below.</p>
      <form action={A.signInAction} className="search"><input name="email" type="email" placeholder="maya.testwell@example.com" required aria-label="Email" /><button>Sign in</button></form>
      <h2>Practice customers</h2>
      <ul className="article-list">
        {SCENARIOS.map(([email, what]) => (
          <li key={email}><form action={A.signInAction}><input type="hidden" name="email" value={email} /><button className="linkish">{email}</button></form><div className="muted small">{what}</div></li>
        ))}
      </ul>
    </div>
  );

  const [{ data: subs }, { data: orders }] = await Promise.all([
    db().from("subscriptions").select("*").eq("customer_id", me.id).order("created_at", { ascending: false }),
    db().from("orders").select("*, order_items(*), refunds(*)").eq("customer_id", me.id).order("placed_on", { ascending: false }).order("id", { ascending: false }),
  ]);

  return (
    <div className="console">
      <h1>Hi {me.first_name}</h1>
      {sp.msg && <p className="flash">{sp.msg}</p>}
      <p className="muted">{me.email} · {me.id} · {me.city}, {me.country}{me.is_copper_club && <span className="badge">Copper Club member · renews {me.copper_club_renews_on}</span>}</p>
      <div className="actions">Beans: <b>{me.beans_balance}</b> · Store credit: <b>{money(me.store_credit_cents)}</b> · <form action={A.signOutAction} style={{ display: "inline" }}><button className="linkish">Sign out</button></form></div>

      <section className="panel">
        <h2>Subscriptions</h2>
        {subs.length === 0 && <p className="muted">No subscription. <a href="/plans">Start one</a>.</p>}
        {subs.map((s) => (
          <div key={s.id} className="ticket">
            <b>{s.id} · {s.plan}</b> · {s.coffee} · {s.grind} · every {s.frequency_weeks} wk · {money(s.price_cents)} · status <b>{s.status}</b>
            {s.next_renewal_on && <> · next renewal {s.next_renewal_on}</>}{s.paused_until && <> · paused until {s.paused_until}</>}
            <div className="actions">
              {s.status === "active" && <>
                <form action={A.skipAction}><input type="hidden" name="id" value={s.id} /><button>Skip next delivery</button></form>
                <form action={A.pauseAction}><input type="hidden" name="id" value={s.id} /><select name="months"><option value="1">1 month</option><option value="2">2 months</option><option value="3">3 months</option></select><button>Pause</button></form>
              </>}
              {s.status === "paused" && <form action={A.resumeAction}><input type="hidden" name="id" value={s.id} /><button>Resume now</button></form>}
              {s.status === "on_hold" && <span className="small">On hold: payment failed 3 times. Update your card to resume (in this demo, ask Copperkettle Care).</span>}
              {s.status !== "cancelled" && <form action={A.cancelSubAction}><input type="hidden" name="id" value={s.id} /><button className="danger">Cancel subscription</button></form>}
            </div>
          </div>
        ))}
      </section>

      <section className="panel">
        <h2>Orders</h2>
        {orders.length === 0 && <p className="muted">No orders yet. <a href="/shop">Visit the shop</a>.</p>}
        <table className="tbl"><thead><tr><th>Order</th><th>Placed</th><th>Status</th><th>Items</th><th>Total</th><th>Tracking</th><th>Delivery</th><th></th></tr></thead>
          <tbody>{orders.map((o) => (
            <tr key={o.id}>
              <td>{o.id}</td><td>{o.placed_on}</td><td>{o.status}</td>
              <td>{o.order_items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</td><td>{money(o.total_cents)}</td>
              <td>{o.tracking_number ? `${o.carrier} ${o.tracking_number}` : "—"}</td>
              <td>{o.delivered_on ? `Delivered ${o.delivered_on}` : o.estimated_delivery_on ? `Expected ${o.estimated_delivery_on}` : "—"}</td>
              <td>
                {o.status === "Placed" && <form action={A.cancelOrderAction}><input type="hidden" name="id" value={o.id} /><button>Cancel</button></form>}
                {o.refunds.length > 0 ? <span className="small">Refund {o.refunds[0].id}: {o.refunds[0].status}</span>
                  : o.status === "Delivered" && <form action={A.refundAction}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="reason" value="Love It Guarantee" /><button>Request refund</button></form>}
              </td>
            </tr>))}</tbody></table>
      </section>

      <section className="panel">
        <h2>Contact Copperkettle Care</h2>
        <form action={A.contactAction} className="form-grid">
          <label>Subject <input name="subject" required maxLength={200} /></label>
          <label className="wide">Message <textarea name="summary" required rows={4} maxLength={4000} /></label>
          <button className="btn">Send</button>
        </form>
      </section>
    </div>
  );
}
