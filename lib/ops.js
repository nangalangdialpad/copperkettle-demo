// Business rules for Copperkettle, shared by the API (Ada tools), My Account and the Care console.
// Each function returns { status, body }: status is the HTTP status the API should send.
import { db } from "@/lib/db";

export const money = (cents) => (cents == null ? null : `$${(cents / 100).toFixed(2)}`);
export const today = () => new Date().toISOString().slice(0, 10);
export function addDays(iso, n) { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export const normEmail = (e) => (e || "").trim().toLowerCase();
export const normId = (id) => decodeURIComponent(id || "").trim().toUpperCase().replace(/^#/, "");

const ok = (body) => ({ status: 200, body: { ok: true, ...body } });
const notFound = (what) => ({ status: 404, body: { found: false, error_code: "not_found", message: `${what} not found.` } });
const bad = (message) => ({ status: 400, body: { error_code: "bad_request", message } });
/** Business-rule refusal: HTTP 200 so a Playbook can branch on ok=false and read `reason`. */
const refused = (reason, message, extra = {}) => ({ status: 200, body: { ok: false, reason, message, ...extra } });

export const COFFEES = {
  "Harbor Morning": { price: 1600, roast: "Medium", notes: "chocolate, almond", origin: "Brazil + Colombia blend" },
  "Ember Dark": { price: 1600, roast: "Dark", notes: "molasses, cedar", origin: "Sumatra + Guatemala blend" },
  "Lantern Light": { price: 1900, roast: "Light", notes: "jasmine, lemon", origin: "Ethiopia" },
  "Cascade Decaf": { price: 1700, roast: "Medium", notes: "caramel", origin: "Colombia" },
  "Copper Espresso": { price: 1800, roast: "Medium-dark", notes: "cocoa, cherry", origin: "Brazil + Ethiopia" },
};
export const GEAR = {
  "Burrline Hand Grinder": { price: 6500, blurb: "Adjustable steel burrs, from espresso to French press." },
  "Pourwell Ceramic Dripper": { price: 2800, blurb: "Cone dripper for clean, bright pour-over." },
  "Copperkettle Gooseneck Kettle": { price: 7900, blurb: "Electric, precise pour, 1-year warranty." },
  "Pourwell Paper Filters (100)": { price: 800, blurb: "Fits the Pourwell dripper." },
  "Copperkettle Travel Mug": { price: 2400, blurb: "Keeps coffee hot for 6 hours." },
};
export const PLANS = {
  Starter: { price: 1600, bags: 1, freqs: [1, 2, 4] },
  Explorer: { price: 3000, bags: 2, freqs: [2, 4] },
  "Roaster's Choice": { price: 4200, bags: 3, freqs: [2, 4] },
};
export const GRINDS = ["Whole bean", "Espresso", "Drip", "Pour-over", "French press"];

// ---------- reads ----------
export async function customerByEmail(email) {
  const { data } = await db().from("customers").select("*").eq("email", normEmail(email)).maybeSingle();
  return data;
}

export async function lookupCustomer(email) {
  email = normEmail(email);
  if (!email) return bad("email is required");
  const c = await customerByEmail(email);
  if (!c) return notFound("Customer");
  const { data: subs } = await db().from("subscriptions").select("*").eq("customer_id", c.id).neq("status", "cancelled");
  const s = subs?.[0];
  return { status: 200, body: {
    found: true, customer_id: c.id, first_name: c.first_name, last_name: c.last_name, email: c.email, country: c.country,
    is_copper_club: c.is_copper_club, copper_club_renews_on: c.copper_club_renews_on,
    beans_balance: c.beans_balance, beans_value: money(Math.floor(c.beans_balance / 100) * 500), store_credit: money(c.store_credit_cents),
    has_subscription: !!s, subscription_id: s?.id ?? null, subscription_plan: s?.plan ?? null, subscription_status: s?.status ?? null, next_renewal_on: s?.next_renewal_on ?? null,
  } };
}

export async function listOrders(customerId) {
  const id = normId(customerId);
  const { data: c } = await db().from("customers").select("id").eq("id", id).maybeSingle();
  if (!c) return notFound("Customer");
  const { data: orders } = await db().from("orders").select("*").eq("customer_id", id).order("placed_on", { ascending: false }).order("id", { ascending: false }).limit(10);
  return { status: 200, body: {
    found: true, customer_id: id, order_count: orders.length, latest_order_id: orders[0]?.id ?? null, latest_order_status: orders[0]?.status ?? null,
    orders: orders.map((o) => ({ order_id: o.id, status: o.status, placed_on: o.placed_on, total: money(o.total_cents), estimated_delivery_on: o.estimated_delivery_on })),
  } };
}

async function orderFor(orderId, email) {
  const { data: o } = await db().from("orders").select("*, customers!inner(email)").eq("id", normId(orderId)).maybeSingle();
  return o && o.customers.email === normEmail(email) ? o : null; // same answer whether the ID or the email is wrong
}

export function orderView(o, items = []) {
  return {
    found: true, order_id: o.id, customer_id: o.customer_id, kind: o.kind, status: o.status, placed_on: o.placed_on,
    shipping_method: o.shipping_method, carrier: o.carrier, tracking_number: o.tracking_number,
    estimated_delivery_on: o.estimated_delivery_on, delivered_on: o.delivered_on, ship_to: o.ship_to, total: money(o.total_cents),
    items_summary: items.map((i) => `${i.quantity} × ${i.name}`).join(", "),
    address_can_be_changed: o.status === "Placed", can_be_cancelled: o.status === "Placed",
  };
}

export async function getOrder(orderId, email) {
  if (!normEmail(email)) return bad("email is required");
  const o = await orderFor(orderId, email);
  if (!o) return notFound("Order");
  const { data: items } = await db().from("order_items").select("*").eq("order_id", o.id);
  return { status: 200, body: orderView(o, items) };
}

async function subFor(subId, email) {
  const { data: s } = await db().from("subscriptions").select("*, customers!inner(email, is_copper_club)").eq("id", normId(subId)).maybeSingle();
  return s && s.customers.email === normEmail(email) ? s : null;
}

export async function getSubscription(subId, email) {
  if (!normEmail(email)) return bad("email is required");
  const s = await subFor(subId, email);
  if (!s) return notFound("Subscription");
  return { status: 200, body: {
    found: true, subscription_id: s.id, plan: s.plan, coffee: s.coffee, grind: s.grind,
    frequency: `every ${s.frequency_weeks} week${s.frequency_weeks > 1 ? "s" : ""}`, status: s.status,
    price_per_delivery: money(s.price_cents), next_renewal_on: s.next_renewal_on,
    change_cutoff_on: s.next_renewal_on ? addDays(s.next_renewal_on, -1) : null,
    paused_until: s.paused_until, skips_in_a_row: s.skips_in_a_row,
    skip_limit: s.customers.is_copper_club ? "unlimited (Copper Club)" : "3 in a row",
  } };
}

export async function getRefund(orderId, email) {
  if (!orderId || !normEmail(email)) return bad("order_id and email are required");
  const o = await orderFor(orderId, email);
  if (!o) return notFound("Order");
  const { data: r } = await db().from("refunds").select("*").eq("order_id", o.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!r) return { status: 200, body: { found: true, order_id: o.id, has_refund: false } };
  return { status: 200, body: { found: true, order_id: o.id, has_refund: true, refund_id: r.id, refund_status: r.status, amount: money(r.amount_cents), reason: r.reason, issued_on: r.issued_on, expected_by: r.issued_on ? addDays(r.issued_on, 7) : null } };
}

// ---------- changes ----------
export async function changeAddress(orderId, email, shipTo) {
  if (!normEmail(email) || !shipTo) return bad("email and ship_to are required");
  const o = await orderFor(orderId, email);
  if (!o) return notFound("Order");
  if (o.status !== "Placed") return refused("too_late", `The order is already ${o.status}, so the address can't be changed.`, { status: o.status });
  await db().from("orders").update({ ship_to: String(shipTo).slice(0, 200) }).eq("id", o.id);
  return ok({ order_id: o.id, ship_to: shipTo, message: "Shipping address updated." });
}

export async function cancelOrder(orderId, email) {
  if (!normEmail(email)) return bad("email is required");
  const o = await orderFor(orderId, email);
  if (!o) return notFound("Order");
  if (o.status !== "Placed") return refused("too_late", `The order is already ${o.status}, so it can't be cancelled.`, { status: o.status });
  await db().from("orders").update({ status: "Cancelled" }).eq("id", o.id);
  return ok({ order_id: o.id, refund_amount: money(o.total_cents), message: "Order cancelled. The refund goes back to the original payment method in 5–7 business days." });
}

export async function skipDelivery(subId, email) {
  if (!normEmail(email)) return bad("email is required");
  const s = await subFor(subId, email);
  if (!s) return notFound("Subscription");
  if (s.status !== "active") return refused("not_active", `The subscription is ${s.status}, so there is no delivery to skip.`, { status: s.status });
  // Real cutoff is 11:59 pm PT the day before renewal; simplified to "renewal date must be after today".
  if (!s.next_renewal_on || s.next_renewal_on <= today()) return refused("past_cutoff", "It's past the cutoff for the next delivery; the following one can be skipped instead.");
  if (!s.customers.is_copper_club && s.skips_in_a_row >= 3) return refused("skip_limit", "3 deliveries in a row have already been skipped. Copper Club members can skip without limit; otherwise pause the subscription.");
  const next = addDays(s.next_renewal_on, s.frequency_weeks * 7);
  await db().from("subscriptions").update({ next_renewal_on: next, skips_in_a_row: s.skips_in_a_row + 1 }).eq("id", s.id);
  return ok({ subscription_id: s.id, skipped_renewal_on: s.next_renewal_on, next_renewal_on: next, message: `Skipped. The next renewal is ${next}.` });
}

export async function pauseSubscription(subId, email, months) {
  months = Number(months);
  if (!normEmail(email)) return bad("email is required");
  if (![1, 2, 3].includes(months)) return refused("invalid_months", "A pause can be 1, 2 or 3 months.");
  const s = await subFor(subId, email);
  if (!s) return notFound("Subscription");
  if (s.status !== "active") return refused("not_active", `The subscription is ${s.status}, so it can't be paused.`, { status: s.status });
  const until = addDays(today(), months * 30), resume = addDays(until, 1);
  await db().from("subscriptions").update({ status: "paused", paused_until: until, next_renewal_on: resume }).eq("id", s.id);
  return ok({ subscription_id: s.id, paused_until: until, resumes_on: resume, message: `Paused until ${until}. Deliveries resume automatically on ${resume}.` });
}

export async function resumeSubscription(subId, email) {
  const s = await subFor(subId, email);
  if (!s) return notFound("Subscription");
  if (s.status !== "paused") return refused("not_paused", `The subscription is ${s.status}.`);
  const next = addDays(today(), 3);
  await db().from("subscriptions").update({ status: "active", paused_until: null, next_renewal_on: next, skips_in_a_row: 0 }).eq("id", s.id);
  return ok({ subscription_id: s.id, next_renewal_on: next, message: `Resumed. The next renewal is ${next}.` });
}

export async function cancelSubscription(subId, email) {
  const s = await subFor(subId, email);
  if (!s) return notFound("Subscription");
  if (s.status === "cancelled") return refused("already_cancelled", "The subscription is already cancelled.");
  await db().from("subscriptions").update({ status: "cancelled", next_renewal_on: null, paused_until: null }).eq("id", s.id);
  return ok({ subscription_id: s.id, message: "Subscription cancelled. Any order already charged will still ship." });
}

export async function requestRefund(orderId, email, reason) {
  if (!orderId || !normEmail(email)) return bad("order_id and email are required");
  const o = await orderFor(orderId, email);
  if (!o) return notFound("Order");
  if (o.status !== "Delivered") return refused("not_delivered", `The order is ${o.status}. Refund requests are for delivered orders.`, { status: o.status });
  if (o.delivered_on && addDays(o.delivered_on, 30) < today()) return refused("outside_window", "The order was delivered more than 30 days ago, which is outside the refund window.");
  const { data: existing } = await db().from("refunds").select("id,status").eq("order_id", o.id).maybeSingle();
  if (existing) return refused("already_requested", `A refund (${existing.id}) is already ${existing.status} for this order.`, { refund_id: existing.id });
  const refund_id = `RF-${Math.floor(6000 + Math.random() * 3999)}`;
  await db().from("refunds").insert({ id: refund_id, order_id: o.id, amount_cents: o.total_cents, reason: String(reason || "Customer request").slice(0, 120), status: "requested" });
  return ok({ refund_id, amount: money(o.total_cents), refund_status: "requested", message: "Refund requested. Once approved it reaches the original payment method in 5–7 business days." });
}

export async function createTicket({ email, subject, summary, source = "ada" }) {
  if (!subject || !summary) return bad("subject and summary are required");
  const c = email ? await customerByEmail(email) : null;
  const { data, error } = await db().from("support_tickets").insert({ customer_id: c?.id ?? null, email: normEmail(email) || null, subject: String(subject).slice(0, 200), summary: String(summary).slice(0, 4000), source }).select("id").single();
  if (error) return { status: 500, body: { error_code: "db_error", message: error.message } };
  return ok({ ticket_id: `T-${data.id}`, message: "A Copperkettle Care teammate will reply by email within 1 business day (4 business hours for Copper Club members)." });
}

/** Demo checkout: no payment is taken. Creates a "Placed" shop order. */
export async function placeOrder(email, lines, shippingMethod = "Standard") {
  const c = await customerByEmail(email);
  if (!c) return notFound("Customer");
  const clean = lines.filter((l) => l.quantity > 0 && (COFFEES[l.name] || GEAR[l.name]));
  if (!clean.length) return bad("Cart is empty");
  const priced = clean.map((l) => {
    const gear = GEAR[l.name];
    let p = (COFFEES[l.name] || gear).price;
    if (gear && c.is_copper_club) p = Math.round(p * 0.9);
    return { name: l.name, quantity: Math.min(10, Math.floor(l.quantity)), price_cents: p };
  });
  const sub = priced.reduce((t, l) => t + l.quantity * l.price_cents, 0);
  const express = shippingMethod === "Express" && c.country === "US";
  const method = c.country === "CA" ? "Canada Standard" : express ? "US Express" : "US Standard";
  const shipping = c.is_copper_club && !express ? 0 : c.country === "CA" ? 1200 : express ? 1500 : sub >= 4000 ? 0 : 700;
  const { data: last } = await db().from("orders").select("id").order("id", { ascending: false }).limit(1).maybeSingle();
  const id = `CK-${(last ? Number(last.id.slice(3)) : 100500) + 1}`;
  const eta = addDays(today(), method === "US Express" ? 3 : method === "US Standard" ? 6 : 11);
  const { error } = await db().from("orders").insert({ id, customer_id: c.id, kind: "shop", status: "Placed", placed_on: today(), shipping_method: method, estimated_delivery_on: eta, total_cents: sub + shipping, ship_to: c.city });
  if (error) return { status: 500, body: { error_code: "db_error", message: error.message } };
  await db().from("order_items").insert(priced.map((l) => ({ order_id: id, ...l })));
  await db().from("customers").update({ beans_balance: c.beans_balance + Math.floor((sub + shipping) / 100) }).eq("id", c.id);
  return ok({ order_id: id, total: money(sub + shipping), shipping: money(shipping), message: `Order ${id} placed (demo, no payment taken).` });
}

export async function startSubscription(email, { plan, coffee, grind, frequency_weeks }) {
  const c = await customerByEmail(email);
  if (!c) return notFound("Customer");
  const P = PLANS[plan];
  const f = Number(frequency_weeks);
  if (!P || !P.freqs.includes(f) || !GRINDS.includes(grind)) return bad("Invalid plan, frequency or grind");
  const { data: active } = await db().from("subscriptions").select("id").eq("customer_id", c.id).neq("status", "cancelled");
  if (active?.length) return refused("already_subscribed", `There is already a subscription (${active[0].id}). Change it instead of starting a new one.`);
  const { data: last } = await db().from("subscriptions").select("id").order("id", { ascending: false }).limit(1).maybeSingle();
  const id = `SUB-${(last ? Number(last.id.slice(4)) : 20500) + 1}`;
  const next = addDays(today(), 1);
  await db().from("subscriptions").insert({ id, customer_id: c.id, plan, coffee: plan === "Roaster's Choice" ? "Roaster picks" : coffee in COFFEES ? coffee : "Harbor Morning", grind, frequency_weeks: f, status: "active", next_renewal_on: next, price_cents: P.price });
  return ok({ subscription_id: id, next_renewal_on: next, message: `Subscription ${id} started (demo). First renewal ${next}.` });
}
