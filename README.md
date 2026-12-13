# Tzu

**Sow. Chain. Take.** A two-player strategy game of stones on a 6×6 board: mancala's sowing set loose on a chessboard, in the spirit of Sun Tzu.

Play it in your browser, against a friend on one screen or against the computer. Or play it at home with any 20 stones in two colors.

## The rules

Players take turns, Jade first. On your turn, move one of your stacks.

1. **Sow (播).** Pick up one of your stacks and drop one stone per square in a straight line, in any of 8 directions. You can't sow off the board. Stones skip over enemy squares, so only your last stone can land on an enemy.
2. **Chain (連).** If your last stone lands on one of your own stacks, you may pick that stack up and sow again, in any direction (up to 10 chains in one turn). To stop, tap the stack again.
3. **Take (取).** If your last stone lands on an enemy stack, capture the whole stack. Your turn ends.

**Setup:** each player starts in a corner with 10 stones in stacks of 1, 2, 4, 2 and 1, the 4 in the corner. Jade takes the bottom-left and moves first; Onyx takes the top-right. The game's very first move can't chain, which balances Jade's first-move advantage.

**Victory:** capture every enemy stone, or leave your opponent with no legal move. Once either side is down to 4 stones or fewer, a capture must happen within 10 moves. If not, whoever has more stones on the board wins, and equal stones is a draw. If both sides are down to one stone each, the game is a draw, unless the two stones are touching (in any of 8 directions); then the player to move can still capture and win.

## Project layout

| Path | Contents |
|---|---|
| `site/` | The website. `index`, `rules`, `play`, `strategy`, `set`, `feedback`, `privacy` and `404` pages |
| `site/engine.js` | The rules engine, shared by the browser and the server. `VARIANTS` lists the starting setups |
| `site/mancala.js` | Mancala rules and computer player, shared by the browser and the server |
| `site/ai.js` | The computer player, with Easy, Medium and Hard levels |
| `site/tzu.js`, `site/style.css` | Page script (game, tutorial, online play, Sun Tzu sayings, usage counts) and styles |
| `site/og.jpg` | Link preview image |
| `netlify/functions/new-game.mts` | Creates online games (strict rate limit) |
| `netlify/functions/game.mts` | Online play: joining, moves, resign, draw offers, claiming a win, rematches |
| `netlify/functions/cleanup.mts` | Scheduled daily: deletes online games untouched for 3 days |
| `netlify/functions/hit.mts` | Cookie-free usage counts (see below) |
| `netlify/lib/games.mts` | Shared storage helpers for the functions |
| `tools/build.py` | Builds the HTML pages from shared pieces. Edit this, then run `python3 tools/build.py` |
| `tools/og.html`, `tools/make-og.py` | Source and renderer for the link preview image |
| `tools/ai-match.mjs` | Plays the computer levels against each other (`node tools/ai-match.mjs`) |

## Games

The Play page has a **Game** menu with three games, all playable against a friend, the computer (Easy, Medium, Hard) or online:

- **Tzu · 20 stones** (`classic`): the original game.
- **Tzu · 40 stones** (`four`): a second camp for each player in their other near corner, 20 stones a side. Setups live in `VARIANTS` in `site/engine.js`.
- **Mancala** (`mancala`): the classic Kalah rules, in `site/mancala.js` with its own computer player.

Online games remember which game they are, and rematches keep it. `play.html?v=four` or `?v=mancala` opens a game directly.

## Online play

A game is created at `/api/new` and played through `/api/game`, both Netlify Functions that store games in Netlify Blobs. Every move is checked with the same rules engine the browser uses. Browsers check for updates every 1.5 seconds and report when each player was last connected; if an opponent is gone for 2 minutes, the other player can claim the win. Players can also resign (two taps), offer a draw, or take back their last turn once per game, as long as their opponent hasn't started moving. Sides are random, and rematches swap them.

## Usage counts

The site sends short anonymous event names to `/api/hit` (for example `start_computer_easy`, `end_online_win`, `tutorial_done`, `feedback_sent`). The function stores nothing and uses no cookies; the counts appear in Netlify under **Logs & metrics > Observability**, as top URLs with query strings.

## Feedback

The feedback page uses Netlify Forms. Submissions appear in Netlify under **Forms > feedback**. To get an email for each one, add a notification under **Forms > Form notifications**.

## Deploying

The site is deployed on Netlify from this repository. `netlify.toml` publishes the `site/` folder and the functions in `netlify/functions/`; there's no build step. Push to `main` and Netlify redeploys automatically.

## Run it locally

Install the [Netlify CLI](https://docs.netlify.com/cli/get-started/), run `npm install`, then `netlify dev`. Opening the HTML files directly works for local and computer games, but online play needs the function running.
