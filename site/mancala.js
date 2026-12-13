// Mancala (Kalah, the most common version): 6 pits a side, 4 seeds in each, a store at each end.
// Shared by the browser and the online server, like engine.js.
//
// Pits are numbered counterclockwise: Jade's pits 0-5 (bottom row, left to right), Jade's store 6,
// Onyx's pits 7-12 (top row, right to left), Onyx's store 13.

export const NAMES = ['Jade', 'Onyx'];
export const STORE = [6, 13];
export const isPit = (who, i) => (who === 0 ? i >= 0 && i <= 5 : i >= 7 && i <= 12);
export const opposite = i => 12 - i;

// Same shape as the Tzu state where it matters to the page and server (turn, winner, undos, turns).
export const mFresh = () => ({
  game: 'mancala', variant: 'mancala',
  p: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0],
  turn: 0, winner: null, why: '', msg: '', last: [],
  chainAt: null, again: false, // again: the player gets another turn (last seed landed in their store)
  cap: [0, 0], undos: [0, 0], turns: 0,
});

export const mMoves = S => (S.winner !== null ? [] : [0, 1, 2, 3, 4, 5].map(k => (S.turn === 0 ? k : 7 + k)).filter(i => S.p[i] > 0));

/* Sow the pit counterclockwise, one seed per hole, skipping the opponent's store. */
export function mSow(p0, who, pit, withSnaps) {
  const p = [...p0], snaps = withSnaps ? [] : null, cells = [pit];
  let n = p[pit], i = pit, kind = 'plain', took = 0;
  p[pit] = 0;
  snaps && snaps.push({ p: [...p], hi: pit });
  while (n > 0) {
    i = (i + 1) % 14;
    if (i === STORE[1 - who]) continue;
    p[i]++; n--; cells.push(i);
    snaps && snaps.push({ p: [...p], hi: i });
  }
  if (i === STORE[who]) kind = 'again';
  else if (isPit(who, i) && p[i] === 1 && p[opposite(i)] > 0) {
    // Last seed in one of your own empty pits: take it and everything opposite.
    took = p[opposite(i)] + 1;
    p[STORE[who]] += took; p[i] = 0; p[opposite(i)] = 0;
    kind = 'cap';
    snaps && snaps.push({ p: [...p], hi: STORE[who] });
  }
  return { p, end: i, kind, took, cells, snaps, pit };
}

/* Play a pit on state S (mutates it). Returns the move, or null if illegal. */
export function mApply(S, pit, withSnaps) {
  if (!Number.isInteger(pit) || !mMoves(S).includes(pit)) return null;
  const who = S.turn, m = mSow(S.p, who, pit, withSnaps);
  S.p = m.p; S.last = m.cells;
  S.msg = `${NAMES[who]} sowed ${m.cells.length - 1} seed${m.cells.length === 2 ? '' : 's'}.`;
  if (m.kind === 'cap') { S.cap[who] += m.took; S.msg += ` Captured ${m.took}!`; }
  const side = [0, 1].map(w => S.p.slice(w ? 7 : 0, w ? 13 : 6).reduce((a, x) => a + x, 0));
  if (side[0] === 0 || side[1] === 0) {
    // One side is empty: the other side's seeds go to their owner's store, and the game ends.
    S.p[6] += side[0]; S.p[13] += side[1];
    for (let k = 0; k < 6; k++) { S.p[k] = 0; S.p[7 + k] = 0; }
    S.winner = S.p[6] > S.p[13] ? 0 : S.p[13] > S.p[6] ? 1 : -1;
    S.why = `Final score ${S.p[6]} to ${S.p[13]}.`;
    S.again = false;
    return m;
  }
  if (m.kind === 'again') { S.again = true; S.msg += ' Last seed in the store: go again!'; }
  else { S.again = false; S.turn = 1 - who; S.turns++; }
  return m;
}

/* ---- computer player ---- */
const copy = S => ({ ...S, p: [...S.p], cap: [...S.cap] });
const score = (S, me) => (S.winner !== null ? (S.winner === me ? 1000 : S.winner === -1 ? 0 : -1000) : 0) + S.p[STORE[me]] - S.p[STORE[1 - me]];

function search(S, me, depth, alpha, beta) {
  if (depth === 0 || S.winner !== null) return score(S, me);
  const maxing = S.turn === me;
  let best = maxing ? -Infinity : Infinity;
  for (const pit of mMoves(S)) {
    const T = copy(S); mApply(T, pit, false);
    const v = search(T, me, depth - 1, alpha, beta);
    if (maxing) { best = Math.max(best, v); alpha = Math.max(alpha, v); }
    else { best = Math.min(best, v); beta = Math.min(beta, v); }
    if (beta <= alpha) break;
  }
  return best;
}

export const M_LEVELS = {
  // Easy: mostly random, sometimes takes a free turn.
  easy(S) {
    const ms = mMoves(S);
    const again = ms.filter(pit => mSow(S.p, S.turn, pit, false).kind === 'again');
    if (again.length && Math.random() < .4) return again[0];
    return ms[Math.floor(Math.random() * ms.length)];
  },
  // Medium: looks one move ahead for free turns and captures.
  medium(S) {
    let best = null, bs = -Infinity;
    for (const pit of mMoves(S)) {
      const m = mSow(S.p, S.turn, pit, false);
      const s = (m.p[STORE[S.turn]] - S.p[STORE[S.turn]]) + (m.kind === 'again' ? 2.5 : 0) + Math.random() * 1.5;
      if (s > bs) { bs = s; best = pit; }
    }
    return best;
  },
  // Hard: searches several moves ahead.
  hard(S) {
    const me = S.turn;
    let best = null, bs = -Infinity;
    for (const pit of mMoves(S)) {
      const T = copy(S); mApply(T, pit, false);
      const v = search(T, me, 6, -Infinity, Infinity) + Math.random() * .2;
      if (v > bs) { bs = v; best = pit; }
    }
    return best;
  },
};
export const mChoose = (S, level = 'medium') => M_LEVELS[level](S);
