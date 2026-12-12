// Plays the computer levels against each other to check that each is stronger than the last.
// Usage: node tools/ai-match.mjs [games]
import { fresh, applySow, applyStop } from '../site/engine.js';
import { choose } from '../site/ai.js';

function play(levels) {
  const S = fresh();
  for (let n = 0; n < 400 && S.winner === null; n++) {
    const m = choose(S.b, S.turn, S.chainAt, levels[S.turn]);
    if (m) applySow(S, m.src, m.d); else applyStop(S);
  }
  return S.winner; // 0, 1, -1 (draw) or null (too long)
}

const games = +process.argv[2] || 200;
for (const [a, b] of [['hard', 'medium'], ['medium', 'easy'], ['hard', 'easy']]) {
  let wa = 0, wb = 0, other = 0;
  for (let g = 0; g < games; g++) {
    const aSeat = g % 2; // alternate who moves first
    const lv = aSeat === 0 ? [a, b] : [b, a];
    const w = play(lv);
    if (w === aSeat) wa++; else if (w === 1 - aSeat) wb++; else other++;
  }
  console.log(`${a} vs ${b}: ${a} wins ${(100 * wa / games).toFixed(0)}%, ${b} wins ${(100 * wb / games).toFixed(0)}%, draws/unfinished ${(100 * other / games).toFixed(0)}%`);
}
