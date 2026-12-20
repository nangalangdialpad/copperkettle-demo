// Password-protects the support console (/console). Set CONSOLE_PASSWORD in Vercel.
// Browser shows a sign-in box: any username, password = CONSOLE_PASSWORD.
import { NextResponse } from "next/server";

export function proxy(req) {
  const pw = process.env.CONSOLE_PASSWORD;
  if (!pw) return new NextResponse("Set CONSOLE_PASSWORD to use the console.", { status: 503 });
  const auth = req.headers.get("authorization") || "";
  if (auth.startsWith("Basic ")) {
    const [, given] = atob(auth.slice(6)).split(/:(.*)/s);
    if (given === pw) return NextResponse.next();
  }
  return new NextResponse("Sign in required", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Copperkettle console"' } });
}
export const config = { matcher: ["/console/:path*"] };
