'use strict';

const TABLE_CANDIDATURES = 'CANDIDATURES';
const TABLE_OFFRES = 'OFFRES';

const json = (code, obj) => ({
  statusCode: code,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(obj)
});

const echapper = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

async function airtable(table, params, id) {
  let url = 'https://api.airtable.com/v0/' + process.env.AIRTABLE_BASE + '/' + encodeURIComponent(table);
  if (id) url += '/' + encodeURIComponent(id);
  if (params) url += '?' + params;

  const r = await fetch(url, { headers: { Authorization: 'Bearer ' + process.env.AIRTABLE_TOKEN } });
  const data = await r.json().catch(() => ({}));

  if (!r.ok) {
    const err = new Error((data.error && data.error.message) || 'Airtable ' + r.status);
    err.detail = data;
    throw err;
  }
  return data;
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { erreur: 'Methode non autorisee' });

  let corps = {};
  try { corps = JSON.parse(event.body || '{}'); } catch (e) { return json(400, { erreur: 'Requete invalide' }); }

  // Le candidat saisit "10" ; on tolere aussi "CAND-010" ou "010".
  const dossier = String(corps.dossier || '').trim().toUpperCase()
    .replace(/^CAND[-\s]*/, '')
    .replace(/^0+(?=\d)/, '');
  const email = String(corps.email || '').trim().toLowerCase();

  if (!dossier || !email) return json(400, { erreur: 'Numero de dossier et adresse e-mail requis.' });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(400, { erreur: 'Adresse e-mail invalide.' });

  // N° dossier est une numerotation automatique : comparaison numerique.
  const formule = /^\d+$/.test(dossier)
    ? "AND({N° dossier}=" + Number(dossier) + ", LOWER({Email})='" + echapper(email) + "')"
    : "AND({N° dossier}='" + echapper(dossier) + "', LOWER({Email})='" + echapper(email) + "')";

  try {
    const data = await airtable(TABLE_CANDIDATURES, 'maxRecords=1&filterByFormula=' + encodeURIComponent(formule));
    const rec = (data.records || [])[0];

    if (!rec) return json(404, { erreur: 'Aucune candidature ne correspond a ces informations.' });

    let offre = '';
    const lien = rec.fields['Offre'];
    if (Array.isArray(lien) && lien[0]) {
      try {
        const o = await airtable(TABLE_OFFRES, '', lien[0]);
        offre = (o.fields && o.fields['Intitulé']) || '';
      } catch (e) {
        offre = '';
      }
    }

    return json(200, {
      dossier: rec.fields['N° dossier'] || dossier,
      statut: rec.fields['Statut'] || 'Recue',
      offre: offre,
      recue_le: rec.fields['Reçue le'] || ''
    });
  } catch (e) {
    console.error('[suivi] erreur Airtable :', e.message);
    return json(500, { erreur: 'Service momentanement indisponible. Reessayez plus tard.' });
  }
};
