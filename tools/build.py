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
<meta property="og:image" content="{BASE}og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Tzu: a rosewood game board with jade and onyx stones, and the words Sow. Chain. Take.">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{FAVICON}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=Noto+Serif+SC:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
</head>
<body>
"""


def nav(cur):
    cur_attr = lambda f: ' aria-current="page"' if f == cur else ""
    links = "".join(f'<a href="{f}"{cur_attr(f)}>{n}</a>' for f, n in NAV if f != "play.html")
    # Play sits outside the scrolling links so it's always visible on phones
    return f"""<nav aria-label="Main"><div class="wrap">
  <a class="brand" href="index.html" aria-label="Tzu home"><span class="seal" aria-hidden="true">子</span>Tzu</a>
  <div class="links">{links}</div>
  <a class="cta" href="play.html"{cur_attr("play.html")}>Play</a>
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
  <div class="links"><a href="rules.html">Rules</a><a href="strategy.html">Strategy</a><a href="set.html">Make a set</a><a href="play.html">Play</a><a href="feedback.html">Feedback</a><a href="privacy.html">Privacy</a></div>
  <p class="fine">Quotations from <i>The Art of War</i> by Sun Tzu, translated by Lionel Giles (1910).</p>
</div></footer>
<script type="module" src="tzu.js"></script>
</body>
</html>
"""


def play_section(variants="classic", extra=""):
    """The game: board, controls and status. variants lists the starting setups this page offers."""
    return """<main>
<section class="playwrap"><div class="wrap">
  <div class="play">
    <div class="housing"><span class="fr t" aria-hidden="true">天</span><div class="board" id="board" data-variants="{variants}"></div><span class="fr b" aria-hidden="true">地</span></div>
    <div class="modes panel">
{extra}      <button id="learnBtn" class="learn">New to Tzu? Learn in one minute</button>
      <div id="tutBox" class="tut" hidden>
        <div class="dots" id="tutDots" aria-hidden="true"></div>
        <p class="lab" id="tutStep"></p>
        <div class="row2"><button id="tutNext" class="go" hidden>Next lesson</button><button id="tutExit">Exit lesson</button></div>
      </div>
      <div id="oppRow">
        <p class="lab" id="oppLab" style="margin-bottom:8px">Opponent</p>
        <div class="seg" role="group" aria-labelledby="oppLab"><button id="vsFriend" aria-pressed="true">Friend here</button><button id="vsAI" aria-pressed="false">Computer</button><button id="vsOnline" aria-pressed="false">Online</button></div>
      </div>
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
          <p id="olPresence" class="presence" role="status" hidden></p>
          <p id="olOfferMsg" class="offer" role="status" hidden></p>
          <div class="row2">
            <button id="olAccept" class="go" hidden>Accept draw</button><button id="olDecline" hidden>Decline</button><button id="olWithdraw" hidden>Withdraw offer</button>
            <button id="olClaim" class="go" hidden>Claim the win</button>
            <button id="olUndo" hidden>Undo my turn</button>
            <button id="olOffer" hidden>Offer a draw</button><button id="olResign" hidden>Resign</button>
          </div>
          <div class="row2"><button id="olCopy">Copy invite link</button><button id="olLeave">Leave game</button></div>
        </div>
        <p id="olMsg" class="olmsg" role="status"></p>
      </div>
    </div>
    <div class="statusbox"><div id="status" role="status"></div><div id="clock"></div></div>
    <div class="players" id="players"></div>
    <div class="actions" id="actions">
      <button id="stop" class="go" hidden>Stop chain</button>
      <button id="undo">Undo</button>
      <button id="reset">New game</button>
    </div>
  </div>
  <div class="howto" id="howto">
    <p><b>Pick a stack.</b> Your stacks have a dashed gold ring. Tap one to see where it can go.</p>
    <p><b>Pick a square.</b> Arrows show the direction. Red tags mean a capture, green a chain.</p>
    <p><b>Chains.</b> After a chain, sow the same stack again in any direction, or tap it again to stop. Each player gets one undo per game.</p>
  </div>
</div></section>
</main>
""".replace("{variants}", variants).replace("{extra}", extra)


PAGES = {}

PAGES["index.html"] = ("Home", "Tzu is a two-player strategy game of stones: three simple rules, mancala-style sowing on an open board, and plenty of counting to master. Play online, against the computer, or with any stones at home.", f"""
<header class="hero">
  <div class="wrap">
    <div>
      <h1>Tzu</h1>
      <p class="tag">Sow. Chain. Take.</p>
      <p class="lede">Two armies of stones on one board. Three rules you can learn in a minute, and plenty of counting to master. Mancala's sowing, set loose on a battlefield in the spirit of Sun Tzu.</p>
      <div class="cta"><a class="btn go" href="play.html">Play now</a><a class="btn" href="play.html?learn">Learn in one minute</a></div>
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
    <div class="rule"><span class="k" aria-hidden="true">連</span><div><h3>Chain</h3><p>If your last stone lands on one of your own stacks, you may pick that stack up and sow again, in any direction you like. Chains can keep going, up to 10 in one turn. To stop a chain, tap the stack again.</p><p class="note" style="margin-top:0">The game's very first move can't chain. This keeps things fair for Onyx.</p><div class="strip" data-s="chain"></div></div></div>
    <div class="rule"><span class="k" aria-hidden="true">取</span><div><h3>Take</h3><p>If your last stone lands on an enemy stack, you capture the whole stack and take it off the board. Your turn ends.</p><div class="strip" data-s="take"></div></div></div>
  </div>
  <div class="win">
    <div>
      <h3><span aria-hidden="true">勝</span>Victory</h3>
      <ol>
        <li>Capture every enemy stone, or</li>
        <li>leave your opponent with no legal move.</li>
      </ol>
      <p style="margin:14px 0 0;color:var(--soft)">If both sides are down to one stone each, the game is a draw, unless the two stones are touching. Then the player to move can still capture and win.</p>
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
  <div class="win" style="margin-top:24px">
    <div>
      <h3><span aria-hidden="true">倍</span>Tzu · 40 stones</h3>
      <p style="margin:0">The same rules with a bigger army: each player gets a second camp of 1, 2, 4, 2, 1 in their other near corner, for 20 stones a side. Pick it from the Game menu on the Play page.</p>
    </div>
    <div>
      <h3><span aria-hidden="true">播</span>Mancala</h3>
      <ol>
        <li>Each player has 6 pits with 4 seeds each, and a store on their right.</li>
        <li>Pick up all the seeds in one of your pits and sow them counterclockwise, one per pit, into your own store but never your opponent's.</li>
        <li>Last seed in your store: take another turn.</li>
        <li>Last seed in one of your own empty pits: capture it and all the seeds in the pit opposite.</li>
        <li>When one side runs out of seeds, the other side's seeds go to their owner's store. Most seeds wins.</li>
      </ol>
    </div>
  </div>
  <p style="margin:36px 0 0;display:flex;flex-wrap:wrap;gap:12px"><a class="btn go" href="play.html?learn" style="color:var(--dark)">Try the one-minute lesson</a><a class="btn" href="play.html" style="color:var(--ink)">Play a game</a></p>
</div></section>
</main>
""")

PAGES["play.html"] = ("Play", "Play Tzu (20 or 40 stones) or classic Mancala with a friend on one screen, against the computer, or online with a friend on another device.", pagehead(
    "弈", "Play", "Choose a game and an opponent: Tzu with 20 or 40 stones, or classic Mancala. Against a friend, the computer, or online.", "var(--lac)", compact=True) + play_section("classic", """      <div id="gameRow">
        <label class="lab" for="gameSel">Game</label>
        <select id="gameSel" class="gamesel">
          <option value="classic">Tzu · 20 stones</option>
          <option value="four">Tzu · 40 stones</option>
          <option value="mancala">Mancala</option>
        </select>
        <p class="hint" id="gameInfo"></p>
      </div>
"""))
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

PAGES["feedback.html"] = ("Feedback", "Send feedback about Tzu: report a bug, suggest an idea, or ask about the rules.", pagehead(
    "言", "Feedback", "Found a bug, have an idea, or a rule felt unclear? Tell us. Every message is read.", "var(--paper)") + """<main>
<section class="paper"><div class="wrap fb">
  <form name="feedback" id="feedbackForm" method="POST" data-netlify="true" netlify-honeypot="bot-field" action="/feedback">
    <input type="hidden" name="subject" value="Tzu feedback (%{submissionId})">
    <p class="hp"><label>Leave this empty: <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
    <label for="fbKind">What's it about?</label>
    <select id="fbKind" name="kind"><option>An idea</option><option>A bug</option><option>The rules</option><option>Something else</option></select>
    <label for="fbMsg">Your message</label>
    <textarea id="fbMsg" name="message" rows="7" required placeholder="What happened, or what would make Tzu better?"></textarea>
    <label for="fbEmail">Your email <span>(optional, only if you'd like a reply)</span></label>
    <input id="fbEmail" type="email" name="email" autocomplete="email">
    <input type="hidden" name="page" id="fbPage" value="">
    <div class="fbrow"><button type="submit" class="btn go">Send feedback</button><p id="fbStatus" role="status"></p></div>
  </form>
  <aside><h2>Good to know</h2><p>Bug reports help most when they say what you tapped, what you expected, and what happened instead. Mentioning your phone or browser helps too.</p><p>Your message is stored with Netlify, the site's host, and used only to improve the game. See the <a href="privacy.html">privacy note</a>.</p></aside>
</div></section>
</main>
""")

PAGES["privacy.html"] = ("Privacy", "How the Tzu website handles your information: no accounts, no cookies, no ads, and anonymous usage counts.", pagehead(
    "私", "Privacy", "The short version: no accounts, no cookies, no ads, and nothing that follows you around the web.", "var(--paper)") + """<main>
<section class="paper"><div class="wrap prose">
  <h2>What the site keeps</h2>
  <h3>In your browser</h3>
  <p>The site saves a few small settings in your own browser's storage: the computer difficulty you chose, which Sun Tzu saying you saw last (so it doesn't repeat), and, for online games, a random code that lets you return to your seat. These never leave your device except the seat code, which is sent to the game server so it knows which side is yours. You can clear them at any time by clearing your browser's site data.</p>
  <h3>Online games</h3>
  <p>When you play online, the game server stores the board, the random seat codes, and when each seat was last connected (so your opponent can see if you've left). No names or accounts are involved. Games are deleted automatically 3 days after their last move.</p>
  <h3>Usage counts</h3>
  <p>To learn how the game is used, the site sends short anonymous event names to the server, such as "a game against the computer on Easy finished". These contain no personal information and use no cookies or identifiers.</p>
  <h3>Feedback</h3>
  <p>If you send feedback, your message (and your email address, if you give one) is stored by Netlify Forms and used only to read and reply to it.</p>
  <h2>Other services</h2>
  <p>The site is hosted by <a href="https://www.netlify.com/privacy/">Netlify</a>, which, like any web host, keeps standard server logs such as IP addresses and browser types for a limited time. The site's fonts are loaded from <a href="https://policies.google.com/privacy">Google Fonts</a>, so your browser contacts Google's servers to download them.</p>
  <h2>Questions</h2>
  <p>Use the <a href="feedback.html">feedback form</a> and include your email if you'd like a reply.</p>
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
        for f in ["index.html", "rules.html", "strategy.html", "set.html", "play.html", "feedback.html", "privacy.html"]:
            html = html.replace(f'href="{f}"', f'href="/{f}"')
    (SITE / file).write_text(html, encoding="utf-8")
    print("wrote", file)
