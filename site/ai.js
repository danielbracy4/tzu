// Tzu computer player, with difficulty levels. Shared by the site and the test script.
import { moves, allMoves } from './engine.js';

// The biggest capture the opponent of p could make next turn (first sow only).
const threat = (b, p) => allMoves(b, 1 - p).reduce((a, m) => Math.max(a, m.took), 0);
const pickBest = opts => { opts.sort((a, c) => c.s - a.s); return opts.length ? opts[0].m : null; };

export const LEVELS = {
  // Easy: wanders. Notices a capture only some of the time and never thinks about defence.
  easy(b, p, from) {
    const ms = from != null ? moves(b, p, from) : allMoves(b, p);
    if (from != null && Math.random() < .5) return null; // often stops a chain early
    const caps = ms.filter(m => m.took);
    if (caps.length && Math.random() < .35) return caps[Math.floor(Math.random() * caps.length)];
    return ms.length ? ms[Math.floor(Math.random() * ms.length)] : null;
  },
  // Medium: always grabs the biggest capture it can see, but doesn't watch its own stacks.
  medium(b, p, from) {
    const opts = (from != null ? moves(b, p, from) : allMoves(b, p)).map(m => ({ m, s: m.took + (m.kind === 'chain' ? .3 : 0) + Math.random() * 1.5 }));
    if (from != null) opts.push({ m: null, s: Math.random() * 1.5 });
    return pickBest(opts);
  },
  // Hard: takes captures and avoids leaving stacks where the opponent can take them.
  hard(b, p, from, noise = .15) {
    const opts = (from != null ? moves(b, p, from) : allMoves(b, p)).map(m => ({ m, s: m.took - threat(m.b, p) * .9 + (m.kind === 'chain' ? .3 : 0) + Math.random() * noise }));
    if (from != null) opts.push({ m: null, s: -threat(b, p) * .9 + Math.random() * noise });
    return pickBest(opts);
  },
};

/* Choose a move for player p. from = the stack a chain must continue from (or null).
   Returns a move, or null to stop a chain. */
export const choose = (b, p, from, level = 'medium', noise) => LEVELS[level](b, p, from, noise);
