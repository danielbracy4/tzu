# Tzu

**Sow. Chain. Take.** A two-player strategy game of stones on a 6×6 board: mancala's sowing set loose on a chessboard, in the spirit of Sun Tzu.

Play it in your browser, against a friend on one screen or against the computer. Or play it at home with any 24 stones in two colors.

## The rules

Players take turns, Jade first. On your turn, move one of your stacks.

1. **Sow (播).** Pick up one of your stacks and drop one stone per square in a straight line, in any of 8 directions. You can't sow off the board. Stones skip over enemy squares, so only your last stone can land on an enemy.
2. **Chain (連).** If your last stone lands on one of your own stacks, you may pick that stack up and sow again, in any direction.
3. **Take (取).** If your last stone lands on an enemy stack, capture the whole stack. Your turn ends.

**Setup:** each player starts in a corner with stacks of 1, 3, 4, 3 and 1, the 4 in the corner. Jade takes the bottom-left, Onyx the top-right.

**Victory:** capture every enemy stone, or leave your opponent with no legal move. Once either side is down to 4 stones or fewer, a capture must happen within 10 moves. If not, whoever has more stones on the board wins, and equal stones is a draw.

## The website

| Page | Contents |
|---|---|
| `index.html` | Home page with a self-playing demo game |
| `rules.html` | Illustrated rules |
| `play.html` | The playable game, against a friend or the computer |
| `strategy.html` | Four strategy lessons |
| `set.html` | How to play with a home-made set |

All pages share `style.css` and `tzu.js` (the rules engine, the computer player and the game interface). There's no build step and nothing to install.

## Run it locally

Download the files and open `index.html` in a browser.

## Publish with GitHub Pages

In the repository, go to **Settings → Pages**, set the source to **Deploy from a branch**, choose `main` and `/ (root)`, and save. After a minute or two the site appears at `https://<your-username>.github.io/<repository-name>/`.
