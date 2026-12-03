(function () {
  'use strict';
  var REFS = ['OFF-001', 'OFF-002', 'OFF-003'];

  var style = document.createElement('style');
  style.textContent = [
    '.lien-detail{display:inline-block;margin-top:.6rem;font-size:.9rem;font-weight:600;',
    'color:#cfe0f5;text-decoration:none;border-bottom:1px solid rgba(207,224,245,.45);',
    'padding-bottom:1px;transition:color .15s,border-color .15s}',
    '.lien-detail:hover{color:#fff;border-bottom-color:#fff}',
    '.liens-detail{margin:1.5rem 0;font-size:.9rem;color:#cfe0f5}',
    '.liens-detail a{color:#cfe0f5}'
  ].join('');
  document.head.appendChild(style);

  function estCarte(el) {
    if (!el || el === document.body) { return false; }
    var t = (el.textContent || '').toLowerCase();
    if (t.indexOf('postuler') === -1) { return false; }
    return el.querySelectorAll('*').length < 40;
  }

  function carteDe(depart) {
    var el = depart;
    for (var i = 0; i < 8 && el && el !== document.body; i++) {
      if (estCarte(el)) { return el; }
      el = el.parentElement;
    }
    return null;
  }

  function lien(ref) {
    var a = document.createElement('a');
    a.className = 'lien-detail';
    a.href = '/offres/' + ref.toLowerCase() + '.html';
    a.textContent = "Voir le détail de l'offre →";
    a.setAttribute('data-lien-detail', ref);
    return a;
  }

  function placer() {
    var faits = 0;
    REFS.forEach(function (ref) {
      if (document.querySelector('[data-lien-detail="' + ref + '"]')) { faits++; return; }
      var tous = document.querySelectorAll('body *');
      for (var i = 0; i < tous.length; i++) {
        var el = tous[i];
        if (el.children.length === 0 && (el.textContent || '').indexOf(ref) !== -1) {
          var carte = carteDe(el);
          if (carte) { carte.appendChild(lien(ref)); faits++; }
          break;
        }
      }
    });
    return faits;
  }

  function secours() {
    if (document.querySelector('.liens-detail')) { return; }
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
