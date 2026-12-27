// Level data only. # hedge, . floor. Positions are [row, column], row 0 at the top.
// goal: none (reach the exit), 'king' (stop the enemy with a route), 'hunt' (capture one shy piece), 'mate' (checkmate).
// pals: k green (bait), purple (blocks, 'left' moves) or blue (second hero). lamps: lanterns, by chess piece.
// enemies: patrol walks there and back, shy runs when attacked. pins: red may not leave its own king attacked.
// transform.rule: free | tiles | limited. captured: statue | remove. tips: the first whose conditions hold is shown.
const WORLDS = [
{ name: "The Hedge Garden", levels: [
{
  id: "guarded-passage",
  name: "The Guarded Passage",
  idea: "Block a line",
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
  idea: "The knight’s jump",
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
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
  idea: "Bishops and colour",
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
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
  idea: "A moving guard",
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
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
  idea: "Pawn promotion",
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
  idea: "Protected pieces",
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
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
  idea: "Everything together",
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
  idea: "Finale: catch the king",
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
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
}]},
{ name: "The Lantern Forest", levels: [
{
  id: "the-bait",
  name: "The Bait",
  idea: "Green pieces are bait",
  map: [
    "......",
    "##.#..",
    "......",
    ".##..#",
    "##..##",
    "#....#"],
  start: {"type":"R","at":[5,1]},
  available: ["R"],
  pals: [
    {"k":"green","t":"N","at":[1,5]}],
  enemies: [
    {"t":"R","at":[2,1]}],
  exit: [3,0],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 6 moves or fewer","maxMoves":6},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Lure the rook to a tile where you can capture it.",
  tips: [
    {"when":{"moves":0},"text":"Meet the green knight. Tap it, then tap a tile. Red can’t resist a green piece: if one can be captured, red takes it and leaves its post."},
    {"when":{},"text":"Tap the green piece or yourself to choose who moves. One move each turn, for the whole team."}]
},
{
  id: "two-decoys",
  name: "Two Decoys",
  idea: "Bait in the right order",
  map: [
    "#.#.#..",
    ".#.#.#.",
    "..#.##.",
    "##.#...",
    ".#.....",
    ".#.#..#",
    ".#..#.#"],
  start: {"type":"B","at":[3,4]},
  available: ["B"],
  pals: [
    {"k":"green","t":"N","at":[4,3]},
    {"k":"green","t":"R","at":[3,6]}],
  enemies: [
    {"t":"Q","at":[0,5]},
    {"t":"R","at":[6,5]},
    {"t":"N","at":[5,4]}],
  exit: [1,6],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 10 moves or fewer","maxMoves":10},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Use the knight first. The green rook is for the piece that comes next.",
  tips: [
    {"when":{},"text":"Two green friends, three red guards. If several red pieces can take the bait, the least valuable one does."}]
},
{
  id: "purple-shade",
  name: "Purple Shade",
  idea: "Purple pieces block lines",
  map: [
    ".#.#.#",
    "#.#...",
    "..##..",
    "#...#.",
    "..#.#.",
    ".#...."],
  start: {"type":"N","at":[5,5]},
  available: ["N"],
  pals: [
    {"k":"purple","t":"R","at":[4,1],"left":1}],
  enemies: [
    {"t":"Q","at":[2,0]}],
  exit: [0,2],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 6 moves or fewer","maxMoves":6},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "The queen sees the gate along a diagonal. Put purple in between.",
  tips: [
    {"when":{"moves":0},"text":"The purple rook can’t capture and can’t be captured, but nobody sees past it. The number shows how many moves it has left: just one."},
    {"when":{},"text":"Think before you move purple. When its number is zero, it stays where it is."}]
},
{
  id: "moving-walls",
  name: "Moving Walls",
  idea: "Limited moves",
  map: [
    ".#.#.##",
    "#.#...#",
    "#...#.#",
    "......#",
    "...#.##",
    ".#....#",
    "......."],
  start: {"type":"R","at":[1,3]},
  available: ["R"],
  pals: [
    {"k":"purple","t":"B","at":[0,4],"left":2},
    {"k":"purple","t":"N","at":[2,5],"left":1}],
  enemies: [
    {"t":"Q","at":[1,1]},
    {"t":"R","at":[6,6]},
    {"t":"B","at":[5,0]}],
  exit: [6,1],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 10 moves or fewer","maxMoves":10},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "The purple bishop has to travel in two steps. Move yourself out of its way first.",
  tips: [
    {"when":{},"text":"The bishop has two moves and the knight has one. That is just enough."}]
},
{
  id: "first-light",
  name: "First Light",
  idea: "Wake a lantern",
  map: [
    "....#.",
    ".#...#",
    "##.#.#",
    "###...",
    "...#..",
    ".##..#"],
  start: {"type":"R","at":[2,2]},
  available: ["R"],
  lamps: [{"t":"R","at":[3,3]}],
  statues: [{"t":"N","at":[3,4]}],
  enemies: [
    {"t":"B","at":[3,5]}],
  exit: [1,3],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 6 moves or fewer","maxMoves":6},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Get above the statue and push it down.",
  tips: [
    {"when":{"moves":0},"text":"The golden lantern sees like a rook. Every red piece in its light disappears. The statue is in the way, so push it aside."},
    {"when":{},"text":"You block the light too. After pushing the statue away, step aside so the lantern can shine."}]
},
{
  id: "long-beam",
  name: "Long Beam",
  idea: "A lantern in the distance",
  map: [
    ".......",
    "...##..",
    "#..#...",
    "#...#..",
    "#.#...#",
    "#.....#",
    "#####.."],
  start: {"type":"R","at":[5,2]},
  available: ["R"],
  lamps: [{"t":"B","at":[1,1]}],
  statues: [{"t":"P","at":[1,0]},{"t":"N","at":[2,2]}],
  enemies: [
    {"t":"Q","at":[3,6]},
    {"t":"R","at":[3,3]}],
  exit: [4,4],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 10 moves or fewer","maxMoves":10},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Go up and around. Push the statue next to the lantern’s diagonal from above.",
  tips: [
    {"when":{},"text":"This lantern sees like a bishop, along the diagonals. Which statue is blocking it?"}]
},
{
  id: "lure-and-block",
  name: "Lure and Block",
  idea: "Green and purple",
  map: [
    "#....#",
    "...#..",
    "......",
    "..#..#",
    ".#.##.",
    "......",
    "#...#."],
  start: {"type":"N","at":[5,1]},
  available: ["N"],
  pals: [
    {"k":"green","t":"B","at":[0,4]},
    {"k":"purple","t":"R","at":[1,5],"left":1}],
  enemies: [
    {"t":"R","at":[1,0]},
    {"t":"B","at":[4,5]}],
  exit: [0,3],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"cap","text":"Capture nothing yourself","maxCaptures":0},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Use purple’s only move first. Then the bait can walk all the way to the red rook.",
  tips: [
    {"when":{},"text":"Green pulls a guard away, purple covers a line. You have one purple move, so choose well."}]
},
{
  id: "crowded-hall",
  name: "The Crowded Hall",
  idea: "Green and purple",
  map: [
    "#......",
    ".#.#...",
    "#.##.#.",
    "#####..",
    "......#",
    "#....##",
    ".#....#"],
  start: {"type":"R","at":[6,2]},
  available: ["R"],
  pals: [
    {"k":"green","t":"N","at":[4,0]},
    {"k":"purple","t":"B","at":[4,4],"left":2}],
  enemies: [
    {"t":"Q","at":[1,0]},
    {"t":"R","at":[1,6]},
    {"t":"B","at":[6,0]}],
  exit: [0,6],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 11 moves or fewer","maxMoves":11},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "The green knight needs several jumps. Its last jump is into the red rook’s sight.",
  tips: [
    {"when":{},"text":"A queen, a rook and a bishop, and only small steps for your friends. Look at who sees what."}]
},
{
  id: "into-the-glow",
  name: "Into the Glow",
  idea: "Green and lantern",
  map: [
    "..##..",
    "...##.",
    "..##.#",
    ".....#",
    "##.#..",
    "###...",
    ".#..#."],
  start: {"type":"N","at":[6,3]},
  available: ["N"],
  pals: [
    {"k":"green","t":"R","at":[3,1]}],
  lamps: [{"t":"B","at":[2,0]}],
  enemies: [
    {"t":"Q","at":[5,5]},
    {"t":"N","at":[3,4]}],
  exit: [3,3],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 8 moves or fewer","maxMoves":8},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Bring the green rook to a glowing tile that the red knight can jump to.",
  tips: [
    {"when":{},"text":"A red piece that takes bait on a glowing tile walks straight into the light."}]
},
{
  id: "lamp-lighter",
  name: "The Lamp Lighter",
  idea: "Green, lantern and a statue",
  map: [
    ".##....",
    "##...##",
    "...#..#",
    "..#....",
    "#......",
    "#..#.#.",
    "..#...."],
  start: {"type":"R","at":[2,1]},
  available: ["R"],
  pals: [
    {"k":"green","t":"N","at":[2,5]}],
  lamps: [{"t":"R","at":[0,4]}],
  statues: [{"t":"P","at":[5,4]}],
  enemies: [
    {"t":"Q","at":[4,2]},
    {"t":"B","at":[6,0]},
    {"t":"R","at":[1,2]}],
  exit: [2,4],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 12 moves or fewer","maxMoves":12},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Use the bait first. Then push the statue twice, go around, and push it once more.",
  tips: [
    {"when":{},"text":"The lantern’s light is cut off. Statues can block for you as well, so watch where you leave this one."}]
},
{
  id: "open-shutter",
  name: "The Open Shutter",
  idea: "Purple and lantern",
  map: [
    "....#.",
    "#..#..",
    "#.....",
    ".#....",
    ".#..#.",
    "...##.",
    "#...#."],
  start: {"type":"B","at":[0,5]},
  available: ["B"],
  pals: [
    {"k":"purple","t":"R","at":[3,2],"left":2}],
  lamps: [{"t":"R","at":[4,2]}],
  enemies: [
    {"t":"R","at":[2,4]},
    {"t":"N","at":[2,2]}],
  exit: [0,1],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 7 moves or fewer","maxMoves":7},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Purple’s first move lets the light through. Its second one covers you.",
  tips: [
    {"when":{},"text":"Purple is standing in the light. Move it, and the lantern sees again."}]
},
{
  id: "shadow-play",
  name: "Shadow Play",
  idea: "Purple, lantern and a statue",
  map: [
    ".....##",
    "......#",
    ".#....#",
    ".......",
    "...#..#",
    ".###...",
    "##...##"],
  start: {"type":"R","at":[0,2]},
  available: ["R"],
  pals: [
    {"k":"purple","t":"N","at":[3,2],"left":2}],
  lamps: [{"t":"B","at":[5,0]}],
  statues: [{"t":"R","at":[1,0]}],
  enemies: [
    {"t":"Q","at":[3,1]},
    {"t":"R","at":[2,3]},
    {"t":"N","at":[4,4]}],
  exit: [1,3],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"push","text":"Push only 2 times","maxPushes":2},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Capture the knight. The statue that leaves behind is the one to push.",
  tips: [
    {"when":{},"text":"Purple blocks the light and a red line at the same time. Moving it changes both."}]
},
{
  id: "three-friends",
  name: "Three Friends",
  idea: "Green, purple and lantern",
  map: [
    ".......",
    ".#...##",
    "...#..#",
    "....##.",
    ".#...##",
    ".#.###.",
    ".###..."],
  start: {"type":"R","at":[0,0]},
  available: ["R"],
  pals: [
    {"k":"green","t":"N","at":[4,3]},
    {"k":"purple","t":"B","at":[0,3],"left":1}],
  lamps: [{"t":"R","at":[0,2]}],
  enemies: [
    {"t":"Q","at":[0,4]},
    {"t":"R","at":[1,4]}],
  exit: [2,5],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 10 moves or fewer","maxMoves":10},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Purple only has one move. Use it early to open the lantern’s light.",
  tips: [
    {"when":{},"text":"Bait, a blocker and a lantern. Everybody is needed."}]
},
{
  id: "night-festival",
  name: "Night Festival",
  idea: "Everything together",
  map: [
    "#.##...",
    "..#.##.",
    ".##.#..",
    ".......",
    "....#.#",
    ".#..#.#",
    "..#...."],
  start: {"type":"R","at":[1,3]},
  available: ["R"],
  pals: [
    {"k":"green","t":"B","at":[6,1]},
    {"k":"purple","t":"N","at":[4,3],"left":2}],
  lamps: [{"t":"B","at":[4,1]}],
  statues: [{"t":"P","at":[6,5]}],
  enemies: [
    {"t":"Q","at":[4,2]},
    {"t":"R","at":[2,0]},
    {"t":"N","at":[4,5]}],
  exit: [0,1],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 12 moves or fewer","maxMoves":12},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Start with the bait. The statue you push is there for the light, the one you make is for you.",
  tips: [
    {"when":{},"text":"The last night in the forest. Bait, purple, a lantern and a statue."}]
}]},
{ name: "The Red Palace", levels: [
{
  id: "two-together",
  name: "Two Together",
  idea: "A second hero",
  map: [
    "...###.",
    "...#.#.",
    "##.#...",
    ".......",
    "##.#...",
    ".##..#.",
    "##.#..#"],
  start: {"type":"R","at":[4,4]},
  available: ["R"],
  pals: [
    {"k":"blue","t":"N","at":[0,2]}],
  enemies: [
    {"t":"R","at":[1,0]},
    {"t":"B","at":[0,1]},
    {"t":"N","at":[3,5]}],
  exit: [0,0],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 10 moves or fewer","maxMoves":10},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Your knight can take care of the corner while you deal with the middle.",
  tips: [
    {"when":{"moves":0},"text":"You have a partner. The blue knight captures too, but it has to survive: if red takes either of you, it’s over."},
    {"when":{},"text":"What happens on one side of the wall decides what is possible on the other."}]
},
{
  id: "nervous-bishop",
  name: "The Nervous Bishop",
  idea: "Red reacts to danger",
  map: [
    "..#.##",
    "..##..",
    "#.....",
    "....##",
    "..#.#.",
    "..#..#",
    "..##.#"],
  start: {"type":"R","at":[1,4]},
  available: ["R"],
  enemies: [
    {"t":"B","at":[5,4],"shy":true},
    {"t":"N","at":[2,5]}],
  exit: [3,2],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"push","text":"Push only once","maxPushes":1},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "You need the bishop to move, not to catch it. Scare it from the right side.",
  tips: [
    {"when":{"moves":0},"text":"The red bishop with the sweat drop is nervous. Attack it and it runs to the safest tile it can find."},
    {"when":{},"text":"Runaways go as far away from you as they can. You decide when they run."}]
},
{
  id: "the-fork",
  name: "The Fork",
  idea: "Attack two at once",
  map: [
    "#.###.",
    ".....#",
    ".#..#.",
    "..#...",
    "..##..",
    "..####"],
  start: {"type":"N","at":[4,4]},
  available: ["N"],
  enemies: [
    {"t":"R","at":[1,3],"shy":true},
    {"t":"B","at":[1,0],"shy":true},
    {"t":"P","at":[1,1]}],
  exit: [-9,-9],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  goal: "hunt",
  stars: [
    {"id":"exit","text":"Capture one of the runaways"},
    {"id":"fast","text":"Finish in 8 moves or fewer","maxMoves":8},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Find a tile from which your knight attacks both of them.",
  tips: [
    {"when":{"moves":0},"text":"Two nervous pieces, and only one can run each turn. Catch either of them."},
    {"when":{},"text":"Attacking two pieces with one move is called a fork. Knights are the best at it."}]
},
{
  id: "the-pin",
  name: "The Pin",
  idea: "Pieces that must stay",
  map: [
    "....#.#",
    "...##..",
    "......#",
    "#.....#",
    "##....#",
    "....#.#",
    ".....#."],
  start: {"type":"N","at":[0,3]},
  available: ["N"],
  pals: [
    {"k":"blue","t":"R","at":[1,1]}],
  enemies: [
    {"t":"K","at":[5,5]},
    {"t":"B","at":[3,5]},
    {"t":"R","at":[5,3]}],
  exit: [6,3],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  pins: true,
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 8 moves or fewer","maxMoves":8},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Give check first. The king may step right behind his own bishop, and then the bishop is stuck.",
  tips: [
    {"when":{"moves":0},"text":"A red piece may never leave its own king open to attack. If your rook looks at the king through a red piece, that piece can’t capture you."},
    {"when":{},"text":"This is called a pin. A pinned piece still blocks, but it is no longer dangerous."}]
},
{
  id: "the-ladder",
  name: "The Ladder",
  idea: "Checkmate with two rooks",
  map: [
    "...#.#",
    ".....#",
    "......",
    "#..##.",
    "...##.",
    "......"],
  start: {"type":"R","at":[2,1]},
  available: ["R"],
  pals: [
    {"k":"blue","t":"R","at":[2,4]}],
  enemies: [
    {"t":"K","at":[1,3]},
    {"t":"N","at":[4,1]},
    {"t":"P","at":[2,5]}],
  exit: [-9,-9],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  goal: "mate",
  stars: [
    {"id":"exit","text":"Checkmate the red king"},
    {"id":"cap","text":"Capture nothing yourself","maxCaptures":0},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "One rook takes away a whole row or column. The other one gives check.",
  tips: [
    {"when":{},"text":"The gate is gone. Checkmate the red king: attack him so that he can’t escape, block or capture. When he is attacked he must react."}]
},
{
  id: "smothered",
  name: "Smothered",
  idea: "A famous old trick",
  map: [
    "....##",
    "#.....",
    ".#...#",
    "..##..",
    "..##.#",
    "...###"],
  start: {"type":"N","at":[4,4]},
  available: ["N"],
  pals: [
    {"k":"green","t":"Q","at":[1,2]}],
  enemies: [
    {"t":"K","at":[0,0]},
    {"t":"R","at":[0,1]},
    {"t":"P","at":[2,0]},
    {"t":"P","at":[0,2]}],
  exit: [-9,-9],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  goal: "mate",
  stars: [
    {"id":"exit","text":"Checkmate the red king"},
    {"id":"fast","text":"Finish in 7 moves or fewer","maxMoves":7},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "When his own pieces fill every tile around him, a knight’s check is mate.",
  tips: [
    {"when":{},"text":"The king hides behind his own pieces. Sacrifice your green queen next to him and see who takes her."}]
},
{
  id: "caught-in-the-light",
  name: "Caught in the Light",
  idea: "A king on the run",
  map: [
    "###....",
    ".##....",
    "....#.#",
    "...#.#.",
    "#...##.",
    ".##.#..",
    "##....."],
  start: {"type":"R","at":[2,1]},
  available: ["R"],
  lamps: [{"t":"B","at":[0,3]}],
  statues: [{"t":"N","at":[1,4]}],
  enemies: [
    {"t":"K","at":[4,3],"route":[[4,3],[5,3],[6,3],[6,4],[6,5],[6,6],[5,6],[4,6],[3,6]]},
    {"t":"R","at":[6,2]}],
  exit: [-9,-9],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  goal: "king",
  stars: [
    {"id":"exit","text":"Stop the king"},
    {"id":"push","text":"Push only once","maxPushes":1},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Push the statue off the lantern’s line, and then don’t stand in the light yourself.",
  tips: [
    {"when":{},"text":"The red king runs one tile each time you move, and his path crosses the lantern’s line. Open it in time."}]
},
{
  id: "the-last-check",
  name: "The Last Check",
  idea: "Grand finale: checkmate",
  map: [
    ".#..###",
    "#.....#",
    "##.....",
    "#.##.#.",
    "..#..#.",
    "###....",
    "#...#.."],
  start: {"type":"R","at":[6,1]},
  available: ["R"],
  pals: [
    {"k":"green","t":"Q","at":[5,6]},
    {"k":"purple","t":"B","at":[3,6],"left":1}],
  lamps: [{"t":"B","at":[2,3]}],
  enemies: [
    {"t":"K","at":[1,1]},
    {"t":"R","at":[0,0]},
    {"t":"N","at":[6,5]}],
  exit: [-9,-9],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  goal: "mate",
  stars: [
    {"id":"exit","text":"Checkmate the red king"},
    {"id":"fast","text":"Finish in 8 moves or fewer","maxMoves":8},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Lure a guard away with the queen, and save purple’s only move until you are close.",
  tips: [
    {"when":{},"text":"Green queen, purple bishop, lantern and you. The lantern can’t remove the king, but its light is check."}]
}]}
];
if (typeof module !== 'undefined') module.exports = WORLDS;
