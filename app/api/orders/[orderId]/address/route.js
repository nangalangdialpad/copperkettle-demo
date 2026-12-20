// POST /api/orders/CK-100250/address  {"email": "...", "ship_to": "..."}   Only while status is "Placed".
import { unauthorized, send, readBody } from "@/lib/api";
import { changeAddress } from "@/lib/ops";
export const dynamic = "force-dynamic";
export async function POST(req, { params }) { const d = unauthorized(req); if (d) return d; const b = await readBody(req); return send(await changeAddress((await params).orderId, b.email, b.ship_to)); }
