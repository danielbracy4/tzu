// Tzu rules engine. Shared by the browser (site/tzu.js) and the online server (netlify/functions/game.mts),
// so both sides always agree on what a legal move is.

export const N = 6, NAMES = ['Jade', 'Onyx'], QUIET = 10, MAXCHAIN = 10, LOW = 4;
// Starting camp for Jade as [cell, stones]; Onyx mirrors it by rotating the board.
export const CAMP = [[18, 1], [24, 2], [30, 4], [31, 2], [32, 1]]; // 1-2-4-2-1, ten stones each
export const DIRS = [[-1, 0, '↑'], [-1, 1, '↗'], [0, 1, '→'], [1, 1, '↘'], [1, 0, '↓'], [1, -1, '↙'], [0, -1, '←'], [-1, -1, '↖']];

export const clone = b => b.map(c => c && { o: c.o, n: c.n });
export const step = (i, d) => {
  const r = Math.floor(i / N) + DIRS[d][0], c = i % N + DIRS[d][1];
  return r < 0 || r >= N || c < 0 || c >= N ? -1 : r * N + c;
};
export const count = (b, p) => b.reduce((a, c) => a + (c && c.o === p ? c.n : 0), 0);
// Starting layouts. 'classic' is the real game; the others are experiments (see experiment.html).
// Each camp lists Jade's [cell, stones]; Onyx always gets the same layout rotated half a turn.
const mirror = ([i, n]) => [Math.floor(i / N) * N + (N - 1 - i % N), n]; // flip left to right
export const VARIANTS = {
  classic: { name: 'Classic', camp: CAMP },
  four: { name: 'Four corners', camp: [...CAMP, ...CAMP.map(mirror)] }, // a second camp in the other near corner: 20 stones each
};
export const variantOf = v => (VARIANTS[v] ? v : 'classic');
export function startBoard(v = 'classic') {
  const b = Array(N * N).fill(null);
  VARIANTS[variantOf(v)].camp.forEach(([i, n]) => { b[i] = { o: 0, n }; b[N * N - 1 - i] = { o: 1, n }; });
  return b;
}

/* Sow the stack at src in direction d. Returns null if it would leave the board. */
export function sow(b, p, src, d, withSnaps) {
  const t = clone(b), snaps = withSnaps ? [] : null, cells = [src];
  let n = t[src].n, pos = src, kind = 'plain', took = 0;
  t[src] = null;
  snaps && snaps.push({ b: clone(t), hi: src });
  for (let k = 1; k <= n; k++) {
    const lastStone = k === n;
    let nx = step(pos, d);
    while (!lastStone && nx >= 0 && t[nx] && t[nx].o !== p) nx = step(nx, d); // skip enemy squares
    if (nx < 0) return null;
    pos = nx;
    const c = t[pos];
    if (!c) t[pos] = { o: p, n: 1 };
    else if (c.o === p) { c.n++; if (lastStone) kind = 'chain'; }
    else { kind = 'cap'; took = c.n; t[pos] = { o: p, n: 1 }; }
    cells.push(pos);
    snaps && snaps.push({ b: clone(t), hi: pos });
  }
  return { b: t, end: pos, kind, took, cells, snaps, d, src };
}
export const moves = (b, p, src) => DIRS.map((_, d) => sow(b, p, src, d, false)).filter(Boolean);
export const allMoves = (b, p) => b.flatMap((c, i) => c && c.o === p ? moves(b, p, i) : []);
export const hasMove = (b, p) => b.some((c, i) => c && c.o === p && moves(b, p, i).length);

// turns counts finished turns. The game's very first move may not chain (this balances the first-move advantage).
// undos marks whether each player has used their one undo this game.
export const fresh = (v = 'classic') => ({ b: startBoard(v), variant: variantOf(v), turn: 0, cap: [0, 0], winner: null, why: '', last: [], msg: '', chainAt: null, chains: 0, took: false, quiet: 0, turns: 0, undos: [0, 0] });
export const firstMove = S => S.turns === 0;

export function endTurn(S) {
  const p = S.turn, q = 1 - p;
  S.chainAt = null; S.chains = 0;
  if (typeof S.turns === 'number') S.turns++;
  const low = Math.min(count(S.b, 0), count(S.b, 1)) <= LOW;
  S.quiet = S.took || !low ? 0 : S.quiet + 1;
  S.took = false;
  if (!count(S.b, q)) { S.winner = p; S.why = `${NAMES[q]} has no stones left.`; return; }
  // One stone each: a draw, unless the two stones touch (in any of 8 directions). Then the player
  // to move can still capture, so play goes on.
  if (count(S.b, 0) === 1 && count(S.b, 1) === 1) {
    const [a, c] = [0, 1].map(o => S.b.findIndex(x => x && x.o === o));
    const touching = Math.max(Math.abs(Math.floor(a / N) - Math.floor(c / N)), Math.abs(a % N - c % N)) === 1;
    if (!touching) { S.winner = -1; S.why = 'Both sides are down to one stone, with no way to reach each other.'; return; }
  }
  if (S.quiet >= QUIET) {
    const a = count(S.b, 0), c = count(S.b, 1);
    S.winner = a === c ? -1 : a > c ? 0 : 1;
    S.why = `${QUIET} moves without a capture. ` + (a === c ? `Both have ${a} stone${a === 1 ? '' : 's'}.` : `${NAMES[S.winner]} has more stones on the board (${Math.max(a, c)} to ${Math.min(a, c)}).`);
    return;
  }
  if (!hasMove(S.b, q)) { S.winner = p; S.why = `${NAMES[q]} has no move.`; return; }
  S.turn = q;
}

/* Is sowing src in direction d a legal move for the player to move? */
export function legal(S, src, d) {
  if (S.winner !== null || !Number.isInteger(src) || !Number.isInteger(d) || d < 0 || d >= DIRS.length) return false;
  if (S.chainAt !== null && src !== S.chainAt) return false;
  const c = S.b[src];
  return !!(c && c.o === S.turn && sow(S.b, S.turn, src, d, false));
}

/* Play a sow on state S (mutates it). Returns the move, or null if illegal. */
export function applySow(S, src, d, withSnaps) {
  if (!legal(S, src, d)) return null;
  const p = S.turn, m = sow(S.b, p, src, d, withSnaps);
  S.b = m.b; S.last = m.cells;
  const note = `${NAMES[p]} sowed ${DIRS[d][2]}.`;
  if (m.kind === 'cap') { S.cap[p] += m.took; S.took = true; S.msg = note + ` Captured ${m.took}!`; endTurn(S); }
  else if (m.kind === 'chain' && firstMove(S)) { S.msg = note + ' (No chaining on the first move of the game.)'; endTurn(S); }
  else if (m.kind === 'chain' && S.chains < MAXCHAIN && moves(S.b, p, m.end).length) {
    S.chains++; S.chainAt = m.end;
    S.msg = note + ' Chain!'; // the page adds 'sow again or tap to stop' only for the player whose chain it is
  } else { S.msg = note; endTurn(S); }
  return m;
}

/* End a chain early (mutates S). Returns false if there is no chain to stop. */
export function applyStop(S) {
  if (S.winner !== null || S.chainAt === null) return false;
  S.msg = `${NAMES[S.turn]} stopped the chain.`;
  endTurn(S);
  return true;
}
