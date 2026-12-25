import { createPrivateKey, createPublicKey, createSign, createVerify, type JsonWebKey } from "node:crypto";
import { sql } from "./db";
import { hashToken, randomToken } from "./password";
import { signValue, verifySignedValue } from "./secrets";

const APPLE_ISSUER = "https://appleid.apple.com";
const APPLE_JWKS = "https://appleid.apple.com/auth/keys";

export function appleConfigured(): boolean {
  return Boolean(
    process.env.APPLE_CLIENT_ID?.trim() &&
      process.env.APPLE_TEAM_ID?.trim() &&
      process.env.APPLE_KEY_ID?.trim() &&
      process.env.APPLE_PRIVATE_KEY?.trim() &&
      process.env.APPLE_REDIRECT_URI?.trim(),
  );
}

export function appleClientId(): string {
  return process.env.APPLE_CLIENT_ID?.trim() ?? "";
}

export function appleRedirectUri(): string {
  return process.env.APPLE_REDIRECT_URI?.trim() ?? "";
}

export async function createAppleState(): Promise<string> {
  const nonce = randomToken(16);
  const signature = await signValue(nonce);
  const state = `${nonce}.${signature}`;
  await sql(
    `insert into oauth_states (state_hash, expires_at)
     values ($1, now() + interval '10 minutes')`,
    [hashToken(state)],
  );
  await sql("delete from oauth_states where expires_at < now()");
  return state;
}

export async function consumeAppleState(state: string): Promise<boolean> {
  const [nonce, signature] = state.split(".");
  if (!nonce || !signature) return false;
  if (!(await verifySignedValue(nonce, signature))) return false;
  const rows = await sql<{ state_hash: string }>(
    `delete from oauth_states
     where state_hash = $1 and expires_at > now()
     returning state_hash`,
    [hashToken(state)],
  );
  return Boolean(rows[0]);
}

export function appleAuthorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: appleClientId(),
    redirect_uri: appleRedirectUri(),
    response_type: "code id_token",
    response_mode: "form_post",
    scope: "name email",
    state,
  });
  return `https://appleid.apple.com/auth/authorize?${params.toString()}`;
}

function appleClientSecret(): string {
  const teamId = process.env.APPLE_TEAM_ID?.trim() ?? "";
  const clientId = appleClientId();
  const keyId = process.env.APPLE_KEY_ID?.trim() ?? "";
  const pem = (process.env.APPLE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n").trim();
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "ES256", kid: keyId })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      iss: teamId,
      iat: now,
      exp: now + 60 * 10,
      aud: APPLE_ISSUER,
      sub: clientId,
    }),
  ).toString("base64url");
  const signer = createSign("SHA256");
  signer.update(`${header}.${payload}`);
  const key = createPrivateKey(pem);
  const signature = signer.sign({ key, dsaEncoding: "ieee-p1363" }).toString("base64url");
  return `${header}.${payload}.${signature}`;
}

export async function exchangeAppleCode(code: string): Promise<{ idToken: string }> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: appleRedirectUri(),
    client_id: appleClientId(),
    client_secret: appleClientSecret(),
  });
  const response = await fetch("https://appleid.apple.com/auth/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  const data = (await response.json().catch(() => ({}))) as { id_token?: string; error?: string };
  if (!response.ok || !data.id_token) {
    throw new Error("Apple sign-in failed");
  }
  return { idToken: data.id_token };
}

type AppleClaims = {
  iss?: string;
  aud?: string;
  exp?: number;
  sub?: string;
  email?: string;
};

export async function verifyAppleIdToken(idToken: string): Promise<{ sub: string; email: string }> {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("Apple sign-in failed");
  const header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")) as { kid?: string; alg?: string };
  const claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as AppleClaims;
  if (header.alg !== "RS256" || !header.kid) throw new Error("Apple sign-in failed");
  if (claims.iss !== APPLE_ISSUER) throw new Error("Apple sign-in failed");
  if (claims.aud !== appleClientId()) throw new Error("Apple sign-in failed");
  if (!claims.sub || !claims.exp || claims.exp * 1000 < Date.now() - 60_000) {
    throw new Error("Apple sign-in failed");
  }

  const jwksResponse = await fetch(APPLE_JWKS);
  const jwks = (await jwksResponse.json()) as { keys?: JsonWebKey[] };
  const jwk = jwks.keys?.find((key) => key.kid === header.kid);
  if (!jwk) throw new Error("Apple sign-in failed");
  const key = createPublicKey({ key: jwk, format: "jwk" });
  const verifier = createVerify("SHA256");
  verifier.update(`${parts[0]}.${parts[1]}`);
  const signature = Buffer.from(parts[2], "base64url");
  if (!verifier.verify(key, signature)) throw new Error("Apple sign-in failed");

  return {
    sub: claims.sub,
    email: typeof claims.email === "string" ? claims.email.toLowerCase() : "",
  };
}
