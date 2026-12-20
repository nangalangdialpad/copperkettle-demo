// POST /api/tickets  {"email": "...", "subject": "...", "summary": "..."}
// A home-made handoff: Ada sends the conversation summary here and it appears in the /console page.
import { unauthorized, send, readBody } from "@/lib/api";
import { createTicket } from "@/lib/ops";
export const dynamic = "force-dynamic";
export async function POST(req) { const d = unauthorized(req); if (d) return d; const b = await readBody(req); return send(await createTicket(b)); }
