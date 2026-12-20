# SecureCloud Complete API Reference

Base path: `http://localhost:3000/api` in local development. The client calls relative `/api` URLs through the Vite proxy. JSON routes use `Content-Type: application/json`; upload routes use `multipart/form-data`. Client requests include cookies (`credentials: include`). Do not send role, owner, or storage path fields to control authorization.

## Authentication endpoints

| Method/path | Auth | Request | Success | Main errors |
|---|---|---|---|---|
| `POST /auth/register` | Public | `{ "name": "A User", "email": "a@example.test", "password": "at-least-8-chars" }` | 201 `{ message, user: { id,name,email,role,createdAt,updatedAt } }` | 400 invalid name/email/password; 409 duplicate email |
| `POST /auth/login` | Public | `{ "email": "a@example.test", "password": "..." }` | 200 `{ message, user: public user }`; session cookie created | 401 invalid credentials; 403 disabled account |
| `POST /auth/logout` | Session if present | No body | 204 | 500 through error handler if session destroy fails |
| `GET /auth/me` | Authenticated | None | 200 `{ user: public user }` | 401 missing/unknown session; 403 disabled account |

Public registration does not accept a role field. Login normalizes email, compares bcrypt hash, rejects `isActive === false`, regenerates session and saves the user ID. Public user output excludes password/hash.

## File endpoints

All file endpoints require authentication. Multer upload limit is 50 MiB and the multipart field name is `file`. Accepted declared MIME types: PDF, DOCX, XLSX, PPTX, GIF, JPEG, PNG, WebP, CSV, plain text. The controller also sanitizes the client filename; file bytes are not sent as JSON.

| Method/path | Authorization | Request | Success | Main errors |
|---|---|---|---|---|
| `POST /files` | Any active authenticated user; becomes owner | Multipart `file` | 201 `{ message, file:{ id,originalFilename,mimeType,size,createdAt } }` | 400 absent/invalid file; 413 over 50 MiB; 415 unsupported MIME; 401/403 auth; 500 operation error |
| `GET /files` | Owner’s files only | None | 200 `{ files:[...] }` metadata, newest first | 401/403; 500 |
| `GET /files/shared` | Active shares for current user | None | 200 `{ files:[{id,originalFilename,mimeType,size,createdAt,permission,expiresAt}] }` | 401/403; 500 |
| `GET /files/:id/preview` | Owner or active share (read or download) | ObjectId path | 200 `{ signedUrl,originalFilename,mimeType,expiresAt }` | 404 absent/unauthorized; 415 non-PDF; 401/403; 500 |
| `GET /files/:id/download` | Owner or active `download` share | ObjectId path | 200 `{ signedUrl,originalFilename,mimeType,expiresAt }` | 403 read-only share; 404 unrelated/missing; 401/403; 500 |
| `DELETE /files/:id` | Owner only | ObjectId path | 200 `{ message }` | 404 missing/non-owner; storage/database error forwarded |
| `POST /files/:id/share` | Owner only | `{ "email":"recipient@example.test", "permission":"read", "expiresIn":"7d" }` | 200 `{ message, share:{ email,permission,expiresAt } }` | 400 invalid email/permission/duration or self-share; 404 file/recipient; 401/403 |
| `DELETE /files/:id/share/:userId` | Owner only | IDs in path | 200 `{ message }` | 404 invalid/missing file/share; 401/403 |

Expiry values accepted by controller are `24h`, `7d`, `30d`, and `never`. If omitted, `never` is selected. Expiration date is generated using backend `Date.now()`. Missing/null expiry on legacy share is treated as non-expiring. Expired shares are filtered from recipient listing and denied by permission helper.

## Version endpoints

Version upload and restore are owner-only. Version history is visible to owner or a currently active share recipient. Version preview follows preview permission; version download follows download permission. These routes remain under `/files`.

| Method/path | Authorization | Request | Success | Main errors |
|---|---|---|---|---|
| `POST /files/:id/versions` | Owner only | Multipart `file`; same 50 MiB/MIME validation | 201 `{ message, version:{originalFilename,mimeType,size,versionNumber,uploadedAt,uploadedBy} }` | 400/404/413/415; 409 current-version compare conflict; unexpected errors forwarded |
| `GET /files/:id/versions` | Owner or active share | None | 200 `{ fileId,currentVersionNumber,versions:[{originalFilename,size,mimeType,versionNumber,uploadedAt,uploadedBy,isCurrent}] }` | 404 missing/unauthorized; 401/403 |
| `GET /files/:id/versions/:versionNumber/preview` | Owner or active share | File ObjectId and positive integer version | 200 `{ signedUrl,originalFilename,mimeType,versionNumber,expiresAt }` | 404 invalid/missing/unauthorized; 415 non-PDF; 401/403 |
| `GET /files/:id/versions/:versionNumber/download` | Owner or active `download` share | File ObjectId and positive integer version | 200 `{ signedUrl,originalFilename,mimeType,versionNumber,expiresAt }` | 403 read-only; 404 invalid/missing/unauthorized; 401/403 |
| `PATCH /files/:id/versions/:versionNumber/restore` | Owner only | Path IDs; no request body | 200 `{ message,currentVersionNumber,originalFilename,mimeType,size }` | 400 invalid version; 404 file/version; 409 concurrent current-version change; 401/403 |

Legacy files without an explicit versions array appear as virtual Version 1. Storage paths are never included in these response objects. Preview/download signed URL lifetime is 60 seconds.

## Admin endpoints

Every admin route applies `requireAuthentication` followed by `requireAdmin`.

| Method/path | Request | Success | Main errors |
|---|---|---|---|
| `GET /admin/stats` | None | 200 `{ stats:{ totalUsers,totalFiles,totalStorageBytes } }` | 401 unauthenticated; 403 non-admin/disabled; 500 |
| `GET /admin/users?page=1&limit=20&search=...` | Optional scalar query params; page positive integer, limit 1–100, search max 100 chars | 200 `{ users:[{id,name,email,role,isActive,createdAt}], pagination:{page,limit,totalUsers,totalPages} }` | 400 invalid query; 401/403; 500 |
| `PATCH /admin/users/:id/status` | Exactly `{ "isActive": true }` or `{ "isActive": false }` | 200 `{ user:{id,name,email,role,isActive} }` | 400 invalid ID/body; 403 admin self-disable; 404 user; 401/403; 500 |
| `GET /admin/activity?page=1&limit=20&action=upload` | Optional page, limit, allowed action | 200 `{ activities:[{id,actorId,action,targetUserId,fileId,metadata,createdAt}], pagination:{page,limit,totalActivities,totalPages} }` | 400 invalid query/action; 401/403; 500 |

Allowed activity actions: `register`, `login`, `logout`, `upload`, `download`, `delete`, `share`, `revoke_share`, `version_upload`, `version_restore`, `enable_user`, `disable_user`. Activity metadata is restricted to `filename`, `mimeType`, `size`, `permission`, and `reason`.

## General error handling

Unexpected errors are passed using Express `next(error)` and the app returns a generic 500 response. Safe diagnostics may be logged internally; API responses do not include raw errors, credentials, or MongoDB connection configuration. Exact error behavior should be confirmed by controller source for each route; this table summarizes the current implementation rather than guaranteeing every provider failure status.