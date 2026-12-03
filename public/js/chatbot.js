(function () {
  'use strict';

  var CHEMIN_FAQ = '/data/faq.json';
  var PAGE_CANDIDATURE = '/candidat.html';
  var PAGE_SUIVI = null; // page de suivi non encore construite

  var MENTION_IA = "Vous échangez avec un assistant automatisé. Il répond uniquement à partir d'une FAQ validée et ne traite aucune donnée personnelle.";
  var INTRO = "Bonjour. Je peux vous renseigner sur les offres, la candidature, le suivi de dossier, les entretiens et vos données. Que cherchez-vous ?";
  var REPLI_SECOURS = "Je n'ai pas de réponse vérifiée à cette question. Écrivez à assistance-recrutement@exemple.fr.";

  var etat = { faq: null, seuil: 2, initialise: false, journal: [] };
  var ui = {};

  function normaliser(texte) {
    return String(texte == null ? '' : texte)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function scoreEntree(questionNorm, mots, entree) {
    var score = 0;
    (entree.mots_cles || []).forEach(function (brut) {
      var cle = normaliser(brut);
      if (!cle) return;
      if (cle.indexOf(' ') !== -1) {
        if (questionNorm.indexOf(cle) !== -1) score += 1;
      } else if (cle.length <= 3) {
        if (mots.indexOf(cle) !== -1) score += 1;
      } else if (questionNorm.indexOf(cle) !== -1) {
        score += 1;
      }
    });
    return score;
  }

  function trouverParId(id) {
    if (!etat.faq) return null;
    for (var i = 0; i < etat.faq.entrees.length; i++) {
      if (etat.faq.entrees[i].id === id) return etat.faq.entrees[i];
    }
    return null;
  }

  function estQuestionSalaire(questionNorm) {
    return /(salaire|remuneration|paie|paye|grille|prime|tarif)/.test(questionNorm);
  }

  function repondre(question) {
    var qn = normaliser(question);
    var mots = qn ? qn.split(' ') : [];

    if (estQuestionSalaire(qn)) {
      return { entree: trouverParId('conditions-06'), score: 99 };
    }
    if (!etat.faq) return { entree: null, score: 0 };

    var meilleure = null;
    var meilleurScore = 0;
    etat.faq.entrees.forEach(function (entree) {
      var s = scoreEntree(qn, mots, entree);
      if (s > meilleurScore) { meilleurScore = s; meilleure = entree; }
    });

    if (meilleurScore < etat.seuil) return { entree: null, score: meilleurScore };
    return { entree: meilleure, score: meilleurScore };
  }

  function repli() {
    return (etat.faq && etat.faq.repli) ? etat.faq.repli : REPLI_SECOURS;
  }

  function journaliser(idEntree) {
    etat.journal.push({ id_entree: idEntree, horodatage: new Date().toISOString() });
    if (window.console && console.debug) {
      console.debug('[chatbot] entrée retenue :', idEntree);
    }
  }

  function el(tag, classe, texte) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texte != null) n.textContent = texte;
    return n;
  }

  function defiler() {
    ui.messages.scrollTop = ui.messages.scrollHeight;
  }

  function ajouterMessage(texte, role) {
    var m = el('div', 'cb-msg cb-' + (role || 'bot'));
    m.appendChild(el('p', null, texte));
    ui.messages.appendChild(m);
    defiler();
  }

  function ajouterBoutons(liste) {
    var zone = el('div', 'cb-actions');
    liste.forEach(function (item) {
      var b = el('button', 'cb-btn', item.label);
      b.type = 'button';
      b.addEventListener('click', item.action);
      zone.appendChild(b);
    });
    ui.messages.appendChild(zone);
    defiler();
  }

  function ajouterLien(label, href) {
    var zone = el('div', 'cb-actions');
    var a = el('a', 'cb-btn cb-btn-lien', label);
    a.href = href;
    zone.appendChild(a);
    ui.messages.appendChild(zone);
    defiler();
  }

  function repondreParId(id, href, labelLien) {
    var e = trouverParId(id);
    if (!e) { ajouterMessage(repli(), 'bot'); return; }
    ajouterMessage(e.reponse, 'bot');
    if (href) ajouterLien(labelLien, href);
    ajouterBoutons([{ label: 'Menu', action: menuPrincipal }]);
  }

  function ficheOffre(num) {
    var missions = trouverParId('offre-' + num + '-missions');
    var profil = trouverParId('offre-' + num + '-profil');
    if (missions) ajouterMessage('Missions : ' + missions.reponse, 'bot');
    if (profil) ajouterMessage('Profil recherché : ' + profil.reponse, 'bot');
    ajouterLien('Postuler à cette offre', PAGE_CANDIDATURE + '?offre=OFF-' + num);
    ajouterBoutons([{ label: 'Menu', action: menuPrincipal }]);
  }

  function menuOffres() {
    ajouterMessage('Choisissez une offre :', 'bot');
    ajouterBoutons([
      { label: "OFF-001 — Hôte d'accueil (CDI, Chessy)", action: function () { ficheOffre('001'); } },
      { label: 'OFF-002 — Équipier de restauration (CDD, Chessy)', action: function () { ficheOffre('002'); } },
      { label: 'OFF-003 — Vendeur boutique (CDI, Marne-la-Vallée)', action: function () { ficheOffre('003'); } },
      { label: 'Menu', action: menuPrincipal }
    ]);
  }

  function menuEntretien() {
    repondreParId('entretien-01');
    repondreParId('entretien-02');
    repondreParId('parcours-06');
  }

  function menuDonnees() {
    repondreParId('donnees-01');
    repondreParId('donnees-02');
  }

  function menuPrincipal() {
    ajouterBoutons([
      { label: 'Les offres', action: menuOffres },
      { label: 'Comment postuler', action: function () { repondreParId('parcours-01', PAGE_CANDIDATURE, 'Ouvrir le formulaire'); } },
      { label: 'Suivre mon dossier', action: function () { repondreParId('parcours-05', PAGE_SUIVI, 'Aller au suivi'); } },
      { label: "L'entretien", action: menuEntretien },
      { label: 'Mes données', action: menuDonnees },
      { label: 'Autre question', action: function () { ui.input.focus(); } }
    ]);
  }

  function envoyerQuestion(texte) {
    var t = String(texte || '').trim();
    if (!t) return;
    ajouterMessage(t, 'user');
    var r = repondre(t);
    if (r.entree) {
      ajouterMessage(r.entree.reponse, 'bot');
      journaliser(r.entree.id);
    } else {
      ajouterMessage(repli(), 'bot');
      journaliser('repli');
    }
    ajouterBoutons([{ label: 'Menu', action: menuPrincipal }]);
  }

  function basculer(ouvert) {
    ui.panneau.hidden = !ouvert;
    ui.bouton.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
    if (ouvert) {
      if (!etat.initialise) {
        etat.initialise = true;
        ajouterMessage(MENTION_IA, 'mention');
        ajouterMessage(INTRO, 'bot');
        menuPrincipal();
      }
      ui.input.focus();
    }
  }

  function construire() {
    var racine = el('div', 'cb-racine');

    var bouton = el('button', 'cb-toggle', 'Une question ?');
    bouton.type = 'button';
    bouton.setAttribute('aria-expanded', 'false');

    var panneau = el('section', 'cb-panneau');
    panneau.setAttribute('aria-label', 'Assistant candidat');
    panneau.hidden = true;

    var entete = el('header', 'cb-entete');
    entete.appendChild(el('span', 'cb-titre', 'Assistant candidat'));
    var fermer = el('button', 'cb-fermer', '\u00d7');
    fermer.type = 'button';
    fermer.setAttribute('aria-label', 'Fermer');
    entete.appendChild(fermer);

    var messages = el('div', 'cb-messages');
    messages.setAttribute('aria-live', 'polite');

    var form = el('form', 'cb-form');
    var input = el('input', 'cb-input');
    input.type = 'text';
    input.placeholder = 'Écrivez votre question…';
    input.setAttribute('aria-label', 'Votre question');
    var envoyer = el('button', 'cb-envoyer', 'Envoyer');
    envoyer.type = 'submit';
    form.appendChild(input);
    form.appendChild(envoyer);

    panneau.appendChild(entete);
    panneau.appendChild(messages);
    panneau.appendChild(form);
    racine.appendChild(bouton);
    racine.appendChild(panneau);
    document.body.appendChild(racine);

    ui = { racine: racine, bouton: bouton, panneau: panneau, messages: messages, input: input };

    bouton.addEventListener('click', function () { basculer(true); });
    fermer.addEventListener('click', function () { basculer(false); });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      envoyerQuestion(input.value);
      input.value = '';
    });
  }

  function chargerFaq() {
    return fetch(CHEMIN_FAQ, { headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.entrees)) throw new Error('structure inattendue');
        etat.faq = data;
        etat.seuil = typeof data.seuil_correspondance === 'number' ? data.seuil_correspondance : 2;
      })
      .catch(function (err) {
        console.warn('[chatbot] FAQ indisponible :', err.message);
        etat.faq = null;
      });
  }

  function init() {
    construire();
    chargerFaq();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
