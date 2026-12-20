// Demo sign-in: the signed-in demo customer is kept in a cookie. There are no passwords because
// every customer is fictional. The cookie is readable by the page so the Ada widget can pass
// the customer's details to Ada as metaFields.
import { cookies } from "next/headers";
import { customerByEmail } from "@/lib/ops";

export const COOKIE = "ck_demo";
export async function currentCustomer() {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  try { const { email } = JSON.parse(decodeURIComponent(raw)); return email ? await customerByEmail(email) : null; } catch { return null; }
}
export async function signInAs(c) {
  const value = encodeURIComponent(JSON.stringify({ email: c.email, customer_id: c.id, first_name: c.first_name, is_copper_club: c.is_copper_club }));
  (await cookies()).set(COOKIE, value, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 7 });
}
export async function signOut() { (await cookies()).delete(COOKIE); }
