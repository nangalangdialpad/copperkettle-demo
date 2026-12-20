// GET /api/orders/CK-100245?email=maya.testwell@example.com   (email must match the order: a simple identity check)
import { unauthorized, send, query } from "@/lib/api";
import { getOrder } from "@/lib/ops";
export const dynamic = "force-dynamic";
export async function GET(req, { params }) { return unauthorized(req) || send(await getOrder((await params).orderId, query(req, "email"))); }
