# Guarded Passage

A chess puzzle adventure for the browser. You are a chess piece in a garden full of red ones: free caged pieces, become them, and use their moves to get out without being captured. There are 30 levels in three worlds: The Hedge Garden, The Lantern Forest (green bait, purple blockers and lanterns) and The Red Palace (a second hero, runaways, forks, pins and checkmate).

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
| `tools/find-worlds.js` | Searches for layouts with friends, lanterns, pins or checkmate |

## Test

```
node test.js
```

## Add a level

Add an entry to `levels.js`, then run the tests. `#` is hedge and `.` is floor. Positions are `[row, column]`, with row 0 at the top.

To search for a layout, pass a theme (`leap`, `colour`, `walk`, `king`, `court`, `watch` or `boss`), a seed and a number of seconds. The result is printed and saved as a JSON file:

```
node tools/find-levels.js leap 11 60
```
