"""Builds the Tzu website pages in site/ from shared pieces (head, quote band, navigation, footer).

Run from the repository root:  python3 tools/build.py
Edit this file, not the generated .html files.
"""
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "site"
BASE = "https://playtzu.com/"

FAVICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E"
           "%3Crect x='4' y='4' width='56' height='56' rx='8' fill='%23f4e7cc' stroke='%23c8321f' stroke-width='5'/%3E"
           "%3Ctext x='32' y='47' font-size='40' text-anchor='middle' fill='%23c8321f' font-family='serif'%3E%E5%AD%90%3C/text%3E%3C/svg%3E")

NAV = [("rules.html", "Rules"), ("strategy.html", "Strategy"), ("set.html", "Make a set"), ("play.html", "Play")]


def head(file, title, desc):
    full = "Tzu" if file == "index.html" else f"{title} · Tzu"
    url = BASE + ("" if file == "index.html" else file)
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{full}</title>
<meta name="claude:search" content="{desc} Part of the website for Tzu, a two-player strategy board game styled like an old Chinese game set in red lacquer, rosewood and gold, with a random Sun Tzu quotation at the top of every page.">
<meta name="description" content="{desc}">
<meta name="theme-color" content="#1d0b07">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Tzu">
<meta property="og:title" content="{full}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="{FAVICON}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=Noto+Serif+SC:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
</head>
<body>
"""


def nav(cur):
    links = "".join(
        f'<a href="{f}"{" class=\"cta\"" if f == "play.html" else ""}{" aria-current=\"page\"" if f == cur else ""}>{n}</a>'
        for f, n in NAV)
    return f"""<nav aria-label="Main"><div class="wrap">
  <a class="brand" href="index.html" aria-label="Tzu home"><span class="seal" aria-hidden="true">子</span>Tzu</a>
  <div class="links">{links}</div>
</div></nav>
"""


# The quote band. tzu.js swaps in a random saying on every load; this one shows without JavaScript.
SAYING = """<aside class="saying" aria-label="A saying of Sun Tzu"><div class="wrap">
  <span class="k" aria-hidden="true">孫子曰</span>
  <blockquote><p id="quote">“All warfare is based on deception.”</p><cite>Sun Tzu, <i>The Art of War</i></cite></blockquote>
</div></aside>
"""


def mountains(fill):
    return f"""<svg class="mtn" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 120V70l90-25 70 15 110-45 90 35 60-12 120 48 100-40 80 20 140-55 110 42 70-15 160 50V120z" fill="#000" opacity=".14"/>
    <path d="M0 120V92l130-27 100 22 140-35 120 40 90-17 150 30 110-25 120 22 140-32 100 20V120z" fill="#000" opacity=".2"/>
    <path d="M0 120v-10c200-14 400 4 600-4s400-12 600 2V120z" fill="{fill}"/>
  </svg>"""


def pagehead(big, title, intro, fill, compact=False):
    return f"""<header class="pagehead{' compact' if compact else ''}">
  <div class="wrap"><span class="big" aria-hidden="true">{big}</span><div><h1>{title}</h1><p>{intro}</p></div></div>
  {mountains(fill)}
</header>
"""


FOOTER = """<footer><div class="wrap">
  <a class="brand" href="index.html" aria-label="Tzu home"><span class="seal" aria-hidden="true">子</span>Tzu</a>
  <p class="tagline">A game of sowing and siege for two players.</p>
  <div class="links"><a href="rules.html">Rules</a><a href="strategy.html">Strategy</a><a href="set.html">Make a set</a><a href="play.html">Play</a></div>
  <p class="fine">Quotations from <i>The Art of War</i> by Sun Tzu, translated by Lionel Giles (1910).</p>
</div></footer>
<script type="module" src="tzu.js"></script>
</body>
</html>
"""

PAGES = {}

PAGES["index.html"] = ("Home", "Tzu is a two-player strategy game of stones: three simple rules, mancala-style sowing on an open board, and plenty of counting to master. Play online, against the computer, or with any stones at home.", f"""
<header class="hero">
  <div class="wrap">
    <div>
      <h1>Tzu</h1>
      <p class="tag">Sow. Chain. Take.</p>
      <p class="lede">Two armies of stones on one board. Three rules you can learn in a minute, and plenty of counting to master. Mancala's sowing, set loose on a battlefield in the spirit of Sun Tzu.</p>
      <div class="cta"><a class="btn go" href="play.html">Play now</a><a class="btn" href="rules.html">Learn the rules</a></div>
      <p class="facts">2 players · about 15 minutes · online, against the computer, or at home</p>
    </div>
    <div>
      <div class="housing"><span class="fr t" aria-hidden="true">天</span><div class="board" id="demo" role="img" aria-label="A demo game playing itself"></div><span class="fr b" aria-hidden="true">地</span></div>
      <p class="demo-cap">A demo game, played by the computer against itself</p>
    </div>
  </div>
  {mountains('var(--lac)').replace('viewBox="0 0 1200 120"', 'viewBox="0 0 1200 120" style="height:clamp(90px,14vw,170px)"')}
</header>
<main>
<section><div class="wrap story">
  <div>
    <h2>Mancala's counting. Chess's battlefield.</h2>
    <p>In mancala, you scoop up a pit of stones and drop them one by one, and the art is knowing exactly where the last one will fall. Tzu takes that idea off the row of pits and puts it on an open square board, where every stack is a squad of soldiers.</p>
    <p>Stacks march in eight directions, link up into chain reactions, and capture by landing with perfect precision. The bigger a stack, the further it reaches, but a stack that grows too tall can be stranded. It's a game of patience, position and surprise.</p>
  </div>
  <div class="nums">
    <div><b>6×6</b><span>squares on the board</span></div>
    <div><b>10</b><span>stones for each player</span></div>
    <div><b>3</b><span>rules to learn</span></div>
  </div>
</div></section>
<section class="next"><div class="wrap">
  <h2>Where to begin</h2>
  <div class="go3">
    <a href="rules.html"><span class="k" aria-hidden="true">法</span><b>Learn the rules</b><span>Three precepts, with pictures. One minute.</span></a>
    <a href="play.html"><span class="k" aria-hidden="true">弈</span><b>Play a game</b><span>With a friend here or online, or against the computer.</span></a>
    <a href="strategy.html"><span class="k" aria-hidden="true">兵</span><b>Study strategy</b><span>Four lessons in the spirit of Sun Tzu.</span></a>
  </div>
</div></section>
</main>
""")

PAGES["rules.html"] = ("Rules", "The rules of Tzu, a two-player game of sowing stones on a 6 by 6 board: sow, chain and take, illustrated with small board diagrams, plus how to win and the starting setup.", pagehead(
    "法", "How to play", "Three precepts and one detail. Players take turns, Jade first. On your turn, you move one of your stacks.", "var(--paper)") + """<main>
<section class="paper"><div class="wrap">
  <div class="rules-grid">
    <div class="rule"><span class="k" aria-hidden="true">播</span><div><h3>Sow</h3><p>Pick up one of your stacks and drop one stone per square in a straight line, in any of 8 directions. You can't sow off the board.</p><div class="strip" data-s="sow"></div></div></div>
    <div class="rule"><span class="k" aria-hidden="true">越</span><div><h3>Skip</h3><p class="note">A detail of sowing</p><p>Your stones hop over enemy squares, so they land only on empty squares and your own stacks. Only your last stone can land on an enemy.</p><div class="strip" data-s="skip"></div></div></div>
    <div class="rule"><span class="k" aria-hidden="true">連</span><div><h3>Chain</h3><p>If your last stone lands on one of your own stacks, you may pick that stack up and sow again, in any direction you like. Chains can keep going, up to 10 in one turn.</p><p class="note" style="margin-top:0">The game's very first move can't chain. This keeps things fair for Onyx.</p><div class="strip" data-s="chain"></div></div></div>
    <div class="rule"><span class="k" aria-hidden="true">取</span><div><h3>Take</h3><p>If your last stone lands on an enemy stack, you capture the whole stack and take it off the board. Your turn ends.</p><div class="strip" data-s="take"></div></div></div>
  </div>
  <div class="win">
    <div>
      <h3><span aria-hidden="true">勝</span>Victory</h3>
      <ol>
        <li>Capture every enemy stone, or</li>
        <li>leave your opponent with no legal move.</li>
      </ol>
      <p style="margin:14px 0 0;color:var(--soft)">Endgame: once either side is down to 4 stones or fewer, a capture must happen within 10 moves. If not, whoever has more stones on the board wins. Equal stones is a draw.</p>
    </div>
    <div>
      <h3><span aria-hidden="true">陣</span>Setup</h3>
      <div class="setup">
        <div><p>Each player starts in a corner with 10 stones in stacks of 1, 2, 4, 2 and 1, the 4 in the corner.</p><p style="margin:0">Jade takes the bottom-left and moves first. Onyx takes the top-right.</p></div>
        <div class="mini"><div class="housing"><div class="board" id="setupBoard" role="img" aria-label="Starting position: Jade's stacks in the bottom-left corner, Onyx's in the top-right"></div></div></div>
      </div>
    </div>
  </div>
  <p style="margin:36px 0 0"><a class="btn go" href="play.html" style="color:var(--dark)">Ready? Play a game</a></p>
</div></section>
</main>
""")

PAGES["play.html"] = ("Play", "Play Tzu with a friend on one screen, against the computer, or online with a friend on another device.", pagehead(
    "弈", "Play Tzu", "Tap one of your stacks. Glowing squares show where its last stone will land, and labels warn you of a chain or a capture.", "var(--lac)", compact=True) + """<main>
<section class="playwrap"><div class="wrap">
  <div class="play">
    <div class="housing"><span class="fr t" aria-hidden="true">天</span><div class="board" id="board"></div><span class="fr b" aria-hidden="true">地</span></div>
    <div class="modes panel">
      <p class="lab" id="oppLab">Opponent</p>
      <div class="seg" role="group" aria-labelledby="oppLab"><button id="vsFriend" aria-pressed="true">Friend here</button><button id="vsAI" aria-pressed="false">Computer</button><button id="vsOnline" aria-pressed="false">Online</button></div>
      <div id="sideRow" hidden>
        <p class="lab" id="sideLab" style="margin-bottom:8px">You play</p>
        <div class="seg" role="group" aria-labelledby="sideLab"><button id="sideJ">Jade · first</button><button id="sideO">Onyx</button><button id="sideR">Random</button></div>
      </div>
      <div id="levelRow" hidden>
        <p class="lab" id="levelLab" style="margin-bottom:8px">Difficulty</p>
        <div class="seg" role="group" aria-labelledby="levelLab"><button id="lv_easy">Easy</button><button id="lv_medium">Medium</button><button id="lv_hard">Hard</button></div>
        <p class="hint" id="levelHint"></p>
      </div>
      <div id="online" class="online" hidden>
        <div id="olStart" class="online">
          <p>Create a game and send your friend the link, or enter the code they sent you. Sides are picked at random.</p>
          <div><button id="olCreate" class="go">Create a game</button></div>
          <form id="olJoin"><label for="olCode">Join with a code</label><input id="olCode" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE"><button type="submit">Join</button></form>
        </div>
        <div id="olGame" class="online" hidden>
          <p>Game code <b id="olCodeShow" class="code"></b> · You play <b id="olYou"></b></p>
          <div class="row2"><button id="olCopy">Copy invite link</button><button id="olLeave">Leave game</button></div>
        </div>
        <p id="olMsg" class="olmsg" role="status"></p>
      </div>
    </div>
    <div class="statusbox"><div id="status" role="status"></div><div id="clock"></div></div>
    <div class="players" id="players"></div>
    <div class="actions">
      <button id="stop" class="go" hidden>Stop chain</button>
      <button id="undo">Undo</button>
      <button id="reset">New game</button>
    </div>
  </div>
  <div class="howto">
    <p><b>Pick a stack.</b> Your stacks have a dashed gold ring. Tap one to see where it can go.</p>
    <p><b>Pick a square.</b> Arrows show the direction. Red tags mean a capture, green a chain.</p>
    <p><b>Chains.</b> After a chain, sow the same stack again in any direction, or press Stop chain.</p>
  </div>
</div></section>
</main>
""")

PAGES["strategy.html"] = ("Strategy", "Four strategy lessons for Tzu in the spirit of Sun Tzu: count before you sow, build chains not towers, stand where they can't strike, and offer bait.", pagehead(
    "兵", "The art of Tzu", "Sun Tzu taught that battles are won before they're fought, by the side that calculates more. Four lessons for the board.", "var(--lac)") + """<main>
<section><div class="wrap">
  <div class="tips">
    <div class="tip"><span class="k" aria-hidden="true">算</span><div><h3>Count before you sow</h3><p>Every stack reaches exactly as far as its size, after skipping enemy squares. Before you move, count where each of your stacks lands, then count your opponent's. Most captures are spotted, not stumbled into.</p></div></div>
    <div class="tip"><span class="k" aria-hidden="true">勢</span><div><h3>Build chains, not towers</h3><p>A tall stack hits hard but needs room to land. Grow too big and it can't move at all. Spread stones into small stacks one step apart, and a single move can link them into a long chain.</p></div></div>
    <div class="tip"><span class="k" aria-hidden="true">虛</span><div><h3>Stand where they can't strike</h3><p>An enemy stack of 3 can only hit a square 3 steps away. Stay 1, 2 or 4 steps from it and you're safe this turn. Knowing the enemy's reach matters as much as knowing your own.</p></div></div>
    <div class="tip"><span class="k" aria-hidden="true">誘</span><div><h3>Offer bait</h3><p>A lone stone looks like an easy capture. But the stack that takes it may land right where your bigger stack can strike back. Lose one stone to win four.</p></div></div>
  </div>
  <div class="cta-band"><p>Put the lessons to the test.</p><a class="btn go" href="play.html">Play now</a></div>
</div></section>
</main>
""")

PAGES["set.html"] = ("Make a set", "How to play Tzu at home with a hand-drawn 6 by 6 grid or the middle of a chessboard and 20 stones in two colors.", pagehead(
    "製", "Make your own set", "Tzu needs no special equipment. You can play it on a kitchen table tonight.", "var(--paper)") + """<main>
<section class="paper"><div class="wrap set">
  <div>
    <h2>What you need</h2>
    <ol class="need">
      <li><b>一</b><span><strong>A board of 6×6 squares.</strong> Draw one on paper, or use the middle 6×6 of a chessboard and ignore the outer ring.</span></li>
      <li><b>二</b><span><strong>20 stones in two colors</strong>, 10 of each. Go stones, glass beads, coins (heads and tails) or buttons all work.</span></li>
      <li><b>三</b><span><strong>Set up in opposite corners</strong> with stacks of 1, 2, 4, 2 and 1, the 4 in the corner. Then learn the <a href="rules.html">rules</a>.</span></li>
    </ol>
  </div>
  <figure><div class="grid6" id="chess" role="img" aria-label="A chessboard with the middle 6 by 6 squares shaded and both armies in their starting corners"></div><figcaption>On a chessboard, play on the shaded middle 6×6. Stones are shown in their starting places, with stack sizes.</figcaption></figure>
</div></section>
</main>
""")

PAGES["404.html"] = ("Page not found", "This page doesn't exist on the Tzu website.", """<main>
<section class="lost"><div class="wrap">
  <div class="big" aria-hidden="true">迷</div>
  <h1 style="font-size:clamp(40px,6vw,60px);color:var(--gold);margin-bottom:12px">This page has wandered off the board</h1>
  <p>The page you were looking for isn't here.</p>
  <p style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:20px"><a class="btn go" href="index.html">Home</a><a class="btn" href="play.html">Play a game</a></p>
</div></section>
</main>
""")

for file, (title, desc, body) in PAGES.items():
    html = head(file, title, desc) + nav(file) + SAYING + body + FOOTER
    if file == "404.html":
        # Netlify serves 404.html at any missing path, so links must be absolute
        html = html.replace('href="style.css"', 'href="/style.css"').replace('src="tzu.js"', 'src="/tzu.js"')
        for f in ["index.html", "rules.html", "strategy.html", "set.html", "play.html"]:
            html = html.replace(f'href="{f}"', f'href="/{f}"')
    (SITE / file).write_text(html, encoding="utf-8")
    print("wrote", file)
