// Some old tablets and boards can't read the other scripts, and on a bad connection one of them may not arrive.
// Without this file they would show buttons that do nothing. Only plain old JavaScript here. game.js takes the message
// away again when it has started.
(function () {
  function say(en, nl, fr) {
    if (window.gameRuns || document.getElementById('old')) return;
    var p = document.createElement('p');
    p.id = 'old';
    p.innerHTML = en + '<br>' + nl + '<br>' + fr;
    document.body.insertBefore(p, document.body.firstChild);
  }
  function lost() {
    say('The game did not load completely. Check your connection and open the page again.',
      'Het spel is niet helemaal geladen. Kijk je verbinding na en open de pagina opnieuw.',
      'Le jeu ne s\u2019est pas charg\u00e9 enti\u00e8rement. V\u00e9rifie ta connexion et ouvre la page \u00e0 nouveau.');
  }
  window.onerror = function () {
    say('This browser is too old for the game. Update it, or play on another device.',
      'Deze browser is te oud voor het spel. Werk hem bij, of speel op een ander toestel.',
      'Ce navigateur est trop ancien pour le jeu. Mets-le \u00e0 jour, ou joue sur un autre appareil.');
  };
  if (window.addEventListener) window.addEventListener('error', function (e) { if (e.target && e.target.tagName === 'SCRIPT') lost(); }, true);
  setTimeout(lost, 15000);
})();
