// Online play for Tzu. One game = one blob in the "tzu-games" store.
//
//   GET  /api/game?code=ABCDE            -> current game (send x-tzu-token to learn your seat)
//   POST /api/game {op:"create"}         -> new game; you get a random side
//   POST /api/game {op:"join", code}     -> take the open seat (or get your seat back)
//   POST /api/game {op:"move", code, token, version, action:{type:"sow",src,d}|{type:"stop"}}
//   POST /api/game {op:"rematch", code, token}  -> new game with sides swapped
//
// Every move is checked with the same rules engine the browser uses, so a player
// can only move on their own turn and only make legal moves.
import { getStore } from "@netlify/blobs";
import type { Config } from "@netlify/functions";
import { fresh, applySow, applyStop } from "../../site/engine.js";

type Game = { S: any; v: number; t: (string | null)[]; last: any; created: number; updated: number };

const store = () => getStore({ name: "tzu-games", consistency: "strong" });
const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I to avoid mix-ups
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (x) => CHARS[x % CHARS.length]).join("");
const cleanCode = (c: unknown) => String(c ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);

function view(code: string, g: Game, token?: string | null) {
  const seat = token ? g.t.indexOf(token) : -1;
  return { code, state: g.S, version: g.v, seats: [!!g.t[0], !!g.t[1]], last: g.last, you: seat };
}

async function load(code: string) {
  const entry = await store().getWithMetadata(code, { type: "json" });
  return entry ? { g: entry.data as Game, etag: entry.etag } : null;
}

async function save(code: string, g: Game, etag: string) {
  g.updated = Date.now();
  const { modified } = await store().setJSON(code, g, { onlyIfMatch: etag });
  return modified;
}

export default async (req: Request) => {
  try {
    if (req.method === "GET") {
      const code = cleanCode(new URL(req.url).searchParams.get("code"));
      const found = code && (await load(code));
      if (!found) return reply({ error: "No game with that code." }, 404);
      return reply(view(code, found.g, req.headers.get("x-tzu-token")));
    }

    const body = await req.json().catch(() => ({}));

    if (body.op === "create") {
      const token = crypto.randomUUID();
      const seats: (string | null)[] = crypto.getRandomValues(new Uint8Array(1))[0] & 1 ? [null, token] : [token, null];
      const g: Game = { S: fresh(), v: 0, t: seats, last: null, created: Date.now(), updated: Date.now() };
      for (let tries = 0; tries < 5; tries++) {
        const code = newCode();
        const { modified } = await store().setJSON(code, g, { onlyIfNew: true });
        if (modified) return reply({ token, ...view(code, g, token) });
      }
      return reply({ error: "Couldn't create a game. Please try again." }, 500);
    }

    const code = cleanCode(body.code);
    const found = code && (await load(code));
    if (!found) return reply({ error: "No game with that code." }, 404);
    const { g, etag } = found;
    const token: string | null = typeof body.token === "string" ? body.token : null;

    if (body.op === "join") {
      if (token && g.t.includes(token)) return reply({ token, ...view(code, g, token) });
      const open = g.t.indexOf(null);
      if (open < 0) return reply({ error: "This game already has two players.", ...view(code, g) }, 409);
      const t = crypto.randomUUID();
      g.t[open] = t;
      if (!(await save(code, g, etag))) return reply({ error: "Someone else just joined. Try again." }, 409);
      return reply({ token: t, ...view(code, g, t) });
    }

    const seat = token ? g.t.indexOf(token) : -1;
    if (seat < 0) return reply({ error: "You're not a player in this game." }, 403);

    if (body.op === "move") {
      if (body.version !== g.v) return reply({ error: "The board changed. Refreshing.", ...view(code, g, token) }, 409);
      if (!g.t[0] || !g.t[1]) return reply({ error: "Wait for your opponent to join.", ...view(code, g, token) }, 409);
      if (g.S.turn !== seat || g.S.winner !== null) return reply({ error: "It's not your turn.", ...view(code, g, token) }, 409);
      const a = body.action ?? {};
      const before = JSON.stringify(g.S.b);
      let ok = false;
      if (a.type === "sow") ok = !!applySow(g.S, a.src, a.d, false);
      else if (a.type === "stop") ok = applyStop(g.S);
      if (!ok) return reply({ error: "That move isn't allowed." }, 400);
      g.v++;
      g.last = a.type === "sow" ? { type: "sow", src: a.src, d: a.d, p: seat, v: g.v, before: JSON.parse(before) } : { type: "stop", p: seat, v: g.v };
      if (!(await save(code, g, etag))) return reply({ error: "The board changed. Refreshing." }, 409);
      return reply(view(code, g, token));
    }

    if (body.op === "rematch") {
      if (g.S.winner === null) return reply({ error: "The game isn't over yet." }, 409);
      g.S = fresh();
      g.t.reverse(); // swap sides so the other player moves first
      g.v++;
      g.last = null;
      if (!(await save(code, g, etag))) return reply({ error: "Try again." }, 409);
      return reply(view(code, g, token));
    }

    return reply({ error: "Unknown request." }, 400);
  } catch (err) {
    console.error(err);
    return reply({ error: "Server error. Please try again." }, 500);
  }
};

export const config: Config = { path: "/api/game", method: ["GET", "POST"] };
