// Tzu website script: rule diagrams, the self-playing demo, and the game (local, computer and online).
import { N, NAMES, QUIET, LOW, DIRS, count, startBoard, sow, moves, hasMove, fresh, firstMove, applySow, applyStop } from './engine.js';
import { choose } from './ai.js';

const $ = id => document.getElementById(id);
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
  let S = fresh(), hist = [], sel = null, view = null, playing = false;
  let mode = 'local'; // 'local' | 'ai' | 'online'
  let side = 'J', aiSeat = 1; // against the computer: your choice (J, O or R) and the computer's seat
  const LV = ['easy', 'medium', 'hard'], LVNAME = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  let level = 'medium';
  try { const v = localStorage.getItem('tzu:level'); if (LV.includes(v)) level = v; } catch { }
  // Online: code, token, my seat, server version, waiting on a request, poll timer
  const OL = { code: null, token: null, you: -1, v: -1, seats: [false, false], busy: false, timer: null, err: '' };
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
  const myTurn = () => mode === 'online' ? OL.you === S.turn && bothSeated() : !(mode === 'ai' && S.turn === aiSeat);
  const pickSides = () => { aiSeat = side === 'J' ? 1 : side === 'O' ? 0 : Math.random() < .5 ? 0 : 1; };

  /* local and computer moves */
  function localMove(src, d) {
    hist.push(JSON.stringify(S));
    const before = S.b, p = S.turn;
    const m = applySow(S, src, d, false);
    if (!m) { hist.pop(); return; }
    sel = S.chainAt;
    animate(sow(before, p, src, d, true).snaps);
  }
  function localStop() {
    if (S.chainAt === null || playing) return;
    hist.push(JSON.stringify(S)); applyStop(S); sel = null; render();
  }
  function aiTurn() {
    if (mode !== 'ai' || S.turn !== aiSeat || S.winner !== null || playing) return;
    const m = choose(S.b, aiSeat, S.chainAt, level);
    if (!m) { applyStop(S); render(); return; }
    localMove(m.src, m.d);
  }

  /* online */
  async function api(body) {
    const res = await fetch(API, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined);
    let data = {};
    try { data = await res.json(); } catch { /* not JSON */ }
    if (!res.ok && !data.state) throw new Error(data.error || (res.status === 404 && !data.error ? 'Online play needs the live site at tzu-game.netlify.app.' : 'Something went wrong.'));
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
    if (g.version === OL.v) return render();
    const L = g.last, stepBehind = OL.v >= 0 && g.version === OL.v + 1;
    OL.v = g.version;
    S = g.state; sel = S.turn === OL.you ? S.chainAt : null;
    if (animateLast && stepBehind && L && L.type === 'sow' && L.before) animate(sow(L.before, L.p, L.src, L.d, true).snaps);
    else render();
  }
  function startPolling() {
    clearInterval(OL.timer);
    OL.timer = setInterval(async () => {
      if (mode !== 'online' || !OL.code || OL.busy || playing || document.hidden) return;
      try {
        const res = await fetch(`${API}?code=${encodeURIComponent(OL.code)}`, { headers: { 'x-tzu-token': OL.token || '' }, cache: 'no-store' });
        if (!res.ok) return;
        receive(await res.json(), true);
        if (OL.err) { OL.err = ''; render(); }
      } catch { OL.err = 'Connection lost. Retrying…'; render(); }
    }, 1500);
  }
  async function olCreate() {
    OL.busy = true; OL.err = ''; render();
    try {
      const { data } = await api({ op: 'create' });
      Object.assign(OL, { code: data.code, token: data.token, you: data.you, v: -1 });
      saveSeat(); setURL(data.code); receive(data, false); startPolling();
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
      if (ok) saveSeat(); else OL.err = data.error + ' You can watch.';
      setURL(code); receive(data, false); startPolling();
    } catch (e) { OL.err = e.message; }
    OL.busy = false; render();
  }
  async function olSend(action) {
    if (OL.busy) return;
    OL.busy = true; OL.err = '';
    const before = S.b, p = S.turn;
    try {
      const { ok, data } = await api({ op: 'move', code: OL.code, token: OL.token, version: OL.v, action });
      if (!ok) OL.err = data.error;
      OL.busy = false;
      if (ok && action.type === 'sow') {
        OL.v = data.version; OL.seats = data.seats; S = data.state; sel = S.turn === OL.you ? S.chainAt : null;
        animate(sow(before, p, action.src, action.d, true).snaps);
      } else receive(data, false);
    } catch (e) { OL.err = e.message; OL.busy = false; render(); }
  }
  async function olRematch() {
    OL.busy = true;
    try { const { data } = await api({ op: 'rematch', code: OL.code, token: OL.token }); OL.busy = false; receive(data, false); }
    catch (e) { OL.err = e.message; OL.busy = false; render(); }
  }
  function olLeave() {
    clearInterval(OL.timer);
    Object.assign(OL, { code: null, token: null, you: -1, v: -1, seats: [false, false], err: '' });
    setURL(null); S = fresh(); sel = null; render();
  }

  /* input */
  function click(i) {
    if (S.winner !== null || playing || OL.busy || !myTurn()) return;
    const p = S.turn, c = S.b[i];
    if (sel !== null) {
      const m = moves(S.b, p, sel).find(m => m.end === i);
      if (m) return mode === 'online' ? olSend({ type: 'sow', src: sel, d: m.d }) : localMove(sel, m.d);
    }
    if (S.chainAt !== null) return;
    sel = c && c.o === p && sel !== i ? i : null;
    render();
  }
  function stopChain() {
    if (mode === 'online') { if (S.chainAt !== null && myTurn()) olSend({ type: 'stop' }); }
    else localStop();
  }

  function statusText(human) {
    const p = S.turn, who = NAMES[p];
    if (mode === 'online') {
      if (!OL.code) return 'Create an online game, or join one with a code.';
      if (!bothSeated()) return OL.you >= 0 ? `You're ${NAMES[OL.you]}${OL.you === 0 ? ' and move first' : ''}. Waiting for your friend to join: send them the invite link.` : 'Waiting for players…';
      if (OL.you < 0) return (S.msg ? S.msg + ' ' : '') + `You're watching. ${who} to move.`;
      if (playing) return S.msg;
      if (S.turn !== OL.you) return (S.msg ? S.msg + ' ' : '') + `Waiting for ${who}…`;
      if (S.chainAt !== null) return S.msg;
      return (S.msg ? S.msg + ' ' : '') + (sel === null ? 'Your turn: tap one of your stacks.' : 'Tap a glowing square to sow there.');
    }
    if (playing || (S.chainAt !== null && human)) return S.msg;
    if (!human) return (S.msg ? S.msg + ' ' : '') + `${NAMES[aiSeat]} is thinking…`;
    return (S.msg ? S.msg + ' ' : '') + (sel === null ? `${who}'s turn: tap one of your stacks.` : moves(S.b, p, sel).length ? `${who}: tap a glowing square to sow there.` : 'That stack has no legal move. Pick another.');
  }

  function render() {
    const b = view ? view.b : S.b, p = S.turn, human = myTurn(), live = S.winner === null && !playing && human && !OL.busy;
    const mv = sel !== null && live ? moves(S.b, p, sel) : [];
    $('board').innerHTML = b.map((c, i) => {
      const cls = ['cell']; let extra = '';
      if (live && c && c.o === p && S.chainAt === null) cls.push('own');
      if (sel === i && live) cls.push('sel');
      const m = mv.find(m => m.end === i);
      if (m) { cls.push('tgt'); extra += `<span class="ar">${DIRS[m.d][2]}</span>` + (m.kind === 'cap' ? `<span class="tg">capture ${m.took}</span>` : m.kind === 'chain' && !firstMove(S) ? '<span class="tg ch">chain</span>' : ''); }
      if (!view && S.last.includes(i)) cls.push('last');
      if (view && view.hi === i) cls.push('hi');
      const lab = c ? `${c.n} ${NAMES[c.o]} stone${c.n > 1 ? 's' : ''}` : 'empty';
      return `<button class="${cls.join(' ')}" data-i="${i}" aria-label="Row ${Math.floor(i / N) + 1}, column ${i % N + 1}: ${lab}${m ? ', move ' + DIRS[m.d][2] : ''}">${discs(c)}${extra}</button>`;
    }).join('');
    const tag = q => mode === 'ai' ? (q === aiSeat ? `computer · ${LVNAME[level].toLowerCase()}` : 'you') : mode === 'online' && OL.code ? (q === OL.you ? 'you' : OL.seats[q] ? 'opponent' : 'open seat') : '';
    $('players').innerHTML = [0, 1].map(q => { const n = count(b, q); return `<div class="pl${S.winner === null && p === q ? ' act' : ''}"><h3><span class="chip p${q}"></span>${NAMES[q]}${tag(q) ? `<em>${tag(q)}</em>` : ''}</h3><small>${n} stone${n === 1 ? '' : 's'} on board<br>${S.cap[q]} captured</small></div>`; }).join('');
    const left = QUIET - S.quiet, lowNow = Math.min(count(S.b, 0), count(S.b, 1)) <= LOW;
    $('clock').textContent = S.winner === null && lowNow ? `Endgame countdown: ${left} move${left === 1 ? '' : 's'} left without a capture, then most stones wins.` : '';
    $('clock').classList.toggle('warn', left <= 4);
    const st = $('status');
    if (S.winner !== null && !playing) {
      st.className = 'won';
      const mine = mode === 'online' && OL.you >= 0 ? (S.winner === OL.you ? 'You win! ' : S.winner === -1 ? '' : 'You lose. ') : '';
      st.textContent = mine + (S.winner === -1 ? 'Draw! ' : `${NAMES[S.winner]} wins! `) + S.why;
    } else { st.className = ''; st.textContent = statusText(human); }
    // controls
    const online = mode === 'online';
    $('online').hidden = !online;
    $('olStart').hidden = !!OL.code;
    $('olGame').hidden = !OL.code;
    if (OL.code) { $('olCodeShow').textContent = OL.code; $('olYou').textContent = OL.you >= 0 ? NAMES[OL.you] : 'nobody (watching)'; }
    $('olMsg').textContent = OL.err || (OL.busy ? 'Connecting…' : '');
    $('olCreate').disabled = OL.busy;
    $('stop').hidden = !(S.chainAt !== null && live);
    $('undo').hidden = online;
    $('undo').disabled = !hist.length || playing;
    $('reset').textContent = online ? 'Rematch' : 'New game';
    $('reset').hidden = online && !(OL.code && OL.you >= 0 && S.winner !== null);
    ['vsFriend', 'vsAI', 'vsOnline'].forEach((id, k) => $(id).setAttribute('aria-pressed', mode === ['local', 'ai', 'online'][k]));
    $('sideRow').hidden = $('levelRow').hidden = mode !== 'ai';
    LV.forEach(l => $('lv_' + l).setAttribute('aria-pressed', level === l));
    $('levelHint').textContent = { easy: 'Plays loosely and often misses captures. Good for learning the game.', medium: 'Takes any capture it sees, but leaves its own stacks open to attack.', hard: 'Takes captures and guards its stacks. A real fight.' }[level];
    ['sideJ', 'sideO', 'sideR'].forEach((id, k) => $(id).setAttribute('aria-pressed', side === 'JOR'[k]));
    if (mode === 'ai' && p === aiSeat && S.winner === null && !playing) setTimeout(aiTurn, 650);
  }

  function setMode(m) {
    if (mode === 'online' && m !== 'online' && OL.code) olLeave();
    mode = m; S = fresh(); hist = []; sel = null; OL.err = ''; pickSides(); render();
  }

  $('board').addEventListener('click', e => { const c = e.target.closest('.cell'); if (c) click(+c.dataset.i); });
  $('stop').addEventListener('click', stopChain);
  $('undo').addEventListener('click', () => {
    if (!hist.length || playing) return;
    do S = JSON.parse(hist.pop()); while (mode === 'ai' && S.turn === aiSeat && hist.length);
    sel = S.chainAt; render();
  });
  const newGame = () => { S = fresh(); hist = []; sel = null; pickSides(); render(); };
  $('reset').addEventListener('click', () => { if (playing) return; if (mode === 'online') olRematch(); else newGame(); });
  ['sideJ', 'sideO', 'sideR'].forEach((id, k) => $(id).addEventListener('click', () => { if (playing) return; side = 'JOR'[k]; newGame(); }));
  LV.forEach(l => $('lv_' + l).addEventListener('click', () => {
    if (playing) return;
    level = l;
    try { localStorage.setItem('tzu:level', l); } catch { }
    newGame();
  }));
  $('vsFriend').addEventListener('click', () => setMode('local'));
  $('vsAI').addEventListener('click', () => setMode('ai'));
  $('vsOnline').addEventListener('click', () => setMode('online'));
  $('olCreate').addEventListener('click', olCreate);
  $('olJoin').addEventListener('submit', e => { e.preventDefault(); olJoin($('olCode').value); });
  $('olLeave').addEventListener('click', olLeave);
  $('olCopy').addEventListener('click', async () => {
    const u = new URL(location.href); u.searchParams.set('game', OL.code);
    try { await navigator.clipboard.writeText(u.href); OL.err = 'Invite link copied. Send it to your friend.'; }
    catch { OL.err = 'Send your friend this link: ' + u.href; }
    render();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.chainAt === null) { sel = null; render(); } });

  const invite = new URLSearchParams(location.search).get('game');
  if (invite) { mode = 'online'; render(); olJoin(invite); }
  else render();
}
