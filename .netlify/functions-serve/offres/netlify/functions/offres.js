// netlify/functions/offres.js
var BASE = process.env.AIRTABLE_BASE;
var TOKEN = process.env.AIRTABLE_TOKEN;
var json = (code, body) => ({
  statusCode: code,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  body: JSON.stringify(body)
});
exports.handler = async (event) => {
  if (event.httpMethod !== "GET") return json(405, { error: "Methode non autorisee" });
  if (!BASE || !TOKEN) return json(500, { error: "Configuration serveur incomplete" });
  const url = new URL(`https://api.airtable.com/v0/${BASE}/OFFRES`);
  url.searchParams.set("filterByFormula", "{Statut}='Publi\xE9e'");
  url.searchParams.set("maxRecords", "50");
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (!res.ok) return json(502, { error: "Airtable a refuse la requete", status: res.status });
    const data = await res.json();
    const offres = (data.records || []).filter((r) => r.fields && r.fields["R\xE9f"]).map((r) => ({
      id: r.id,
      ref: r.fields["R\xE9f"] || "",
      intitule: r.fields["Intitul\xE9"] || "",
      contrat: r.fields["Contrat"] || "",
      lieu: r.fields["Lieu"] || "",
      resume: r.fields["R\xE9sum\xE9"] || "",
      missions: r.fields["Missions"] || "",
      profil: r.fields["Profil"] || "",
      publieeLe: r.fields["Publi\xE9e le"] || null
    }));
    return json(200, { offres });
  } catch (err) {
    return json(500, { error: "Erreur interne" });
  }
};
//# sourceMappingURL=offres.js.map
