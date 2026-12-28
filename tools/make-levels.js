// Makes levels for a theme: random gardens, improved step by step. A level scores well when its idea is really needed,
// it is about as hard as asked, and it leaves the player free: many routes, few dead ends, enough safe moves to choose from.
// Use: node tools/make-levels.js <theme><section><number> <seed> <seconds> [difficulty], for example: maze1.2 7 30. Writes gen-<name>-<seed>.json.
const G = require('../engine.js'), rate = require('./difficulty.js'), jobs = require('./jobs.js'), fs = require('fs');
// [your piece, red pieces, more]. Red: Rp walks a beat, K> runs for his tower, K* hunts you. aim: difficulty score.
const T = {
  maze: [[['R', '', { carve: 1 }], ['B', ''], ['N', ''], ['Q', '']],
    [['R', 'N B', { carve: 1, n: 9 }], ['B', 'R', { n: 8 }], ['N', 'R B', { n: 8 }], ['Q', 'N R', { n: 8 }]],
    [['R', 'Rp B', { carve: 1, n: 9 }], ['B', 'R N N', { n: 9 }], ['N', 'R B Bp', { n: 9 }], ['Q', 'R B N', { n: 9 }]]].map((x, i) => x.map(([a, b, o], j) => [a, b, { gems: 1, len: [[4, 4, 4, 3], [8, 6, 7, 5], [10, 8, 9, 7]][i][j], ...o }])),
  stars: [[['R', '', { gems: 3 }], ['B', '', { gems: 3 }], ['N', '', { gems: 3 }], ['Q', '', { gems: 4 }]],
    [['R', 'N', { gems: 4, n: 8 }], ['B', 'R', { gems: 4, n: 8 }], ['N', 'B', { gems: 5 }], ['Q', 'N B', { gems: 5, n: 8 }]],
    [['R', 'B N', { gems: 5, n: 8 }], ['B', 'R N', { gems: 5, n: 8 }], ['N', 'R B', { gems: 6, n: 8 }], ['R', 'N', { gems: 5, cage: 'B', n: 8 }]]].map(x => x.map(([a, b, o]) => [a, b, { locked: 1, ...o }])),
  pawn: [[['P', 'N', { n: 4 }], ['P', 'N N', { n: 5 }], ['P', 'N R'], ['P', 'N N P']], [['P', 'N N R'], ['P', 'N B N'], ['P', 'N N', { cage: 'N' }], ['P', 'R N N N']],
    [['P', 'N R N', { cage: 'N' }], ['P', 'N N R R'], ['P', 'N N B', { cage: 'B' }], ['P', 'N N R', { cage: 'R' }]]].map((x, i) => x.map(([a, b, o]) => [a, b, { promo: 1, n: 6 + i, ...o }])),
  take: [[['R', 'P P P'], ['B', 'P P P'], ['N', 'P P P'], ['Q', 'P N P P']], [['R', 'B N P P'], ['N', 'R B P P'], ['B', 'R N P P'], ['Q', 'R B N P']],
    [['R', 'N B B P', { n: 8 }], ['N', 'Q B R P', { n: 8 }], ['Q', 'R B N N', { n: 8 }], ['R', 'B N R P', { cage: 'N', n: 8 }]]].map(x => x.map(([a, b, o]) => [a, b, { goal: 'clear', ...o }])),
  change: [[['R', 'N', { cage: 'N' }], ['B', 'N', { cage: 'R' }], ['N', 'R', { cage: 'B' }], ['R', 'N', { cage: 'B' }]], [], [['B', 'Q R', { cage: 'N', n: 8 }]]],
  lamp: [[['R', 'R', { lamps: 'B', st: 'P' }], ['R', 'B N', { lamps: 'R', st: 'P' }]], [['R', 'Q N', { lamps: 'N', pals: 'gB', n: 8 }]]],
  bait: [[['R', 'R', { pals: 'gN' }], ['N', 'R', { pals: 'gB' }], ['B', 'Q', { pals: 'gN' }], ['R', 'B N', { pals: 'gB' }]], [['R', 'Q', { pals: 'gN', n: 8 }], ['B', 'R N', { pals: 'gR', n: 8 }], ['N', 'Q R', { pals: 'gB' }], ['Q', 'R B', { pals: 'gN', n: 8 }]],
    [['R', 'Q B', { pals: 'gN gB' }], ['N', 'Q R', { pals: 'gN gB' }], ['B', 'Q N', { pals: 'gN', cage: 'N' }], ['R', 'Q R B', { pals: 'gN gR' }]]],
  block: [[['R', 'R', { pals: 'pB2' }], ['N', 'R', { pals: 'pR2' }], ['B', 'R', { pals: 'pN2' }], ['Q', 'B', { pals: 'pR2' }]], [['R', 'Q', { pals: 'pN2' }], ['B', 'R B', { pals: 'pR2' }], ['N', 'Q R', { pals: 'pB3' }], ['R', 'R B', { pals: 'pN3' }]],
    [['R', 'Q R', { pals: 'pN2 pB1' }], ['B', 'Q R', { pals: 'pR2 pN1' }], ['N', 'Q R B', { pals: 'pB2 pR1' }], ['R', 'Q B', { pals: 'pN2 gB' }]]],
  hunt: [[['R', 'K*'], ['B', 'K*'], ['N', 'K*'], ['R', 'K*', { cage: 'N', n: 8 }]], [['R', 'K*', { cage: 'N', n: 8 }], ['B', 'K* N', { cage: 'R', n: 8 }], ['R', 'K*', { gems: 3, locked: 1, n: 8 }], ['N', 'K* B', { cage: 'B', n: 8 }]],
    [['N', 'K*', { cage: 'R', n: 8 }], ['R', 'K* B', { cage: 'N', gems: 2, locked: 1, n: 8 }], ['B', 'K* R', { cage: 'N', n: 9 }], ['R', 'K*', { cage: 'B', gems: 2, locked: 1, n: 8 }]]],
  team: [[['R', 'R', { pals: 'bN' }], ['B', 'R', { pals: 'bN' }], ['N', 'B', { pals: 'bR' }], ['R', 'R', { pals: 'bB' }]], [['R', 'R B', { pals: 'bN' }], ['N', 'R N', { pals: 'bR' }], ['B', 'R B', { pals: 'bR' }], ['R', 'Q', { pals: 'bN' }]],
    [['R', 'Q R', { pals: 'bN' }], ['N', 'Q B', { pals: 'bR' }], ['B', 'R B', { pals: 'bN gR' }], ['R', 'R N', { pals: 'bB pN2' }]]],
  king: [[['R', 'K>'], ['B', 'K>'], ['N', 'K>'], ['Q', 'K> N']], [['R', 'K> N'], ['N', 'K> B'], ['R', 'K> B', { cage: 'N' }], ['B', 'K> R', { cage: 'R' }]],
    [['R', 'K> R', { pals: 'bN' }], ['N', 'K> B', { pals: 'bR' }], ['B', 'K> R', { pals: 'bN' }]]].map(x => x.map(([a, b, o]) => [a, b, { goal: 'king', n: 8, ...o }])),
  mate: [[['R', 'K', { shape: 'back', len: 2 }], ['R', 'K', { shape: 'open', pals: 'bR', len: 2, n: 6 }], ['Q', 'K', { shape: 'open', pals: 'bK', len: 2 }], ['Q', 'K', { shape: 'open', pals: 'bR', len: 2 }]],
    [['R', 'K N', { shape: 'back', len: 3 }], ['R', 'K B', { shape: 'open', pals: 'bR', len: 3 }], ['Q', 'K N', { shape: 'open', pals: 'bK', len: 3 }], ['Q', 'K P', { shape: 'open', pals: 'bB', len: 3 }]],
    [['R', 'K R', { shape: 'back', cage: 'N', len: 5 }], ['R', 'K N B', { shape: 'open', pals: 'bR', len: 4 }], ['Q', 'K B N', { shape: 'open', pals: 'bK', len: 4 }], ['Q', 'K R', { shape: 'open', pals: 'bN', len: 4 }]]].map(x => x.map(([a, b, o]) => [a, b, { goal: 'mate', ...o }])),
};
// Numbers 5 to 8 of every theme: other pieces, and aims in between
const c9 = { carve: 1, n: 9 }, back = { shape: 'back' }, free = { shape: 'open' }, more = {
  maze: [[['R', '', { carve: 1, len: 5 }], ['N', '', { len: 5 }], ['B', '', { len: 5 }], ['Q', 'B', { len: 4 }]], [['R', 'B N', { ...c9, len: 9 }], ['N', 'R N', { n: 8, len: 7 }], ['B', 'N R', { n: 9, len: 6 }], ['Q', 'R B', { n: 9, len: 5 }]],
    [['R', 'Bp N', { ...c9, len: 11 }], ['B', 'Rp N', { n: 9, len: 8 }], ['N', 'Rp B', { n: 9, len: 9 }], ['Q', 'Rp B N', { n: 9, len: 7 }]], { gems: 1 }],
  stars: [[['R', '', { gems: 4 }], ['N', '', { gems: 4 }], ['B', '', { gems: 4 }], ['Q', 'N', { gems: 3 }]], [['R', 'B', { gems: 4, n: 8 }], ['N', 'R', { gems: 5, n: 8 }], ['B', 'N', { gems: 4, n: 8 }], ['Q', 'R N', { gems: 5, n: 8 }]],
    [['Q', 'R N', { gems: 6, n: 8 }], ['N', 'B Rp', { gems: 4, n: 8 }], ['B', 'R', { gems: 4, cage: 'N', n: 8 }], ['N', 'R', { gems: 4, cage: 'B', n: 8 }]], { locked: 1 }],
  pawn: [[['P', 'N', { n: 5 }], ['P', 'R N', { n: 5 }], ['P', 'N N', { n: 6 }], ['P', 'R N', { n: 6 }]], [['P', 'N R N', { n: 7 }], ['P', 'N N', { cage: 'B', n: 7 }], ['P', 'R R N', { n: 7 }], ['P', 'N B N N', { n: 7 }]],
    [['P', 'N N N R', { n: 8 }], ['P', 'N R', { cage: 'N', n: 8 }], ['P', 'N N R', { cage: 'B', n: 8 }], ['P', 'N N N', { cage: 'R', n: 8 }]], { promo: 1 }],
  take: [[['R', 'P P N'], ['N', 'P P B'], ['B', 'P P R'], ['Q', 'P P P P']], [['R', 'N N B P'], ['B', 'R P P P'], ['N', 'R B B'], ['Q', 'R R N']], [['N', 'Q R B B', { n: 8 }], ['B', 'R R N N', { n: 8 }], ['Q', 'R B B N', { n: 8 }], ['R', 'N N B P', { cage: 'B', n: 8 }]], { goal: 'clear' }],
  change: [[['R', 'B', { cage: 'N' }], ['N', 'B', { cage: 'R' }], ['B', 'R', { cage: 'N' }], ['N', 'R', { cage: 'Q' }]], [['R', 'R B', { cage: 'N', n: 8 }], ['B', 'N B', { cage: 'R', n: 8 }], ['N', 'R N', { cage: 'B', n: 8 }], ['R', 'N B', { cage: 'B', n: 8 }]],
    [['R', 'R B', { cage: 'N B', n: 8 }], ['N', 'Q B', { cage: 'R', n: 8 }], ['B', 'R R', { cage: 'N', n: 8 }], ['N', 'R N', { cage: 'R B', n: 8 }]], {}],
  lamp: [[['R', 'N', { lamps: 'R', st: 'P' }], ['R', 'N', { lamps: 'B', st: 'P' }], ['R', 'B', { lamps: 'R', st: 'N' }], ['R', 'R N', { lamps: 'B', st: 'P' }]], [['R', 'B N', { lamps: 'R', st: 'P', n: 8 }], ['R', 'R B', { lamps: 'B', st: 'P', cage: 'N' }], ['Q', 'R R', { lamps: 'B', st: 'P', n: 8 }], ['R', 'Q B', { lamps: 'B', st: 'P', pals: 'gN' }]],
    [['R', 'Q R', { lamps: 'R', st: 'P', pals: 'pN2' }], ['R', 'Q B', { lamps: 'N', st: 'P', pals: 'gB' }], ['N', 'Q R', { lamps: 'B', st: 'P', cage: 'R' }], ['R', 'Q R N', { lamps: 'R', st: 'P', cage: 'B' }]], {}],
  bait: [[['R', 'B', { pals: 'gN' }], ['N', 'R', { pals: 'gN' }], ['B', 'R', { pals: 'gN' }], ['Q', 'R', { pals: 'gB' }]], [['R', 'Q N', { pals: 'gB' }], ['N', 'R B', { pals: 'gR', n: 8 }], ['B', 'Q', { pals: 'gB', n: 8 }], ['R', 'R B', { pals: 'gN', n: 8 }]],
    [['Q', 'R B N', { pals: 'gN gB' }], ['R', 'Q N', { pals: 'gB', cage: 'N' }], ['N', 'Q B', { pals: 'gR gB' }], ['B', 'R Q', { pals: 'gN gR' }]], {}],
  block: [[['R', 'B', { pals: 'pN2' }], ['N', 'Q', { pals: 'pB2' }], ['B', 'R', { pals: 'pB2' }], ['Q', 'R', { pals: 'pN2' }]], [['N', 'Q', { pals: 'pR2', n: 8 }], ['R', 'B B', { pals: 'pN2' }], ['B', 'R N', { pals: 'pN3' }], ['Q', 'R B', { pals: 'pB2', n: 8 }]],
    [['N', 'R R B', { pals: 'pN2 pB2' }], ['R', 'Q B', { pals: 'pR2', cage: 'N' }], ['B', 'R R', { pals: 'pN3' }], ['Q', 'Q R', { pals: 'pN2 pB2' }]], {}],
  hunt: [[['Q', 'K*'], ['R', 'K*', { n: 8 }], ['N', 'K*', { n: 8 }], ['B', 'K* N']], [['N', 'K* R', { n: 8 }], ['R', 'K*', { cage: 'B', n: 8 }], ['B', 'K*', { gems: 3, locked: 1, n: 8 }], ['Q', 'K* N', { gems: 2, locked: 1 }]],
    [['N', 'K*', { cage: 'R', n: 9 }], ['R', 'K* R', { cage: 'N', n: 8 }], ['B', 'K*', { cage: 'R', gems: 2, locked: 1, n: 8 }], ['N', 'K* R', { gems: 3, locked: 1, n: 8 }]], {}],
  team: [[['R', 'B', { pals: 'bN' }], ['N', 'R', { pals: 'bB' }], ['B', 'N', { pals: 'bR' }], ['R', 'N', { pals: 'bR' }]], [['R', 'B N', { pals: 'bB' }], ['N', 'R B', { pals: 'bR' }], ['B', 'R N', { pals: 'bN' }], ['R', 'R N', { pals: 'bN' }]],
    [['R', 'Q B', { pals: 'bN' }], ['N', 'R B', { pals: 'bR pN2' }], ['B', 'Q R', { pals: 'bN' }], ['R', 'R B', { pals: 'bN gB' }]], {}],
  king: [[['R', 'K> N'], ['N', 'K>'], ['B', 'K> N'], ['Q', 'K>']], [['Q', 'K> R'], ['B', 'K> N'], ['N', 'K> N'], ['R', 'K> B']], [['R', 'K> B', { pals: 'bB' }], ['N', 'K> N', { pals: 'bR' }], ['Q', 'K> R B'], ['R', 'K> N', { cage: 'N' }]], { goal: 'king', n: 8 }],
  mate: [[['R', 'K', { ...back, len: 2 }], ['Q', 'K', { ...free, pals: 'bN', len: 2 }], ['Q', 'K', { ...free, pals: 'bB', len: 2 }], ['R', 'K', { ...back, pals: 'bR', len: 2 }]], [['R', 'K B', { ...back, len: 3 }], ['Q', 'K N', { ...free, pals: 'bR', len: 3 }], ['R', 'K N', { ...free, pals: 'bR', len: 3 }], ['Q', 'K P', { ...free, pals: 'bN', len: 3 }]],
    [['Q', 'K R', { ...free, pals: 'bK', len: 4 }], ['R', 'K R', { ...free, pals: 'bR', len: 4 }], ['R', 'K N', { ...back, cage: 'B', len: 5 }], ['Q', 'K R N', { ...free, pals: 'bB', len: 4 }]], { goal: 'mate' }],
};
for (const t in more) for (let i = 0; i < 3; i++) { const l = T[t][i] || (T[t][i] = []); more[t][i].forEach(([a, b, o], j) => l[4 + j] = [a, b, { ...more[t][3], ...o }]); }
// Section 4, Expert: few winning moves, and a wrong one can spoil the level. win: the promotion that has to be chosen.
const st4 = { stone: 1 }, X = {
  pawn: [['P', 'N R B', { n: 6, win: 'N' }], ['P', 'N N Q', { n: 6, win: 'Q' }], ['P', 'R N B', { n: 7, win: 'N', cage: 'B' }], ['P', 'N R Q', { n: 7, win: 'Q', cage: 'N' }], ['P', 'N B Q', { n: 7, win: 'N' }], ['P', 'N N R B', { n: 7, win: 'Q' }], ['P', 'R R N Q', { n: 7, win: 'N' }], ['P', 'N R B Q', { n: 7, win: 'Q', cage: 'N' }]],
  change: [['R', 'Q N', { cage: 'N' }], ['B', 'Q R', { cage: 'N' }], ['N', 'Q R B', { cage: 'R' }], ['R', 'Q R N', { cage: 'B' }], ['N', 'Q R N', { cage: 'B' }], ['B', 'R R Q', { cage: 'R' }], ['R', 'Q B N', { cage: 'N B' }], ['N', 'Q R R', { cage: 'R B' }]],
  bait: [['R', 'Q B', { pals: 'gN' }], ['N', 'Q R', { pals: 'gN' }], ['B', 'Q R', { pals: 'gB' }], ['R', 'Q R', { pals: 'gN gB' }], ['N', 'Q R B', { pals: 'gB gN' }], ['B', 'Q R N', { pals: 'gN gB' }], ['R', 'Q B N', { pals: 'gN gN' }], ['N', 'Q R B', { pals: 'gB gB' }]],
  block: [['R', 'Q R', { pals: 'pN1' }], ['N', 'Q R', { pals: 'pB1' }], ['B', 'Q R B', { pals: 'pR1' }], ['R', 'Q B', { pals: 'pN1 pB1' }], ['N', 'Q R B', { pals: 'pN1 pB1' }], ['B', 'Q R', { pals: 'pN1 pR1' }], ['R', 'Q R B', { pals: 'pB1 pN1' }], ['Q', 'Q R B', { pals: 'pN1 pN1' }]],
  hunt: [['N', 'K* R', {}], ['B', 'K* R', { cage: 'N' }], ['R', 'K* Q', { cage: 'N' }], ['N', 'K* Q', { cage: 'B' }], ['R', 'K* B', { pals: 'gN' }], ['B', 'K* R N', { cage: 'R' }], ['N', 'K* R B', { pals: 'pB1' }], ['R', 'K* Q', { cage: 'B', pals: 'pN1' }]],
  team: [['R', 'Q B', { pals: 'bN' }], ['N', 'Q R', { pals: 'bB' }], ['B', 'Q R', { pals: 'bN' }], ['R', 'Q R N', { pals: 'bB' }], ['N', 'Q R B', { pals: 'bR' }], ['R', 'Q B', { pals: 'bN pN1' }], ['B', 'Q R', { pals: 'bN gN' }], ['N', 'Q R B', { pals: 'bR pB1' }]],
  mate: [['Q', 'K R', { ...{ shape: 'open' }, pals: 'bN', len: 3 }], ['R', 'K B', { shape: 'open', pals: 'bR', len: 4 }], ['Q', 'K R', { shape: 'open', pals: 'bB', len: 4 }], ['Q', 'K R N', { shape: 'open', pals: 'bK', len: 4 }], ['R', 'K R', { shape: 'open', pals: 'bR bN', len: 4 }], ['Q', 'K Q', { shape: 'open', pals: 'bN', len: 4 }], ['R', 'K B N', { shape: 'open', pals: 'bR bB', len: 5 }], ['Q', 'K Q N', { shape: 'open', pals: 'bR', len: 5 }]].map(([a, b, x]) => [a, b, { goal: 'mate', ...x }]),
  mix: [['R', 'Q', { lamps: 'B', st: 'P', pals: 'gN' }], ['N', 'Q R', { pals: 'gB pR1' }], ['R', 'Q B', { lamps: 'R', st: 'P', pals: 'pN1' }], ['B', 'Q R', { pals: 'gN', cage: 'N' }], ['N', 'Q R', { pals: 'pB1', cage: 'R' }], ['R', 'Q B', { pals: 'gN pB1' }], ['R', 'Q N', { lamps: 'B', st: 'P', cage: 'N' }], ['N', 'Q R B', { pals: 'gN pR1' }]],
};
// Number 9: lantern levels with more going on
T.lamp[1][8] = ['R', 'B Q R', { lamps: 'B', st: 'P', pals: 'pN2', n: 8 }]; T.lamp[0][8] = ['R', 'Q R', { lamps: 'N', pals: 'gB', n: 8 }]; T.lamp[2][8] = ['R', 'B Q R', { lamps: 'B', st: 'P', pals: 'gN', n: 8 }];
T.first = [[['R', '', { cage: 'N', n: 5, len: 4 }]]];
for (const t in X) (T[t] || (T[t] = []))[3] = X[t].map(([a, b, o]) => [a, b, { expert: 1, n: 7, ...(t === 'pawn' ? { promo: 1 } : {}), ...o }]);
const AIM = [[34, 42, 50, 58, 38, 46, 54, 62], [62, 70, 78, 86, 66, 74, 82, 90], [90, 100, 110, 120, 94, 104, 114, 124], [130, 140, 150, 160, 170, 180, 190, 200]];
const [, , name, sd, secs, aimed] = process.argv, [, theme, sec, no] = name.match(/([a-z]+)(\d)\.(\d)/), [me, reds, o = {}] = T[theme][sec - 1][no - 1];
const n = o.n || 7, soft = theme === 'king' || theme === 'mate', aim = +aimed || AIM[sec - 1][no - 1] - (theme === 'mate' ? 15 : 0), CAP = o.expert ? 12000 : 7000, sp = x => x ? x.split(' ') : [];
let x = +sd * 7919 + 13; const R = k => { x = x * 48271 % 2147483647; return x % k; };
const h = theme === 'pawn' ? n + 1 : n, w = theme === 'pawn' ? 6 : n;
const blank = () => {
  if (!o.carve) { const d = o.shape === 'open' ? 8 : soft ? 18 : theme === 'lamp' ? 42 : 28; return Array.from({ length: h }, () => Array.from({ length: w }, () => R(100) < d ? '#' : '.')); }
  const m = Array.from({ length: n }, () => Array(n).fill('#')), go = (r, c) => { m[r][c] = '.'; const D = [[0, 2], [2, 0], [0, -2], [-2, 0]]; while (D.length) { const [a, b] = D.splice(R(D.length), 1)[0]; if (m[r + a]?.[c + b] === '#') { m[r + a / 2][c + b / 2] = '.'; go(r + a, c + b); } } };
  go(0, 0); for (let i = 0; i < n * .8; i++) { const r = R(n), c = R(n); if ((r + c) % 2) m[r][c] = '.'; } return m;
};
const cell = () => [R(h), R(w)];
function line(turns, len) { // a walk in straight lines, so everybody can see where it goes
  let d = [[0, 1], [1, 0], [0, -1], [-1, 0]][R(4)], q = cell(); const out = [q];
  while (out.length < len) { if (turns && R(5) === 0) { turns--; d = R(2) ? [d[1], d[0]] : [-d[1], -d[0]]; } q = [q[0] + d[0], q[1] + d[1]]; if (!(q[0] >= 0 && q[1] >= 0 && q[0] < h && q[1] < w)) return line(turns, len); out.push(q); }
  return new Set(out.map(String)).size === out.length ? out : line(turns, len);
}
const foe = t => t === 'K>' ? (r => ({ t: 'K', at: r[0], route: r }))(line(2, 6 + R(3))) : t === 'K*' ? { t: 'K', at: cell(), hunt: true } : t[1] === 'p' ? (r => ({ t: t[0], at: r[0], patrol: r }))(line(0, 3 + R(2))) : { t, at: cell() };
const fresh = () => {
  const g = { m: blank(), me: cell(), ex: cell(), en: sp(reds).map(foe), pals: sp(o.pals).map(p => ({ k: { g: 'green', b: 'blue', p: 'purple' }[p[0]], t: p[1], at: cell(), ...(p[0] === 'p' ? { left: +p[2] } : {}) })), cages: sp(o.cage).map(t => ({ t, at: cell() })), gems: Array.from({ length: o.gems || 0 }, cell), lamps: sp(o.lamps).map(t => ({ t, at: cell() })), st: sp(o.st).map(t => ({ t, at: cell() })) };
  if (theme === 'pawn') { g.me = [h - 1, R(w)]; }
  if (o.lamps && 'RB'.includes(g.lamps[0].t)) for (let k = 0; k < 40; k++) { // light, statue and a red piece in one line. That piece must not look back along the light: it would capture whoever pushes
    const d = (g.lamps[0].t === 'R' ? [[0, 1], [1, 0], [0, -1], [-1, 0]] : [[1, 1], [1, -1], [-1, 1], [-1, -1]])[R(4)], a = 1 + R(2), b = a + 1 + R(3), p = cell(), q = i => [p[0] + d[0] * i, p[1] + d[1] * i];
    if (g.m[q(b)[0]]?.[q(b)[1]] === undefined) continue;
    for (let i = 0; i <= b; i++) g.m[q(i)[0]][q(i)[1]] = '.'; g.lamps[0].at = p; g.st[0].at = q(a); g.en[0].at = q(b); break;
  }
  if (theme === 'mate') { const c = 1 + R(w - 2); g.en[0].at = [0, c]; if (o.shape === 'back') for (const d of [-1, 0, 1]) { g.m[1][c + d] = '.'; g.en.push({ t: 'P', at: [1, c + d], fix: 1 }); } g.m[0][c] = '.'; }
  return g;
};
const copy = g => ({ ...g, m: g.m.map(r => [...r]), en: g.en.map(e => ({ ...e })), pals: g.pals.map(e => ({ ...e })), cages: g.cages.map(e => ({ ...e })), gems: [...g.gems], lamps: g.lamps.map(e => ({ ...e })), st: g.st.map(e => ({ ...e })) });
const pick = l => l[R(l.length)];
function change(g) {
  g = copy(g);
  for (let i = 0; i <= R(3); i++) { const k = R(12);
    if (k < 5) { const [r, c] = cell(); g.m[r][c] = g.m[r][c] === '#' ? '.' : '#'; }
    else if (k === 5) g.me = theme === 'pawn' ? [h - 1, R(w)] : cell(); else if (k === 6) g.ex = cell();
    else if (k < 9 && g.en.length) { const i = R(g.en.length), e = g.en[i]; if (e.fix || (theme === 'mate' && !i)) continue; g.en[i] = e.route || e.patrol || e.hunt ? foe(sp(reds)[i]) : { t: e.t, at: cell() }; }
    else if (k === 9 && g.pals.length) pick(g.pals).at = cell(); else if (k === 10 && g.cages.length) pick(g.cages).at = cell(); else if (g.gems.length) g.gems[R(g.gems.length)] = cell(); else if (g.lamps.length) pick([...g.lamps, ...g.st]).at = cell(); }
  return g;
}
function level(g) {
  const used = new Set, m = g.m.map(r => [...r]), put = q => { if (used.has(q + '')) return false; used.add(q + ''); m[q[0]][q[1]] = '.'; return true; };
  if (!put(g.me) || (!o.goal && !put(g.ex))) return null;
  for (const e of g.en) { if (!put(e.at)) return null; for (const q of (e.route || e.patrol || []).slice(1)) if (!put(q)) return null; }
  for (const e of [...g.pals, ...g.cages, ...g.lamps, ...g.st]) if (!put(e.at)) return null; for (const q of g.gems) if (!put(q)) return null;
  if (g.en.some(e => e.t === 'P' && e.at[0] > h - 2)) return null;
  return { map: m.map(r => r.join('')), start: { type: me, at: g.me }, available: [me], cages: g.cages, pals: g.pals, lamps: g.lamps, statues: g.st, enemies: g.en.map(({ fix, ...e }) => e), gems: g.gems, ...(o.locked ? { locked: true } : {}),
    exit: o.goal ? [-9, -9] : g.ex, transform: { rule: 'free' }, captured: o.lamps || o.stone ? 'statue' : 'gone', pushers: ['R', 'Q'], ...(o.promo ? { promotion: 'choose' } : {}), ...(o.goal ? { goal: o.goal } : {}), stars: [] };
}
const sol = (L, allow) => G.solve(L, G.newGame(L), allow, undefined, { cap: CAP });
const sol2 = (L, s) => G.solve(L, s, undefined, undefined, { cap: CAP });
function value(g) {
  const L = level(g); if (!L) return [-99];
  const s = G.newGame(L), foes = s.enemies; if (G.attackers(L, s, s.at).length || s.pals.some(p => p.k !== 'purple' && G.attackers(L, s, p.at).length) || G.checked(L, s)) return [-90];
  if (L.lamps.length && G.settle(L, { ...s }).enemies.length < foes.length) return [-80];
  const r = sol(L); if (!r) { if (o.goal !== 'clear') return [-60, L]; let k = foes.length - 1; while (k && !G.solve(L, s, undefined, n => n.captures >= k, { cap: 1500 })) k--; return [-60 + k, L]; } const len = r.path.length; if (len < 2) return [-50, L];
  if (o.expert) L.limit = len - (o.promo ? 1 : 0) + 1; // one spare move
  const d = rate(L, CAP, 60); if (d.score === Infinity) return [-55, L];
  let v = 0, bad = 0; const must = ok => { v += ok ? 6 : -4; bad += !ok; };
  v -= Math.abs(d.score - aim) * .2;
  if (o.len) v -= Math.abs(len - o.len) * (o.expert ? 3 : 2);
  // Expert: plenty of safe moves, few that still win. Elsewhere: many routes, few dead ends.
  if (o.expert) { v += Math.min(d.choice, 7) * .8 - Math.max(0, d.grip - .3) * 30 + Math.min(d.only, 5) * 2 - Math.max(0, Math.log2(d.ways) - 3); must(d.grip <= (theme === 'pawn' ? .7 : .5) && (d.only >= 2 || d.grip <= .35)); if (!o.len) v -= Math.max(0, 6 - len) * 3 + Math.max(0, len - 13); }
  else v += Math.min(Math.log2(d.ways), 8) * .6 + Math.min(d.choice, 7) * .8 - Math.max(0, .92 - d.open) * (soft ? 25 : 40);
  if (!o.expert && !o.promo && !o.carve && !soft) { const n = G.nexts(L, s), ok = n.filter(x => sol2(L, x[1])).length; must(ok >= 2 && ok / n.length >= .5); } // a real choice from the first move
  const walls = L.map.join('').split('#').length - 1; if (!o.carve) v -= Math.max(0, walls / (h * w) - (o.lamps ? .46 : .36)) * 40;
  if (!o.goal) v += Math.min(4, Math.hypot(L.exit[0] - s.at[0], L.exit[1] - s.at[1])) * .5;
  // Every friend, lantern, statue and cage has to do its job: without it the level can't be won, or takes at least two moves more.
  for (const x of jobs(L, CAP) || []) { must(x.extra >= 2); v += Math.min(x.extra, 5) * .8; }
  // Red's answers are never a guess: after a check on the way there is one legal reply, and no two equal pieces want the same bait.
  let k = s; for (const m of r.path) { const x = !m.form && G.moves(L, k).find(y => y.who === m.who && y.to + '' === m.to + ''); if (x) { const n = G.apply(L, k, x); if (!n.won && G.checked(L, n)) { const c = G.replies(L, n).length; if (c > 1) must(false); }
    if (x.bait) { const c = G.attackers(L, n, x.bait.at); if (c.some(a => c.some(b => a !== b && a.t === b.t))) must(false); } } k = x ? G.play(L, k, x) : G.transform(k, m.form); }
  if (theme === 'king') must(!!G.solve(L, s, undefined, n => n.won && n.moves > len, { extra: n => '|' + Math.min(n.moves, len + 1), cap: CAP })); // he can be caught at more than one moment
  if (o.promo) { must(!sol(L, (m, n) => !n.pick)); if (!o.cage) must(!sol(L, (m, n, p) => !p.pick || m.form !== (o.win || 'Q'))); const t = r.path.findIndex(m => m.form && m.form !== 'P'), eaten = r.path.slice(0, t).filter(m => m.kind === 'capture').length; v += Math.min(eaten, 3) * 5; must(eaten >= Math.min(+sec + (no > 1), o.expert || o.cage ? 2 : 3)); }
  if (o.expert || theme === 'hunt' || theme === 'maze' || theme === 'stars') { let idle = 0; for (const e of L.enemies) { if (e.t === 'K' && o.goal) continue; const q = sol({ ...L, enemies: L.enemies.filter(x => x !== e) }); const f = !q || q.path.length < len; v += f ? 3 : -3; idle += !f; if (!f && e.hunt) must(false); } bad += Math.max(0, idle - (o.expert ? 1 : 0)); }
  if (theme === 'maze') { const q = G.solve({ ...L, locked: true }, s, undefined, undefined, { cap: CAP }); must(q && q.path.length > len && q.path.length <= len + 6); }
  return [v, L, d, bad];
}
let best = [-1e9, , , 99], g0, cur, cv = -1e9, stuck = 0; const end = Date.now() + secs * 1000;
while (Date.now() < end) {
  if (o.lamps && (!cur || stuck >= 150)) { // start from a garden where the lantern already matters
    for (let ok = false; !ok && Date.now() < end;) { const c = fresh(), L = level(c); if (!L) continue; const s = G.newGame(L);
      if (G.attackers(L, s, s.at).length || G.settle(L, { ...s }).enemies.length < s.enemies.length) continue;
      const a = sol(L); if (!a || a.path.length < 3) continue; const d = sol({ ...L, lamps: [], statues: [...L.statues, ...L.lamps] });
      if (!d || d.path.length >= a.path.length + 3) { ok = true; cur = c; cv = -1e9; stuck = 0; } }
    if (!cur) break;
  }
  const g = cur && stuck < (o.lamps ? 150 : 500) ? change(cur) : (cv = -1e9, stuck = 0, fresh()), r = value(g);
  if (r[0] >= cv) { stuck = r[0] > cv ? 0 : stuck + 1; cv = r[0]; cur = g; } else stuck++;
  if (r[2] && (r[3] < best[3] || (r[3] === best[3] && r[0] > best[0])) || !best[2] && r[0] > best[0]) best = r;
}
const [v, L, d, bad] = best;
if (d) { fs.writeFileSync(`${__dirname}/../gen-${name}-${sd}.json`, JSON.stringify(L)); console.log(name, sd, 'v', v.toFixed(1), 'bad', bad, 'score', d.score.toFixed(0), 'aim', aim, 'steps', d.steps, 'open', d.open.toFixed(2), 'choice', d.choice.toFixed(1), 'ways', d.ways, 'grip', d.grip.toFixed(2), 'only', d.only); } else console.log(name, sd, 'nothing');
