# Rail Road API

API REST backend simulant un système de gestion ferroviaire — gares, trains, utilisateurs et réservations de billets avec contrôle d'accès par rôles.

**Stack :** Node.js · Express.js v5 · MySQL 8 · Prisma ORM · JWT · Docker

---

## Fonctionnalités

- Authentification JWT (inscription / connexion)
- Contrôle d'accès par rôles : `user`, `employee`, `admin`
- CRUD complet : gares, trains, utilisateurs, réservations
- Upload et redimensionnement d'images (Multer + Sharp)
- Réservation avec code de billet unique et statuts (`valid` / `used` / `cancelled`)
- Documentation interactive Swagger sur `/docs`
- Tests d'intégration (Jest + Supertest)
- Déploiement Docker multi-stage (dev / prod)

---

## Endpoints principaux

| Méthode | Route | Accès | Description |
|--------|-------|-------|-------------|
| POST | `/auth/register` | Public | Créer un compte |
| POST | `/auth/login` | Public | Se connecter (retourne un JWT) |
| GET | `/me` | Authentifié | Profil de l'utilisateur connecté |
| PATCH | `/me` | Authentifié | Modifier son pseudo ou mot de passe |
| DELETE | `/me` | Authentifié | Supprimer son compte |
| GET | `/users` | Admin | Lister les utilisateurs |
| PUT/DELETE | `/users/:id` | Admin | Modifier / supprimer un utilisateur |
| GET | `/stations` | Public | Lister les gares |
| POST | `/stations` | Admin | Créer une gare (avec image) |
| PATCH/DELETE | `/stations/:id` | Admin | Modifier / supprimer une gare |
| GET | `/trains` | Public | Lister les trains |
| POST | `/trains` | Employee / Admin | Créer un train |
| PATCH/DELETE | `/trains/:id` | Employee / Admin | Modifier / supprimer un train |
| GET | `/bookings` | Authentifié | Voir ses réservations |
| POST | `/bookings` | Authentifié | Réserver un billet |
| DELETE | `/bookings/:id` | Authentifié | Annuler une réservation |
| GET | `/health` | Public | État du service |

---

## Installation

### Prérequis

- [Docker](https://www.docker.com/) & Docker Compose
- Ports libres : `3000` (API), `3306` (MySQL)

### 1. Cloner le projet

```bash
git clone https://github.com/NarththananSivanathan/RailRoadAPI.git
cd RailRoadAPI
```

### 2. Configurer les variables d'environnement

```bash
cp .env.example .env
```

Renseigner les valeurs dans `.env` (voir `.env.example` pour les variables requises).

### 3. Lancer en développement

```bash
docker compose --profile dev up -d --build
```

### 4. Appliquer les migrations

```bash
docker compose exec api npx prisma migrate deploy
```

### 5. Initialiser les données (optionnel)

> Les variables `PASSWORD_ADMIN`, `PASSWORD_EMPLOYEE` et `PASSWORD_USER` dans `.env` doivent être renseignées (8 caractères minimum) avant de lancer cette commande.

```bash
docker compose exec api node prisma/seed.js
```

Comptes créés :

| Email | Rôle |
|-------|------|
| admin2@example.com | admin |
| employee@example.com | employee |
| user@example.com | user |

---

## Lancer en production

```bash
docker compose --profile prod up -d --build
```

---

## Tests

```bash
docker compose exec api npm test
```

---

## Documentation API

Swagger UI disponible sur : [http://localhost:3000/docs](http://localhost:3000/docs)

---

## Structure du projet

```
src/
├── app.js              # Configuration Express et middlewares
├── server.js           # Point d'entrée
├── prisma.js           # Client Prisma singleton
├── routes/             # Handlers des endpoints
├── middleware/         # Auth JWT, validation, upload
├── models/             # Couche d'accès aux données
├── validation/         # Schémas Joi
└── docs/               # Documentation OpenAPI
prisma/
├── schema.prisma       # Schéma de la base de données
├── migrations/         # Historique des migrations
└── seed.js             # Données initiales
tests/                  # Tests d'intégration (Jest + Supertest)
```