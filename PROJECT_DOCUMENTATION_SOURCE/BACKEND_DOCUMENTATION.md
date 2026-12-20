# SecureCloud Backend Documentation

## Startup and application

Root `server.js` calls `dotenv.config()`, validates presence of `SESSION_SECRET`, imports `server/app.js`, waits for `connectDatabase()`, and listens on `Number(PORT) || 3000`. Startup failure logs a generic database failure; secret/config values are not logged.

`server/app.js` configures Helmet, CORS (`CLIENT_ORIGIN` or permissive fallback), JSON and URL-encoded parsing, a global 100-request/15-minute rate limiter, `express-session`, and `connect-mongo` with collection `sessions`. It mounts `/api/auth`, `/api/files`, and `/api/admin`. Unexpected errors receive a generic JSON 500 and safe diagnostic logging.

## Routing and middleware

- Auth: `server/routes/auth-routes.js` maps registration/login/logout and protects `/me` with `requireAuthentication`.
- Files: `server/routes/file-routes.js` applies authentication to upload, listing, preview/download, sharing, revocation, deletion, version, and restore routes. Upload and version upload additionally pass through Multer memory storage and a 50 MiB limit.
- Admin: `server/routes/admin-routes.js` applies `requireAuthentication` then `requireAdmin` for each admin handler.

## Authentication middleware

`requireAuthentication` reads `request.session.userId`; loads User with `.select('-password')`; returns 401 for missing session/user; returns 403 when `isActive === false`; otherwise sets `request.user`. Missing `isActive` is compatible and treated as active. `requireAdmin` only trusts the middleware-populated `request.user.role`, returning 401 without a user and 403 unless role is `admin`.

## Controller responsibilities

| Controller | Implemented responsibilities |
|---|---|
| `auth-controller.js` | Registration validation/hash/create, login verification/session regeneration, logout/session destruction, current-user safe mapping; best-effort activity logging |
| `file-controller.js` | File validation/upload, PDF preview, current and version download, listing, delete, share/revoke, version upload/history/restore, permission and expiry checks, best-effort events |
| `admin-controller.js` | Dashboard aggregations, safe paginated/searchable users, single-field account status updates, safe paginated activity listing |

Controllers use `next(error)` for unexpected database/storage errors. Activity recording is locally wrapped as best-effort so an audit-log write failure does not alter a successful primary action response.

## Services and utilities

- `storage-service.js` uses the server-side Supabase client and bucket name; supports object upload, removal, and signed preview/download URLs. Signed URLs are configured for 60 seconds.
- `activity-service.js` validates actor/action and filters metadata through a fixed allowlist.
- `file-permissions.js` compares ObjectId-like IDs by string, identifies owners and share entries, checks share expiry, and decides download eligibility.
- `safe-diagnostics.js` redacts common URL/connection/credential patterns in diagnostic messages.

## Data/service sequence

An upload uses Multer memory buffer, uploads to a generated object path, then creates MongoDB metadata. Initial-upload metadata failure triggers best-effort removal of the just-uploaded object. A version upload generates a new object path, uploads first, and compare-and-set updates MongoDB. After a failed update it checks whether the path is already referenced before attempting cleanup; uncertain reference status means retain the object. Restore updates current metadata only and does not remove versions.

## Important constraints

- Client-supplied owner ID/storage path is not accepted for file ownership or object path selection.
- Route middleware is not a replacement for controller-level owner/share checks.
- Supabase credentials remain in server config only; no client package imports server configuration.
- No separate server package manifest exists; backend dependencies/scripts live in root `package.json`.
- No deployment/container configuration was found in the inspected source.