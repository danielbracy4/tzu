// Online play for Tzu: everything after a game is created (see new-game.mts).
//
//   GET  /api/game?code=ABCDE         -> the game (send x-tzu-token to learn your seat and check in)
//   POST /api/game {op, code, token, ...}
//     join                            -> take the open seat (or get your seat back)
//     move {version, action}          -> Tzu: {type:"sow",src,d} or {type:"stop"}; Mancala: {type:"pit",pit}
//     resign                          -> you lose
//     offer / accept / decline        -> draw offers ("decline" also withdraws your own offer)
//     claim                           -> win if your opponent has been gone for CLAIM_AFTER seconds
//     undo                            -> take back your last turn, once per game, before your opponent moves
//     rematch                         -> new game with sides swapped
//
// Every move is checked with the same rules engine the browser uses, so a player can only
// move on their own turn and only make legal moves.
import type { Config } from "@netlify/functions";
import { NAMES, applySow, applyStop } from "../../site/engine.js";
import { mApply } from "../../site/mancala.js";
import { away, cleanCode, load, markSeen, newState, reply, save, view } from "../lib/games.mts";

const CLAIM_AFTER = 120; // seconds an opponent must be gone before you can claim the win

export default async (req: Request) => {
  try {
    if (req.method === "GET") {
      const code = cleanCode(new URL(req.url).searchParams.get("code"));
      const found = code && (await load(code));
      if (!found) return reply({ error: "No game with that code." }, 404);
      const token = req.headers.get("x-tzu-token");
      const seat = token ? found.g.t.indexOf(token) : -1;
      const gone = await away(code);
      if (seat >= 0 && (gone[seat] === null || gone[seat]! > 8)) { await markSeen(code, seat); gone[seat] = 0; }
      return reply(view(code, found.g, token, gone));
    }

    const body = await req.json().catch(() => ({}));
    const code = cleanCode(body.code);
    const found = code && (await load(code));
    if (!found) return reply({ error: "No game with that code." }, 404);
    const { g, etag } = found;
    const token: string | null = typeof body.token === "string" ? body.token : null;
    const respond = async (status = 200, extra = {}) => reply({ ...extra, ...view(code, g, token, await away(code)) }, status);
    const commit = async () => {
      g.v++;
      if (!(await save(code, g, etag))) return reply({ error: "The board changed. Try again." }, 409);
      return respond();
    };

    if (body.op === "join") {
      if (token && g.t.includes(token)) { await markSeen(code, g.t.indexOf(token)); return respond(200, { token }); }
      const open = g.t.indexOf(null);
      if (open < 0) return respond(409, { error: "This game already has two players." });
      const t = crypto.randomUUID();
      g.t[open] = t;
      if (!(await save(code, g, etag))) return reply({ error: "Someone else just joined. Try again." }, 409);
      await markSeen(code, open);
      return reply({ token: t, ...view(code, g, t, await away(code)) });
    }

    const seat = token ? g.t.indexOf(token) : -1;
    if (seat < 0) return reply({ error: "You're not a player in this game." }, 403);
    const other = 1 - seat;
    const playing = g.S.winner === null && !!g.t[0] && !!g.t[1];

    switch (body.op) {
      case "move": {
        if (body.version !== g.v) return respond(409, { error: "The board changed. Refreshing." });
        if (!playing) return respond(409, { error: g.S.winner === null ? "Wait for your opponent to join." : "The game is over." });
        if (g.S.turn !== seat) return respond(409, { error: "It's not your turn." });
        const a = body.action ?? {};
        const mancala = g.S.game === "mancala";
        const before = JSON.parse(JSON.stringify(mancala ? g.S.p : g.S.b));
        // A turn can span several moves (Tzu chains, Mancala free turns); remember where it started, for undo.
        const startOfTurn = g.S.chainAt === null && !g.S.again ? JSON.parse(JSON.stringify(g.S)) : null;
        const ok = mancala ? a.type === "pit" && !!mApply(g.S, a.pit, false)
          : a.type === "sow" ? !!applySow(g.S, a.src, a.d, false) : a.type === "stop" ? applyStop(g.S) : false;
        if (!ok) return reply({ error: "That move isn't allowed." }, 400);
        if (startOfTurn) g.turnStart = startOfTurn;
        if (g.prev && g.prev.by !== seat) g.prev = null; // your opponent has moved, so your undo is gone
        if (g.S.turn !== seat || g.S.winner !== null) { g.prev = { S: g.turnStart, by: seat }; g.turnStart = null; }
        g.last = a.type === "sow" ? { type: "sow", src: a.src, d: a.d, p: seat, v: g.v + 1, before }
          : a.type === "pit" ? { type: "pit", pit: a.pit, p: seat, v: g.v + 1, before } : { type: "stop", p: seat, v: g.v + 1 };
        g.offer = null; // making a move cancels any draw offer
        return commit();
      }
      case "resign":
        if (!playing) return respond(409, { error: "There's no game in progress." });
        Object.assign(g.S, { winner: other, why: `${NAMES[seat]} resigned.`, chainAt: null, msg: "" });
        g.offer = null; g.last = null;
        return commit();
      case "offer":
        if (!playing) return respond(409, { error: "There's no game in progress." });
        if (g.offer === other) { Object.assign(g.S, { winner: -1, why: "Both players agreed.", chainAt: null, msg: "" }); g.offer = null; g.last = null; return commit(); }
        if (g.offer === seat) return respond();
        g.offer = seat;
        return commit();
      case "accept":
        if (!playing || g.offer !== other) return respond(409, { error: "There's no draw offer to accept." });
        Object.assign(g.S, { winner: -1, why: "Both players agreed.", chainAt: null, msg: "" });
        g.offer = null; g.last = null;
        return commit();
      case "decline":
        if (g.offer === null) return respond();
        g.offer = null;
        return commit();
      case "claim": {
        const gone = (await away(code))[other];
        if (!playing) return respond(409, { error: "There's no game in progress." });
        if (gone === null || gone < CLAIM_AFTER) return respond(409, { error: "Your opponent is still here." });
        Object.assign(g.S, { winner: seat, why: `${NAMES[other]} left the game.`, chainAt: null, msg: "" });
        g.offer = null; g.last = null;
        return commit();
      }
      case "undo": {
        if (!playing) return respond(409, { error: "There's no game in progress." });
        const used = [...(g.S.undos ?? [0, 0])];
        if (used[seat]) return respond(409, { error: "You've already used your undo this game." });
        if (!g.prev || g.prev.by !== seat || g.S.turn === seat || g.S.chainAt !== null || g.S.again) return respond(409, { error: "You can only undo your last turn, before your opponent moves." });
        used[seat] = 1;
        g.S = g.prev.S;
        g.S.undos = used;
        g.S.msg = `${NAMES[seat]} took back their last turn.`;
        g.prev = null; g.offer = null; g.last = null;
        return commit();
      }
      case "rematch":
        if (g.S.winner === null) return respond(409, { error: "The game isn't over yet." });
        g.S = newState(g.S.game === "mancala" ? "mancala" : g.S.variant); // same game as the one just played
        g.t.reverse(); // swap sides so the other player moves first
        g.offer = null; g.last = null; g.prev = null; g.turnStart = null;
        return commit();
    }
    return reply({ error: "Unknown request." }, 400);
  } catch (err) {
    console.error(err);
    return reply({ error: "Server error. Please try again." }, 500);
  }
};

// Polling is frequent (every 1.5 s per player), so this limit is generous; it only stops floods.
export const config: Config = {
  path: "/api/game",
  method: ["GET", "POST"],
  rateLimit: { windowLimit: 300, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
