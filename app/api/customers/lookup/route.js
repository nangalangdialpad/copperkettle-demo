// GET /api/customers/lookup?email=maya.testwell@example.com
import { unauthorized, send, query } from "@/lib/api";
import { lookupCustomer } from "@/lib/ops";
export const dynamic = "force-dynamic";
export async function GET(req) { return unauthorized(req) || send(await lookupCustomer(query(req, "email"))); }
