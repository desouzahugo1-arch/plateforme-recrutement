(function () {
  'use strict';
  var REFS = ['OFF-001', 'OFF-002', 'OFF-003'];
  var faits = {};

  var style = document.createElement('style');
  style.textContent = '.lien-detail{display:inline-block;margin-top:.6rem;color:#1f4e79;' +
    'font-weight:600;font-size:.9rem;text-decoration:none}' +
    '.lien-detail:hover{text-decoration:underline}' +
    '.liens-detail{margin:1.5rem 0;font-size:.9rem;color:#5a6570}' +
    '.liens-detail a{color:#1f4e79}';
  document.head.appendChild(style);

  function lien(ref) {
    var a = document.createElement('a');
    a.className = 'lien-detail';
    a.href = '/offres/' + ref.toLowerCase() + '.html';
    a.textContent = "Voir le détail de l'offre →";
    a.setAttribute('data-lien-detail', ref);
    return a;
  }

  function placer() {
    REFS.forEach(function (ref) {
      if (faits[ref]) { return; }
      var tous = document.querySelectorAll('body *');
      var cible = null;
      for (var i = 0; i < tous.length; i++) {
        var el = tous[i];
        if (el.children.length === 0 && el.textContent.indexOf(ref) !== -1) {
          cible = el;
          break;
        }
      }
      if (!cible) { return; }
      var carte = cible;
      for (var n = 0; n < 6 && carte.parentElement && carte.parentElement !== document.body; n++) {
        carte = carte.parentElement;
        if (carte.querySelector('a[href*="candidat.html"]')) { break; }
      }
      carte.appendChild(lien(ref));
      faits[ref] = true;
    });
  }

  function secours() {
    if (Object.keys(faits).length > 0) { return; }
    var zone = document.querySelector('main') || document.body;
    var p = document.createElement('p');
    p.className = 'liens-detail';
    p.innerHTML = 'Détail des offres : ' + REFS.map(function (ref) {
      return '<a href="/offres/' + ref.toLowerCase() + '.html">' + ref + '</a>';
    }).join(' · ');
    zone.appendChild(p);
  }

  function demarrer() {
    setTimeout(placer, 600);
    setTimeout(placer, 1500);
    setTimeout(secours, 3000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', demarrer);
  } else {
    demarrer();
  }
})();
