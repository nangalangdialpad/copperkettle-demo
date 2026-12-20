// GET /api/subscriptions/SUB-20417?email=maya.testwell@example.com
import { unauthorized, send, query } from "@/lib/api";
import { getSubscription } from "@/lib/ops";
export const dynamic = "force-dynamic";
export async function GET(req, { params }) { return unauthorized(req) || send(await getSubscription((await params).subscriptionId, query(req, "email"))); }
