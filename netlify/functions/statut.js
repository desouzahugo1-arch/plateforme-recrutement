'use strict';

const STATUTS = ['Reçue', 'En étude', 'Entretien', 'Retenue', 'Refusée'];
const TABLE = 'CANDIDATURES';

const json = (code, obj) => ({
  statusCode: code,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(obj)
});

async function airtable(chemin, options = {}) {
  const url = 'https://api.airtable.com/v0/' + process.env.AIRTABLE_BASE + '/' +
    encodeURIComponent(TABLE) + chemin;
  const r = await fetch(url, {
    ...options,
    headers: {
      Authorization: 'Bearer ' + process.env.AIRTABLE_TOKEN,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error((data.error && data.error.message) || 'Airtable ' + r.status);
    err.detail = data;
    throw err;
  }
  return data;
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return json(405, { erreur: 'Méthode non autorisée' });
  }

  const cle = event.headers['x-admin-key'] || event.headers['X-Admin-Key'] || '';
  if (!process.env.ADMIN_KEY || cle !== process.env.ADMIN_KEY) {
    return json(401, { erreur: 'Non autorisé' });
  }

  let corps;
  try {
    corps = JSON.parse(event.body || '{}');
  } catch (e) {
    return json(400, { erreur: 'Corps JSON invalide' });
  }

  const statut = String(corps.statut || '').trim();
  const motif = String(corps.motif || '').trim();
  const decidePar = String(corps.decidePar || '').trim();
  const id = String(corps.id || '').trim();
  const dossier = String(corps.dossier || '').trim();

  if (STATUTS.indexOf(statut) === -1) {
    return json(400, { erreur: 'Statut inconnu. Valeurs acceptées : ' + STATUTS.join(', ') });
  }
  if (!decidePar) {
    return json(400, { erreur: 'Le nom du recruteur est obligatoire' });
  }
  if (statut !== 'Reçue' && !motif) {
    return json(400, { erreur: 'Un motif est obligatoire pour ce statut' });
  }
  if (!id && !dossier) {
    return json(400, { erreur: 'Identifiant de candidature manquant' });
  }

  try {
    let recordId = id;

    if (!recordId) {
      const formule = '{N° dossier}=' + Number(dossier);
      const recherche = await airtable('?maxRecords=1&filterByFormula=' + encodeURIComponent(formule));
      if (!recherche.records || recherche.records.length === 0) {
        return json(404, { erreur: 'Candidature introuvable' });
      }
      recordId = recherche.records[0].id;
    }

    const champs = {
      'Statut': statut,
      'Décidé par': decidePar,
      'Décidé le': new Date().toISOString(),
      'Motif': motif
    };

    const maj = await airtable('/' + recordId, {
      method: 'PATCH',
      body: JSON.stringify({ fields: champs })
    });

    return json(200, {
      ok: true,
      dossier: maj.fields['N° dossier'],
      statut: maj.fields['Statut'],
      decidePar: maj.fields['Décidé par'],
      decideLe: maj.fields['Décidé le'],
      motif: maj.fields['Motif']
    });
  } catch (e) {
    return json(502, { erreur: 'Écriture Airtable refusée', detail: e.message });
  }
};
