# SecureCloud Technology Stack

## Runtime and project manifests

There is one root `package.json` for the Node/Express backend and a separate `client/package.json` for the browser application. No `server/package.json` exists in the inspected repository.

| Layer | Technology | Verified use |
|---|---|---|
| Browser UI | React `^19.3.1` | Component-based login, file workspace, version and admin views |
| Frontend build/dev | Vite `^8.3.5` | Client scripts: `dev`, `build`, `lint`, `preview` |
| PDF rendering | React-PDF `^11.0.0` + PDF.js | Renders PDF pages using a bundled PDF.js worker |
| Backend runtime | Node.js | Root entry script `server.js`; exact required minimum not pinned |
| HTTP API | Express `^5.3.0` | Routers mounted under `/api/auth`, `/api/files`, `/api/admin` |
| ODM/database | Mongoose `^9.11.4` + MongoDB Atlas | User, File, ActivityLog, and session records |
| Object storage | `@supabase/supabase-js` `^2.118.0` | Private Storage upload/remove/signed URLs |
| Sessions | `express-session` `^1.19.0`, `connect-mongo` `^6.0.0` | Server-side session storage in MongoDB collection `sessions` |
| Password hashing | `bcrypt` `^6.0.0` | Registration hash cost 12; login comparison |
| Upload handling | `multer` `^2.5.0` | Memory storage; 50 MiB limit |
| Validation | `validator` and controller checks | Email, name, file type/name, page/action/body checks |
| HTTP security | Helmet, CORS, express-rate-limit | App-level headers, configured CORS, rate limiting |
| Tests | `node:test`, `node:assert/strict` | Mocked controllers/services; no external DB requirement for current tests |
| Lint | Oxlint | Client template lint script |

## Root scripts

```json
{
  "start": "node server.js",
  "dev": "node --watch server.js",
  "test": "node --test"
}
```

## Client scripts

```json
{
  "dev": "vite",
  "build": "vite build",
  "lint": "oxlint",
  "preview": "vite preview"
}
```

## Environment variable names (values intentionally omitted)

Source/template references include `PORT`, `MONGODB_URI`, `SESSION_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET`, `CLIENT_ORIGIN`, and `NODE_ENV`. Values must only be supplied locally. `.env` must remain private and untracked.

## Technical decisions

- MongoDB holds metadata rather than file bytes, keeping document size appropriate and allowing indexed ownership/sharing queries.
- Supabase Storage holds binaries and is accessed through server-side code to keep the service-role key private.
- Session cookies preserve browser authentication without exposing a bearer token in application JavaScript.
- React-PDF avoids relying on the browser’s native PDF viewer UI for rendering and supplies in-app page/zoom controls. Hiding controls is not DRM and does not prevent screenshots or extraction by an authorized user.
- Built-in Node tests and module mocks were selected to exercise policy without connecting to production services.