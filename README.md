# Guarded Passage

A chess puzzle adventure for the browser. You are a chess piece in a garden full of red ones: free caged pieces, become them, and use their moves to get out without being captured. There are 56 levels: six worlds of eight and a demo. The Little Garden is for children who have never played chess. In every world but the demo the levels get harder up to level 7, and level 8 is a king to catch. After the garden come The Green Meadow (bait), The Purple Market (blockers), The Lantern Forest, The Nervous Court (runaways, forks, a second hero, pins) and The Red Palace (checkmate). The demo, The Hedge Garden, holds the first and hardest levels. Every new idea is explained inside the first level that uses it. The game is in English, Dutch and French.

## Play

Open `index.html` in a browser. There is nothing to install or build, and it works offline. Nothing is loaded from other sites or sent anywhere: players, stars and the level in progress stay in the browser on that device. For dependable saving, play it from a web address (such as GitHub Pages) rather than as a loose file.

Each player makes a profile with a name and a piece, and has their own stars and progress. The scoreboard compares everyone who plays on the same device.

## Files

| File | What it does |
|---|---|
| `index.html` | Page and styles |
| `game.js` | Screens, players, scoreboard, board, artwork, explanations, hints and saving |
| `engine.js` | Rules: moves, watched tiles, captures, statues, transforming, promotion, patrols, stars, solver |
| `levels.js` | The levels, as data only, with their texts in English |
| `lang.js` | Every text in Dutch and French |
| `test.js` | Checks the rules and the level data, and that all three stars can be earned in one run on every level |
| `tools/play-all.py` | Plays the whole game in a real browser, and checks players, the scoreboard, refresh, Back, keyboard, phones, languages and damaged saves |
| `fonts/` | Berkshire Swash and Nunito Sans, both under the SIL Open Font License |
| `tools/find-levels.js` | Searches for level layouts like those in world 1 |
| `tools/texts.js` | Lists every text, so the tests can find missing translations |
| `tools/difficulty.js` | Scores how hard each level is; in worlds 1 to 6, levels 1 to 7 get steadily harder and level 8 is a running king |
| `tools/find-worlds.js` | Searches for layouts with friends, lanterns, pins or checkmate |

## Test

```
node test.js
python3 tools/play-all.py
```

The second one needs Python with Playwright and takes a few minutes.

## Add a level

Add an entry to `levels.js`, translate its texts in `lang.js`, then run the tests. `#` is hedge and `.` is floor. Positions are `[row, column]`, with row 0 at the top. An `intro` list gives a level its own explanation.

To search for a layout, pass a theme (`leap`, `colour`, `walk`, `king`, `court`, `watch` or `boss`), a seed and a number of seconds. The result is printed and saved as a JSON file:

```
node tools/find-levels.js leap 11 60
```
