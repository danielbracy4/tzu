// Tzu website script: rule diagrams, the self-playing demo, and the game (local, computer and online).
import { N, NAMES, QUIET, LOW, DIRS, count, startBoard, sow, moves, hasMove, fresh, firstMove, applySow, applyStop } from './engine.js';
import { choose } from './ai.js';
import { mFresh, mMoves, mSow, mApply, mChoose, isPit, STORE } from './mancala.js';

const $ = id => document.getElementById(id);
// Anonymous usage counts: sends only an event name (no cookies, no IDs). See netlify/functions/hit.mts.
function ping(event) {
  const url = '/api/hit?e=' + encodeURIComponent(event);
  try { if (navigator.sendBeacon && navigator.sendBeacon(url)) return; } catch { }
  fetch(url, { method: 'POST', keepalive: true }).catch(() => { });
}
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* --- a saying of Sun Tzu, different on every load ---
   From The Art of War, translated by Lionel Giles (1910), which is in the public domain. */
const SAYINGS = [
  'All warfare is based on deception.',
  'Supreme excellence consists in breaking the enemy’s resistance without fighting.',
  'If you know the enemy and know yourself, you need not fear the result of a hundred battles.',
  'Let your plans be dark and impenetrable as night, and when you move, fall like a thunderbolt.',
  'Energy may be likened to the bending of a crossbow; decision, to the releasing of a trigger.',
  'The onset of troops is like the rush of a torrent which will even roll stones along in its course.',
  'Water shapes its course according to the nature of the ground over which it flows; the soldier works out his victory in relation to the foe whom he is facing.',
  'Hold out baits to entice the enemy. Feign disorder, and crush him.',
  'He will win who knows when to fight and when not to fight.',
  'The general who wins a battle makes many calculations in his temple ere the battle is fought.',
  'To secure ourselves against defeat lies in our own hands, but the opportunity of defeating the enemy is provided by the enemy himself.',
  'The clever combatant imposes his will on the enemy, but does not allow the enemy’s will to be imposed on him.',
  'In war, then, let your great object be victory, not lengthy campaigns.',
  'Rapidity is the essence of war.',
  'The victorious strategist only seeks battle after the victory has been won, whereas he who is destined to defeat first fights and afterwards looks for victory.',
  'The highest form of generalship is to balk the enemy’s plans.',
  'When able to attack, we must seem unable; when using our forces, we must seem inactive.',
];
if ($('quote')) {
  let last = -1;
  try { last = +sessionStorage.getItem('tzu:saying'); } catch { }
  let i = Math.floor(Math.random() * SAYINGS.length);
  if (i === last) i = (i + 1) % SAYINGS.length; // never the same one twice in a row
  try { sessionStorage.setItem('tzu:saying', i); } catch { }
  $('quote').textContent = `“${SAYINGS[i]}”`;
}


/* --- drawing --- */
const discs = c => c ? Array.from({ length: Math.min(c.n, 6) }, (_, j) => `<i class="d p${c.o}" style="bottom:${12 + j * 9}%"></i>`).join('') + (c.n > 1 ? `<span class="h">${c.n}</span>` : '') : '';
const cellHTML = (c, cls = '', extra = '') => `<div class="cell ${cls}">${discs(c)}${extra}</div>`;

/* --- rule diagrams --- */
const J = n => ({ o: 0, n }), O = n => ({ o: 1, n });
const DIAG = {
  sow: [[J(3), null, null, null, null], [null, J(1), J(1), J(1), null]],
  skip: [[J(2), O(1), null, null, null], [null, O(1), J(1), J(1), null]],
  chain: [[J(2), null, J(1), null, null], [null, J(1), J(2), null, null], [null, J(1), null, J(1), J(1)]],
  take: [[J(2), null, O(3), null, null], [null, J(1), J(1), null, null]],
};
const MARK = { sow: [[0], [3]], skip: [[0], [3]], chain: [[0], [2], [4]], take: [[0], [2]] };
const DESC = { sow: 'A stack of 3 sows one stone into each of the next 3 squares.', skip: 'A stack of 2 skips over an enemy stone and lands on the two squares after it.', chain: 'A stack of 2 lands its last stone on a friendly stone, then that stack of 2 is picked up and sown onward.', take: 'A stack of 2 lands its last stone on an enemy stack of 3 and captures it.' };
document.querySelectorAll('.strip').forEach(el => {
  const k = el.dataset.s;
  el.innerHTML = DIAG[k].map((r, ri) => `<div class="row" style="--n:${r.length}">${r.map((c, i) => cellHTML(c, MARK[k][ri].includes(i) ? 'm' : '')).join('')}</div>`).join('<span class="to" aria-hidden="true">→</span>');
  el.setAttribute('aria-label', DESC[k]);
});
if ($('setupBoard')) $('setupBoard').innerHTML = startBoard().map(c => cellHTML(c)).join('');
if ($('chess')) {
  const start = startBoard();
  $('chess').innerHTML = Array.from({ length: 64 }, (_, i) => {
    const r = i >> 3, c = i & 7, inside = r > 0 && r < 7 && c > 0 && c < 7;
    const st = inside ? start[(r - 1) * N + (c - 1)] : null;
    return `<i class="${inside ? 'on' : ''} ${(r + c) % 2 ? 'dk' : ''}">${st ? `<s class="${st.o ? 'o' : 'j'}"></s>${st.n > 1 ? `<em>${st.n}</em>` : ''}` : ''}</i>`;
  }).join('');
}

/* --- feedback form (Netlify Forms, sent in the background) --- */
if ($('feedbackForm')) {
  const f = $('feedbackForm');
  try { $('fbPage').value = document.referrer ? new URL(document.referrer).pathname : ''; } catch { }
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const st = $('fbStatus'), btn = f.querySelector('button');
    btn.disabled = true; st.textContent = 'Sending…';
    try {
      const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(f)).toString() });
      if (!res.ok) throw new Error();
      f.reset(); st.textContent = 'Thank you! Your feedback was sent.'; ping('feedback_sent');
    } catch { st.textContent = "Sorry, that didn't send. Please try again in a moment."; }
    btn.disabled = false;
  });
}

/* --- self-playing demo --- */
if ($('demo')) {
  let D = { b: startBoard(), turn: 0, n: 0, chain: null }, demoView = null;
  const drawDemo = () => { $('demo').innerHTML = (demoView ? demoView.b : D.b).map((c, i) => cellHTML(c, demoView && demoView.hi === i ? 'hi' : '')).join(''); };
  const demoTick = () => {
    if (document.hidden) return setTimeout(demoTick, 1500);
    const p = D.turn;
    if (D.n > 50 || !count(D.b, 0) || !count(D.b, 1) || !hasMove(D.b, p)) { D = { b: startBoard(), turn: 0, n: 0, chain: null }; drawDemo(); return setTimeout(demoTick, 1600); }
    const m = choose(D.b, p, D.chain, 'hard', .6);
    if (!m) { D.chain = null; D.turn = 1 - p; D.n++; return setTimeout(demoTick, 300); }
    const snaps = sow(D.b, p, m.src, m.d, true).snaps;
    let i = 0;
    const anim = () => {
      if (i < snaps.length) { demoView = snaps[i++]; drawDemo(); return setTimeout(anim, 170); }
      demoView = null; D.b = m.b;
      if (m.kind === 'chain' && D.chain == null && moves(D.b, p, m.end).length) D.chain = m.end;
      else { D.chain = null; D.turn = 1 - p; D.n++; }
      drawDemo(); setTimeout(demoTick, 900);
    };
    anim();
  };
  drawDemo();
  if (!reduce) setTimeout(demoTick, 1200);
}

/* --- the game --- */
if ($('board')) {
  // The three games on offer: Tzu with 20 stones (the original), Tzu with 40 stones (four corners) and Mancala.
  const GAMES = ['classic', 'four', 'mancala'];
  const GAME_INFO = {
    classic: 'The original: one corner camp each, 10 stones a side.',
    four: 'A bigger battle: two corner camps each, 20 stones a side. The armies start touching on the left and right edges.',
    mancala: 'The classic: sow seeds counterclockwise into the pits and your store. Last seed in your store: go again. Last seed in an empty pit of yours: take it and everything opposite. Most seeds in your store wins.',
  };
  let variant = 'classic';
  try { const v = new URLSearchParams(location.search).get('v') || localStorage.getItem('tzu:game'); if (GAMES.includes(v)) variant = v; } catch { }
  const newState = v => (v === 'mancala' ? mFresh() : fresh(v));
  const isM = () => S.game === 'mancala';
  let S = newState(variant), hist = [], sel = null, view = null, playing = false;
  let mode = 'local'; // 'local' | 'ai' | 'online'
  let side = 'J', aiSeat = 1; // against the computer: your choice (J, O or R) and the computer's seat
  const LV = ['easy', 'medium', 'hard'], LVNAME = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  let level = 'medium';
  try { const v = localStorage.getItem('tzu:level'); if (LV.includes(v)) level = v; } catch { }
  // Online: code, token, my seat, server version, waiting on a request, poll timer
  const OL = { code: null, token: null, you: -1, v: -1, seats: [false, false], offer: null, away: [null, null], busy: false, timer: null, err: '', confirmResign: false };
  const API = '/api/game';

  function animate(snaps, done) {
    if (reduce || !snaps) { view = null; render(); return done && done(); }
    playing = true; let i = 0;
    const tick = () => {
      if (i >= snaps.length) { view = null; playing = false; render(); return done && done(); }
      view = snaps[i++]; render(); setTimeout(tick, 200);
    };
    tick();
  }

  const bothSeated = () => OL.seats[0] && OL.seats[1];
  // usage counts: one ping when a game starts and one when it ends
  let startSent = false, endSent = false;
  const modeTag = () => (mode === 'local' ? 'friend' : mode === 'ai' ? `computer_${level}` : 'online') + (S.variant && S.variant !== 'classic' ? '_' + S.variant : '');
  function track() {
    if (mode === 'learn') return;
    if (S.turns === 0) startSent = false;
    else if (!startSent && S.turns > 0) { startSent = true; ping('start_' + modeTag()); }
    if (S.winner === null) endSent = false;
    else if (!endSent) {
      endSent = true;
      const me = mode === 'ai' ? 1 - aiSeat : mode === 'online' ? OL.you : null;
      const result = S.winner === -1 ? 'draw' : me === null || me < 0 ? NAMES[S.winner].toLowerCase() : S.winner === me ? 'win' : 'lose';
      ping(`end_${modeTag()}_${result}`);
    }
  }

  const myTurn = () => mode === 'learn' ? !tut.done : mode === 'online' ? OL.you === S.turn && bothSeated() : !(mode === 'ai' && S.turn === aiSeat);
  const pickSides = () => { aiSeat = side === 'J' ? 1 : side === 'O' ? 0 : Math.random() < .5 ? 0 : 1; };

  /* local and computer moves */
  function localMove(src, d) {
    const snap = S.chainAt === null ? { S: JSON.stringify(S), by: S.turn } : null; // the start of a turn
    const before = S.b, p = S.turn;
    const m = applySow(S, src, d, false);
    if (!m) return;
    if (snap) hist.push(snap);
    sel = myTurn() ? S.chainAt : null; // only the person playing gets the chained stack selected
    animate(sow(before, p, src, d, true).snaps);
  }
  function localPit(pit) { // Mancala
    const snap = !S.again ? { S: JSON.stringify(S), by: S.turn } : null; // the start of a turn
    const before = S.p, who = S.turn;
    if (!mApply(S, pit, false)) return;
    if (snap) hist.push(snap);
    animate(mSow(before, who, pit, true).snaps);
  }
  function localStop() {
    if (S.chainAt === null || playing) return;
    applyStop(S); sel = null; render();
  }
  function aiTurn() {
    if (mode !== 'ai' || S.turn !== aiSeat || S.winner !== null || playing) return;
    if (isM()) return localPit(mChoose(S, level));
    const m = choose(S.b, aiSeat, S.chainAt, level);
    if (!m) { applyStop(S); render(); return; }
    localMove(m.src, m.d);
  }

  /* online */
  const AWAY_WARN = 30, CLAIM_AFTER = 120; // seconds; the server enforces CLAIM_AFTER too
  async function api(body, url = API) {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    let data = {};
    try { data = await res.json(); } catch { /* not JSON */ }
    if (res.status === 429) throw new Error('Too many requests. Wait a minute and try again.');
    if (!res.ok && !data.state) throw new Error(data.error || (res.status === 404 ? 'Online play only works on the live site, playtzu.com.' : 'Something went wrong.'));
    return { ok: res.ok, data };
  }
  const saveSeat = () => { try { localStorage.setItem('tzu:' + OL.code, OL.token); } catch { } };
  const loadSeat = code => { try { return localStorage.getItem('tzu:' + code); } catch { return null; } };
  function setURL(code) {
    try { const u = new URL(location.href); if (code) u.searchParams.set('game', code); else u.searchParams.delete('game'); history.replaceState(null, '', u); } catch { }
  }
  // Take a game from the server; animate the opponent's latest move if we were one step behind.
  function receive(g, animateLast) {
    if (typeof g.you === 'number' && g.you >= 0) OL.you = g.you;
    OL.seats = g.seats;
    OL.offer = g.offer ?? null;
    OL.undoBy = g.undoBy ?? null;
    if (g.away) OL.away = g.away;
    if (g.version === OL.v) return render();
    const L = g.last, stepBehind = OL.v >= 0 && g.version === OL.v + 1;
    OL.v = g.version;
    S = g.state; sel = S.turn === OL.you ? S.chainAt : null;
    variant = S.variant || (S.game === 'mancala' ? 'mancala' : 'classic'); // show the game you joined
    OL.confirmResign = false;
    if (animateLast && stepBehind && L && L.type === 'sow' && L.before) animate(sow(L.before, L.p, L.src, L.d, true).snaps);
    else if (animateLast && stepBehind && L && L.type === 'pit' && L.before) animate(mSow(L.before, L.p, L.pit, true).snaps);
    else render();
  }
  async function poll() {
    try {
      const res = await fetch(`${API}?code=${encodeURIComponent(OL.code)}`, { headers: { 'x-tzu-token': OL.token || '' }, cache: 'no-store' });
      if (!res.ok) return;
      receive(await res.json(), true);
      if (OL.err === 'Connection lost. Retrying…') { OL.err = ''; render(); }
    } catch { OL.err = 'Connection lost. Retrying…'; render(); }
  }
  function startPolling() {
    clearInterval(OL.timer);
    let tick = 0;
    OL.timer = setInterval(() => {
      tick++;
      if (mode !== 'online' || !OL.code || OL.busy || playing) return;
      // In a background tab, still check in every ~9 s so your opponent knows you haven't left.
      if (document.hidden && tick % 6) return;
      poll();
    }, 1500);
  }
  async function olCreate() {
    OL.busy = true; OL.err = ''; render();
    try {
      const { data } = await api({ variant }, '/api/new');
      Object.assign(OL, { code: data.code, token: data.token, you: data.you, v: -1 });
      saveSeat(); setURL(data.code); receive(data, false); startPolling();
      ping('online_create');
    } catch (e) { OL.err = e.message; }
    OL.busy = false; render();
  }
  async function olJoin(code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!code) { OL.err = 'Enter the game code your friend sent you.'; return render(); }
    OL.busy = true; OL.err = ''; render();
    try {
      const { ok, data } = await api({ op: 'join', code, token: loadSeat(code) });
      Object.assign(OL, { code, token: ok ? data.token : null, you: ok ? data.you : -1, v: -1 });
      if (ok) { saveSeat(); ping('online_join'); } else OL.err = data.error + ' You can watch.';
      setURL(code); receive(data, false); startPolling();
    } catch (e) { OL.err = e.message; }
    OL.busy = false; render();
  }
  async function olSend(action) {
    if (OL.busy) return;
    OL.busy = true; OL.err = '';
    const before = isM() ? S.p : S.b, p = S.turn;
    try {
      const { ok, data } = await api({ op: 'move', code: OL.code, token: OL.token, version: OL.v, action });
      if (!ok) OL.err = data.error;
      OL.busy = false;
      if (ok && (action.type === 'sow' || action.type === 'pit')) {
        OL.v = data.version; OL.seats = data.seats; OL.offer = data.offer ?? null; OL.undoBy = data.undoBy ?? null; S = data.state; sel = S.turn === OL.you ? S.chainAt : null;
        animate(action.type === 'pit' ? mSow(before, p, action.pit, true).snaps : sow(before, p, action.src, action.d, true).snaps);
      } else receive(data, false);
    } catch (e) { OL.err = e.message; OL.busy = false; render(); }
  }
  // resign, offer, accept, decline, claim, rematch
  async function olOp(op) {
    if (OL.busy) return;
    OL.busy = true; OL.err = ''; render();
    try {
      const { ok, data } = await api({ op, code: OL.code, token: OL.token });
      if (!ok) OL.err = data.error;
      OL.busy = false; receive(data, false);
    } catch (e) { OL.err = e.message; OL.busy = false; render(); }
  }
  const olRematch = () => olOp('rematch');
  function olLeave() {
    clearInterval(OL.timer);
    Object.assign(OL, { code: null, token: null, you: -1, v: -1, seats: [false, false], offer: null, away: [null, null], err: '', confirmResign: false });
    setURL(null); S = newState(variant); sel = null; render();
  }
  const ago = s => s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} minute${s < 120 ? '' : 's'}`;
  // Presence, draw offers, resign and claim controls for the online panel.
  function renderOnlineExtras() {
    const inGame = OL.code && OL.you >= 0 && bothSeated() && S.winner === null;
    const opp = 1 - OL.you, gone = OL.away[opp];
    $('olPresence').hidden = !(OL.code && OL.you >= 0 && bothSeated());
    $('olPresence').className = 'presence' + (gone !== null && gone >= AWAY_WARN ? ' away' : '');
    $('olPresence').textContent = gone === null ? '' : gone < AWAY_WARN ? `${NAMES[opp]} is connected.` : `${NAMES[opp]} hasn't been seen for ${ago(gone)}.` + (gone >= CLAIM_AFTER && inGame ? ' You can claim the win.' : '');
    const offerIn = inGame && OL.offer === opp, offerOut = inGame && OL.offer === OL.you;
    $('olOffer').hidden = !inGame || offerIn || offerOut;
    $('olAccept').hidden = $('olDecline').hidden = !offerIn;
    $('olWithdraw').hidden = !offerOut;
    $('olOfferMsg').hidden = !(offerIn || offerOut);
    $('olOfferMsg').textContent = offerIn ? `${NAMES[opp]} offers a draw.` : offerOut ? 'You offered a draw. Waiting for a reply.' : '';
    $('olResign').hidden = !inGame;
    $('olResign').textContent = OL.confirmResign ? 'Tap again to resign' : 'Resign';
    $('olResign').classList.toggle('danger', !!OL.confirmResign);
    $('olClaim').hidden = !(inGame && gone !== null && gone >= CLAIM_AFTER);
    // You may take back your turn until your opponent starts theirs, once per game.
    $('olUndo').hidden = !(inGame && OL.undoBy === OL.you && S.turn !== OL.you && S.chainAt === null && !S.again && !(S.undos || [0, 0])[OL.you]);
    ['olOffer', 'olAccept', 'olDecline', 'olWithdraw', 'olResign', 'olClaim', 'olUndo'].forEach(id => $(id).disabled = OL.busy);
  }

  /* guided first game: each lesson sets up a position and allows only the move being taught */
  const at = (r, c) => r * N + c;
  const TUT = [
    { title: 'Sow', board: [[at(4, 1), 0, 3], [at(0, 5), 1, 3], [at(1, 4), 1, 2]], src: at(4, 1), d: 2,
      text: 'Tap your stack of 3 (gold ring), then tap the glowing square. One stone drops on each square along the line.',
      after: 'That’s sowing. A stack reaches exactly as many squares as it has stones.' },
    { title: 'Skip', board: [[at(4, 1), 0, 2], [at(4, 2), 1, 1], [at(0, 5), 1, 3]], src: at(4, 1), d: 2,
      text: 'Sow your 2 to the right. Watch the first stone hop over Onyx’s stone.',
      after: 'Your stones skip over enemy squares. Only your last stone can land on an enemy.' },
    { title: 'Chain', board: [[at(4, 0), 0, 2], [at(4, 2), 0, 1], [at(2, 2), 1, 3]], src: at(4, 0), d: 2,
      text: 'Sow your 2 to the right. Its last stone will land on your own stack…',
      after: 'Chain! That stack now has 2 stones, and you get to sow it again, in any direction you like.' },
    { title: 'Take', keep: true, d: 0,
      text: 'Now sow the chained stack upward, so its last stone lands exactly on Onyx’s 3.',
      after: 'Captured! Onyx has no stones left, so you win. That’s the whole game: sow, chain, take.' },
  ];
  const tut = { i: 0, done: false };
  const tutSrc = () => TUT[tut.i].keep ? S.chainAt : TUT[tut.i].src;
  function loadLesson() {
    const L = TUT[tut.i];
    tut.done = false;
    if (!L.keep) {
      const b = Array(N * N).fill(null);
      L.board.forEach(([i, o, n]) => { b[i] = { o, n }; });
      S = { ...fresh(), b, turns: 5 }; // past the first move, so chains are allowed
      sel = null;
    } else sel = S.chainAt;
    S.msg = '';
    render();
  }
  function startTutorial() {
    if (mode === 'online' && OL.code) olLeave();
    mode = 'learn'; tut.i = 0; hist = [];
    loadLesson(); ping('tutorial_start');
  }
  function lessonClick(i) {
    if (tut.done || playing) return;
    const L = TUT[tut.i], src = tutSrc();
    if (sel === null) { if (i === src) { sel = i; render(); } return; }
    const m = moves(S.b, 0, sel).find(m => m.end === i && m.d === L.d);
    if (!m) { if (i === sel && !L.keep) { sel = null; render(); } return; }
    const before = S.b;
    applySow(S, sel, L.d, false);
    sel = null;
    animate(sow(before, 0, src, L.d, true).snaps, () => { tut.done = true; render(); });
  }
  function lessonNext() {
    if (tut.i < TUT.length - 1) { tut.i++; loadLesson(); return; }
    try { localStorage.setItem('tzu:learned', '1'); localStorage.setItem('tzu:level', 'easy'); } catch { }
    ping('tutorial_done');
    level = 'easy'; side = 'J';
    setMode('ai');
  }

  // One undo per player per game. Against the computer it takes back your last turn and its reply.
  function undoTarget() {
    if (mode !== 'local' && mode !== 'ai') return null;
    const human = 1 - aiSeat;
    if (mode === 'ai' && S.turn !== human && S.winner === null) return null; // wait for the computer
    let idx = hist.length - 1;
    if (mode === 'ai') while (idx >= 0 && hist[idx].by !== human) idx--;
    if (idx < 0) return null;
    const by = hist[idx].by;
    return (S.undos || [0, 0])[by] ? null : { idx, by };
  }

  /* input */
  function click(i) {
    if (mode === 'learn') return lessonClick(i);
    if (S.winner !== null || playing || OL.busy || !myTurn()) return;
    if (isM()) { // Mancala: tap one of your pits to sow it
      if (!mMoves(S).includes(i)) return;
      return mode === 'online' ? olSend({ type: 'pit', pit: i }) : localPit(i);
    }
    const p = S.turn, c = S.b[i];
    if (sel !== null) {
      const m = moves(S.b, p, sel).find(m => m.end === i);
      if (m) return mode === 'online' ? olSend({ type: 'sow', src: sel, d: m.d }) : localMove(sel, m.d);
    }
    if (S.chainAt !== null) { if (i === S.chainAt) stopChain(); return; } // tap the chained stack again to stop
    sel = c && c.o === p && sel !== i ? i : null;
    render();
  }
  function stopChain() {
    if (mode === 'online') { if (S.chainAt !== null && myTurn()) olSend({ type: 'stop' }); }
    else localStop();
  }

  function statusText(human) {
    const p = S.turn, who = NAMES[p], what = isM() ? 'pits' : 'stacks';
    const CHAIN_HELP = ' Sow that stack again in any direction, or tap it to stop.';
    if (mode === 'online') {
      if (!OL.code) return 'Create an online game, or join one with a code.';
      if (!bothSeated()) return OL.you >= 0 ? `You're ${NAMES[OL.you]}${OL.you === 0 ? ' and move first' : ''}. Waiting for your friend to join: send them the invite link.` : 'Waiting for players…';
      if (OL.you < 0) return (S.msg ? S.msg + ' ' : '') + `You're watching. ${who} to move.`;
      if (playing) return S.msg;
      if (S.turn !== OL.you) return (S.msg ? S.msg + ' ' : '') + `Waiting for ${who}…`;
      if (S.chainAt !== null) return S.msg + CHAIN_HELP;
      return (S.msg ? S.msg + ' ' : '') + (sel === null ? `Your turn: tap one of your ${what}.` : 'Tap a glowing square to sow there.');
    }
    if (playing) return S.msg;
    if (S.chainAt !== null && human) return S.msg + CHAIN_HELP;
    if (!human) return (S.msg ? S.msg + ' ' : '') + (S.chainAt !== null ? `${NAMES[aiSeat]} may sow again…` : `${NAMES[aiSeat]} is thinking…`);
    return (S.msg ? S.msg + ' ' : '') + (sel === null ? `${who}'s turn: tap one of your ${what}.` : moves(S.b, p, sel).length ? `${who}: tap a glowing square to sow there.` : 'That stack has no legal move. Pick another.');
  }

  // Mancala board: Onyx's pits along the top (right to left), Jade's along the bottom, stores at the ends.
  const BEAD = ['#d8ecd0', '#c0392b', '#e3ad42', '#3fa7d6', '#2b272d', '#9b6bd1'];
  function beads(n, i) {
    const shown = Math.min(n, 15);
    return Array.from({ length: shown }, (_, k) => {
      const a = (k * 137.5 + i * 41) % 360, r = 6 + (k % 5) * 6.5; // a loose spiral, the same every time
      return `<i class="bead" style="left:${50 + r * Math.cos(a * Math.PI / 180)}%;top:${46 + r * Math.sin(a * Math.PI / 180)}%;background:${BEAD[(k + i) % BEAD.length]}"></i>`;
    }).join('');
  }
  function renderMancala(live) {
    const P = view ? view.p : S.p, playable = live ? mMoves(S) : [];
    $('board').innerHTML = P.map((n, i) => {
      const store = i === 6 || i === 13;
      const col = store ? (i === 13 ? 1 : 8) : i < 6 ? i + 2 : 14 - i, row = store ? '1 / 3' : i < 6 ? 2 : 1;
      const cls = ['cell', store ? 'store' : 'pit'];
      if (playable.includes(i)) cls.push('own');
      if (!view && S.last.includes(i)) cls.push('last');
      if (view && view.hi === i) cls.push('hi');
      const owner = store ? (i === 6 ? 'Jade' : 'Onyx') : i < 6 ? 'Jade' : 'Onyx';
      const lab = `${owner}'s ${store ? 'store' : 'pit'}: ${n} seed${n === 1 ? '' : 's'}`;
      return `<button class="${cls.join(' ')}" data-i="${i}" style="grid-column:${col};grid-row:${row}" aria-label="${lab}">${store ? `<span class="sl">${owner}</span>` : ''}${beads(n, i)}<span class="mc">${n}</span></button>`;
    }).join('');
  }

  function render() {
    if (!view) track();
    $('board').classList.toggle('mancala', isM());
    if (isM()) return renderShared(null, S.turn, myTurn());
    const b = view ? view.b : S.b, p = S.turn, human = myTurn(), live = S.winner === null && !playing && human && !OL.busy;
    const learn = mode === 'learn';
    const mv = sel !== null && live && !(learn && tut.done) ? moves(S.b, p, sel).filter(m => !learn || m.d === TUT[tut.i].d) : [];
    $('board').innerHTML = b.map((c, i) => {
      const cls = ['cell']; let extra = '';
      if (learn ? live && !tut.done && sel === null && i === tutSrc() : live && c && c.o === p && S.chainAt === null) cls.push('own');
      if (sel === i && live) cls.push('sel');
      const m = mv.find(m => m.end === i);
      if (m) { cls.push('tgt'); extra += `<span class="ar">${DIRS[m.d][2]}</span>` + (m.kind === 'cap' ? `<span class="tg">capture ${m.took}</span>` : m.kind === 'chain' && !firstMove(S) ? '<span class="tg ch">chain</span>' : ''); }
      if (!view && S.last.includes(i)) cls.push('last');
      if (view && view.hi === i) cls.push('hi');
      const lab = c ? `${c.n} ${NAMES[c.o]} stone${c.n > 1 ? 's' : ''}` : 'empty';
      return `<button class="${cls.join(' ')}" data-i="${i}" aria-label="Row ${Math.floor(i / N) + 1}, column ${i % N + 1}: ${lab}${m ? ', move ' + DIRS[m.d][2] : ''}">${discs(c)}${extra}</button>`;
    }).join('');
    renderShared(b, p, human);
  }

  // Everything around the board: player cards, status, controls. b is the Tzu board being shown (null for Mancala).
  function renderShared(b, p, human) {
    const live = S.winner === null && !playing && human && !OL.busy, learn = mode === 'learn';
    if (isM()) renderMancala(live);
    const showUndo = q => mode === 'local' || (mode === 'ai' && q !== aiSeat) || (mode === 'online' && OL.code && OL.seats[q]);
    const tag = q => mode === 'ai' ? (q === aiSeat ? `computer · ${LVNAME[level].toLowerCase()}` : 'you') : mode === 'online' && OL.code ? (q === OL.you ? 'you' : OL.seats[q] ? 'opponent' : 'open seat') : '';
    const line = q => { if (isM()) { const st = (view ? view.p : S.p)[STORE[q]]; return `${st} in store<br>${S.cap[q]} captured`; } const n = count(b, q); return `${n} stone${n === 1 ? '' : 's'} on board<br>${S.cap[q]} captured`; };
    $('players').innerHTML = [0, 1].map(q => { return `<div class="pl${S.winner === null && p === q ? ' act' : ''}"><h3><span class="chip p${q}"></span>${NAMES[q]}${tag(q) ? `<em>${tag(q)}</em>` : ''}</h3><small>${line(q)}${showUndo(q) ? `<br>${(S.undos || [0, 0])[q] ? 'Undo used' : '1 undo left'}` : ''}</small></div>`; }).join('');
    const left = QUIET - S.quiet, lowNow = !isM() && Math.min(count(S.b, 0), count(S.b, 1)) <= LOW;
    $('clock').textContent = S.winner === null && lowNow ? `Endgame countdown: ${left} move${left === 1 ? '' : 's'} left without a capture, then most stones wins.` : '';
    $('clock').classList.toggle('warn', left <= 4);
    const st = $('status');
    if (learn) { st.className = tut.done ? 'won' : ''; st.textContent = playing ? '' : tut.done ? TUT[tut.i].after : TUT[tut.i].text; }
    else if (S.winner !== null && !playing) {
      st.className = 'won';
      const mine = mode === 'online' && OL.you >= 0 ? (S.winner === OL.you ? 'You win! ' : S.winner === -1 ? '' : 'You lose. ') : '';
      st.textContent = mine + (S.winner === -1 ? 'Draw! ' : `${NAMES[S.winner]} wins! `) + S.why;
    } else { st.className = ''; st.textContent = statusText(human); }
    // controls
    const online = mode === 'online';
    $('tutBox').hidden = !learn;
    $('oppRow').hidden = learn;
    $('learnBtn').hidden = learn || variant !== 'classic';
    if (learn) {
      $('tutStep').textContent = `Lesson ${tut.i + 1} of ${TUT.length}: ${TUT[tut.i].title}`;
      $('tutNext').hidden = !tut.done || playing;
      $('tutNext').textContent = tut.i < TUT.length - 1 ? 'Next lesson' : 'Play the computer on Easy';
      $('tutDots').innerHTML = TUT.map((_, k) => `<i class="${k < tut.i || (k === tut.i && tut.done) ? 'f' : k === tut.i ? 'c' : ''}"></i>`).join('');
    }
    $('actions').hidden = learn;
    if (learn) $('clock').textContent = '';
    $('online').hidden = !online;
    $('olStart').hidden = !!OL.code;
    $('olGame').hidden = !OL.code;
    if (OL.code) { $('olCodeShow').textContent = OL.code; $('olYou').textContent = OL.you >= 0 ? NAMES[OL.you] : 'nobody (watching)'; }
    $('olMsg').textContent = OL.err || (OL.busy ? 'Connecting…' : '');
    renderOnlineExtras();
    $('olCreate').disabled = OL.busy;
    $('stop').hidden = !(S.chainAt !== null && live) || learn;
    $('undo').hidden = online;
    const u = undoTarget();
    $('undo').disabled = !u || playing;
    $('undo').textContent = mode === 'ai' ? 'Undo my last turn' : u ? `Undo ${NAMES[u.by]}’s turn` : 'Undo';
    $('reset').textContent = online ? 'Rematch' : 'New game';
    $('reset').hidden = online && !(OL.code && OL.you >= 0 && S.winner !== null);
    ['vsFriend', 'vsAI', 'vsOnline'].forEach((id, k) => $(id).setAttribute('aria-pressed', mode === ['local', 'ai', 'online'][k]));
    $('sideRow').hidden = $('levelRow').hidden = mode !== 'ai';
    $('gameSel').value = variant;
    $('howto').hidden = isM(); // the tips below the board are about Tzu
    $('gameInfo').textContent = GAME_INFO[variant] || '';
    $('levelHint').dataset.game = isM() ? 'mancala' : 'tzu';
    let learned = false;
    try { learned = !!localStorage.getItem('tzu:learned'); } catch { }
    $('learnBtn').classList.toggle('fresh', !learned);
    LV.forEach(l => $('lv_' + l).setAttribute('aria-pressed', level === l));
    $('levelHint').textContent = isM()
      ? { easy: 'Plays mostly at random. Good for learning the game.', medium: 'Looks one move ahead for free turns and captures.', hard: 'Plans several moves ahead. A real fight.' }[level]
      : { easy: 'Plays loosely and often misses captures. Good for learning the game.', medium: 'Takes any capture it sees, but leaves its own stacks open to attack.', hard: 'Takes captures and guards its stacks. A real fight.' }[level];
    ['sideJ', 'sideO', 'sideR'].forEach((id, k) => $(id).setAttribute('aria-pressed', side === 'JOR'[k]));
    if (mode === 'ai' && p === aiSeat && S.winner === null && !playing) setTimeout(aiTurn, 650);
  }

  function setMode(m) {
    if (mode === 'online' && m !== 'online' && OL.code) olLeave();
    mode = m; S = newState(variant); hist = []; sel = null; OL.err = ''; pickSides(); render();
  }

  $('board').addEventListener('click', e => { const c = e.target.closest('.cell'); if (c) click(+c.dataset.i); });
  $('stop').addEventListener('click', stopChain);
  $('undo').addEventListener('click', () => {
    const u = undoTarget();
    if (!u || playing) return;
    const used = [...(S.undos || [0, 0])];
    used[u.by] = 1;
    S = JSON.parse(hist[u.idx].S);
    hist = hist.slice(0, u.idx);
    S.undos = used;
    S.msg = `${NAMES[u.by]} took back a turn.`;
    sel = null; render();
  });
  const newGame = () => { S = newState(variant); hist = []; sel = null; pickSides(); render(); };
  $('reset').addEventListener('click', () => { if (playing) return; if (mode === 'online') olRematch(); else newGame(); });
  ['sideJ', 'sideO', 'sideR'].forEach((id, k) => $(id).addEventListener('click', () => { if (playing) return; side = 'JOR'[k]; newGame(); }));
  LV.forEach(l => $('lv_' + l).addEventListener('click', () => {
    if (playing) return;
    level = l;
    try { localStorage.setItem('tzu:level', l); } catch { }
    newGame();
  }));
  $('vsFriend').addEventListener('click', () => setMode('local'));
  // Game picker: switching starts a new game (and leaves any online game or lesson)
  $('gameSel').addEventListener('change', e => {
    if (playing) { e.target.value = variant; return; }
    variant = e.target.value;
    try { localStorage.setItem('tzu:game', variant); } catch { }
    if (mode === 'online' && OL.code) olLeave();
    if (mode === 'learn') mode = 'local';
    newGame();
  });
  $('learnBtn').addEventListener('click', startTutorial);
  $('tutNext').addEventListener('click', lessonNext);
  $('tutExit').addEventListener('click', () => setMode('local'));
  $('vsAI').addEventListener('click', () => setMode('ai'));
  $('vsOnline').addEventListener('click', () => setMode('online'));
  $('olCreate').addEventListener('click', olCreate);
  $('olJoin').addEventListener('submit', e => { e.preventDefault(); olJoin($('olCode').value); });
  $('olLeave').addEventListener('click', olLeave);
  $('olOffer').addEventListener('click', () => olOp('offer'));
  $('olAccept').addEventListener('click', () => olOp('accept'));
  $('olDecline').addEventListener('click', () => olOp('decline'));
  $('olWithdraw').addEventListener('click', () => olOp('decline'));
  $('olClaim').addEventListener('click', () => olOp('claim'));
  $('olUndo').addEventListener('click', () => olOp('undo'));
  $('olResign').addEventListener('click', () => {
    // Two taps to resign, so it can't happen by accident.
    if (!OL.confirmResign) { OL.confirmResign = true; render(); setTimeout(() => { OL.confirmResign = false; render(); }, 4000); return; }
    OL.confirmResign = false; olOp('resign');
  });
  $('olCopy').addEventListener('click', async () => {
    const u = new URL(location.href); u.searchParams.set('game', OL.code);
    try { await navigator.clipboard.writeText(u.href); OL.err = 'Invite link copied. Send it to your friend.'; }
    catch { OL.err = 'Send your friend this link: ' + u.href; }
    render();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.chainAt === null) { sel = null; render(); } });

  const params = new URLSearchParams(location.search), invite = params.get('game');
  if (invite) { mode = 'online'; render(); olJoin(invite); }
  else if (params.has('learn')) startTutorial();
  else render();
}
