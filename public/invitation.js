/* Panneau Invitation entretien - fichier separe, charge par recruteur.html */
(function () {
  'use strict';
  var API_C = '/.netlify/functions/candidatures';
  var API_I = '/.netlify/functions/invitation';
  var cache = [];

  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt !== undefined) n.textContent = txt;
    return n;
  }

  var style = el('style');
  style.textContent =
    '#invBtn{position:fixed;right:22px;bottom:22px;z-index:9997;background:#2f6fed;color:#fff;border:0;border-radius:10px;padding:12px 18px;font-size:14px;font-weight:600;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.35)}'
    + '#invBtn:hover{background:#2559c4}'
    + '#inv{position:fixed;inset:0;background:rgba(4,10,30,.72);display:none;align-items:center;justify-content:center;z-index:9999;padding:20px}'
    + '#inv.on{display:flex}'
    + '#inv .boite{background:#0e1a3a;color:#e8eefc;border:1px solid #2a3d6b;border-radius:14px;max-width:560px;width:100%;max-height:88vh;overflow:auto;padding:22px 24px}'
    + '#inv h3{margin:0 0 14px;font-size:18px}'
    + '#inv label{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#8fa3c8;margin:12px 0 4px}'
    + '#inv select,#inv input,#inv textarea{width:100%;box-sizing:border-box;background:#0a142e;color:#e8eefc;border:1px solid #24365f;border-radius:8px;padding:9px 10px;font-size:14px;font-family:inherit}'
    + '#inv textarea{min-height:90px;resize:vertical}'
    + '#inv .rangee{display:flex;gap:12px}'
    + '#inv .rangee>div{flex:1}'
    + '#inv .pied{margin-top:18px;display:flex;justify-content:flex-end;gap:10px}'
    + '#inv button{border:0;border-radius:8px;padding:10px 16px;font-size:14px;cursor:pointer}'
    + '#inv .annuler{background:#24365f;color:#e8eefc}'
    + '#inv .envoyer{background:#2f6fed;color:#fff;font-weight:600}'
    + '#inv .envoyer[disabled]{opacity:.55;cursor:default}'
    + '#invMsg{margin-top:14px;font-size:13px;line-height:1.5}'
    + '#invMsg.err{color:#ff9b9b}'
    + '#invMsg.ok{color:#8fe0a8}';
  document.head.appendChild(style);

  var btn = el('button', null, 'Inviter à un entretien');
  btn.id = 'invBtn';
  btn.type = 'button';
  document.body.appendChild(btn);

  var box = el('div');
  box.id = 'inv';
  box.innerHTML =
    '<div class="boite">'
    + '<h3>Inviter un candidat à un entretien</h3>'
    + '<label for="invCle">Clé admin</label><input id="invCle" type="password" placeholder="colle ici ta cle admin">'
    + '<label for="invCand">Candidat</label><select id="invCand"></select>'
    + '<div class="rangee"><div><label for="invDate">Date</label><input id="invDate" type="date"></div>'
    + '<div><label for="invHeure">Heure</label><input id="invHeure" type="time"></div></div>'
    + '<label for="invLieu">Lieu</label><input id="invLieu" type="text" placeholder="Chessy - batiment accueil">'
    + '<label for="invRecruteur">Recruteur</label><input id="invRecruteur" type="text" placeholder="Votre nom">'
    + '<label for="invTexte">Message</label><textarea id="invTexte"></textarea>'
    + '<div id="invMsg"></div>'
    + '<div class="pied"><button class="annuler" id="invFermer" type="button">Fermer</button>'
    + '<button class="envoyer" id="invEnvoyer" type="button">Envoyer l\'invitation</button></div>'
    + '</div>';
  document.body.appendChild(box);

  var sel = box.querySelector('#invCand');
  var msg = box.querySelector('#invMsg');
  var bouton = box.querySelector('#invEnvoyer');
  var champCle = box.querySelector('#invCle');

  function dire(t, ok) {
    msg.textContent = t;
    msg.className = ok ? 'ok' : 'err';
  }

  function cleSession() {
    return sessionStorage.getItem('CLE_SESSION') || '';
  }

  function extraire(d) {
    var liste = [];
    (function cherche(x) {
      if (!x || liste.length) return;
      if (Array.isArray(x)) {
        if (x.length && x[0] && typeof x[0] === 'object') { liste = x; return; }
        for (var i = 0; i < x.length; i++) cherche(x[i]);
        return;
      }
      if (typeof x === 'object') {
        for (var k in x) if (Object.prototype.hasOwnProperty.call(x, k)) cherche(x[k]);
      }
    })(d);
    return liste;
  }

  function remplir(liste) {
    cache = liste.filter(function (c) { return c && (c.email || c.Email); });
    sel.innerHTML = '';
    if (!cache.length) { dire('Aucune candidature avec adresse e-mail.', false); return; }
    cache.forEach(function (c, n) {
      var o = el('option');
      o.value = String(n);
      o.textContent = 'Dossier ' + (c.dossier || '?') + ' - '
        + (((c.prenom || '') + ' ' + (c.nom || '')).trim())
        + ' (' + (c.statut || '') + ')';
      sel.appendChild(o);
    });
    bouton.disabled = false;
    dire(cache.length + ' candidat(s) disponible(s).', true);
  }

  function charger() {
    var k = champCle.value.trim();
    if (!k) { dire('Colle ta cle admin dans le champ ci-dessus.', false); return; }
    dire('Chargement...', true);
    bouton.disabled = true;
    sel.innerHTML = '';
    fetch(API_C, { headers: { 'x-admin-key': k } })
      .then(function (r) { return r.text().then(function (t) { return { code: r.status, t: t }; }); })
      .then(function (res) {
        if (res.code === 401 || res.code === 403) { dire('Cle refusee par le serveur (401).', false); return; }
        var d;
        try { d = JSON.parse(res.t); }
        catch (e) { dire('Reponse non JSON (HTTP ' + res.code + ').', false); return; }
        if (res.code !== 200) { dire('HTTP ' + res.code + ' : ' + (d.erreur || d.error || 'erreur'), false); return; }
        var liste = extraire(d);
        if (!liste.length) { dire('Aucun tableau trouve. Debut : ' + res.t.slice(0, 140), false); return; }
        remplir(liste);
      })
      .catch(function () { dire('Reseau : la fonction candidatures ne repond pas.', false); });
  }

  function ouvrir() {
    box.classList.add('on');
    if (!champCle.value) champCle.value = cleSession();
    dire('', true);
    if (champCle.value) charger();
    else dire('Colle ta cle admin dans le champ ci-dessus.', false);
  }

  function fermer() { box.classList.remove('on'); }

  btn.addEventListener('click', ouvrir);
  box.querySelector('#invFermer').addEventListener('click', fermer);
  box.addEventListener('click', function (e) { if (e.target === box) fermer(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermer(); });
  champCle.addEventListener('change', charger);

  bouton.addEventListener('click', function () {
    var c = cache[Number(sel.value)];
    if (!c) { dire('Selectionne un candidat.', false); return; }
    var date = box.querySelector('#invDate').value;
    var heure = box.querySelector('#invHeure').value;
    var lieu = box.querySelector('#invLieu').value.trim();
    var recruteur = box.querySelector('#invRecruteur').value.trim();
    var texte = box.querySelector('#invTexte').value.trim();
    if (!date || !heure) { dire('Date et heure sont obligatoires.', false); return; }
    if (!recruteur) { dire('Indique ton nom : il sera enregistre dans la fiche.', false); return; }
    bouton.disabled = true;
    dire('Envoi en cours...', true);
    fetch(API_I, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-key': champCle.value.trim() },
      body: JSON.stringify({
        id: c.id || c.recordId || '',
        date: date, heure: heure, lieu: lieu, message: texte, decidePar: recruteur
      })
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok) { dire('Echec : ' + (res.j.erreur || 'erreur inconnue'), false); bouton.disabled = false; return; }
        dire('Invitation envoyee. Statut passe a ' + (res.j.statut || 'Entretien') + '.', true);
        setTimeout(fermer, 1800);
      })
      .catch(function () { dire('Echec reseau : la fonction invitation n\'a pas repondu.', false); bouton.disabled = false; });
  });
})();
