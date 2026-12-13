// Shared storage and helpers for Tzu online games (used by the functions in netlify/functions/).
import { getStore } from "@netlify/blobs";
import { fresh, variantOf } from "../../site/engine.js";
import { mFresh } from "../../site/mancala.js";

export type Game = {
  S: any;               // game state (see site/engine.js)
  v: number;            // version, bumped on every change
  t: (string | null)[]; // secret seat tokens: [Jade, Onyx]
  last: any;            // the latest move, so browsers can animate it
  offer: number | null; // seat that has offered a draw
  prev?: { S: any; by: number } | null; // state before the last completed turn, for that player's one undo
  turnStart?: any;      // state at the start of the turn in progress
  created: number;
  updated: number;
};

export const games = () => getStore({ name: "tzu-games", consistency: "strong" });
// Last time each seat was seen, one small key per seat ("CODE-0", "CODE-1"), so polling never rewrites the game.
export const seen = () => getStore({ name: "tzu-seen", consistency: "strong" });

export const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I to avoid mix-ups
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (x) => CHARS[x % CHARS.length]).join("");
export const cleanCode = (c: unknown) => String(c ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);

// 'classic' and 'four' are Tzu setups; 'mancala' is the original Mancala (Kalah).
export const newState = (variant: string) => (variant === "mancala" ? mFresh() : fresh(variantOf(variant)));

export function newGame(token: string, variant = "classic"): Game {
  // The creator gets a random side; the friend who joins takes the other.
  const t: (string | null)[] = crypto.getRandomValues(new Uint8Array(1))[0] & 1 ? [null, token] : [token, null];
  return { S: newState(variant), v: 0, t, last: null, offer: null, created: Date.now(), updated: Date.now() };
}

export async function load(code: string) {
  const entry = await games().getWithMetadata(code, { type: "json" });
  if (!entry) return null;
  const g = entry.data as Game;
  if (g.offer === undefined) g.offer = null; // games created before draw offers existed
  return { g, etag: entry.etag };
}

export async function create(code: string, g: Game) {
  const { modified } = await games().setJSON(code, g, { onlyIfNew: true, metadata: { updated: g.updated } });
  return modified;
}

export async function save(code: string, g: Game, etag: string) {
  g.updated = Date.now();
  const { modified } = await games().setJSON(code, g, { onlyIfMatch: etag, metadata: { updated: g.updated } });
  return modified;
}

// Seconds since each seat last checked in (null if never).
export async function away(code: string) {
  const now = Date.now();
  const [a, b] = await Promise.all([0, 1].map((s) => seen().get(`${code}-${s}`)));
  return [a, b].map((x) => (x ? Math.round((now - Number(x)) / 1000) : null));
}
export const markSeen = (code: string, seat: number) => seen().set(`${code}-${seat}`, String(Date.now()));

export function view(code: string, g: Game, token?: string | null, gone?: (number | null)[]) {
  const seat = token ? g.t.indexOf(token) : -1;
  return { code, state: g.S, version: g.v, seats: [!!g.t[0], !!g.t[1]], last: g.last, offer: g.offer, undoBy: g.prev ? g.prev.by : null, you: seat, away: gone ?? [null, null] };
}
