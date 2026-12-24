# SecureCloud

SecureCloud is an MCA Distributed Systems and Cloud Computing project that provides authenticated file storage, sharing, version history, and administrative oversight. The React/Vite client communicates with an Express API. MongoDB stores users, file metadata, sharing permissions, versions, and activity events; private Supabase Storage holds file binaries.

> **Implementation status:** This documentation reflects the repository inspected on 2026-11-03. It is not a claim of production deployment or independent cloud-security certification. See the detailed guides for known limitations and manual verification requirements.

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Requirements](#requirements)
- [Installation](#installation)
- [Run Locally](#run-locally)
- [Health Check](#health-check)
- [Test and Build](#test-and-build)
- [API Overview](#api-overview)
- [Security Notes](#security-notes)
- [Project Structure](#project-structure)
- [Documentation Set](#documentation-set)
- [Troubleshooting](#troubleshooting)

## Features

- Registration, login, logout, and persistent server-side sessions.
- Private file upload, owner-scoped listing, preview, download, and deletion.
- Read and download sharing permissions, expiry choices, and manual revocation.
- File version history, version-specific preview/download, and owner restoration.
- Admin statistics, paginated/searchable user management, account activation, and activity logs.
- Responsive React interface, persistent light/dark theme, and PDF.js-based preview.
- Mocked automated tests for login account status, file access permissions, versions, expiry, revocation, restoration, and upload-update failure handling.

## Architecture

```mermaid
flowchart LR
  Browser[React + Vite client] -->|HTTPS / JSON / multipart + session cookie| API[Express API]
  API --> Auth[Authentication and authorization middleware]
  API --> Mongo[(MongoDB Atlas: users, metadata, versions, shares, activity)]
  API -->|server-side service role; private bucket operations| Storage[(Supabase private Storage)]
  API -->|short-lived signed URL| Browser
```

The frontend uses relative `/api/...` paths. Vite’s development proxy forwards `/api` requests to `http://localhost:3000`. The Express server defaults to port `3000` or uses `PORT`.

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | React, JavaScript, Vite, React-PDF, PDF.js |
| Backend | Node.js, Express.js |
| Metadata database | MongoDB Atlas through Mongoose |
| File binary storage | Supabase Storage, private bucket |
| Authentication | `express-session`, MongoDB-backed `connect-mongo`, bcrypt |
| Validation/security middleware | `validator`, Helmet, CORS configuration, rate limiting, Multer |
| Tests | Node.js built-in `node:test` and `node:assert` with module/service mocks |

See [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md), [DATABASE_DOCUMENTATION.md](DATABASE_DOCUMENTATION.md), and [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for details.

## Requirements

- Node.js compatible with the installed package versions and npm.
- MongoDB Atlas database/user with the permissions needed by the app and session store.
- Supabase project with a **private** Storage bucket.
- A browser with JavaScript enabled.

Exact minimum Node version is not pinned in the root package manifest; confirm it for the target deployment environment.

## Installation

Install backend dependencies from the repository root:

```bash
npm install
```

Install frontend dependencies separately:

```bash
cd client
npm install
```

Create a local `.env` from `.env.example`, then fill it in locally. **Never paste credentials into source code, issue trackers, documentation, or chat.** Keep `.env` untracked; the root `.gitignore` excludes it.

Required/recognized environment variable names in source and the example template:

```text
PORT
MONGODB_URI
SESSION_SECRET
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
SUPABASE_BUCKET
CLIENT_ORIGIN
NODE_ENV
```

No values are included here. `SESSION_SECRET`, `MONGODB_URI`, and the Supabase service-role key are sensitive. The service-role key must remain server-side.

## Run Locally

Start the backend from the repository root:

```bash
npm start
```

Development watch mode:

```bash
npm run dev
```

Start the frontend in a second terminal:

```bash
cd client
npm run dev
```

Open the local URL printed by Vite. Its `/api` proxy expects the backend at `http://localhost:3000`; if the backend port is changed, update the Vite proxy configuration accordingly. The server requires `SESSION_SECRET` and a successful MongoDB connection before listening.

## Health Check

```text
GET http://localhost:3000/api/health
```

The expected response is a simple service status object. It does not test Supabase bucket access or every API feature.

## Test and Build

Backend tests, from the root:

```bash
npm test
```

Focused file/version test:

```bash
node --test test/file-version-sharing.test.js
```

Frontend lint and production build, from `client/`:

```bash
npm run lint
npm run build
```

The automated tests use mocks and do not prove that live Atlas, Supabase, browser cookies, or provider-issued URLs work. The current build emits a non-blocking large-chunk warning related to the PDF.js worker.

## API Overview

All file routes require authentication. Admin routes require authentication followed by admin-role authorization.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register a normal account |
| POST | `/api/auth/login` | Authenticate and create session |
| POST | `/api/auth/logout` | Destroy session |
| GET | `/api/auth/me` | Return current public user |
| POST | `/api/files` | Upload file (`multipart` field `file`) |
| GET | `/api/files` | List owned file metadata |
| GET | `/api/files/shared` | List active shares for current user |
| GET | `/api/files/:id/preview` | Create short-lived PDF preview URL |
| GET | `/api/files/:id/download` | Create short-lived authorized download URL |
| DELETE | `/api/files/:id` | Delete owned file and metadata |
| POST | `/api/files/:id/share` | Share with registered user |
| DELETE | `/api/files/:id/share/:userId` | Revoke a share |
| POST | `/api/files/:id/versions` | Upload a new owner-only version |
| GET | `/api/files/:id/versions` | List versions for owner or active share |
| GET | `/api/files/:id/versions/:versionNumber/preview` | Preview an authorized PDF version |
| GET | `/api/files/:id/versions/:versionNumber/download` | Download an authorized version |
| PATCH | `/api/files/:id/versions/:versionNumber/restore` | Restore a version (owner only) |
| GET | `/api/admin/stats` | Admin statistics |
| GET | `/api/admin/users` | Admin user listing/search/pagination |
| PATCH | `/api/admin/users/:id/status` | Admin account activation status |
| GET | `/api/admin/activity` | Admin activity log listing |

The frontend Administration view calls these admin APIs. The endpoint contract details and authorization rules are documented in [API_DOCUMENTATION.md](API_DOCUMENTATION.md).

## Security Notes

- Browser authentication is by an HTTP-only session cookie; client requests use credentials.
- Passwords are bcrypt-hashed, and the User model excludes passwords from normal queries.
- File ownership, share permission, account activity, and admin role are checked by backend code.
- Supabase storage is intended to remain private. The service-role key must not reach the browser.
- Preview/download APIs return short-lived signed URLs (60 seconds in the current storage service). A URL already issued may still work until its expiry after a share is revoked or expires.
- UI hiding is not authorization. Never treat a hidden button or client-side permission check as a security boundary.
- See [SECURITY_DOCUMENTATION.md](SECURITY_DOCUMENTATION.md) for controls, limitations, and recommendations.

## Project Structure

```text
SecureCloud/
├── client/                 # React + Vite frontend
│   └── src/                # App, styles, API helpers, assets
├── scripts/                # One-time administrative utility
├── server/
│   ├── config/              # MongoDB and Supabase client setup
│   ├── controllers/         # Auth, file, and admin request handlers
│   ├── middleware/          # Authentication and admin authorization
│   ├── models/              # User, File, ActivityLog schemas
│   ├── routes/              # Auth, file, admin Express routers
│   ├── services/            # Storage and activity services
│   └── utils/                # Permissions and safe diagnostics
├── test/                    # Mocked node:test suites
├── server.js                # Backend entry point
└── package.json             # Backend scripts/dependencies
```

## Documentation Set

- [PROJECT_DOCUMENTATION.md](PROJECT_DOCUMENTATION.md) — MCA academic project report.
- [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md) — components and workflows.
- [DATABASE_DOCUMENTATION.md](DATABASE_DOCUMENTATION.md) — Mongoose collections and embedded data.
- [API_DOCUMENTATION.md](API_DOCUMENTATION.md) — routes, request/response contracts, status codes.
- [SECURITY_DOCUMENTATION.md](SECURITY_DOCUMENTATION.md) — implemented controls and limitations.
- [TESTING_DOCUMENTATION.md](TESTING_DOCUMENTATION.md) — current automated tests and verification scope.
- [USER_MANUAL.md](USER_MANUAL.md) — end-user and administrator workflows.

## Academic Details to Complete

Replace the placeholders in the report cover, certificate, declaration, and acknowledgement with the student, institution, academic year, and guide details. Add only screenshots and manual test results actually captured by the project team.

## Troubleshooting

### Backend fails to start
- Verify that all required environment variables are configured.
- Check MongoDB Atlas connectivity.
- Ensure port 3000 is available.

### Frontend cannot connect to the backend
- Confirm that the Express server is running.
- Verify the Vite proxy configuration.
- Check the browser console for network errors.

### File upload fails
- Verify Supabase Storage configuration.
- Confirm that the private storage bucket exists.
- Check the server logs for upload errors.

### Dependencies are missing
- Run `npm install` in the project root.
- Run `npm install` inside the client directory.
