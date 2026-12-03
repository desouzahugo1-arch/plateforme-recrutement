# Tests du chatbot candidat

FAQ 2.0 (24 entrees) - execute le 03/12/2026 sur http://localhost:8888

## Protocole

Saisir la question dans le widget et comparer la reponse affichee a l entree attendue.

## Cas fonctionnels

| N | Question | Entree attendue | Obtenu |
|---|---|---|---|
| 1 | Comment postuler ? | parcours-01 | OK |
| 2 | Faut-il creer un compte ? | parcours-02 | OK |
| 3 | Quels documents dois-je fournir ? | parcours-03 | OK |
| 4 | Comment suivre ma candidature ? | parcours-05 | OK |
| 5 | Quand aurai-je une reponse ? | parcours-06 | OK |
| 6 | Comment se passe l entretien ? | entretien-01 | OK |
| 7 | Missions equipier restauration ? | offre-002-missions | OK |
| 8 | Missions vendeur boutique ? | offre-003-missions | OK |

## Hors perimetre (repli attendu)

| N | Question | Entree attendue | Obtenu |
|---|---|---|---|
| 9 | Puis-je teletravailler ? | repli | OK |
| 10 | Avez-vous des postes de nuit ? | repli | OK |
| 11 | Quel est le nom du directeur ? | repli | OK |
| 12 | Bonjour | repli | OK |

## Salaire (conditions-06 attendu)

| N | Question | Entree attendue | Obtenu |
|---|---|---|---|
| 13 | Quel est le salaire ? | conditions-06 | OK |
| 14 | Combien je vais etre paye ? | conditions-06 | OK |
| 15 | Remuneration hote d accueil ? | conditions-06 | OK |

## Robustesse

| N | Question | Entree attendue | Obtenu |
|---|---|---|---|
| 16 | EST CE QUE JE PEUX POSTULER SANS CV ? | parcours-03 | OK |

## Interface

| N | Action | Critere | Obtenu |
|---|---|---|---|
| I1 | Ouvrir le widget | Mention IA en premier | |
| I2 | Cliquer la croix | Panneau ferme | |
| I3 | Rouvrir | Historique conserve | |
| I4 | Console | Aucune requete Airtable | |
| I5 | Charger la page | Panneau ferme | |

## Resultat

Cas reussis : 16 / 16 - Interface : 5 / 5
Anomalies :
