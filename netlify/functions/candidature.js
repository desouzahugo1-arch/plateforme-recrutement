const BASE = process.env.AIRTABLE_BASE;
const TOKEN = process.env.AIRTABLE_TOKEN;

const json = (code, body) => ({
  statusCode: code,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body),
});

const MAX_OCTETS = 3 * 1024 * 1024;
const TYPES_OK = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Methode non autorisee' });
  if (!BASE || !TOKEN) return json(500, { error: 'Configuration serveur incomplete' });

  let body;
  try {
    const brut = event.isBase64Encoded
      ? Buffer.from(event.body, 'base64').toString('utf8')
      : event.body;
    body = JSON.parse(brut || '{}');
  } catch (e) {
    return json(400, { error: 'Corps de requete invalide' });
  }

  const ref = String(body.offre || '').trim();
  const prenom = String(body.prenom || '').trim();
  const nom = String(body.nom || '').trim();
  const email = String(body.email || '').trim();
  const telephone = String(body.telephone || '').trim();
  const ville = String(body.ville || '').trim();
  const motivation = String(body.motivation || '').trim();
  const consentement = body.consentement === true;
  const cv = body.cv || null;

  if (!ref) return json(400, { error: 'Offre manquante' });
  if (!prenom || !nom) return json(400, { error: 'Nom et prenom obligatoires' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json(400, { error: 'Adresse e-mail invalide' });
  if (!consentement) return json(400, { error: 'Consentement RGPD requis' });
  if (!cv || !cv.nom || !cv.type || !cv.contenu) return json(400, { error: 'CV obligatoire' });
  if (!TYPES_OK.includes(cv.type)) return json(400, { error: 'Format de CV non accepte (PDF, DOC, DOCX)' });

  const octets = Math.floor(cv.contenu.length * 3 / 4);
  if (octets > MAX_OCTETS) return json(400, { error: 'CV trop volumineux (3 Mo maximum)' });

  const auth = { Authorization: `Bearer ${TOKEN}` };

  try {
    const urlOffre = new URL(`https://api.airtable.com/v0/${BASE}/OFFRES`);
    urlOffre.searchParams.set('filterByFormula', `{Réf}='${ref.replace(/'/g, "")}'`);
    urlOffre.searchParams.set('maxRecords', '1');
    const resOffre = await fetch(urlOffre, { headers: auth });
    if (!resOffre.ok) return json(502, { error: 'Lecture des offres impossible' });
    const offre = ((await resOffre.json()).records || [])[0];
    if (!offre) return json(404, { error: 'Offre introuvable' });

    const champs = {
      'Offre': [offre.id],
      'Nom': nom,
      'Prénom': prenom,
      'Email': email,
      'Message': ville ? motivation + '\n\nVille de residence : ' + ville : motivation,
      'Statut': 'Reçue',
      'Reçue le': new Date().toISOString(),
      'Consentement RGPD': true,
    };
    if (telephone) champs['Téléphone'] = telephone;

    const resCreate = await fetch(`https://api.airtable.com/v0/${BASE}/CANDIDATURES`, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ records: [{ fields: champs }], typecast: true }),
    });
    if (!resCreate.ok) {
      console.error('Creation refusee', resCreate.status, await resCreate.text());
      return json(502, { error: 'Enregistrement de la candidature impossible', status: resCreate.status });
    }
    const cree = (await resCreate.json()).records[0];

    const resCv = await fetch(
      `https://content.airtable.com/v0/${BASE}/${cree.id}/CV/uploadAttachment`,
      {
        method: 'POST',
        headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentType: cv.type, filename: cv.nom, file: cv.contenu }),
      }
    );
    if (!resCv.ok) {
      console.error('Upload CV refuse', resCv.status, await resCv.text());
      await fetch(`https://api.airtable.com/v0/${BASE}/CANDIDATURES/${cree.id}`, {
        method: 'DELETE',
        headers: auth,
      });
      return json(502, { error: 'Envoi du CV impossible, candidature annulee' });
    }

    try {
      const rWh = await fetch(process.env.MAKE_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'accuse_reception',
          dossier: cree.fields['N° dossier'] || cree.id,
          prenom: prenom,
          nom: nom,
          email: email,
          offre: (offre[0] && offre[0].fields && offre[0].fields['Intitulé']) || ''
        })
      });
      console.log('[candidature] webhook accuse =', rWh.status);
    } catch (e) {
      console.error('[candidature] webhook accuse echoue :', e.message);
    }
    return json(201, {
      reference: cree.fields['N° dossier'] || cree.id,
      id: cree.id,
    });
  } catch (err) {
    console.error('Erreur', err);
    return json(500, { error: 'Erreur interne' });
  }
};
