import { viewerIsReady } from "./age";
import { getSession, type AccountSession } from "./session";
import { ensureViewer, getViewerProfile } from "./store";
import type { Profile } from "./types";

export const noStore = { "cache-control": "private, no-store" };

export function json(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return Response.json(data, { status, headers: { ...noStore, ...extraHeaders } });
}

export function unauthorized(): Response {
  return json({ error: "Sign in to continue" }, 401);
}

export async function requireAccount(request: Request): Promise<AccountSession | Response> {
  const session = await getSession(request);
  if (!session) return unauthorized();
  return session;
}

export async function requireVerifiedAccount(request: Request): Promise<AccountSession | Response> {
  const session = await requireAccount(request);
  if (session instanceof Response) return session;
  if (!session.emailVerified) {
    return json({ error: "Confirm your email first" }, 403);
  }
  return session;
}

export async function requireReadyProfile(
  request: Request,
): Promise<{ session: AccountSession; profile: Profile } | Response> {
  const session = await requireVerifiedAccount(request);
  if (session instanceof Response) return session;
  const profile = await getViewerProfile(session.ownerKey);
  if (!viewerIsReady(profile)) {
    return json({ error: "Finish setting up your profile first" }, 403);
  }
  return { session, profile };
}

export async function loadViewer(session: AccountSession): Promise<Profile> {
  return ensureViewer(session.ownerKey, session.accountId);
}
