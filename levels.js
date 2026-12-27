// Level data only. # hedge, . floor. Positions are [row, column], row 0 at the top.
// goal 'king': capture the enemy that has a route before he reaches its last tile.
// An enemy with a patrol walks there and back. transform.rule: free | tiles | limited. captured: statue | remove.
// tips: the first one whose conditions all hold is shown. clue: shown after repeated failures.
const WORLD = { name: 'The Hedge Garden', levels: [
{
  id: "guarded-passage",
  name: "The Guarded Passage",
  map: [
    "#######.",
    "#######.",
    "........",
    ".#.#.###",
    ".#.#....",
    ".#......",
    ".....#..",
    "....#..."],
  start: {"type":"R","at":[7,7]},
  available: ["R"],
  cages: [{"t":"P","at":[6,1]}],
  enemies: [
    {"t":"Q","at":[2,0]},
    {"t":"R","at":[4,4]}],
  exit: [0,7],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  promotion: false,
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"push","text":"Push the statue 4 times or fewer","maxPushes":4},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "A pawn can stand diagonally from the red rook without being seen. Once the rook is stone, push it into the queen’s row.",
  tips: [
    {"when":{"moves":0},"text":"You are the rook. You slide in straight lines until something is in the way. Tap a blue tile."},
    {"when":{"lacks":"P"},"text":"Red pieces watch the striped tiles. You can slide across them, but if you stop there you get captured. Find a way to the caged pawn."},
    {"when":{"maxCaptures":0,"form":"R"},"text":"The pawn is free and you can now become it. The red rook sees along straight lines, but not diagonally. A pawn attacks diagonally."},
    {"when":{"maxCaptures":0},"text":"The pawn steps up one tile, or two on its first move. It captures only diagonally upwards. Become the rook again to travel."},
    {"when":{"unwatched":[2,4]},"text":"The queen can’t see past the statue. The passage is safe, so head for the gate."},
    {"when":{"form":"P"},"text":"The red rook turned to stone where you attacked from. Pawns can’t push stone. Rooks can."},
    {"when":{},"text":"Slide into the statue to push it one tile. Put it where it blocks the queen’s view of the passage."}]
},
{
  id: "over-the-hedge",
  name: "Over the Hedge",
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  promotion: false,
  map: [
    "#......",
    ".#.....",
    "##.....",
    ".##..#.",
    "#.#.##.",
    ".#...##",
    "..#...#"],
  start: {"type":"R","at":[5,4]},
  available: ["R"],
  cages: [{"t":"N","at":[5,2]}],
  enemies: [
    {"t":"R","at":[0,3]},
    {"t":"B","at":[3,6]}],
  exit: [0,5],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"cap","text":"Capture only one piece","maxCaptures":1},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "The knight ignores hedges. Look for the tiles it can land on, not the way in between.",
  tips: [
    {"when":{"lacks":"N"},"text":"The hedges cut the garden into pieces. Someone in a cage knows how to get over them."},
    {"when":{},"text":"The knight jumps two tiles and one to the side, over anything in between. Change between knight and rook as often as you like."}]
},
{
  id: "two-colours",
  name: "Two Colours",
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  promotion: false,
  map: [
    "..#....",
    "##..#..",
    "#...#.#",
    "#...#..",
    "..####.",
    ".####.#",
    "....##."],
  start: {"type":"B","at":[6,6]},
  available: ["B"],
  cages: [{"t":"N","at":[4,6]}],
  enemies: [
    {"t":"R","at":[2,2]},
    {"t":"P","at":[1,2]},
    {"t":"N","at":[2,1]}],
  exit: [0,0],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"swap","text":"Transform 3 times or fewer","maxSwaps":3},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Every knight jump lands on the other colour. Jump once and the bishop can use tiles it could never reach before.",
  tips: [
    {"when":{"lacks":"N"},"text":"The bishop moves diagonally, so it never leaves its own tile colour. Only half the garden is open to it."},
    {"when":{},"text":"Each knight jump switches you to the other colour. Pick the right moment to become the bishop again."}]
},
{
  id: "night-watch",
  name: "The Night Watch",
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  promotion: false,
  map: [
    ".......",
    ".#.####",
    "#.##.#.",
    ".....##",
    ".###...",
    ".#....#",
    "#.###.."],
  start: {"type":"R","at":[5,3]},
  available: ["R"],
  cages: [{"t":"B","at":[6,6]}],
  enemies: [
    {"t":"R","at":[3,1],"patrol":[[3,1],[3,2],[3,3],[3,4]]},
    {"t":"N","at":[4,4]}],
  exit: [0,3],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"rook","text":"Walk through the gate as the rook","finishAs":"R"},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "The patrol takes one step for every move you make. If the timing is wrong, spend a move somewhere safe.",
  tips: [
    {"when":{"moves":0},"text":"This red rook patrols the dotted line, one tile each time you move. What it watches changes with it."},
    {"when":{"lacks":"B"},"text":"Only what it sees when you land counts. After that it takes its step and you move again. Transforming costs no time."},
    {"when":{},"text":"You have the bishop now. Rook and bishop together reach every tile, so watch the patrol and pick your moment."}]
},
{
  id: "long-walk",
  name: "The Long Walk",
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  promotion: true,
  map: [
    "##.....",
    "###..##",
    ".##...#",
    "#.##..#",
    ".##..##",
    "#...#..",
    "##.#...",
    ".#....."],
  start: {"type":"N","at":[6,2]},
  available: ["N"],
  cages: [{"t":"P","at":[7,4]}],
  enemies: [
    {"t":"R","at":[2,3]},
    {"t":"B","at":[2,4]},
    {"t":"N","at":[2,5]}],
  exit: [2,0],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"swap","text":"Transform 3 times or fewer","maxSwaps":3},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "You need a queen. Bring the pawn to the top row and it becomes one. The knight can do most of the travelling.",
  tips: [
    {"when":{"lacks":"P","not":"Q"},"text":"The gate on the left needs someone stronger than a knight. Start with the smallest piece in the garden."},
    {"when":{"lacks":"Q"},"text":"A pawn that reaches the top row becomes a queen. Let the knight carry you to a column with a clear way up."},
    {"when":{},"text":"You are a queen now. She moves like a rook and a bishop together."}]
},
{
  id: "close-protection",
  name: "Close Protection",
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  promotion: false,
  map: [
    ".##.#..",
    "#....#.",
    "..###..",
    "#....#.",
    "#...#..",
    "#.#..##",
    ".#..#.."],
  start: {"type":"K","at":[6,0]},
  available: ["K"],
  cages: [{"t":"B","at":[3,1]}],
  enemies: [
    {"t":"P","at":[3,4]},
    {"t":"B","at":[3,6]},
    {"t":"R","at":[4,5]},
    {"t":"N","at":[5,4]}],
  exit: [0,3],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"all","text":"Capture all four enemies","minCaptures":4},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "If a red piece stands on a striped tile, another one protects it. Take the protector first.",
  tips: [
    {"when":{"lacks":"B"},"text":"The king steps one tile in any direction. He may capture, but if another red piece protects that tile, he is captured right back."},
    {"when":{},"text":"Take the pieces nobody protects first. Every capture leaves another one alone."}]
},
{
  id: "the-court",
  name: "The Court",
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  promotion: true,
  map: [
    ".#....##",
    "##.#.###",
    "###.....",
    ".#......",
    "#...##..",
    ".##....#",
    ".#.....#",
    "..#..#.#"],
  start: {"type":"R","at":[6,5]},
  available: ["R"],
  cages: [{"t":"N","at":[2,5]},{"t":"P","at":[0,2]}],
  enemies: [
    {"t":"Q","at":[4,6]},
    {"t":"R","at":[3,0]},
    {"t":"B","at":[7,3]}],
  exit: [3,7],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"all","text":"Capture all three enemies","minCaptures":3},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "You need everything here: jump with the knight, promote the pawn, and push a statue into a red piece’s line of sight.",
  tips: [
    {"when":{"lacks":"N"},"text":"Everything you learned, in one garden. Start with the knight’s cage."},
    {"when":{"lacks":"P","not":"Q"},"text":"The knight is with you. There is a second cage in the top left."},
    {"when":{"lacks":"Q"},"text":"Rooks and queens can push statues. The top row turns a pawn into a queen."},
    {"when":{},"text":"A statue in the right place shuts off a whole line. Then the gate is close."}]
},
{
  id: "kings-run",
  name: "The King’s Run",
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  promotion: false,
  map: [
    "........",
    "..#####.",
    ".##.#..#",
    ".#......",
    ".###.###",
    "#..#..#.",
    ".#.#...."],
  start: {"type":"R","at":[6,5]},
  available: ["R"],
  cages: [{"t":"N","at":[6,6]}],
  enemies: [
    {"t":"K","at":[4,0],"route":[[4,0],[3,0],[2,0],[1,0],[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[1,7]]},
    {"t":"R","at":[2,6]},
    {"t":"B","at":[4,4]}],
  exit: [-9,-9],
  goal: "king",
  stars: [
    {"id":"exit","text":"Capture the king"},
    {"id":"fast","text":"Catch the king within 10 moves","maxMoves":10},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "You can’t chase him down a line, he moves on. Work out where he will be and have the knight waiting.",
  tips: [
    {"when":{"moves":0},"text":"The red king runs for the tower, one tile each time you move. Capture him before he gets there. Transforming costs no time."},
    {"when":{"lacks":"N"},"text":"He sees every tile around him, so don’t stop next to him. Get the knight first."},
    {"when":{},"text":"Follow the dotted line and plan ahead. Strike where he will be, not where he was."}]
}]};
if (typeof module !== 'undefined') module.exports = WORLD;
