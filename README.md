# Guarded Passage

<img src="logo.svg" width="260" alt="The logo: a blue pawn in a golden gate, with the name in front">

Guarded Passage is a chess puzzle game for the browser, in English, Dutch and French. Play it at https://netognos.github.io/Guarded-Passage/. You are a chess piece in a garden full of red ones. There are 360 levels, all open from the start, in four worlds: Beginner, Intermediate, Advanced and Expert. There is no move limit anywhere: the number of moves only counts for the stars. Expert levels are too big to solve in the browser, so they carry their shortest win as a `plan` for hints. The pace of the other worlds follows the pre-step, Step 1 and Step 1 plus of the Steps Method; the levels themselves are our own. Every section has the same twelve themes with eight levels each: mazes, golden stars, pawn adventures, capture them all, changing piece, bait, blockers, escape the hunter, working together, the running king, checkmate, and lanterns and statues. Beginner starts with eight extra lessons for children who have never played chess. The page “Chess concepts used in the game” in the game explains what each theme trains and where it is found in the books.

## Play

Open `index.html` in a browser. There is nothing to install or build, and it works offline. Nothing is loaded from other sites. Players, stars and the level in progress stay in the browser on that device (the names of the saved items start with `ca-`; keep them, or everyone loses their stars). The public site only tells GoatCounter that there was a visit, and whether somebody played, without names or cookies (`tally` in `game.js`). For dependable saving, play it from a web address (such as GitHub Pages) rather than as a loose file.

Each player makes a profile with a name and a piece, and has their own stars and progress. The scoreboard compares everyone who plays on the same device.

## Files

| File | What it does |
|---|---|
| `index.html` | Page and styles |
| `game.js` | Screens, players, scoreboard, level list, board, legend, artwork, explanations, hints and saving |
| `engine.js` | Rules: moves, danger tiles, captures, statues, transforming, promotion, patrols, stars, solver |
| `levels.js` | The levels, as data only, with their texts in English |
| `lang.js` | Every text in Dutch and French |
| `logo.svg`, `icon.svg`, `icon.png` | The logo on the title screen, and the picture on the browser tab and the phone’s home screen |
| `test.js` | Checks the rules and the level data, and that all three stars can be earned in one run on every level |
| `tools/play-all.py` | Plays the whole game in a real browser, and checks players, the scoreboard, the level list, the legend, refresh, Back, keyboard, phones, languages, and old and damaged saves |
| `fonts/` | Berkshire Swash and Nunito Sans, both under the SIL Open Font License |
| `tools/texts.js` | Lists every text, so the tests can find missing translations |
| `tools/difficulty.js` | Measures how hard a level is and how much freedom it gives, by letting a careful beginner wander through it. Within a theme the eight levels get harder |
| `tools/jobs.js` | Checks that every friend, lantern, statue and cage is needed: it switches one job off and solves the level again |
| `tools/make-levels.js` | Makes levels for a theme: its idea has to be needed, it aims for a difficulty, and it prefers many routes and few dead ends |

## Test

```
node test.js
python3 tools/play-all.py
```

The second one needs Python with Playwright and takes about half an hour. With `--quick` it skips playing every level.

## How hard is an Expert level?

`tools/expert.c` maps every position of a level and gives it a difficulty, D:

- **Choices**: for each step of the shortest win, log2(safe moves / moves that make progress). A step with fewer than four safe moves counts for nothing, because a person sees it at once.
- **Order**: that sum grows by up to a factor two when neighbouring moves can't be swapped and the plan keeps going from one piece to another.
- **Traps**: 2 points for each step where the right move looks wrong, such as walking away from the gate.
- **Ideas**: 2 points for each kind of special piece.

`node tools/make-expert.js results.json` searches for new levels with the recipes in that file and checks each one with the real rules. It needs gcc and takes a few hours for all 64.

## Add a level

Add an entry to `levels.js`, translate its texts in `lang.js`, then run the tests. `#` is hedge and `.` is floor. Positions are `[row, column]`, with row 0 at the top. An `intro` list gives a level its own explanation.

To make a layout, pass a theme, a section (4 is Expert) and a number, then a seed and a number of seconds. The result is saved as a JSON file:

```
node tools/make-levels.js hunt2.1 11 60
```
