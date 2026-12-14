# Plateforme de recrutement

Prototype de plateforme de candidature et de suivi de recrutement, conçu comme
cas d'usage d'un site à fort volume de candidatures (type parc de loisirs).

Objectif : réduire le délai de première réponse au candidat et supprimer les
tâches administratives répétitives du recruteur, sans automatiser la décision.

> **Statut : prototype fonctionnel**, réalisé dans le cadre d'un projet de fin
> d'études. Les limites connues sont documentées en fin de document.

---

## Le problème

Sur un recrutement à fort volume, le goulot d'étranglement n'est pas
l'attraction des candidats mais le traitement des dossiers. Chaque candidature
coûte du temps administratif à quelqu'un qui devrait être en train d'évaluer.
Résultat : les bons dossiers partent ailleurs avant d'avoir été lus, et le
candidat n'a aucune visibilité sur l'état de son dossier.

## Les quatre briques fonctionnelles

1. **Dépôt de candidature** — formulaire public, CV en pièce jointe, message de
   motivation, consentement RGPD explicite.
2. **Accusé de réception immédiat** — e-mail automatique contenant un numéro de
   dossier.
3. **Espace recruteur** — consultation des candidatures, du CV et du message de
   motivation, envoi d'une invitation à un entretien depuis la plateforme.
4. **Suivi candidat** — consultation de l'état du dossier sans création de compte.

## Stack

| Couche | Choix | Justification |
|---|---|---|
| Front | HTML / CSS / JS statique | Aucun build, déploiement immédiat, surface d'attaque minimale |
| Back | Netlify Functions (Node) | Colocation avec l'hébergement, pas de serveur à maintenir |
| Données | Airtable (3 tables) | Base relationnelle sans administration, lisible par un non-technique |
| Automatisations | Make (2 scénarios) | Envoi des e-mails transactionnels, hors du chemin critique |
| Chatbot | FAQ JSON + règles | Déterministe, testable, coût nul, aucune donnée envoyée à un tiers |

## Modèle de données

### `OFFRES`

| Champ | Type Airtable |
|---|---|
| `Réf` | Texte (champ principal) |
| `Intitulé` | Texte |
| `Contrat` | Sélection unique : `CDI`, `CDD`, `Alternance`, `Stage` |
| `Lieu` | Texte |
| `Résumé` | Texte long |
| `Missions` | Texte long |
| `Profil` | Texte long |
| `Statut` | Sélection unique : `Publiée`, `Clôturée`, `Brouillon` |
| `Publiée le` | Date (`JJ/MM/AAAA`, sans heure) |
| `PDF` | Pièce jointe |

### `CANDIDATURES`

| Champ | Type Airtable |
|---|---|
| `N° dossier` | Numérotation automatique (champ principal) |
| `Offre` | Lien vers `OFFRES` |
| `Nom` | Texte |
| `Prénom` | Texte |
| `Email` | E-mail |
| `Téléphone` | Téléphone |
| `CV` | Pièce jointe |
| `Message` | Texte long |
| `Statut` | Sélection unique : `Reçue`, `En étude`, `Entretien`, `Retenue`, `Refusée` |
| `Reçue le` | Date avec heure |
| `Consentement RGPD` | Case à cocher |
| `Purge le` | Formule |

### `ENTRETIENS`

| Champ | Type Airtable |
|---|---|
| `Réf` | Texte (champ principal) |
| `Candidature` | Lien vers `CANDIDATURES` |
| `Date et heure` | Date avec heure |
| `Durée` | Nombre |
| `Mode` | Sélection unique |
| `Statut` | Sélection unique |
| `Compte rendu` | Texte long |

## Flux d'une candidature

```
Candidat
  └─ formulaire public
       └─ Function candidature.js
            ├─ 1. écriture dans CANDIDATURES (Airtable)
            ├─ 2. appel du webhook Make (accusé de réception)
            └─ 3. réponse au candidat avec son numéro de dossier

Recruteur
  ├─ Function candidatures.js  → lecture des candidatures (espace recruteur)
  └─ Function invitation.js    → écriture ENTRETIENS + webhook Make

Candidat
  └─ Function suivi.js → vérification (N° dossier ET e-mail) → statut
```

## Décisions d'architecture

**La donnée s'écrit avant l'e-mail.** L'écriture Airtable précède l'appel au
webhook Make. Si l'automatisation tombe, la candidature est enregistrée et seul
l'accusé de réception est retardé. Aucune candidature n'est perdue à cause d'une
panne d'un service tiers.

**Le suivi exige deux facteurs.** La consultation du statut requiert le numéro
de dossier **et** l'adresse e-mail, et renvoie le même message d'échec quel que
soit le motif. C'est une décision de sécurité : elle empêche l'énumération des
dossiers par un tiers.

**Pas de LLM dans le chatbot.** Le périmètre de la FAQ est fermé, les questions
et les réponses sont connues. Un système à base de règles répond de façon
déterministe, donc testable, à coût nul, et sans transmettre de question de
candidat à un sous-traitant. La mention « Vous échangez avec un assistant
automatisé » est affichée dès le premier message, par choix de transparence.

**Filtrage côté serveur.** Les requêtes Airtable sont construites dans les
Functions, jamais dans le navigateur. Aucun jeton d'API n'est exposé au client.

**Protection XSS.** Les données candidates sont injectées via `textContent`,
jamais via `innerHTML`.

**Périmètre borné.** Deux scénarios d'automatisation actifs, quatre briques
fonctionnelles. Un prototype qui fait quatre choses correctement vaut mieux
qu'un prototype qui en promet douze.

## Limites connues

- **La clé d'administration est stockée en `sessionStorage`**, donc lisible par
  script en cas de faille XSS. Le correctif est un cookie `httpOnly` + `Secure`
  émis par une Function. Non implémenté à ce stade.
- **Aucun indicateur n'est instrumenté.** Le prototype n'a pas de ligne de base
  mesurée : les gains de délai de traitement ne sont pas quantifiés.
- **Pas de purge automatisée** des candidatures au-delà de la durée de
  conservation. Le champ `Purge le` calcule l'échéance, mais aucune tâche ne
  l'exécute.
- **Pas d'authentification forte** sur l'espace recruteur : une clé partagée,
  suffisante pour une démonstration, insuffisante en production.
- **SPF / DKIM / DMARC non configurés** sur le domaine d'envoi des e-mails.

## Installation locale

```bash
git clone https://github.com/desouzahugo1-arch/plateforme-recrutement.git
cd plateforme-recrutement
cp .env.example .env      # renseigner les valeurs
npx netlify dev
```

Variables d'environnement requises : `AIRTABLE_BASE`, `AIRTABLE_TOKEN`,
`ADMIN_KEY`, `MAKE_WEBHOOK_URL`. Aucune valeur n'est versionnée.

## Tests

```bash
node --test tests/
```

## Conformité

- Base légale du traitement : article 6.1.b du RGPD (exécution de mesures
  précontractuelles), le consentement n'étant pas libre en contexte de
  recrutement. La case à cocher atteste de l'information du candidat.
- Durée de conservation : 2 ans après le dernier contact, conformément aux
  recommandations de la CNIL en matière de recrutement.
- Aucune donnée personnelle n'est journalisée dans les Functions.
- Le chatbot à base de règles ne relève pas des obligations de transparence de
  l'AI Act applicables aux systèmes génératifs ; la mention d'automatisation est
  néanmoins affichée.

## Licence

MIT
