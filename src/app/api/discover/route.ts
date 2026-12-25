import { json, requireReadyProfile } from "@/lib/auth";
import { discover, resetDeck } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ready = await requireReadyProfile(request);
  if (ready instanceof Response) return ready;
  const cards = await discover(ready.profile);
  return json({ cards });
}

export async function POST(request: Request) {
  const ready = await requireReadyProfile(request);
  if (ready instanceof Response) return ready;
  await resetDeck(ready.profile);
  const cards = await discover(ready.profile);
  return json({ cards });
}
