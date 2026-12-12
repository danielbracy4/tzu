// Cookie-free usage counts. The site sends an anonymous event name, e.g. POST /api/hit?e=end_computer_easy_win,
// and this function simply answers "204 No Content". Nothing is stored here: the counts are read from
// Netlify's request logs (Logs & metrics > Observability, top URLs with query), so no personal data is kept.
import type { Config } from "@netlify/functions";

export default async () => new Response(null, { status: 204, headers: { "cache-control": "no-store" } });

export const config: Config = {
  path: "/api/hit",
  method: ["POST", "GET"],
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
