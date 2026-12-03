(function () {
  'use strict';
  var REF = document.body.getAttribute('data-ref');
  var zone = document.getElementById('offre');
  if (!REF || !zone) { return; }

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '');
  }
  function champs(o) {
    return (o && o.fields && typeof o.fields === 'object') ? o.fields : o;
  }
  function champ(o, noms) {
    var src = champs(o);
    if (!src || typeof src !== 'object') { return undefined; }
    var cibles = noms.map(norm);
    for (var k in src) {
      if (Object.prototype.hasOwnProperty.call(src, k) && cibles.indexOf(norm(k)) !== -1) {
        return src[k];
      }
    }
    return undefined;
  }
  function texte(v) {
    if (v == null) { return ''; }
    if (Array.isArray(v)) { return v.map(texte).filter(Boolean).join('\n'); }
    if (typeof v === 'object') { return v.name || v.filename || v.url || ''; }
    return String(v);
  }
  function points(v) {
    var t = texte(v).trim();
    if (!t) { return []; }
    var brut = /\n/.test(t) ? t.split(/\r?\n/) : t.split(/\s+[-–—]\s+/);
    return brut.map(function (l) { return l.replace(/^\s*[-–—•*]\s*/, '').trim(); })
      .filter(function (l) { return l.length > 0; });
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function bloc(titre, items) {
    if (!items.length) { return ''; }
    return '<section class="bloc"><h2>' + esc(titre) + '</h2><ul>' +
      items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') +
      '</ul></section>';
  }
  function lienPdf(v) {
    var t = texte(v);
    return /^https?:\/\//.test(t) ? t : '';
  }

  function rendre(o) {
    var titre = texte(champ(o, ['Intitulé', 'Intitule', 'Titre']));
    var contrat = texte(champ(o, ['Contrat', 'Type de contrat']));
    var lieu = texte(champ(o, ['Lieu', 'Localisation', 'Ville']));
    var resume = texte(champ(o, ['Résumé', 'Resume', 'Description']));
    var missions = points(champ(o, ['Missions']));
    var profil = points(champ(o, ['Profil', 'Profil recherché', 'Profil recherche']));
    var fiche = lienPdf(champ(o, ['PDF', 'Fiche de poste', 'Fiche']));

    document.title = (titre || REF) + ' (' + REF + ') — Portail de recrutement';

    var meta = ['<li class="ref">Réf. ' + esc(REF) + '</li>'];
    if (contrat) { meta.push('<li>' + esc(contrat) + '</li>'); }
    if (lieu) { meta.push('<li>' + esc(lieu) + '</li>'); }

    zone.innerHTML = '<article class="carte-offre">' +
      '<h1>' + esc(titre || REF) + '</h1>' +
      '<ul class="meta">' + meta.join('') + '</ul>' +
      (resume ? '<section class="bloc"><h2>Résumé</h2><p>' + esc(resume) + '</p></section>' : '') +
      bloc('Missions', missions) +
      bloc('Profil recherché', profil) +
      '<div class="actions">' +
        '<a class="bouton bouton-principal" href="/candidat.html?offre=' + encodeURIComponent(REF) + '">Postuler à cette offre</a>' +
        (fiche ? '<a class="bouton bouton-secondaire" href="' + esc(fiche) + '" target="_blank" rel="noopener">Télécharger la fiche de poste</a>' : '') +
        '<a class="bouton bouton-secondaire" href="/index.html">Voir les autres offres</a>' +
      '</div></article>';
  }

  function echec(message) {
    zone.innerHTML = '<div class="erreur">' +
      '<p><strong>Cette offre ne peut pas être affichée pour le moment.</strong></p>' +
      '<p>' + esc(message) + '</p>' +
      '<p><a href="/index.html">Revenir à la liste des offres</a></p></div>';
  }

  fetch('/.netlify/functions/offres', { headers: { Accept: 'application/json' } })
    .then(function (r) {
      if (!r.ok) { throw new Error('Le service des offres a répondu ' + r.status + '.'); }
      return r.json();
    })
    .then(function (data) {
      var liste = Array.isArray(data) ? data
        : (data && (data.offres || data.records || data.items)) || [];
      var trouvee = null;
      for (var i = 0; i < liste.length; i++) {
        var ref = texte(champ(liste[i], ['Réf', 'Ref', 'Reference']));
        if (norm(ref) === norm(REF)) { trouvee = liste[i]; break; }
      }
      if (!trouvee) { throw new Error("L'offre " + REF + " n'est pas publiée actuellement."); }
      rendre(trouvee);
    })
    .catch(function (e) {
      echec(e && e.message ? e.message : 'Erreur inconnue.');
    });
})();
