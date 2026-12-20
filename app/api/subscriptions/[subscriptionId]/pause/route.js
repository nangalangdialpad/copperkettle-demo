// POST /api/subscriptions/SUB-20417/pause  {"email": "...", "months": 1|2|3}
import { unauthorized, send, readBody } from "@/lib/api";
import { pauseSubscription } from "@/lib/ops";
export const dynamic = "force-dynamic";
export async function POST(req, { params }) { const d = unauthorized(req); if (d) return d; const b = await readBody(req); return send(await pauseSubscription((await params).subscriptionId, b.email, b.months)); }
