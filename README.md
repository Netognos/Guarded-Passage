# Guarded Passage

A chess puzzle adventure for the browser. You are a chess piece in a garden full of red ones: free caged pieces, become them, and use their moves to get out without being captured. The first world, The Hedge Garden, has eight levels and ends with a chase after the red king.

## Play

Open `index.html` in a browser. There is nothing to install or build. The fonts load from Google Fonts, with fallbacks when offline.

## Files

| File | What it does |
|---|---|
| `index.html` | Home screen, rules page, board and artwork |
| `engine.js` | Rules: moves, watched tiles, captures, statues, transforming, promotion, patrols, stars, solver |
| `levels.js` | The levels, as data only |
| `test.js` | Checks the rules, and that all three stars can be earned in one run on every level |
| `tools/find-levels.js` | Searches for new level layouts that need a given chess idea |

## Test

```
node test.js
```

## Add a level

Add an entry to `levels.js`, then run the tests. `#` is hedge and `.` is floor. Positions are `[row, column]`, with row 0 at the top. The home screen's short level descriptions are in the `IDEA` list in `index.html`.

To search for a layout, pass a theme (`leap`, `colour`, `walk`, `king`, `court`, `watch` or `boss`), a seed and a number of seconds. The result is printed and saved as a JSON file:

```
node tools/find-levels.js leap 11 60
```
