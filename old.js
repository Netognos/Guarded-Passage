// Some old tablets and boards can't read the other scripts. Without this file they would show buttons that do nothing.
// Only plain old JavaScript here. game.js takes the message away again when it has started.
window.onerror = function () {
  if (window.gameRuns || document.getElementById('old')) return;
  var p = document.createElement('p');
  p.id = 'old';
  p.innerHTML = 'This browser is too old for the game. Update it, or play on another device.<br>' +
    'Deze browser is te oud voor het spel. Werk hem bij, of speel op een ander toestel.<br>' +
    'Ce navigateur est trop ancien pour le jeu. Mets-le \u00e0 jour, ou joue sur un autre appareil.';
  document.body.insertBefore(p, document.body.firstChild);
};
