// GET  /api/refunds?order_id=CK-100249&email=...          -> refund status for an order
// POST /api/refunds  {"order_id": "...", "email": "...", "reason": "..."}  -> refund REQUEST (Delivered, within 30 days, one per order)
import { unauthorized, send, readBody, query } from "@/lib/api";
import { getRefund, requestRefund } from "@/lib/ops";
export const dynamic = "force-dynamic";
export async function GET(req) { return unauthorized(req) || send(await getRefund(query(req, "order_id"), query(req, "email"))); }
export async function POST(req) { const d = unauthorized(req); if (d) return d; const b = await readBody(req); return send(await requestRefund(b.order_id, b.email, b.reason)); }
