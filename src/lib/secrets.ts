import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { sql } from "./db";

export async function getAppSecret(name: string): Promise<string> {
  const existing = await sql<{ value: string }>("select value from app_secrets where name = $1", [name]);
  if (existing[0]?.value) return existing[0].value;
  const value = randomBytes(32).toString("hex");
  await sql("insert into app_secrets (name, value) values ($1, $2) on conflict do nothing", [name, value]);
  const stored = await sql<{ value: string }>("select value from app_secrets where name = $1", [name]);
  if (!stored[0]?.value) throw new Error("Could not create app secret");
  return stored[0].value;
}

export async function signValue(value: string): Promise<string> {
  const secret = await getAppSecret("oauth_state");
  return createHmac("sha256", secret).update(value).digest("hex");
}

export async function verifySignedValue(value: string, signature: string): Promise<boolean> {
  const expected = await signValue(value);
  const left = Buffer.from(expected, "hex");
  const right = Buffer.from(signature, "hex");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
