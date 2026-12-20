// Copperkettle Care console: what a human support rep sees. Search a customer by email, name,
// customer ID or order ID; see their subscription, orders, refunds and the tickets Ada handed off.
import Link from "next/link";
import { db } from "@/lib/db";
import { money } from "@/lib/ops";
import * as A from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Care console", robots: { index: false, follow: false } };

async function findCustomer(q) {
  const t = q.trim();
  if (!t) return null;
  if (/^CK-\d+$/i.test(t)) {
    const { data } = await db().from("orders").select("customer_id").eq("id", t.toUpperCase()).maybeSingle();
    return data?.customer_id ?? null;
  }
  if (/^C-\d+$/i.test(t)) return t.toUpperCase();
  const like = `%${t.replace(/[%_,()]/g, "")}%`;
  const { data } = await db().from("customers").select("id").or(`email.ilike.${like},first_name.ilike.${like},last_name.ilike.${like}`).limit(1);
  return data?.[0]?.id ?? null;
}

export default async function Console({ searchParams }) {
  const sp = await searchParams; const q = sp.q || "";
  let configured = true, customers = [], tickets = [], view = null;
  try {
    const id = await findCustomer(q);
    if (id) {
      const [{ data: c }, { data: subs }, { data: orders }, { data: t }] = await Promise.all([
        db().from("customers").select("*").eq("id", id).maybeSingle(),
        db().from("subscriptions").select("*").eq("customer_id", id),
        db().from("orders").select("*, order_items(*), refunds(*)").eq("customer_id", id).order("placed_on", { ascending: false }),
        db().from("support_tickets").select("*").eq("customer_id", id).order("created_at", { ascending: false }),
      ]);
      view = c && { c, subs, orders, t };
    }
    ({ data: tickets } = await db().from("support_tickets").select("*").order("created_at", { ascending: false }).limit(15));
    ({ data: customers } = await db().from("customers").select("id, first_name, last_name, email, is_copper_club").order("id").limit(50));
  } catch (e) {
    configured = false;
  }

  if (!configured) return <><h1>Care console</h1><p>Supabase isn&apos;t connected yet. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel, then redeploy.</p></>;

  return (
    <div className="console">
      <h1>Copperkettle Care console</h1>
      <p className="muted">Internal tool for the training demo. All customers are fictional.</p>
      {sp.msg && <p className="flash">{sp.msg}</p>}
      <form className="search"><input name="q" defaultValue={q} placeholder="Email, name, C-1001 or CK-100245" aria-label="Search customers" /><button>Search</button></form>
      {q && !view && <p>No customer found for “{q}”.</p>}

      {view && (
        <section className="panel">
          <h2>{view.c.first_name} {view.c.last_name} <span className="muted small">{view.c.id}</span>
            {view.c.is_copper_club && <span className="badge">Copper Club</span>}</h2>
          <p>{view.c.email} · {view.c.city}, {view.c.country} · Beans {view.c.beans_balance} · Store credit {money(view.c.store_credit_cents)}</p>
          <div className="actions">
            <form action={A.addStoreCredit}><input type="hidden" name="id" value={view.c.id} /><input type="hidden" name="q" value={q} /><input name="dollars" type="number" step="0.01" placeholder="$ amount" className="qty" /><button>Add store credit</button></form>
            <form action={A.toggleCopperClub}><input type="hidden" name="id" value={view.c.id} /><input type="hidden" name="q" value={q} /><input type="hidden" name="on" value={view.c.is_copper_club ? "0" : "1"} /><button>{view.c.is_copper_club ? "Remove Copper Club" : "Give Copper Club"}</button></form>
          </div>
          <h3>Subscriptions</h3>
          {view.subs.length ? (
            <table className="tbl"><thead><tr><th>ID</th><th>Plan</th><th>Coffee / grind</th><th>Every</th><th>Status</th><th>Next renewal</th><th>Skips in a row</th></tr></thead>
              <tbody>{view.subs.map((s) => <tr key={s.id}><td>{s.id}</td><td>{s.plan}</td><td>{s.coffee} / {s.grind}</td><td>{s.frequency_weeks} wk</td><td>{s.status}</td><td>{s.next_renewal_on ?? "—"}</td><td>{s.skips_in_a_row}{s.status === "on_hold" && <form action={A.releaseHold}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="q" value={q} /><button>Release hold</button></form>}</td></tr>)}</tbody></table>
          ) : <p className="muted">None.</p>}
          <h3>Orders</h3>
          <table className="tbl"><thead><tr><th>Order</th><th>Placed</th><th>Status</th><th>Items</th><th>Total</th><th>Tracking</th><th>ETA / delivered</th><th>Refund</th><th>Change status</th></tr></thead>
            <tbody>{view.orders.map((o) => <tr key={o.id}><td>{o.id}</td><td>{o.placed_on}</td><td>{o.status}</td><td>{o.order_items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</td><td>{money(o.total_cents)}</td><td>{o.tracking_number ?? "—"}</td><td>{o.delivered_on ?? o.estimated_delivery_on ?? "—"}</td><td>{o.refunds.map((r) => <div key={r.id}>{r.id} {r.status} {r.status === "requested" && ["issued", "declined"].map((d) => <form key={d} action={A.decideRefund} style={{ display: "inline" }}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="q" value={q} /><input type="hidden" name="decision" value={d} /><button>{d === "issued" ? "Approve" : "Decline"}</button></form>)}</div>)}{!o.refunds.length && "—"}</td>
                <td><form action={A.setOrderStatus}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="q" value={q} /><select name="status" defaultValue={o.status}>{["Placed","Roasting","Packed","Shipped","Delivered","Cancelled","Refunded"].map((x) => <option key={x}>{x}</option>)}</select><button>Set</button></form></td></tr>)}</tbody></table>
          <h3>Tickets</h3>
          {view.t.length ? view.t.map((t) => <div key={t.id} className="ticket"><b>T-{t.id} · {t.subject}</b> <span className="muted small">{new Date(t.created_at).toLocaleString()} · {t.status}</span><p>{t.summary}</p>{t.status !== "solved" && <form action={A.setTicketStatus}><input type="hidden" name="id" value={t.id} /><input type="hidden" name="q" value={q} /><input type="hidden" name="status" value="solved" /><button>Mark solved</button></form>}</div>) : <p className="muted">None.</p>}
        </section>
      )}

      <div className="two-col">
        <section className="panel">
          <h2>Latest handoff tickets</h2>
          {tickets.length ? tickets.map((t) => <div key={t.id} className="ticket"><b>T-{t.id} · {t.subject}</b> <span className="muted small">{t.email ?? "unknown customer"} · {new Date(t.created_at).toLocaleString()}</span><p>{t.summary}</p>{t.status !== "solved" && <form action={A.setTicketStatus}><input type="hidden" name="id" value={t.id} /><input type="hidden" name="q" value={q} /><input type="hidden" name="status" value="solved" /><button>Mark solved</button></form>}</div>)
            : <p className="muted">No tickets yet. They appear here when Ada calls POST /api/tickets.</p>}
        </section>
        <section className="panel">
          <h2>Customers</h2>
          <ul>{customers.map((c) => <li key={c.id}><Link href={`/console?q=${c.id}`}>{c.id}</Link> {c.first_name} {c.last_name} {c.is_copper_club && <span className="badge">CC</span>}</li>)}</ul>
          
        </section>
      </div>
    </div>
  );
}
