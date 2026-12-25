import { sql } from "./db";

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const windowSeconds = Math.max(1, Math.ceil(windowMs / 1000));
  const rows = await sql<{ hits: number }>(
    `insert into rate_limits (key, hits, window_started_at)
     values ($1, 1, now())
     on conflict (key) do update set
       hits = case
         when rate_limits.window_started_at < now() - ($2 || ' seconds')::interval then 1
         else rate_limits.hits + 1
       end,
       window_started_at = case
         when rate_limits.window_started_at < now() - ($2 || ' seconds')::interval then now()
         else rate_limits.window_started_at
       end
     returning hits`,
    [key, String(windowSeconds)],
  );
  return Number(rows[0]?.hits ?? limit + 1) <= limit;
}

export function clientKey(request: Request, suffix: string): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  return `${forwarded || realIp || "local"}:${suffix}`;
}
