# Installation and Execution Guide

## Prerequisites

- Node.js/npm compatible with root dependencies (minimum Node version is not declared in repository; confirm before deployment).
- MongoDB Atlas cluster and database account with app/session collection permissions.
- Supabase project and a private Storage bucket.
- Git and a modern browser.

## Install dependencies

At project root:

```bash
npm install
```

In the frontend directory:

```bash
cd client
npm install
```

There is no `server/package.json`; backend packages and scripts are defined at the repository root.

## Environment setup

Copy `.env.example` to `.env` locally and provide values locally. Do not commit or share the file. Source references these names:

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

Values are intentionally not included in this documentation. The service-role key and database URI must remain secret. Configure the Supabase bucket as private. Backend startup requires a non-empty `SESSION_SECRET` and a successful database connection.

## Start backend

From the root directory:

```bash
npm start
```

Development auto-reload:

```bash
npm run dev
```

Backend default port is 3000 unless `PORT` is set.

## Start frontend

In a second terminal:

```bash
cd client
npm run dev
```

Vite prints its local browser URL. Its development proxy forwards `/api` to `http://localhost:3000`; if the backend port differs, adjust `client/vite.config.js` locally and keep the change in source control if it is an intentional team config change.

## Health check

```text
GET http://localhost:3000/api/health
```

This confirms the Express health route responds; it is not a full database/storage diagnostic.

## Tests, lint, build

At root:

```bash
npm test
```

In `client/`:

```bash
npm run lint
npm run build
```

Alternatively run the client build from root with `npm --prefix client run build`.

## Troubleshooting notes

- If startup fails before listening, check missing `SESSION_SECRET` and MongoDB connectivity/permissions without printing the URI.
- The session store may require index creation privileges on its selected database; grant narrowly scoped required database permissions rather than sharing credentials.
- If browser API calls fail, ensure both local servers are running and Vite proxy target matches backend port.
- If an expired preview fails, close and reopen it to obtain a new 60-second signed URL.
- Build may show a non-blocking warning that the PDF.js worker creates a large bundle.
