import Link from "next/link";
import { COFFEES, GEAR, money } from "@/lib/ops";
import { currentCustomer } from "@/lib/session";
import { placeOrderAction } from "@/app/account/actions";

export const metadata = { title: "Shop" };
export const dynamic = "force-dynamic";

export default async function Shop({ searchParams }) {
  const sp = await searchParams;
  let me = null; try { me = await currentCustomer(); } catch {}
  const Item = ({ name, price, desc }) => (
    <div className="cat-card">
      <h3>{name}</h3><p className="muted">{desc}</p><p><b>{money(price)}</b></p>
      <label className="small">Qty <input type="number" name={`qty:${name}`} min="0" max="10" defaultValue="0" className="qty" /></label>
    </div>
  );
  return (
    <form action={placeOrderAction}>
      <h1>Shop</h1>
      {sp.msg && <p className="flash">{sp.msg}</p>}
      <p className="muted">Demo store: checkout creates an order for the signed-in demo customer. No payment is taken.</p>
      <h2>Coffee (12 oz bags)</h2>
      <div className="cat-grid">{Object.entries(COFFEES).map(([n, c]) => <Item key={n} name={n} price={c.price} desc={`${c.origin} · ${c.roast} · ${c.notes}`} />)}</div>
      <h2>Gear</h2>
      <div className="cat-grid">{Object.entries(GEAR).map(([n, g]) => <Item key={n} name={n} price={g.price} desc={g.blurb} />)}</div>
      <div className="panel checkout">
        {me ? (<>
          <p>Ordering as <b>{me.first_name} {me.last_name}</b> ({me.email}){me.is_copper_club && <span className="badge">Copper Club: free shipping, 10% off gear</span>}</p>
          <label>Shipping <select name="shipping">{me.country === "US" ? <><option>Standard</option><option>Express</option></> : <option>Standard</option>}</select></label>{" "}
          <button className="btn">Place demo order</button>
        </>) : <p><Link href="/account">Sign in as a demo customer</Link> to place an order.</p>}
      </div>
    </form>
  );
}
