# Guarded Passage

A chess puzzle adventure for the browser. You are a chess piece in a garden full of red ones: free caged pieces, become them, and use their moves to get out without being captured. There are 48 levels in six worlds of eight: The Hedge Garden, The Green Meadow (bait), The Purple Market (blockers), The Lantern Forest, The Nervous Court (runaways, forks, a second hero, pins) and The Red Palace (checkmate). Every new idea is explained inside the first level that uses it.

## Play

Open `index.html` in a browser. There is nothing to install or build. The fonts load from Google Fonts, with fallbacks when offline.

## Files

| File | What it does |
|---|---|
| `index.html` | Home screen, rules page, board and artwork |
| `engine.js` | Rules: moves, watched tiles, captures, statues, transforming, promotion, patrols, stars, solver |
| `levels.js` | The levels, as data only |
| `test.js` | Checks the rules, and that all three stars can be earned in one run on every level |
| `tools/find-levels.js` | Searches for level layouts like those in world 1 |
| `tools/difficulty.js` | Scores how hard each level is; worlds 2 to 6 are sorted by it, with a king finale last where there is one |
| `tools/find-worlds.js` | Searches for layouts with friends, lanterns, pins or checkmate |

## Test

```
node test.js
```

## Add a level

Add an entry to `levels.js`, then run the tests. `#` is hedge and `.` is floor. Positions are `[row, column]`, with row 0 at the top. An `intro` list gives a level its own explanation.

To search for a layout, pass a theme (`leap`, `colour`, `walk`, `king`, `court`, `watch` or `boss`), a seed and a number of seconds. The result is printed and saved as a JSON file:

```
node tools/find-levels.js leap 11 60
```
