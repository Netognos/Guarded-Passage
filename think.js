// Looks for hints beside the page, so that nothing freezes while it searches. Where a page may not start a second script,
// for example when it is opened as a loose file, game.js does the search itself.
importScripts('levels.js' + location.search, 'engine.js' + location.search);
const LEVELS = WORLDS.flatMap(w => w.levels);
onmessage = ({ data: [level, list] }) => postMessage(lastWay(LEVELS[level], list));
postMessage('awake');
