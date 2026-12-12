// Creates an online Tzu game: POST /api/new  ->  { code, token, ... }
// Kept separate from /api/game so it can have a much stricter rate limit.
import type { Config } from "@netlify/functions";
import { away, create, markSeen, newCode, newGame, reply, view } from "../lib/games.mts";

export default async (req: Request) => {
  try {
    const token = crypto.randomUUID();
    const g = newGame(token);
    for (let tries = 0; tries < 5; tries++) {
      const code = newCode();
      if (await create(code, g)) {
        const seat = g.t.indexOf(token);
        await markSeen(code, seat);
        return reply({ token, ...view(code, g, token, await away(code)) });
      }
    }
    return reply({ error: "Couldn't create a game. Please try again." }, 500);
  } catch (err) {
    console.error(err);
    return reply({ error: "Server error. Please try again." }, 500);
  }
};

// At most 10 new games per minute from one visitor.
export const config: Config = {
  path: "/api/new",
  method: "POST",
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
