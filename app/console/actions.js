"use server";
// Care console actions (the page is password-protected by proxy.js).
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { today, addDays } from "@/lib/ops";

const STATUSES = ["Placed", "Roasting", "Packed", "Shipped", "Delivered", "Cancelled", "Refunded"];
const done = (q, msg) => redirect(`/console?q=${encodeURIComponent(q || "")}&msg=${encodeURIComponent(msg)}`);

export async function setOrderStatus(fd) {
  const id = fd.get("id"), status = fd.get("status"), q = fd.get("q");
  if (!STATUSES.includes(status)) done(q, "Unknown status");
  const patch = { status };
  if (status === "Shipped") { patch.tracking_number = `PP${Date.now().toString().slice(-10)}US`; }
  if (status === "Delivered") patch.delivered_on = today();
  await db().from("orders").update(patch).eq("id", id);
  done(q, `${id} is now ${status}.`);
}
export async function decideRefund(fd) {
  const id = fd.get("id"), decision = fd.get("decision"), q = fd.get("q");
  if (!["issued", "declined"].includes(decision)) done(q, "Unknown decision");
  const { data: r } = await db().from("refunds").update({ status: decision, issued_on: decision === "issued" ? today() : null }).eq("id", id).select("order_id").single();
  if (decision === "issued" && r) await db().from("orders").update({ status: "Refunded" }).eq("id", r.order_id);
  done(q, `Refund ${id} ${decision}.`);
}
export async function setTicketStatus(fd) {
  await db().from("support_tickets").update({ status: fd.get("status") }).eq("id", Number(fd.get("id")));
  done(fd.get("q"), `Ticket T-${fd.get("id")} marked ${fd.get("status")}.`);
}
export async function addStoreCredit(fd) {
  const id = fd.get("id"), cents = Math.round(Number(fd.get("dollars")) * 100), q = fd.get("q");
  if (!Number.isFinite(cents) || cents === 0 || Math.abs(cents) > 50000) done(q, "Enter an amount between -500 and 500.");
  const { data: c } = await db().from("customers").select("store_credit_cents").eq("id", id).single();
  await db().from("customers").update({ store_credit_cents: Math.max(0, c.store_credit_cents + cents) }).eq("id", id);
  done(q, `Store credit adjusted by $${(cents / 100).toFixed(2)}.`);
}
export async function toggleCopperClub(fd) {
  const id = fd.get("id"), on = fd.get("on") === "1";
  await db().from("customers").update({ is_copper_club: on, copper_club_renews_on: on ? addDays(today(), 365) : null }).eq("id", id);
  done(fd.get("q"), on ? "Copper Club added." : "Copper Club removed.");
}
export async function releaseHold(fd) {
  await db().from("subscriptions").update({ status: "active", next_renewal_on: addDays(today(), 2) }).eq("id", fd.get("id")).eq("status", "on_hold");
  done(fd.get("q"), `${fd.get("id")} taken off hold.`);
}
export async function resetDemoNote() { done("", "To reset all demo data, run supabase/seed.sql again in the Supabase SQL Editor."); }
