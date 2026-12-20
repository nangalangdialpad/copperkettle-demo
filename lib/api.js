// Every API endpoint needs:  Authorization: Bearer <ADA_API_TOKEN>
import { NextResponse } from "next/server";
export function unauthorized(req) {
  const expected = process.env.ADA_API_TOKEN;
  const got = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!expected) return send({ status: 500, body: { error_code: "server_not_configured", message: "ADA_API_TOKEN is not set on the server." } });
  if (got !== expected) return send({ status: 401, body: { error_code: "unauthorized", message: "Missing or wrong bearer token." } });
  return null;
}
export const send = ({ status, body }) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
export async function readBody(req) { try { return await req.json(); } catch { return {}; } }
export const query = (req, k) => new URL(req.url).searchParams.get(k);
