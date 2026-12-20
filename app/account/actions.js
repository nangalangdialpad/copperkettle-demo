"use server";
import { redirect } from "next/navigation";
import { currentCustomer, signInAs, signOut } from "@/lib/session";
import * as ops from "@/lib/ops";

const back = (path, r) => redirect(`${path}?msg=${encodeURIComponent(r.body.message || (r.body.ok ? "Done." : "Something went wrong."))}`);

export async function signInAction(fd) {
  const c = await ops.customerByEmail(fd.get("email"));
  if (!c) redirect(`/account?msg=${encodeURIComponent("No demo customer has that email.")}`);
  await signInAs(c);
  redirect("/account");
}
export async function signOutAction() { await signOut(); redirect("/account"); }

async function me() {
  const c = await currentCustomer();
  if (!c) redirect("/account");
  return c;
}
export async function skipAction(fd) { const c = await me(); back("/account", await ops.skipDelivery(fd.get("id"), c.email)); }
export async function pauseAction(fd) { const c = await me(); back("/account", await ops.pauseSubscription(fd.get("id"), c.email, fd.get("months"))); }
export async function resumeAction(fd) { const c = await me(); back("/account", await ops.resumeSubscription(fd.get("id"), c.email)); }
export async function cancelSubAction(fd) { const c = await me(); back("/account", await ops.cancelSubscription(fd.get("id"), c.email)); }
export async function cancelOrderAction(fd) { const c = await me(); back("/account", await ops.cancelOrder(fd.get("id"), c.email)); }
export async function refundAction(fd) { const c = await me(); back("/account", await ops.requestRefund(fd.get("id"), c.email, fd.get("reason"))); }
export async function contactAction(fd) {
  const c = await me();
  back("/account", await ops.createTicket({ email: c.email, subject: fd.get("subject"), summary: fd.get("summary"), source: "web form" }));
}
export async function placeOrderAction(fd) {
  const c = await currentCustomer();
  if (!c) redirect("/account");
  const lines = [...fd.entries()].filter(([k]) => k.startsWith("qty:")).map(([k, v]) => ({ name: k.slice(4), quantity: Number(v) || 0 }));
  back("/shop", await ops.placeOrder(c.email, lines, fd.get("shipping")));
}
export async function startSubscriptionAction(fd) {
  const c = await me();
  back("/plans", await ops.startSubscription(c.email, Object.fromEntries(fd.entries())));
}
