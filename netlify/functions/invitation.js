'use strict';

const TABLE = 'CANDIDATURES';

const json = (code, obj) => ({
  statusCode: code,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  body: JSON.stringify(obj)
});

async function airtable(path, options) {
  options = options || {};
  const url = 'https://api.airtable.com/v0/' + process.env.AIRTABLE_BASE + '/'
    + encodeURIComponent(TABLE) + path;
  const r = await fetch(url, {
    method: options.method || 'GET',
    headers: Object.assign({
      Authorization: 'Bearer ' + process.env.AIRTABLE_TOKEN,
      'Content-Type': 'application/json'
    }, options.headers || {}),
    body: options.body
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error((data.error && data.error.message) || ('Airtable ' + r.status));
    err.detail = data;
    throw err;
  }
  return data;
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { erreur: 'Methode non autorisee' });

  const cle = event.headers['x-admin-key'] || event.headers['X-Admin-Key'] || '';
  if (!process.env.ADMIN_KEY || cle !== process.env.ADMIN_KEY) {
    return json(401, { erreur: 'Non autorise' });
  }

  let corps;
  try { corps = JSON.parse(event.body || '{}'); }
  catch (e) { return json(400, { erreur: 'Corps JSON invalide' }); }

  const id = String(corps.id || '').trim();
  const date = String(corps.date || '').trim();
  const heure = String(corps.heure || '').trim();
  const lieu = String(corps.lieu || '').trim();
  const message = String(corps.message || '').trim();
  const recruteur = String(corps.decidePar || '').trim();

  if (!id) return json(400, { erreur: 'Identifiant de candidature manquant' });
  if (!date) return json(400, { erreur: 'La date est obligatoire' });
  if (!heure) return json(400, { erreur: "L'heure est obligatoire" });
  if (!recruteur) return json(400, { erreur: 'Le nom du recruteur est obligatoire' });

  const webhook = process.env.MAKE_WEBHOOK_URL;
  console.log('[invitation] webhook =', webhook ? webhook.slice(0, 45) + '...' : 'ABSENT');
  if (!webhook) {
    return json(500, { erreur: 'MAKE_WEBHOOK_URL absente des variables environnement' });
  }

  try {
    const rec = await airtable('/' + encodeURIComponent(id));
    const f = rec.fields || {};
    const email = String(f['Email'] || '').trim();
    if (!email) return json(400, { erreur: "Ce candidat n'a pas d'adresse e-mail" });

    const envoi = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'invitation_entretien',
      id: id,
        dossier: f['N° dossier'] || '',
        prenom: f['Prénom'] || '',
        nom: f['Nom'] || '',
        email: email,
        date: date,
        heure: heure,
        lieu: lieu,
        message: message,
        recruteur: recruteur
      })
    });
    if (!envoi.ok) throw new Error('Webhook Make a repondu ' + envoi.status);

    const maj = await airtable('/' + encodeURIComponent(id), {
      method: 'PATCH',
      body: JSON.stringify({
        fields: {
          'Statut': 'Entretien',
          'Décidé par': recruteur,
          'Décidé le': new Date().toISOString(),
          'Motif': 'Invitation entretien ' + date + ' ' + heure
        }
      })
    });

    return json(200, { ok: true, statut: maj.fields && maj.fields['Statut'] });
  } catch (e) {
    return json(502, { erreur: "Envoi de l'invitation refuse", detail: e.message });
  }
};
