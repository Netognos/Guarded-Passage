# Guarded Passage

<img src="logo.svg" width="260" alt="The logo: a blue pawn in a golden gate, with the name in front">

Guarded Passage is a chess puzzle game for the browser, in English, Dutch and French. Play it at https://netognos.github.io/Guarded-Passage/. You are a chess piece in a garden full of guards. There are 360 levels in four worlds: Beginner, Intermediate, Advanced and Expert. In the first three every level is open from the start. In Expert a level opens when the one before it is finished. There is no move limit anywhere: the number of moves only counts for the stars. Expert levels are too big to solve in the browser, so they carry their shortest win as a `plan` for hints. All levels are our own. The other three worlds have the same twelve themes with eight levels each: mazes, golden keys, pawn adventures, capture them all, changing piece, bait, blockers, escape the hunter, working together, the running king, checkmate, and lanterns and statues. Beginner starts with eight extra lessons for children who have never played chess. Expert is one road of 64 levels that mix everything, from the foot of a mountain to the Red Castle on the top. Every theme goes from easier to harder, and so does Expert. The page “Chess concepts used in the game” shows which idea from chess each theme trains.

## Play

Open `index.html` in a browser. There is nothing to install or build, and it works offline. Nothing is loaded from other sites, except the invisible picture of the visit counter on the public site. Players, stars and the level in progress stay in the browser on that device (the names of the saved items start with `ca-`; keep them, or everyone loses their stars). The public site only tells GoatCounter that there was a visit, and whether somebody played, without names or cookies (`tally` in `game.js`). For dependable saving, play it from a web address (such as GitHub Pages) rather than as a loose file.

Each player makes a profile with a name and a piece, and has their own stars and progress. The scoreboard compares everyone who plays on the same device. It is for fun, not for marks: everything runs in the browser, so somebody who knows how can give himself stars.

On the Worlds page every theme is a card with a picture of what happens in it (`SCENE` in `game.js`), and a tap on it opens its eight levels. Expert has no themes: its levels lie on one long road up a mountain. The mountain is a pile of pictures in `art/`. `locked` in `game.js` says which levels are still closed. Levels that somebody finished when everything was still open stay open.

A player gets every explanation once: in the first level that needs it, whatever world that is in. `topics` in `engine.js` says what somebody has to know for a level. A player knows what was in the levels that were won, and what was explained (`learnt` in `game.js`). A skipped explanation comes back only in the level that teaches it properly. “Explain this level” shows the explanation again.

In levels with helpers, only the piece with the golden key can go through the gate. The other golden keys lie on the board and open a locked gate. A golden star on the board opens nothing: it is extra, for the second star.

The pieces that can capture you are the guards. A red guard disappears when you capture it. In ten levels captured guards turn into statues, because the solution needs them or has to work around them. There they are orange, with feet of stone (`captured: "statue"` in `levels.js`). `test.js` checks that this rule is only used where it makes a difference; in the one Expert level that has it, it is part of the mix.

## Files

| File | What it does |
|---|---|
| `index.html` | Page and styles |
| `old.js` | Tells people that their browser is too old, or that the game did not load completely, instead of showing buttons that do nothing |
| `think.js` | Looks for hints beside the page, so that nothing freezes while it searches. In a loose file `game.js` does it itself |
| `game.js` | Screens, players, scoreboard, worlds with their pictures, board, legend, artwork, explanations, hints and saving |
| `art/` | The pictures of the road of Expert, for phones and for wide screens, and the castle before and after the last level |
| `version.txt` | The number of the version, for pages that were opened before the last update |
| `engine.js` | Rules: moves, danger tiles, captures, statues, transforming, promotion, patrols, stars, solver, and what a level asks you to know |
| `levels.js` | The levels, as data only, with their texts in English |
| `lang.js` | Every text in Dutch and French |
| `logo.svg`, `icon.svg`, `icon.png` | The logo on the title screen, and the picture on the browser tab and the phone’s home screen |
| `test.js` | Checks the rules and the level data, and that all three stars can be earned in one run on every level |
| `tools/play-all.py` | Plays the whole game in a real browser, and checks players, the scoreboard, the worlds, the road of Expert and its locks, the explanations, the legend, refresh, Back, keyboard, phones, languages, and old and damaged saves |
| `fonts/` | Berkshire Swash and Nunito Sans, both under the SIL Open Font License |
| `tools/texts.js` | Lists every text, so the tests can find missing translations |
| `tools/rank.js` | Rates the levels outside Expert and puts the eight levels of every theme in order, from easier to harder |
| `tools/difficulty.js` | Half of that rating: a careful beginner wanders through the level. Also shows how much freedom a level gives |
| `tools/jobs.js` | Checks that every friend, lantern, statue and cage is needed: it switches one job off and solves the level again |
| `tools/templates.js` | The 64 templates for Expert, and the program that turns each one into a level |
| `tools/forge.c`, `tools/rules.c` | The search behind it, and the rules of the game in C because it has to be fast |
| `tools/build-expert.js` | Puts the finished Expert levels into `levels.js`, from easier to harder |
| `tools/make-levels.js` | Makes levels for a theme: its idea has to be needed, it aims for a difficulty, and it prefers many routes and few dead ends |

## Test

```
node test.js
python3 tools/play-all.py
```

The first one needs [Node](https://nodejs.org) and takes about four minutes. With `gcc` it also checks the Expert levels in C; without it, that part is skipped. `tools/boards.json` remembers what every board looks like, so a level can't change by accident. After changing one on purpose, run `node test.js --boards`.

The second one plays in a real browser and takes about half an hour. It needs Python and Playwright (`pip install playwright`, then `playwright install chromium`). With `--quick` it skips playing every level, and with `--browser=webkit` it plays in the browser of iPhones and iPads.

## Safety

- The line `Content-Security-Policy` at the top of `index.html` lets the browser run only our own files. A new script, picture or connection from elsewhere has to be added there first.
- What comes out of the browser's storage is checked before it is shown (`real` and `resume` in `game.js`).
- The page never sends a name, a star or a level. `tally` in `game.js` is the only thing that contacts another site.
- An online ranking would need a server that plays the moves again with `engine.js`. It could never trust a number of stars that a browser sends.

## Put a new version online

The public site is the `main` branch. Before you push, run `node tools/version.js`. It gives all files the same new number. Browsers keep files for ten minutes, so just after an update a device can have an old page with new files, or the other way round. `game.js` sees that from the numbers, and then the page opens itself again.

A phone can also bring back a page from days ago out of its memory, without asking the site. So the game asks for `version.txt` when it starts and when somebody comes back to it. If a newer version is online, the page opens itself again, and a level in progress goes on.

Try a big change to a page on a real phone first. The tests here run without a graphics chip, and once a drawing that passed all of them froze a phone.

If a new version turns out to be bad, go back like this. Never use a force push on `main`.

```
git log --oneline                  # find the version that has to go
git revert <that version>          # makes a new version without it
```

Then run `node tools/version.js` for a number that was never used before, and push. Good versions can get a name, so they are easy to find: `git tag v2026-12-30 && git push --tags`.

## The road of Expert

`tools/road.js` draws the mountain, the road and the castle. That drawing is much too heavy for a phone, so the game uses pictures of it. After a change, run `python3 tools/draw-road.py`: it saves the pictures in `art/` and prints the line `ROADS` for `game.js`, with the place of every level.

Nothing on that page may move in a way that makes it paint again. Moving, turning and fading (`transform` and `opacity`) are free, but a moving shadow makes a phone paint the whole page sixty times a second. `tools/play-all.py` checks this.

## Expert levels

An Expert level starts from a template in `tools/templates.js`: a cast of pieces, not a board. Every template is a mix: green, blue and purple helpers, and at least three other things, such as a promotion, a caged piece, a lantern, a statue, golden keys, a walking piece, a hunter or a checkmate. The puzzle grows in steps. It starts with your piece, the red ones and a few helpers, and then gets one thing more at a time. `tools/forge.c` looks for boards where these rules hold in **every** win there is, not just in the shortest one:

1. Every piece on your side has to move at least four times.
2. Green pieces have to be taken as bait, lanterns have to burn, statues have to be pushed, cages have to be used and pawns have to promote.
3. Purple has to block a red line in the shortest win, and never shows how often it moves.
4. At most one red piece may be a decoy.

In the shortest win, red never has a choice you can't predict. Elsewhere two equal red pieces can want the same bait; then the red dashes on the board show which one takes it.

To check that, it maps all positions of a board and all moves between them. That map says for every position at once how often each piece has to move from there, so the best position becomes the start. Then it changes a hedge or a piece and tries again, a few hundred times a second. It cuts off shortcuts, rewards order, traps and choice, and punishes walking up and down.

A new lantern or statue comes with its own lock: first a red piece that leaves no way to win, then the lantern or statue that opens it again. A caged piece moves the gate to a tile that only this piece can reach.

### How hard is a level?

The number is an estimate for somebody who knows every rule and pattern, from 0 to about 10. The hardest level outside Expert gets 2.6 and the easiest Expert level 4.8. It is an average of seven parts. The weights are how well each part ranked puzzles by the time people needed for them (Spearman's rank correlation in Jarušek and Pelánek, 2010, about Sokoban):

| Part | Weight |
|---|---|
| Split: how often you have to switch between two groups of pieces, for the easiest way to make two equal groups | .82 |
| Hand-overs: how often you have to change to another piece | .74 |
| Against the grain: moves that take a piece further from where it ends up | .69 |
| Wandering: steps of a simulated person who drifts towards the goal | .66 |
| Length of the shortest win | .47 |
| Trial and error: moves tried by a simulated player who likes natural moves and walks into traps | .70, our own choice |
| Traps: tempting decisions that lose, but only show it later, and moments where only a quiet move works | .70, our own choice |

Sources: P. Jarušek and R. Pelánek, [Difficulty Rating of Sokoban Puzzle](https://www.fi.muni.cz/~xpelanek/publications/stairs2010-final.pdf) (2010), and for the last two parts D. Hristova, M. Guid and I. Bratko, [Assessing the Difficulty of Chess Tactical Problems](https://scispace.com/pdf/assessing-the-difficulty-of-chess-tactical-problems-546epdscxz.pdf) (2014). Nobody has measured it for this game yet, so it ranks the levels; it doesn't predict minutes.

That score says little about very easy levels. So the `rating` of a level outside Expert is the average of this score and a second measurement: a careful beginner who wanders through the level a few hundred times (`tools/difficulty.js`, divided by 100). `tools/rank.js` writes these ratings and sorts every theme by them.

```
node tools/templates.js results.json          # all templates, a few hours with gcc; stop and start whenever you like
node tools/build-expert.js results.json       # puts them in levels.js, easiest first; keep results.json, the same boards can't be made again
node tools/rank.js                            # rates and sorts the levels of the other three worlds
```

## Add a level

Add an entry to `levels.js` in place of another one of the same theme, with an `id` that was never used before: the stars of players are kept by that `id`. Give it a name, stars, a clue and a tip like the others, and translate those texts in `lang.js`. Run `node tools/rank.js` (needs `gcc`) to rate it and put the theme in order again, then `node test.js --boards`. `#` is hedge and `.` is floor. Positions are `[row, column]`, with row 0 at the top. An `intro` list gives a level its own explanation, and `teaches` says which topics it is about; that belongs in the first level of a theme. Something new for the whole game also needs a line in `topics` in `engine.js`, and a few words in `NEW` in `game.js` for players who meet it in another level first.

To make a layout, pass a theme, a section (1 to 3) and a number, then a seed and a number of seconds. The result is saved as a JSON file:

```
node tools/make-levels.js hunt2.1 11 60
```
