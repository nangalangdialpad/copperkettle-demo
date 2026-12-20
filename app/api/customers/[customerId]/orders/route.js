// GET /api/customers/C-1001/orders  -> the 10 most recent orders (no pagination: Ada reads one page only)
import { unauthorized, send } from "@/lib/api";
import { listOrders } from "@/lib/ops";
export const dynamic = "force-dynamic";
export async function GET(req, { params }) { return unauthorized(req) || send(await listOrders((await params).customerId)); }
