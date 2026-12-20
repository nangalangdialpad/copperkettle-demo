// POST /api/subscriptions/SUB-20417/skip  {"email": "..."}
import { unauthorized, send, readBody } from "@/lib/api";
import { skipDelivery } from "@/lib/ops";
export const dynamic = "force-dynamic";
export async function POST(req, { params }) { const d = unauthorized(req); if (d) return d; const b = await readBody(req); return send(await skipDelivery((await params).subscriptionId, b.email)); }
