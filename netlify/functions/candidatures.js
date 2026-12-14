'use strict';

const TABLE_CANDIDATURES = 'CANDIDATURES';
const TABLE_OFFRES = 'OFFRES';

const json = (code, obj) => ({
  statusCode: code,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(obj)
});

async function lireTout(table, params) {
  const lignes = [];
  let offset = null;
  let tours = 0;

  do {
    let url = 'https://api.airtable.com/v0/' + process.env.AIRTABLE_BASE + '/' +
      encodeURIComponent(table) + '?' + params;
    if (offset) { url += '&offset=' + encodeURIComponent(offset); }

    const r = await fetch(url, {
      headers: { Authorization: 'Bearer ' + process.env.AIRTABLE_TOKEN }
    });
    const data = await r.json().catch(() => ({}));

    if (!r.ok) {
      const err = new Error((data.error && data.error.message) || 'Airtable ' + r.status);
      err.detail = data;
      throw err;
    }

    (data.records || []).forEach(function (rec) { lignes.push(rec); });
    offset = data.offset || null;
    tours++;
  } while (offset && tours < 10);

  return lignes;
}

const txt = (v) => (v === undefined || v === null ? '' : String(v));

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return json(405, { erreur: 'Méthode non autorisée' });
  }

  const cle = event.headers['x-admin-key'] || event.headers['X-Admin-Key'] || '';
  if (!process.env.ADMIN_KEY || cle !== process.env.ADMIN_KEY) {
    return json(401, { erreur: 'Non autorisé' });
  }

  try {
    const [brutes, offres] = await Promise.all([
      lireTout(TABLE_CANDIDATURES, 'sort%5B0%5D%5Bfield%5D=' +
        encodeURIComponent('Reçue le') + '&sort%5B0%5D%5Bdirection%5D=desc'),
      lireTout(TABLE_OFFRES, 'fields%5B%5D=' + encodeURIComponent('Réf') +
        '&fields%5B%5D=' + encodeURIComponent('Intitulé'))
    ]);

    const parId = {};
    offres.forEach(function (o) {
      parId[o.id] = {
        ref: txt(o.fields['Réf']),
        intitule: txt(o.fields['Intitulé'])
      };
    });

    const candidatures = brutes.map(function (rec) {
      const f = rec.fields || {};
      const lien = Array.isArray(f['Offre']) ? f['Offre'][0] : null;
      const offre = lien && parId[lien] ? parId[lien] : { ref: '', intitule: '' };
      const cv = Array.isArray(f['CV']) && f['CV'][0] ? f['CV'][0] : null;

      return {
        id: rec.id,
        dossier: txt(f['N° dossier']),
        offreRef: offre.ref,
        offreIntitule: offre.intitule,
        nom: txt(f['Nom']),
        prenom: txt(f['Prénom']),
        email: txt(f['Email']),
        telephone: txt(f['Téléphone']),
        cvNom: cv ? txt(cv.filename) : '',
        cvUrl: cv ? txt(cv.url) : '',
        message: txt(f['Message']),
        statut: txt(f['Statut']),
        recueLe: txt(f['Reçue le']),
        consentement: f['Consentement RGPD'] === true,
        purgeLe: txt(f['Purge le']),
        decidePar: txt(f['Décidé par']),
        decideLe: txt(f['Décidé le']),
        motif: txt(f['Motif'])
      };
    });

    return json(200, { ok: true, total: candidatures.length, candidatures: candidatures });
  } catch (e) {
    return json(502, { erreur: 'Lecture Airtable refusée', detail: e.message });
  }
};
