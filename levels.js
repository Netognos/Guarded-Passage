// Level data only. # hedge, . floor. Positions are [row, column], row 0 at the top.
// goal: none (reach the exit), 'king' (stop the enemy with a route), 'hunt' (capture one shy piece), 'mate' (checkmate).
// pals: k green (bait), purple (blocks, 'left' moves) or blue (second hero). lamps: lanterns, by chess piece.
// enemies: patrol walks there and back, shy runs when attacked. pins: red may not leave its own king attacked.
// intro: the explanation played the first time. A step with a goal waits until it is reached.
// transform.rule: free | tiles | limited. captured: statue | remove. tips: the first whose conditions hold is shown.
const WORLDS = [
{ name: "The Little Garden", look: 0, levels: [
{
  id: "hello-rook",
  name: "Hello, Rook!",
  idea: "The rook",
  map: [
    "#####",
    "#...#",
    "#.###",
    "#.###",
    "#####"],
  start: {"type":"R","at":[3,1]},
  available: ["R"],
  enemies: [
],
  exit: [1,3],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 3 moves or fewer","maxMoves":3},
    {"id":"solo","text":"Win without undo or hints","solo":true}],
  clue: "Go all the way up, then all the way to the right.",
  tips: [
    {"when":{},"text":"Slide in straight lines to the golden gate."}],
  intro: [
    {"t":"This is you","x":"You are a rook. It looks like a little tower.","lit":["me"]},
    {"t":"Go to the gate","x":"You win when you reach the golden gate.","lit":["goal","me"]},
    {"t":"Slide","x":"A rook slides in a straight line: up, down, left or right. Tap the gold tile.","goal":{"next":1}},
    {"t":"Well done!","x":"The blue tiles show where you can go. Hedges stop you.","lit":["me","moves"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
},
{
  id: "hello-knight",
  name: "Hello, Knight!",
  idea: "The knight",
  map: [
    "##.##",
    "####.",
    ".#.##",
    "###.#",
    "#.###"],
  start: {"type":"N","at":[4,1]},
  available: ["N"],
  enemies: [
],
  exit: [0,2],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 4 moves or fewer","maxMoves":4},
    {"id":"solo","text":"Win without undo or hints","solo":true}],
  clue: "Jump from island to island. Every jump is two tiles and one to the side.",
  tips: [
    {"when":{},"text":"The knight jumps over hedges: two tiles and one to the side."}],
  intro: [
    {"t":"You are a knight","x":"A knight looks like a horse, and it can jump!","lit":["me"]},
    {"t":"A funny jump","x":"It jumps two tiles straight and then one to the side. Hedges can’t stop it.","lit":["me","moves"]},
    {"t":"Jump!","x":"Tap the gold tile.","goal":{"next":1}},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
},
{
  id: "hello-bishop",
  name: "Hello, Bishop!",
  idea: "The bishop",
  map: [
    ".....",
    "..#..",
    ".....",
    "#.#..",
    "....."],
  start: {"type":"B","at":[4,0]},
  available: ["B"],
  enemies: [
],
  exit: [0,2],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 3 moves or fewer","maxMoves":3},
    {"id":"solo","text":"Win without undo or hints","solo":true}],
  clue: "Slide up to the right first. Then one step up to the left.",
  tips: [
    {"when":{},"text":"The bishop slides diagonally, from corner to corner."}],
  intro: [
    {"t":"You are a bishop","x":"A bishop slides diagonally, from corner to corner. Never straight.","lit":["me","moves"]},
    {"t":"Try it","x":"Tap the gold tile.","goal":{"next":1}},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
},
{
  id: "watch-out",
  name: "Watch Out!",
  idea: "Watched tiles",
  map: [
    "##.##",
    "##.##",
    ".....",
    ".#.#.",
    ".#.#."],
  start: {"type":"R","at":[4,0]},
  available: ["R"],
  enemies: [
    {"t":"R","at":[0,2]}],
  exit: [4,4],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 4 moves or fewer","maxMoves":4},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Don’t stop in the middle column. Slide all the way to the other side.",
  tips: [
    {"when":{},"text":"Slide past the striped tiles, but never stop on them."}],
  intro: [
    {"t":"A red piece","x":"Red pieces want to capture you. This red rook looks down the middle.","lit":["foes"]},
    {"t":"Striped tiles","x":"If you stop on a striped tile, it captures you. Sliding past is fine!","lit":["foes","watched"]},
    {"t":"Go up","x":"Tap the gold tile.","goal":{"next":1}},
    {"t":"Slide past","x":"Now slide all the way to the other side in one go.","goal":{"next":1}},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
},
{
  id: "a-new-friend",
  name: "A New Friend",
  idea: "Changing piece",
  map: [
    "###.#",
    "#####",
    "...##",
    ".####",
    "....#"],
  start: {"type":"R","at":[4,0]},
  available: ["R"],
  enemies: [
],
  exit: [0,3],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  cages: [{"t":"N","at":[4,3]}],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"swap","text":"Transform only once","maxSwaps":1},
    {"id":"solo","text":"Win without undo or hints","solo":true}],
  clue: "Free the knight, become the knight and jump twice.",
  tips: [
    {"when":{},"text":"Free the knight. Then press its button to become it."}],
  intro: [
    {"t":"A friend in a cage","x":"There are hedges all around the gate. This knight can jump over them.","lit":["cage","goal"]},
    {"t":"Free the knight","x":"Slide onto the cage.","goal":{"has":"N"}},
    {"t":"Become the knight","x":"Press the Knight button. Now you are a knight!","goal":{"form":"N"}},
    {"t":"You can change back","x":"You can change between your pieces whenever you like.","lit":["me"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
},
{
  id: "got-you",
  name: "Got You!",
  idea: "Capturing",
  map: [
    "##..#",
    "##.##",
    ".#.#.",
    ".....",
    "....."],
  start: {"type":"R","at":[4,0]},
  available: ["R"],
  enemies: [
    {"t":"B","at":[1,2]}],
  exit: [0,3],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 5 moves or fewer","maxMoves":5},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Stand below the red bishop and slide up.",
  tips: [
    {"when":{},"text":"Move onto a red piece to capture it."}],
  intro: [
    {"t":"It is in the way","x":"This red bishop stands in front of the gate. You can capture it too!","lit":["foes","goal"]},
    {"t":"Get in line","x":"Go to the tile below the red bishop.","goal":{"next":1}},
    {"t":"Capture it","x":"Move onto the red piece to capture it.","goal":{"captures":1}},
    {"t":"It turned to stone","x":"A captured piece turns to stone on the tile you came from. A rook can push it, one tile at a time.","lit":["statue","me"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
},
{
  id: "brave-pawn",
  name: "The Brave Pawn",
  idea: "The pawn becomes a queen",
  map: [
    "##...",
    ".#.#.",
    ".....",
    "#.###",
    "....."],
  start: {"type":"P","at":[4,1]},
  available: ["P"],
  enemies: [
    {"t":"N","at":[1,2]}],
  exit: [4,4],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  promotion: true,
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 7 moves or fewer","maxMoves":7},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Take two steps, capture the red knight and walk to the top row. Then slide the queen down to the gate.",
  tips: [
    {"when":{},"text":"The pawn walks up. At the top it becomes a queen."}],
  intro: [
    {"t":"You are a pawn","x":"A pawn is small. It walks up, one step at a time. Its first move may be two steps.","lit":["me","moves"]},
    {"t":"Two steps","x":"One step is not safe here. Take two.","goal":{"next":1}},
    {"t":"Capture sideways","x":"A pawn captures diagonally. Take the red knight.","goal":{"captures":1}},
    {"t":"To the top","x":"One more step and something special happens…","goal":{"form":"Q"}},
    {"t":"You are a queen!","x":"A pawn that reaches the top row becomes a queen. She slides straight and diagonally.","lit":["me","moves"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
},
{
  id: "catch-the-king",
  name: "Catch the King!",
  idea: "The red king runs",
  map: [
    "######",
    "......",
    "###.##",
    "......",
    "......"],
  start: {"type":"R","at":[4,1]},
  available: ["R"],
  enemies: [
    {"t":"K","at":[1,0],"route":[[1,0],[1,1],[1,2],[1,3],[1,4],[1,5]]}],
  exit: [-9,-9],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  goal: "king",
  stars: [
    {"id":"exit","text":"Stop the king"},
    {"id":"fast","text":"Finish in 4 moves or fewer","maxMoves":4},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Go to the column with the opening, then up. The king walks right up to you.",
  tips: [
    {"when":{},"text":"The red king runs to his tower. Capture him before he gets there."}],
  intro: [
    {"t":"The red king","x":"No gate this time! The red king runs to his tower, one step each time you move.","lit":["route"]},
    {"t":"Catch him","x":"Capture him before he gets there.","lit":["K","me"]},
    {"t":"Go to the opening","x":"Tap the gold tile.","goal":{"next":1}},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
}]},
{ name: "The Green Meadow", look: 1, levels: [
{
  id: "up-the-tower",
  name: "Up the Tower",
  idea: "Green pieces are bait",
  map: [
    "..#.#.",
    "#.....",
    ".#.#.#",
    ".##..#",
    "#.#..#",
    ".#...#"],
  start: {"type":"N","at":[5,2]},
  available: ["N"],
  pals: [
    {"k":"green","t":"R","at":[1,2]}],
  enemies: [
    {"t":"R","at":[3,4]}],
  exit: [3,0],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"cap","text":"Capture nothing yourself","maxCaptures":0},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Lure the rook up to a tile where it no longer guards your way.",
  tips: [
    {"when":{},"text":"Red can’t resist a green piece. Tap the green rook or yourself to choose who moves: one move each turn, for the whole team."}],
  intro: [
    {"t":"A green friend","x":"Green pieces are bait. They move like chess pieces, but they can’t capture.","lit":["green"]},
    {"t":"Use the bait","x":"Tap the green rook to choose it, then tap the gold tile. The red rook can see that tile.","goal":{"baits":1}},
    {"t":"It took the bait","x":"The red rook had to leave its post, and now it watches other tiles. Red always takes a green piece if it can.","lit":["foes","me"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
},
{
  id: "hungry-queen",
  name: "The Hungry Queen",
  idea: "Take away protection",
  map: [
    "..##..",
    "...#..",
    "..#...",
    "##....",
    "##.##.",
    "...#..",
    ".....#"],
  start: {"type":"B","at":[6,1]},
  available: ["B"],
  pals: [
    {"k":"green","t":"N","at":[6,0]}],
  enemies: [
    {"t":"Q","at":[2,3]},
    {"t":"R","at":[1,2]}],
  exit: [0,1],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 8 moves or fewer","maxMoves":8},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Lure the queen down one tile. Then the rook has lost its protection.",
  tips: [
    {"when":{},"text":"The queen protects the rook. Pull her away and the rook is alone."}]
},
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
  id: "clean-sweep",
  name: "Clean Sweep",
  idea: "Bait next to a guard",
  map: [
    ".....#",
    ".#..##",
    "..#...",
    "#.#.#.",
    "#####.",
    "......"],
  start: {"type":"R","at":[5,5]},
  available: ["R"],
  pals: [
    {"k":"green","t":"B","at":[2,1]}],
  enemies: [
    {"t":"B","at":[0,2]},
    {"t":"N","at":[2,4]}],
  exit: [0,0],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 7 moves or fewer","maxMoves":7},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Get the red knight to jump into the top row, next to the bishop. Then take them one after the other.",
  tips: [
    {"when":{},"text":"A bishop and a knight watch this corner. Which of them can reach the bait?"}]
},
{
  id: "rook-in-the-corner",
  name: "The Rook in the Corner",
  idea: "Bait and a cage",
  map: [
    "##...##",
    "##....#",
    ".......",
    "####.#.",
    "#...#.#",
    ".......",
    "#......"],
  start: {"type":"N","at":[0,2]},
  available: ["N"],
  cages: [{"t":"R","at":[6,4]}],
  pals: [
    {"k":"green","t":"B","at":[2,1]}],
  enemies: [
    {"t":"Q","at":[5,4]},
    {"t":"R","at":[5,6]}],
  exit: [5,3],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"cap","text":"Capture only 1","maxCaptures":1},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Lure the queen one tile up, where your knight can take her. The rook in the cage does the rest.",
  tips: [
    {"when":{},"text":"A friend is locked up behind the queen. You know what queens like."}]
},
{
  id: "changing-of-the-guard",
  name: "Changing of the Guard",
  idea: "Bait a patrol",
  map: [
    ".......",
    "...#.##",
    "####.#.",
    "###...#",
    "......#",
    "#.#.#..",
    "##.#..."],
  start: {"type":"R","at":[5,6]},
  available: ["R"],
  pals: [
    {"k":"green","t":"N","at":[2,6]}],
  enemies: [
    {"t":"R","at":[0,0],"patrol":[[0,0],[0,1],[0,2]]},
    {"t":"B","at":[4,2]}],
  exit: [0,4],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 9 moves or fewer","maxMoves":9},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Take the bishop first. Then use the knight to pull the patrol out of the top row.",
  tips: [
    {"when":{},"text":"This rook walks up and down. If it takes the bait, it leaves its patrol for good."}],
  intro: [
    {"t":"A guard who walks","x":"This red rook walks along the dotted line, one step for every move you make. What it watches changes with it.","lit":["patrol"]},
    {"t":"Good timing","x":"Only what it sees at the moment you land counts.","lit":["patrol","me"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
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
  id: "the-kings-picnic",
  name: "The King’s Picnic",
  idea: "Finale: stop the king",
  map: [
    "..#....",
    ".##..#.",
    "#.#....",
    ".##....",
    "#..##..",
    ".......",
    "..###.."],
  start: {"type":"R","at":[4,2]},
  available: ["R"],
  pals: [
    {"k":"green","t":"N","at":[5,3]}],
  enemies: [
    {"t":"K","at":[3,4],"route":[[3,4],[2,4],[2,3],[1,3],[0,3],[0,4],[0,5],[0,6],[1,6],[2,6]]},
    {"t":"R","at":[6,6]},
    {"t":"B","at":[3,0]}],
  exit: [-9,-9],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  goal: "king",
  stars: [
    {"id":"exit","text":"Stop the king"},
    {"id":"solo","text":"Win without undo or hints","solo":true},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Use the bait to clear your way out. Then get to the row where his path ends.",
  tips: [
    {"when":{},"text":"The red king runs for his tower. He never stops for bait, but his guards do."}]
}]},
{ name: "The Purple Market", look: 2, levels: [
{
  id: "purple-shade",
  name: "Purple Shade",
  idea: "Purple pieces block lines",
  map: [
    ".#.#.#",
    "#.#...",
    "..##..",
    "#...#.",
    "#.#.#.",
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
    {"when":{},"text":"Think before you move purple. When its number is zero, it stays where it is."}],
  intro: [
    {"t":"A purple friend","x":"Purple can’t capture and can’t be captured, but nobody sees past it. The number shows how many moves it has left.","lit":["purple"]},
    {"t":"Close the line","x":"Follow the arrows. When it points at purple, tap purple first and then the gold tile.","goal":{"slides":1}},
    {"t":"The queen is blind","x":"Purple stands in her line, so the gate is safe. It has no moves left and will stay there.","lit":["purple","K","foes","goal"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
},
{
  id: "in-the-way",
  name: "In the Way",
  idea: "Your own blocker",
  map: [
    ".....#",
    "....##",
    ".#..##",
    ".#...#",
    "...#..",
    "..##.#"],
  start: {"type":"R","at":[2,3]},
  available: ["R"],
  pals: [
    {"k":"purple","t":"N","at":[4,2],"left":1}],
  enemies: [
    {"t":"Q","at":[2,0]}],
  exit: [5,1],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 6 moves or fewer","maxMoves":6},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Purple is standing in your own way. Give it a place where it doesn’t.",
  tips: [
    {"when":{},"text":"Purple blocks everybody, and that includes you."}]
},
{
  id: "double-cover",
  name: "Double Cover",
  idea: "Two purple moves",
  map: [
    "#.#.#.",
    ".....#",
    "###...",
    ".....#",
    "..###.",
    "...#.#",
    ".#.#.."],
  start: {"type":"B","at":[3,4]},
  available: ["B"],
  pals: [
    {"k":"purple","t":"R","at":[2,3],"left":2}],
  enemies: [
    {"t":"R","at":[0,3]},
    {"t":"Q","at":[0,5]}],
  exit: [3,2],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 8 moves or fewer","maxMoves":8},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Take the rook, and then let purple cover you on the way back.",
  tips: [
    {"when":{},"text":"Two moves for purple, a rook and a queen in the top corner."}]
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
  id: "the-locked-bishop",
  name: "The Locked Bishop",
  idea: "Purple and a cage",
  map: [
    ".#.#.#.",
    "#.#....",
    "#..#.#.",
    "...#.#.",
    "..#..#.",
    ".#.#...",
    ".#...#."],
  start: {"type":"N","at":[0,2]},
  available: ["N"],
  cages: [{"t":"B","at":[2,1]}],
  pals: [
    {"k":"purple","t":"R","at":[3,0],"left":1}],
  enemies: [
    {"t":"Q","at":[4,3]},
    {"t":"R","at":[3,4]}],
  exit: [1,5],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 8 moves or fewer","maxMoves":8},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Purple moves first. Travel with the bishop and finish as the knight.",
  tips: [
    {"when":{},"text":"You can become the bishop here. Purple has just one move to help you."}]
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
  id: "the-kings-shortcut",
  name: "The King’s Shortcut",
  idea: "Finale: stop the king",
  map: [
    "....##.",
    ".......",
    "#.##...",
    "..#..#.",
    "#.#..#.",
    "..##.#.",
    "..#...."],
  start: {"type":"N","at":[3,0]},
  available: ["N"],
  pals: [
    {"k":"purple","t":"R","at":[2,5],"left":2},
    {"k":"green","t":"B","at":[4,1]}],
  enemies: [
    {"t":"K","at":[0,6],"route":[[0,6],[1,6],[2,6],[3,6],[4,6],[5,6],[6,6],[6,5],[6,4],[6,3]]},
    {"t":"Q","at":[1,0]},
    {"t":"R","at":[5,4]}],
  exit: [-9,-9],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  goal: "king",
  stars: [
    {"id":"exit","text":"Stop the king"},
    {"id":"fast","text":"Finish in 8 moves or fewer","maxMoves":8},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Lure the rook to the top with green, then close its column with purple. Meet the king at the bottom.",
  tips: [
    {"when":{},"text":"The king is on the run again. Green, purple and you, and no time to lose."}]
}]},
{ name: "The Lantern Forest", look: 3, levels: [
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
    {"when":{},"text":"You block the light too. After pushing the statue away, step aside so the lantern can shine."}],
  intro: [
    {"t":"A lantern","x":"A lantern sees like the piece inside it, here a rook. Every red piece in its light disappears.","lit":["lamp","light"]},
    {"t":"Something is in the way","x":"This statue blocks the light. Behind it stands the bishop that guards your gate.","lit":["statue","foes"]},
    {"t":"Push the statue","x":"Follow the arrows and slide into the statue.","goal":{"pushes":1}},
    {"t":"Step aside","x":"Now you are standing in the light yourself. Move out of the way.","goal":{"foes":0}},
    {"t":"Gone","x":"The light reached the bishop, and it disappeared.","lit":["lamp","light"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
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
    {"when":{},"text":"A red piece that takes bait on a glowing tile walks straight into the light."}],
  intro: [
    {"t":"Bait on a glowing tile","x":"A red piece that captures here walks straight into the light. You know what to do with green.","lit":["light","green"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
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
    {"when":{},"text":"Bait, purple, a lantern and a statue, all in one night."}]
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
  id: "the-king-in-the-light",
  name: "The King in the Light",
  idea: "Finale: stop the king",
  map: [
    "#..#...",
    ".......",
    "#......",
    "#...#.#",
    "..####.",
    "....#.#",
    "#......"],
  start: {"type":"R","at":[0,5]},
  available: ["R"],
  pals: [{"k":"green","t":"N","at":[5,5]}],
  lamps: [{"t":"B","at":[3,5]}],
  statues: [{"t":"P","at":[2,4]}],
  enemies: [
    {"t":"K","at":[5,2],"route":[[5,2],[6,2],[6,1],[5,1],[4,1],[3,1],[2,1],[1,1],[0,1],[0,2]]},
    {"t":"R","at":[1,6]},
    {"t":"N","at":[1,2]}],
  exit: [-9,-9],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  goal: "king",
  stars: [
    {"id":"exit","text":"Stop the king"},
    {"id":"fast","text":"Finish in 9 moves or fewer","maxMoves":9},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Lure the red knight out of the way with your green one. Then push the statue left, and step aside before the king reaches his tower.",
  tips: [
    {"when":{},"text":"A running king is not safe from a lantern. If its light touches him, you win."}]
}]},
{ name: "The Nervous Court", look: 4, levels: [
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
    {"when":{},"text":"Runaways go as far away from you as they can. You decide when they run."}],
  intro: [
    {"t":"A nervous piece","x":"See the sweat drop? This bishop is afraid of you. Attack it and it runs as far as it can.","lit":["shy"]},
    {"t":"Why scare it?","x":"It is guarding tiles that you need. You decide when it runs, and from which side.","lit":["shy","goal"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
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
    "...###"],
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
    {"when":{},"text":"Attacking two pieces with one move is called a fork. Knights are the best at it."}],
  intro: [
    {"t":"Two runaways","x":"There is no gate here: capture one of these two. If you attack one of them, it runs.","lit":["shy"]},
    {"t":"Only one can run","x":"Red makes one move each turn. Attack both at once and one of them stays behind. That is a fork.","lit":["shy","me"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
},
{
  id: "bait-for-a-runaway",
  name: "Bait for a Runaway",
  idea: "Lure it, then scare it",
  map: [
    "###...",
    ".#..##",
    "......",
    "...#.#",
    "..##.#",
    "..#...",
    "......"],
  start: {"type":"B","at":[6,2]},
  available: ["B"],
  pals: [
    {"k":"green","t":"N","at":[5,5]}],
  enemies: [
    {"t":"R","at":[2,5],"shy":true},
    {"t":"N","at":[5,1]}],
  exit: [2,2],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 9 moves or fewer","maxMoves":9},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Take the knight first. Lure the rook onto a new tile, and then scare it away from there.",
  tips: [
    {"when":{},"text":"The nervous rook runs from you, but it still likes bait."}]
},
{
  id: "no-place-to-hide",
  name: "No Place to Hide",
  idea: "A fork with a rook",
  map: [
    ".#...#.",
    "#.##..#",
    ".......",
    ".......",
    "#.#..#.",
    "##....#"],
  start: {"type":"R","at":[3,2]},
  available: ["R"],
  pals: [
    {"k":"purple","t":"B","at":[3,4],"left":1}],
  enemies: [
    {"t":"N","at":[5,2],"shy":true},
    {"t":"B","at":[4,6],"shy":true},
    {"t":"R","at":[4,3]}],
  exit: [-9,-9],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  goal: "hunt",
  stars: [
    {"id":"exit","text":"Capture one of the runaways"},
    {"id":"fast","text":"Finish in 8 moves or fewer","maxMoves":8},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Attack both at once. The bishop runs first, and the knight is yours.",
  tips: [
    {"when":{},"text":"Two runaways and a guard. Rooks can fork too."}]
},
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
    {"when":{},"text":"What happens on one side of the wall decides what is possible on the other."}],
  intro: [
    {"t":"A second hero","x":"The blue knight is on your team. It captures just like you do. Tap it to choose it.","lit":["blue"]},
    {"t":"Both must survive","x":"If red captures either of you, it is over. Only you, the rook, can go through the gate.","lit":["blue","me","goal"]},
    {"t":"Make a move","x":"One move each turn, for the two of you together. Follow the arrow.","goal":{"next":1}},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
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
    {"when":{},"text":"This is called a pin. A pinned piece still blocks, but it is no longer dangerous."}],
  intro: [
    {"t":"Protect the king","x":"A red piece may never leave its own king open to attack.","lit":["K","foes"]},
    {"t":"The pin","x":"So if your rook looks at the king through a red piece, that piece is stuck. It can’t capture you any more.","lit":["blue","K"]},
    {"t":"Check","x":"When you attack the king himself, he must react at once. Use that to put him where you want him.","lit":["K"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
},
{
  id: "out-of-sight",
  name: "Out of Sight",
  idea: "Two heroes, two jobs",
  map: [
    "...#..#",
    "#......",
    "..##...",
    "#.#....",
    "#..####",
    "......#",
    "#.####."],
  start: {"type":"B","at":[0,4]},
  available: ["B"],
  pals: [
    {"k":"blue","t":"R","at":[1,2]}],
  enemies: [
    {"t":"Q","at":[2,5]},
    {"t":"N","at":[5,4]},
    {"t":"B","at":[4,1]}],
  exit: [4,2],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  stars: [
    {"id":"exit","text":"Reach the gate"},
    {"id":"fast","text":"Finish in 9 moves or fewer","maxMoves":9},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Go to the far left yourself, and let your rook clear the bottom.",
  tips: [
    {"when":{},"text":"One of you clears the way, the other one gets to the gate. Who does what?"}]
},
{
  id: "the-kings-escort",
  name: "The King’s Escort",
  idea: "Finale: stop the king",
  map: [
    "##..###",
    ".#.##..",
    "....##.",
    "#..#...",
    ".###...",
    "#......",
    "#......"],
  start: {"type":"R","at":[3,2]},
  available: ["R"],
  pals: [
    {"k":"blue","t":"N","at":[6,3]}],
  enemies: [
    {"t":"K","at":[1,6],"route":[[1,6],[2,6],[3,6],[4,6],[5,6],[6,6],[6,5],[6,4],[5,4],[4,4]]},
    {"t":"B","at":[3,5],"shy":true},
    {"t":"R","at":[5,1]}],
  exit: [-9,-9],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  goal: "king",
  stars: [
    {"id":"exit","text":"Stop the king"},
    {"id":"fast","text":"Finish in 8 moves or fewer","maxMoves":8},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Your knight does the work: take the rook, then jump into the king’s path.",
  tips: [
    {"when":{},"text":"The king runs again, and he brought guards. You have a partner, so use both of you."}]
}]},
{ name: "The Red Palace", look: 5, levels: [
{
  id: "cornered",
  name: "Cornered",
  idea: "Your first checkmate",
  map: [
    ".#.#.#",
    "......",
    ".##..#",
    "......",
    ".###.."],
  start: {"type":"Q","at":[2,4]},
  available: ["Q"],
  enemies: [
    {"t":"K","at":[3,2]},
    {"t":"N","at":[1,5]}],
  exit: [-9,-9],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  goal: "mate",
  stars: [
    {"id":"exit","text":"Checkmate the red king"},
    {"id":"fast","text":"Finish in 4 moves or fewer","maxMoves":4},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Take the red knight first. Then come closer until the king has no tiles left.",
  tips: [
    {"when":{},"text":"There is no gate here. Checkmate the red king: attack him so that he can’t step away and nobody can block or capture."}],
  intro: [
    {"t":"Checkmate","x":"No gate this time. You win by checkmating the red king.","lit":["K"]},
    {"t":"What is checkmate?","x":"Attack the king so that he can’t step to a safe tile, and no red piece can block or capture for him. If he can still get away, he will.","lit":["K","round"]},
    {"t":"First move","x":"His knight could help him. Follow the arrow.","goal":{"next":1}},
    {"t":"Come closer","x":"A queen covers rows, columns and diagonals. Take away the king’s tiles one by one, but don’t stop next to him without protection.","lit":["K","round","me"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
},
{
  id: "check-by-candlelight",
  name: "Check by Candlelight",
  idea: "Lantern and purple",
  map: [
    "...###",
    "##...#",
    "##..#.",
    "...##.",
    "#.#...",
    "#....."],
  start: {"type":"R","at":[4,5]},
  available: ["R"],
  pals: [
    {"k":"purple","t":"R","at":[4,4],"left":1}],
  lamps: [{"t":"B","at":[3,5]}],
  enemies: [
    {"t":"K","at":[0,0]},
    {"t":"R","at":[5,3]},
    {"t":"N","at":[5,2]}],
  exit: [-9,-9],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  goal: "mate",
  stars: [
    {"id":"exit","text":"Checkmate the red king"},
    {"id":"fast","text":"Finish in 8 moves or fewer","maxMoves":8},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Purple’s only move comes first. Take the knight, and give the check along the top row.",
  tips: [
    {"when":{},"text":"When you play for checkmate, a lantern can’t remove the king. But he can’t step into its light either."}]
},
{
  id: "the-queens-gift",
  name: "The Queen’s Gift",
  idea: "Bait, purple and a lantern",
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
    {"when":{},"text":"The king hides behind his own pieces. Sacrifice your green queen next to him and see who takes her."}],
  intro: [
    {"t":"His own walls","x":"Look how the king hides behind his own pieces. If they fill every tile around him, he can’t run at all.","lit":["K","round"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
},
{
  id: "rook-and-bishop",
  name: "Rook and Bishop",
  idea: "Checkmate as a team",
  map: [
    "#...##",
    ".#...#",
    "#.....",
    "#.#...",
    "#..#..",
    "#....."],
  start: {"type":"R","at":[0,3]},
  available: ["R"],
  pals: [
    {"k":"blue","t":"B","at":[1,3]}],
  enemies: [
    {"t":"K","at":[4,2]},
    {"t":"R","at":[4,4]},
    {"t":"P","at":[1,4]}],
  exit: [-9,-9],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  goal: "mate",
  stars: [
    {"id":"exit","text":"Checkmate the red king"},
    {"id":"fast","text":"Finish in 7 moves or fewer","maxMoves":7},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "The bishop takes away the king’s last tiles. You give the check.",
  tips: [
    {"when":{},"text":"The bishop covers diagonals, the rook covers lines. Together they can close every door."}]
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
    {"when":{},"text":"Two rooks and a king in the open. Chess players call this one the ladder."}]
},
{
  id: "the-last-check",
  name: "The Last Check",
  idea: "Everything you have learned",
  map: [
    "#.##..",
    "......",
    ".##..#",
    "#.#...",
    "...#.#",
    "#.....",
    "#.#..#"],
  start: {"type":"N","at":[2,0]},
  available: ["N"],
  pals: [
    {"k":"blue","t":"R","at":[1,0]},
    {"k":"green","t":"B","at":[4,2]}],
  enemies: [
    {"t":"K","at":[0,5]},
    {"t":"R","at":[3,3]},
    {"t":"P","at":[2,4]}],
  exit: [-9,-9],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  goal: "mate",
  stars: [
    {"id":"exit","text":"Checkmate the red king"},
    {"id":"fast","text":"Finish in 9 moves or fewer","maxMoves":9},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Lure the pawn away with the bishop, take the rook, and leave the last check to your blue rook.",
  tips: [
    {"when":{},"text":"Bait, a partner and everything you have learned. The hardest check of all."}]
},
{
  id: "the-last-king",
  name: "The Last King",
  idea: "Finale: stop the king",
  map: [
    ".......",
    "...###.",
    "....#..",
    ".##.##.",
    "#.###.#",
    ".######",
    "...#..."],
  start: {"type":"N","at":[5,0]},
  available: ["N"],
  pals: [{"k":"blue","t":"R","at":[6,4]},{"k":"green","t":"B","at":[4,1]}],
  enemies: [
    {"t":"K","at":[1,0],"route":[[1,0],[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[1,6],[2,6]]},
    {"t":"Q","at":[2,2]},
    {"t":"R","at":[1,2]}],
  exit: [-9,-9],
  transform: {"rule":"free"},
  captured: "statue",
  pushers: ["R","Q"],
  goal: "king",
  stars: [
    {"id":"exit","text":"Stop the king"},
    {"id":"fast","text":"Finish in 8 moves or fewer","maxMoves":8},
    {"id":"blind","text":"Win with watched tiles hidden, without being captured","blind":true}],
  clue: "Lure the queen away with the bishop. Then jump up through the middle and meet the king in the top right corner.",
  tips: [
    {"when":{},"text":"The last king of the palace is running. Bait, a partner and a knight: stop him!"}]
}]},
{ name: "The Hedge Garden", look: 0, demo: true, levels: [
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
    {"when":{},"text":"The knight jumps two tiles and one to the side, over anything in between. Change between knight and rook as often as you like."}],
  intro: [
    {"t":"A friend in a cage","x":"Hedges cut this garden into pieces. A rook can’t get over them, but the knight in this cage can.","lit":["cage","me"]},
    {"t":"Free the knight","x":"Slide onto the cage.","goal":{"has":"N"}},
    {"t":"Become the knight","x":"Press the Knight button. It doesn’t cost a move.","goal":{"form":"N"}},
    {"t":"Jump","x":"A knight jumps two tiles and one to the side, over anything in between. Follow the arrow.","goal":{"next":1}},
    {"t":"Over the hedge","x":"You can change between knight and rook as often as you like.","lit":["me"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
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
    {"when":{},"text":"Each knight jump switches you to the other colour. Pick the right moment to become the bishop again."}],
  intro: [
    {"t":"You are a bishop","x":"A bishop slides diagonally. Look at the tiles it can reach: they all have the same colour.","lit":["me","moves"]},
    {"t":"Free the knight","x":"Follow the arrow to the cage.","goal":{"has":"N"}},
    {"t":"Become the knight","x":"Press the Knight button.","goal":{"form":"N"}},
    {"t":"Jump","x":"Every knight jump lands on the other colour.","goal":{"next":1}},
    {"t":"The other colour","x":"If you become the bishop here, the other half of the garden is open to you.","lit":["me"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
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
    {"when":{},"text":"You have the bishop now. Rook and bishop together reach every tile, so watch the patrol and pick your moment."}],
  intro: [
    {"t":"A guard who walks","x":"This red rook walks along the dotted line. It takes one step for every move you make.","lit":["patrol"]},
    {"t":"Make a move","x":"Move, and keep an eye on the guard.","goal":{"next":1}},
    {"t":"It took a step","x":"Now it watches other tiles. Only what it sees at the moment you land counts, so timing is everything.","lit":["patrol","me"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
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
    {"when":{},"text":"You are a queen now. She moves like a rook and a bishop together."}],
  intro: [
    {"t":"The pawn’s secret","x":"A pawn that reaches the top row becomes a queen, the strongest piece of all. That is called promotion.","lit":["row0","cage"]},
    {"t":"Free the pawn","x":"Follow the arrow to the cage.","goal":{"has":"P"}},
    {"t":"Bring it to the top","x":"Pawns only walk upwards. Let the knight carry you to a good column, then become the pawn.","lit":["row0","me"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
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
    {"when":{},"text":"Take the pieces nobody protects first. Every capture leaves another one alone."}],
  intro: [
    {"t":"You are a king","x":"A king takes one step in any direction.","lit":["me","moves"]},
    {"t":"Protected pieces","x":"You can capture a red piece, but if another red piece sees that tile, you are captured right back. Start with one that nobody protects.","lit":["foes"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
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
    {"when":{},"text":"Follow the dotted line and plan ahead. Strike where he will be, not where he was."}],
  intro: [
    {"t":"The red king","x":"There is no gate here. The red king runs along the dotted line to his tower, one tile for every move you make.","lit":["route"]},
    {"t":"Catch him","x":"Capture him before he gets there. Think ahead: where will he be when you arrive?","lit":["K","me"]},
    {"t":"Your turn","x":"Now find the rest of the way yourself. If you get stuck, press “Show me a move”.","lit":["goal"]}]
}]}
];
if (typeof module !== 'undefined') module.exports = WORLDS;
