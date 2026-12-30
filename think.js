// Looks for hints beside the page, so that nothing freezes while it searches. Where a page may not start a second script,
// for example when it is opened as a loose file, game.js does the search itself. The page sends the level along: a page
// that was open while the site got a new version has other levels than the files on the site.
importScripts('engine.js' + location.search);
onmessage = ({ data: [level, list] }) => postMessage(lastWay(level, list));
postMessage('awake');
