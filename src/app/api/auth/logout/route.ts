import { json } from "@/lib/auth";
import { clearSessionCookie, destroySession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  await destroySession(request);
  return json({ ok: true }, 200, { "set-cookie": clearSessionCookie() });
}
