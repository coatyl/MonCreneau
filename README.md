# MonCréneau

Projet n°5, Développement Web : Système de Gestion de Rendez-vous Médicaux. Un patient réserve un créneau libre chez un médecin et reçoit une confirmation en PDF.

Serveur : Node.js, Express et TypeScript. Pages : HTML, CSS et JavaScript. Base de données : MySQL.

## Installation

Il faut Node.js 22.18 ou plus et MySQL (XAMPP).

1. Dans phpMyAdmin, importer `database/schema.sql` (il crée la base), puis `database/seed.sql` (les données de départ).
2. Copier `.env.example` sous le nom `.env`. Y vérifier le port MySQL (3306 sur la plupart des PC) et changer `JWT_SECRET`.
3. Dans le dossier du projet :

```
npm install
node server/server.ts
```

4. Ouvrir http://localhost:3000. Le mot de passe de tous les comptes de démonstration est `password` :

| Rôle | E-mail |
|---|---|
| Patient | `patient@cabinet.test` |
| Médecin | `doctor@cabinet.test` |
| Administrateur | `admin@cabinet.test` |

Les créneaux de départ sont créés pour le lendemain de l'import. Pour repartir de zéro : supprimer la base `rendez_vous_medicaux`, puis importer à nouveau les deux fichiers.

## Où trouver quoi

| Fichier | Rôle |
|---|---|
| `server/server.ts` | démarre le serveur et relie les routes |
| `server/routes` | l'API REST, un fichier par sujet |
| `server/session.ts` | le JWT et les rôles |
| `server/validation.ts` | la vérification des données reçues |
| `server/db.ts` | les requêtes SQL |
| `server/errors.ts` | les codes HTTP et les messages d'erreur |
| `server/pdf.ts` | la confirmation en PDF |
| `server/types.ts` | les types TypeScript |
| `public` | les pages, le style et le JavaScript du navigateur |
| `database` | les tables et les données de départ |

## API

| Méthode et adresse | Qui | Rôle |
|---|---|---|
| `POST /api/auth/register` | tous | créer un compte patient |
| `POST /api/auth/login` | tous | se connecter |
| `POST /api/auth/logout` | tous | se déconnecter |
| `GET /api/auth/me` | connecté | savoir qui est connecté |
| `GET /api/doctors?search=cardio` | connecté | chercher un médecin |
| `GET /api/doctors/1/slots` | connecté | ses créneaux libres |
| `GET /api/appointments` | patient | ses rendez-vous |
| `POST /api/appointments` | patient | réserver |
| `PUT /api/appointments/1` | médecin | terminer un rendez-vous |
| `DELETE /api/appointments/1` | personnes concernées | annuler |
| `GET /api/appointments/1/confirmation.pdf` | personnes concernées | la confirmation |
| `GET /api/planning` | médecin | son planning |
| `POST /api/planning` | médecin | ajouter un créneau |
| `DELETE /api/planning/1` | médecin | supprimer un créneau libre |
| `GET /api/admin/stats` | administrateur | les statistiques |

Vérifier les types : `npm run check`.
