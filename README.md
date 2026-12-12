# Tzu

**Sow. Chain. Take.** A two-player strategy game of stones on a 6×6 board: mancala's sowing set loose on a chessboard, in the spirit of Sun Tzu.

Play it in your browser, against a friend on one screen or against the computer. Or play it at home with any 20 stones in two colors.

## The rules

Players take turns, Jade first. On your turn, move one of your stacks.

1. **Sow (播).** Pick up one of your stacks and drop one stone per square in a straight line, in any of 8 directions. You can't sow off the board. Stones skip over enemy squares, so only your last stone can land on an enemy.
2. **Chain (連).** If your last stone lands on one of your own stacks, you may pick that stack up and sow again, in any direction (up to 10 chains in one turn).
3. **Take (取).** If your last stone lands on an enemy stack, capture the whole stack. Your turn ends.

**Setup:** each player starts in a corner with 10 stones in stacks of 1, 2, 4, 2 and 1, the 4 in the corner. Jade takes the bottom-left and moves first; Onyx takes the top-right. The game's very first move can't chain, which balances Jade's first-move advantage.

**Victory:** capture every enemy stone, or leave your opponent with no legal move. Once either side is down to 4 stones or fewer, a capture must happen within 10 moves. If not, whoever has more stones on the board wins, and equal stones is a draw.

## Project layout

| Path | Contents |
|---|---|
| `site/index.html` | Home page with a self-playing demo game |
| `site/rules.html` | Illustrated rules |
| `site/play.html` | The game: against a friend on one screen, the computer, or online |
| `site/strategy.html` | Four strategy lessons |
| `site/set.html` | How to play with a home-made set |
| `site/engine.js` | The rules engine, shared by the browser and the server |
| `site/ai.js` | The computer player, with Easy, Medium and Hard levels |
| `site/tzu.js`, `site/style.css` | Page script (including the random Sun Tzu sayings) and styles |
| `site/404.html` | Page shown for missing addresses |
| `tools/ai-match.mjs` | Plays the computer levels against each other (`node tools/ai-match.mjs`) to check each is stronger than the last |
| `tools/build.py` | Builds the HTML pages from shared pieces. Edit this, then run `python3 tools/build.py` |
| `netlify/functions/game.mts` | Online play server: creates games, seats players, checks every move |

## Online play

Online games run on Netlify. A Netlify Function at `/api/game` stores each game in Netlify Blobs and checks every move with the same rules engine the browser uses, so players can only move on their turn and only make legal moves. Browsers check for the opponent's move every 1.5 seconds.

To play: open **Play**, choose **Online**, click **Create a game**, and send your friend the invite link or the 5-letter code. Sides are assigned at random, and each rematch swaps them so the other player moves first.

## Deploying

The site is deployed on Netlify from this repository. `netlify.toml` publishes the `site/` folder and the functions in `netlify/functions/`; there's no build step. Push to `main` and Netlify redeploys automatically.

## Run it locally

Install the [Netlify CLI](https://docs.netlify.com/cli/get-started/), run `npm install`, then `netlify dev`. Opening the HTML files directly works for local and computer games, but online play needs the function running.
