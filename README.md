````markdown
# Journal App — Backend API

[![Backend CI](https://github.com/sohamCodes9161/journal-app-backend/actions/workflows/ci.yml/badge.svg)](https://github.com/sohamCodes9161/journal-app-backend/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

RESTful backend service powering the **Journal App** — a privacy-first personal journaling, intentional task execution, and behavioral analytics platform. Built with **Node.js (ES Modules)**, **Express 5**, **MongoDB Atlas / Mongoose 9**, **dual-cookie & Bearer JWT authentication**, and **AES-256-CBC encryption at rest**.

- **Live Web App:** [journal-app-frontend-two.vercel.app](https://journal-app-frontend-two.vercel.app/app)
- **Production API:** [journal-app-backend-m6ki.onrender.com](https://journal-app-backend-m6ki.onrender.com)
- **Frontend Repository:** [sohamCodes9161/journal-app-frontend](https://github.com/sohamCodes9161/journal-app-frontend)

---

## ✨ Key Capabilities & Architecture

### 🏛️ Layered Modular Architecture

Each domain module (`auth`, `journal`, `todo`, `analysis`, `media`) follows a strict separation of concerns:
`Routes` → `Middleware (Auth / Zod Validation / Multer)` → `Controllers` → `Services` → `Repositories & Authorization Guards` → `Mongoose Models`

### 🔐 Authentication & Session Management (`src/modules/auth`)

- **Dual-Token JWT Strategy:** Issues HTTP-only `accessToken` and `refreshToken` cookies (`sameSite: "lax"`, `secure: true`) while also returning `accessToken` in JSON for `Authorization: Bearer` clients.
- **Password & Account Security:** Passwords hashed with `bcryptjs`; user profile and avatar uploads handled via `Multer` memory storage and `Cloudinary`.
- **Hardened Express Pipeline:** Configured with `Helmet` security headers, allowlisted `CORS` origins (`localhost:5173` and Vercel deployments), `cookie-parser`, `express-rate-limit`, centralized `ApiError`/`ApiResponse` wrappers, and a global error handler (`error.middleware.js`).

### 🔒 End-to-End Storage Privacy (`src/utils/encryption.js` & `src/modules/journal`)

- **AES-256-CBC Encryption at Rest:** Before persisting any journal entry to MongoDB, rich-text TipTap JSON content is encrypted using Node's native `crypto` module (`aes-256-cbc`) with a unique 16-byte random Initialization Vector (`iv`) per entry and a 32-byte `AES_SECRET_KEY`.
- **Ownership & Serialization:** Dedicated `journal.authorization.js` and `journal.serializer.js` ensure users can only access their own records and decrypt content on authorized reads.
- **Rich Journal Metadata:** Supports 9 mood states (`happy`, `sad`, `neutral`, `anxious`, `excited`, `angry`, `grateful`, `tired`, `reflective`), categories, tags, drafts, and per-entry canvas styling (`themePreset` and `layoutWidth`).

### 🎯 Intentional Task Execution (`src/modules/todo`)

- **Time-Horizon Planning:** Organizes intentions across `today`, `week`, and `later` horizons with `isPinned` North Star prioritization.
- **Query Filtering & Ownership:** Dedicated `todo.query.js` and `todo.authorization.js` with full CRUD support plus bulk cleanup of completed intentions (`DELETE /api/v1/todos/completed`).

### 📊 Behavioral & Workspace Analytics (`src/modules/analysis`)

Multi-stage MongoDB aggregation pipelines (`computeWorkspaceAnalytics`) synthesize task execution and journaling habits over `week` (7-day) or `month` (30-day) windows:

- **Execution & North Star Rates:** Computes overall intention completion percentage and pinned priority completion percentage.
- **Task Decay Rate (Velocity Lifespan):** Calculates average turnaround time in days between `createdAt` and `completedAt`.
- **Spatial Burden Distribution:** Aggregates active `pending` workload across `today`, `week`, and `later` buckets.
- **Mindset & Timeline Sync Matrix:** Merges daily completed task counts with published journal entries (`isDraft: false`), dominant mood frequencies, and average word counts.

### 🖼️ Cloud Media Management (`src/modules/media`)

- Authenticated image upload and asset tracking backed by `Multer v2` and `Cloudinary v2`.

---

## 🛠️ Tech Stack

| Layer                     | Technologies                                                                                                       |
| :------------------------ | :----------------------------------------------------------------------------------------------------------------- |
| **Runtime & Framework**   | Node.js (ESM), Express 5.2                                                                                         |
| **Database & ODM**        | MongoDB Atlas, Mongoose 9.6                                                                                        |
| **Security & Auth**       | `jsonwebtoken`, `bcryptjs`, Node `crypto` (`aes-256-cbc`), `helmet`, `cors`, `cookie-parser`, `express-rate-limit` |
| **Request Validation**    | Zod 4                                                                                                              |
| **Media & Cloud Storage** | Multer 2, Cloudinary 2                                                                                             |
| **Testing & CI/CD**       | Vitest, Supertest, GitHub Actions (with MongoDB 7 service container), Render                                       |
| **Code Quality**          | ESLint 9, Prettier 3                                                                                               |

---

## 📁 Project Structure

```text
backend/
├── .github/
│   └── workflows/
│       └── ci.yml                  # GitHub Actions CI (ESLint + Vitest + MongoDB 7)
├── src/
│   ├── config/
│   │   ├── cloudinary.js           # Cloudinary SDK configuration
│   │   ├── db.js                   # MongoDB Atlas connection handler
│   │   └── env.js                  # Fail-fast environment variable validation
│   ├── middleware/
│   │   ├── auth.middleware.js      # JWT cookie & Bearer token verification
│   │   ├── error.middleware.js     # Centralized JSON error responder
│   │   ├── multer.middleware.js    # Multipart file upload configuration
│   │   └── validate.middleware.js  # Zod schema validation middleware
│   ├── models/
│   │   ├── JournalEntry.js         # Encrypted journal schema (iv + encryptedData)
│   │   └── User.js                 # User credentials, settings & refresh token schema
│   ├── modules/
│   │   ├── analysis/               # Workspace analytics controller, routes & aggregation service
│   │   ├── auth/                   # Controller, repository, routes, service, utils & validator
│   │   ├── journal/                # Authorization, controller, repository, routes, serializer, service & validation
│   │   ├── media/                  # Cloudinary upload controller, model, repository, routes & service
│   │   └── todo/                   # Authorization, controller, model, query builder, repository, routes & service
│   ├── routes/
│   │   └── v1/
│   │       └── index.js            # Versioned API router (/api/v1)
│   ├── utils/
│   │   ├── ApiError.js             # Custom operational HTTP error class
│   │   ├── ApiResponse.js          # Standardized JSON response envelope
│   │   ├── asyncHandler.js         # Express async error wrapper
│   │   └── encryption.js           # AES-256-CBC encrypt & decrypt helpers
│   ├── validators/
│   │   └── auth.validation.js      # Register & login Zod schemas
│   ├── app.js                      # Express middleware & route mounting
│   └── server.js                   # DB bootstrap & HTTP listener
├── test/
│   ├── setup.js                    # Isolated test DB lifecycle hooks
│   ├── auth.test.js                # Auth register, login, refresh, logout & guards
│   ├── journal.test.js             # Journal CRUD & AES-256 encryption verification
│   ├── todos.test.js               # Authenticated intention CRUD tests
│   └── analysis.service.test.js    # MongoDB aggregation pipeline integration tests
├── eslint.config.js
├── vitest.config.js
├── package.json
└── LICENSE
```
````

---

## 🔗 API Reference (`/api/v1`)

### Health & API Index

| Method | Endpoint  | Auth   | Description                                             |
| ------ | --------- | ------ | ------------------------------------------------------- |
| `GET`  | `/api/v1` | Public | Returns API version (`1.0.0`) and available route index |

### Authentication (`/api/v1/auth`)

| Method  | Endpoint                     | Auth     | Description                                                     |
| ------- | ---------------------------- | -------- | --------------------------------------------------------------- |
| `POST`  | `/api/v1/auth/register`      | Public   | Register a new user (`username`, `email`, `password`)           |
| `POST`  | `/api/v1/auth/login`         | Public   | Authenticate user, set HTTP-only cookies & return `accessToken` |
| `GET`   | `/api/v1/auth/me`            | Required | Retrieve currently authenticated user profile                   |
| `POST`  | `/api/v1/auth/refresh-token` | Cookie   | Rotate access & refresh tokens using `refreshToken` cookie      |
| `POST`  | `/api/v1/auth/logout`        | Required | Revoke session and clear `accessToken` & `refreshToken` cookies |
| `PATCH` | `/api/v1/auth/settings`      | Required | Update user profile details and optional `avatar` file upload   |

### Journals (`/api/v1/journals`)

| Method   | Endpoint                      | Auth     | Description                                     |
| -------- | ----------------------------- | -------- | ----------------------------------------------- |
| `POST`   | `/api/v1/journals`            | Required | Create and AES-256 encrypt a new journal entry  |
| `GET`    | `/api/v1/journals`            | Required | List authenticated user's journal entries       |
| `GET`    | `/api/v1/journals/:journalId` | Required | Fetch and decrypt a single journal entry by ID  |
| `PATCH`  | `/api/v1/journals/:journalId` | Required | Update and re-encrypt an existing journal entry |
| `DELETE` | `/api/v1/journals/:journalId` | Required | Permanently delete a journal entry              |

### Intentions / Todos (`/api/v1/todos`)

| Method   | Endpoint                  | Auth     | Description                                                    |
| -------- | ------------------------- | -------- | -------------------------------------------------------------- |
| `POST`   | `/api/v1/todos`           | Required | Create a new intention with horizon (`today`, `week`, `later`) |
| `GET`    | `/api/v1/todos`           | Required | List all intentions for the authenticated user                 |
| `GET`    | `/api/v1/todos/:todoId`   | Required | Get a single intention by ID                                   |
| `PATCH`  | `/api/v1/todos/:todoId`   | Required | Update intention status, horizon, or `isPinned` priority       |
| `DELETE` | `/api/v1/todos/completed` | Required | Bulk delete all completed intentions                           |
| `DELETE` | `/api/v1/todos/:todoId`   | Required | Delete a specific intention by ID                              |

### Analytics & Media (`/api/v1/analytics`, `/api/v1/media`)

| Method         | Endpoint                      | Auth     | Description                                   |
| -------------- | ----------------------------- | -------- | --------------------------------------------- | --------------------------------------------------------------------------- |
| `GET`          | `/api/v1/analytics?range=week | month`   | Required                                      | Compute execution velocity, North Star rate, spatial burden & mood timeline |
| `POST` / `GET` | `/api/v1/media`               | Required | Upload and manage media assets via Cloudinary |

---

## 🚀 Local Setup & Installation

### Prerequisites

- **Node.js** `>= 20.x`
- **MongoDB** (MongoDB Atlas URI or local MongoDB instance)
- **Cloudinary** account credentials

### Steps

1. **Clone the repository and install dependencies:**

```bash
git clone [https://github.com/sohamCodes9161/journal-app-backend.git](https://github.com/sohamCodes9161/journal-app-backend.git)
cd journal-app-backend
npm install

```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and populate all required values (`src/config/env.js` validates these on startup):

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/journal_app
JWT_ACCESS_SECRET=your_strong_jwt_access_secret
JWT_REFRESH_SECRET=your_strong_jwt_refresh_secret
AES_SECRET_KEY=exactly_32_character_secret_key!
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

```

> **Note:** `AES_SECRET_KEY` must be **32 bytes (32 ASCII characters)** for `aes-256-cbc`.

3. **Start the development server:**

```bash
npm run dev

```

---

## 🧪 Testing & CI/CD

- **Integration Testing:** Uses **Vitest** and **Supertest** (`test/*.test.js`). Locally, tests connect to an isolated `journal_app_test` database on your configured MongoDB instance so production data is never touched.
- **GitHub Actions CI (`.github/workflows/ci.yml`):** Automatically runs `npm run lint` and `npm test` against a containerized **MongoDB 7** service on every push and pull request to `main`.
- **Deployment:** Hosted on **Render** at `https://journal-app-backend-m6ki.onrender.com`.

### Available Scripts

| Command          | Description                                        |
| ---------------- | -------------------------------------------------- |
| `npm run dev`    | Starts the API server with `nodemon` hot-reloading |
| `npm start`      | Starts the production Node.js server               |
| `npm test`       | Runs all Vitest + Supertest integration tests      |
| `npm run lint`   | Runs ESLint across the codebase                    |
| `npm run format` | Formats files using Prettier                       |

---

## 📄 License

This project is licensed under the MIT License.

```

---
```
