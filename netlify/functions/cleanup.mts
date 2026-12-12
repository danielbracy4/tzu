// Deletes old online games once a day so storage doesn't fill up with abandoned games.
// Runs at 08:00 UTC (3 AM Eastern in winter, 4 AM in summer).
import type { Config } from "@netlify/functions";
import { games, seen } from "../lib/games.mts";

const DAY = 24 * 60 * 60 * 1000;
const KEEP_DAYS = 3; // a game untouched for this long is deleted

export default async () => {
  const cutoff = Date.now() - KEEP_DAYS * DAY;
  const store = games();
  const { blobs } = await store.list();
  let removed = 0;
  for (const { key } of blobs) {
    const meta = await store.getMetadata(key);
    const updated = Number(meta?.metadata?.updated ?? 0);
    if (updated < cutoff) {
      await store.delete(key);
      await Promise.all([0, 1].map((s) => seen().delete(`${key}-${s}`)));
      removed++;
    }
  }
  console.log(`Cleanup: checked ${blobs.length} games, removed ${removed}.`);
};

export const config: Config = { schedule: "0 8 * * *" };
