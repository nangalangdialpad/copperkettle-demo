// Generates supabase/seed.sql: 8 hand-made "scenario" customers for exercises + 42 random ones.
// All people are invented; emails use the reserved example.com domain. Dates are relative to
// the day you run the seed (current_date), so the data never goes stale.
import fs from "node:fs";

let s = 42; const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const d = (offset) => (offset === null ? "null" : `current_date + ${offset}`);

const COFFEES = { "Harbor Morning": 1600, "Ember Dark": 1600, "Lantern Light": 1900, "Cascade Decaf": 1700, "Copper Espresso": 1800 };
const GRINDS = ["Whole bean", "Espresso", "Drip", "Pour-over", "French press"];
const PLAN = { Starter: 1600, Explorer: 3000, "Roaster's Choice": 4200 };
const GEAR = { "Burrline Hand Grinder": 6500, "Pourwell Ceramic Dripper": 2800, "Copperkettle Gooseneck Kettle": 7900, "Pourwell Paper Filters (100)": 800, "Copperkettle Travel Mug": 2400 };
const US = ["Tacoma, WA", "Austin, TX", "Denver, CO", "Columbus, OH", "Raleigh, NC", "Madison, WI", "Tucson, AZ", "Richmond, VA"];
const CA = ["Vancouver, BC", "Calgary, AB", "Ottawa, ON", "Halifax, NS", "Winnipeg, MB"];
const FIRST = ["Alex","Bailey","Casey","Dana","Eli","Frankie","Gray","Harper","Indy","Jules","Kai","Lane","Morgan","Nico","Oakley","Parker","Quinn","Reese","Sage","Tatum","Umi","Val","Wren","Yael","Zion"];
const LAST = ["Ashdown","Birchwell","Cobble","Dunmore","Elmsworth","Fernhill","Glenrow","Hollins","Ironsby","Juniper","Kestrel","Larchmont","Mossgrove","Northam","Oakhurst","Pembry","Quarry","Redfern","Stillwater","Thornbury"];

const customers = [], subs = [], orders = [], items = [], refunds = [];
let orderNo = 100300, subNo = 20400, refundNo = 5000, ship = 0;
const track = () => `PP${String(4800000000 + (ship++) * 7919).padStart(10, "0")}US`;

function addOrder(o, lines) {
  const id = o.id || `CK-${++orderNo}`;
  const total = lines.reduce((t, [, qty, p]) => t + qty * p, 0) + (o.shipping_cents || 0);
  orders.push({ carrier: "ParcelPath", tracking_number: null, estimated_delivery_on: null, delivered_on: null, subscription_id: null, ...o, id, total_cents: total });
  for (const [name, qty, price] of lines) items.push({ order_id: id, name, quantity: qty, price_cents: price });
  return id;
}

// ---------- scenario customers (documented in docs/demo-customers.md) ----------
const scen = [
  ["C-1001","Maya","Testwell","maya.testwell@example.com","US","Tacoma, WA",true],
  ["C-1002","Jordan","Sample","jordan.sample@example.com","US","Austin, TX",false],
  ["C-1003","Priya","Demoson","priya.demoson@example.com","US","Denver, CO",false],
  ["C-1004","Luc","Exempleau","luc.exempleau@example.com","CA","Ottawa, ON",false],
  ["C-1005","Sam","Placeholder","sam.placeholder@example.com","US","Raleigh, NC",true],
  ["C-1006","Avery","Fictional","avery.fictional@example.com","US","Madison, WI",false],
  ["C-1007","Noor","Mockley","noor.mockley@example.com","US","Columbus, OH",false],
  ["C-1008","Theo","Trialson","theo.trialson@example.com","CA","Vancouver, BC",true],
];
for (const [id, f, l, email, country, city, club] of scen)
  customers.push({ id, first_name: f, last_name: l, email, phone: null, country, city, is_copper_club: club, copper_club_renews_on: club ? 200 : null, beans_balance: 0, store_credit_cents: 0 });
const C = Object.fromEntries(customers.map((c) => [c.id, c]));
C["C-1001"].beans_balance = 340; C["C-1005"].beans_balance = 1250; C["C-1005"].store_credit_cents = 1000; C["C-1002"].beans_balance = 85;

// C-1001 Maya: Copper Club, Explorer active; shop order SHIPPED (in transit)
subs.push({ id: "SUB-20417", customer_id: "C-1001", plan: "Explorer", coffee: "Lantern Light", grind: "Pour-over", frequency_weeks: 2, status: "active", next_renewal_on: 5, paused_until: null, skips_in_a_row: 0, price_cents: 3000 });
addOrder({ id: "CK-100245", customer_id: "C-1001", kind: "shop", status: "Shipped", placed_on: -3, shipping_method: "US Standard", tracking_number: "PP4800012345US", estimated_delivery_on: 2, ship_to: "Tacoma, WA", shipping_cents: 0 }, [["Copperkettle Gooseneck Kettle", 1, 7110], ["Lantern Light", 1, 1900]]);
// C-1002 Jordan: Starter; order DELIVERED 4 days ago but customer says it's missing
subs.push({ id: "SUB-20418", customer_id: "C-1002", plan: "Starter", coffee: "Harbor Morning", grind: "Drip", frequency_weeks: 4, status: "active", next_renewal_on: 12, paused_until: null, skips_in_a_row: 0, price_cents: 1600 });
addOrder({ id: "CK-100246", customer_id: "C-1002", subscription_id: "SUB-20418", kind: "subscription", status: "Delivered", placed_on: -10, shipping_method: "US Standard", tracking_number: "PP4800012346US", estimated_delivery_on: -4, delivered_on: -4, ship_to: "Austin, TX" }, [["Harbor Morning", 1, 1600]]);
// C-1003 Priya: subscription ON HOLD after 3 failed payments
subs.push({ id: "SUB-20419", customer_id: "C-1003", plan: "Roaster's Choice", coffee: "Roaster picks", grind: "Whole bean", frequency_weeks: 4, status: "on_hold", next_renewal_on: null, paused_until: null, skips_in_a_row: 0, price_cents: 4200 });
// C-1004 Luc (Canada): shop order ROASTING -> address can no longer be changed
addOrder({ id: "CK-100247", customer_id: "C-1004", kind: "shop", status: "Roasting", placed_on: -1, shipping_method: "Canada Standard", estimated_delivery_on: 9, ship_to: "Ottawa, ON", shipping_cents: 1200 }, [["Ember Dark", 2, 1600], ["Pourwell Paper Filters (100)", 1, 800]]);
// C-1005 Sam: Copper Club; one refund ISSUED, one REQUESTED; has store credit + many Beans
addOrder({ id: "CK-100248", customer_id: "C-1005", kind: "shop", status: "Refunded", placed_on: -40, shipping_method: "US Standard", tracking_number: "PP4800012348US", estimated_delivery_on: -35, delivered_on: -35, ship_to: "Raleigh, NC" }, [["Burrline Hand Grinder", 1, 5850]]);
refunds.push({ id: "RF-5001", order_id: "CK-100248", amount_cents: 5850, reason: "Gear return (unused)", status: "issued", issued_on: -20 });
addOrder({ id: "CK-100249", customer_id: "C-1005", kind: "shop", status: "Delivered", placed_on: -12, shipping_method: "US Express", tracking_number: "PP4800012349US", estimated_delivery_on: -10, delivered_on: -10, ship_to: "Raleigh, NC", shipping_cents: 1500 }, [["Lantern Light", 1, 1900], ["Copper Espresso", 1, 1800]]);
refunds.push({ id: "RF-5002", order_id: "CK-100249", amount_cents: 1900, reason: "Love It Guarantee", status: "requested", issued_on: null });
// C-1006 Avery: CANCELLED subscription; last order delivered
subs.push({ id: "SUB-20420", customer_id: "C-1006", plan: "Starter", coffee: "Cascade Decaf", grind: "French press", frequency_weeks: 2, status: "cancelled", next_renewal_on: null, paused_until: null, skips_in_a_row: 0, price_cents: 1600 });
// C-1007 Noor: order PLACED today -> address change still possible; also gift card buyer
addOrder({ id: "CK-100250", customer_id: "C-1007", kind: "shop", status: "Placed", placed_on: 0, shipping_method: "US Standard", estimated_delivery_on: 6, ship_to: "Columbus, OH", shipping_cents: 700 }, [["Pourwell Ceramic Dripper", 1, 2800]]);
// C-1008 Theo (Canada, Copper Club): PAUSED subscription; 3 skips in a row (allowed because Copper Club)
subs.push({ id: "SUB-20421", customer_id: "C-1008", plan: "Explorer", coffee: "Copper Espresso", grind: "Espresso", frequency_weeks: 4, status: "paused", next_renewal_on: 45, paused_until: 44, skips_in_a_row: 3, price_cents: 3000 });

// ---------- 42 random customers ----------
for (let i = 9; i <= 50; i++) {
  const id = `C-${1000 + i}`, f = pick(FIRST), l = pick(LAST), country = rnd() < 0.8 ? "US" : "CA";
  const club = rnd() < 0.3;
  customers.push({ id, first_name: f, last_name: l, email: `${f}.${l}.${i}@example.com`.toLowerCase(), phone: null, country, city: pick(country === "US" ? US : CA), is_copper_club: club, copper_club_renews_on: club ? Math.floor(rnd() * 360) + 1 : null, beans_balance: Math.floor(rnd() * 900), store_credit_cents: rnd() < 0.15 ? 500 * (1 + Math.floor(rnd() * 4)) : 0 });
  if (rnd() < 0.75) {
    const plan = pick(Object.keys(PLAN)), status = pick(["active", "active", "active", "paused", "cancelled", "on_hold"]);
    const sid = `SUB-${++subNo + 21}`;
    subs.push({ id: sid, customer_id: id, plan, coffee: plan === "Roaster's Choice" ? "Roaster picks" : pick(Object.keys(COFFEES)), grind: pick(GRINDS), frequency_weeks: plan === "Starter" ? pick([1, 2, 4]) : pick([2, 4]), status, next_renewal_on: status === "active" ? Math.floor(rnd() * 27) + 1 : status === "paused" ? 40 : null, paused_until: status === "paused" ? 39 : null, skips_in_a_row: 0, price_cents: PLAN[plan] });
    const delivered = -Math.floor(rnd() * 20) - 3;
    addOrder({ customer_id: id, subscription_id: sid, kind: "subscription", status: "Delivered", placed_on: delivered - 5, shipping_method: country === "US" ? "US Standard" : "Canada Standard", tracking_number: track(), estimated_delivery_on: delivered, delivered_on: delivered, ship_to: customers.at(-1).city, shipping_cents: country === "CA" ? 600 : 0 }, plan === "Starter" ? [[subs.at(-1).coffee, 1, PLAN[plan]]] : [[`${plan} box`, 1, PLAN[plan]]]);
  }
  const n = Math.floor(rnd() * 3);
  for (let k = 0; k < n; k++) {
    const status = pick(["Placed", "Roasting", "Packed", "Shipped", "Shipped", "Delivered", "Delivered", "Delivered", "Cancelled"]);
    const placed = status === "Placed" ? 0 : status === "Roasting" ? -1 : status === "Packed" ? -2 : status === "Shipped" ? -3 : -Math.floor(rnd() * 60) - 6;
    const coffee = pick(Object.keys(COFFEES)), lines = [[coffee, 1 + Math.floor(rnd() * 2), COFFEES[coffee]]];
    if (rnd() < 0.4) { const g = pick(Object.keys(GEAR)); lines.push([g, 1, GEAR[g]]); }
    const sub = lines.reduce((t, [, q2, p]) => t + q2 * p, 0);
    const method = country === "CA" ? "Canada Standard" : rnd() < 0.2 ? "US Express" : "US Standard";
    const shipC = customers.at(-1).is_copper_club ? 0 : method === "Canada Standard" ? 1200 : method === "US Express" ? 1500 : sub >= 4000 ? 0 : 700;
    const eta = placed + (method === "US Express" ? 3 : method === "US Standard" ? 6 : 11);
    const oid = addOrder({ customer_id: id, kind: "shop", status, placed_on: placed, shipping_method: method, tracking_number: ["Shipped", "Delivered"].includes(status) ? track() : null, estimated_delivery_on: status === "Cancelled" ? null : eta, delivered_on: status === "Delivered" ? eta : null, ship_to: customers.at(-1).city, shipping_cents: shipC }, lines);
    if (status === "Delivered" && rnd() < 0.15) refunds.push({ id: `RF-${++refundNo + 2}`, order_id: oid, amount_cents: lines[0][2], reason: pick(["Love It Guarantee", "Damaged in transit", "Wrong item received"]), status: pick(["issued", "requested"]), issued_on: null });
  }
}
for (const r of refunds) if (r.status === "issued" && r.issued_on === null) r.issued_on = -2;

const ins = (table, rows, cols, dateCols = []) => rows.length ? `insert into ${table} (${cols.join(", ")}) values\n` + rows.map((r) => "  (" + cols.map((c) => (dateCols.includes(c) ? d(r[c] ?? null) : q(r[c]))).join(", ") + ")").join(",\n") + ";\n\n" : "";
let sql = `-- Copperkettle (FICTIONAL) demo data. Generated by scripts/generate-seed.mjs. Re-runnable: it clears the tables first.\n-- Run AFTER schema.sql. Dates are relative to the day you run it.\n\ntruncate support_tickets, refunds, order_items, orders, subscriptions, customers restart identity cascade;\n\n`;
sql += ins("customers", customers, ["id","first_name","last_name","email","phone","country","city","is_copper_club","copper_club_renews_on","beans_balance","store_credit_cents"], ["copper_club_renews_on"]);
sql += ins("subscriptions", subs, ["id","customer_id","plan","coffee","grind","frequency_weeks","status","next_renewal_on","paused_until","skips_in_a_row","price_cents"], ["next_renewal_on","paused_until"]);
sql += ins("orders", orders, ["id","customer_id","subscription_id","kind","status","placed_on","shipping_method","carrier","tracking_number","estimated_delivery_on","delivered_on","total_cents","ship_to"], ["placed_on","estimated_delivery_on","delivered_on"]);
sql += ins("order_items", items, ["order_id","name","quantity","price_cents"]);
sql += ins("refunds", refunds, ["id","order_id","amount_cents","reason","status","issued_on"], ["issued_on"]);
fs.writeFileSync("supabase/seed.sql", sql);
console.log(`customers ${customers.length}, subscriptions ${subs.length}, orders ${orders.length}, items ${items.length}, refunds ${refunds.length}`);
