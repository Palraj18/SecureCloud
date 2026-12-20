# SecureCloud Security Documentation

## Security boundary

The browser is an untrusted client. It may hide controls for usability, but backend middleware/controllers enforce authentication, roles, ownership, share permissions, file status, and expiry. Supabase service-role credentials are consumed only in server configuration. The bucket is intended to remain private.

## Authentication and passwords

- Registration normalizes email, validates name/email/password length, hashes the password using bcrypt with cost 12, and creates a default-role user.
- The registration controller does not accept a role field; admin cannot be assigned by public request.
- The User model sets password `select: false`; login explicitly selects it only to compare with bcrypt.
- Sessions are server-side `express-session` records stored through `connect-mongo` in `sessions`.
- Session ID is regenerated on successful login; the client includes cookies using `credentials: 'include'`.
- The cookie is named `securecloud.sid`, HTTP-only, SameSite Lax, Secure in production, and has a one-day max age.
- Disabled users are rejected after correct password verification and by middleware on protected requests with 403. Legacy users without `isActive` remain active.

## Authorization

- Every file route uses authentication middleware.
- Upload creates ownership from `request.user._id`; the client does not choose owner/path.
- File listing filters by owner.
- Delete, share, revoke, new version upload, and restore use owner-scoped operations.
- Preview allows owner or active share entry; download allows owner or active `download` share. `read` shares cannot download.
- Version routes repeat ownership/share checks before selecting storage metadata or creating signed URLs.
- Admin routes run authentication followed by `requireAdmin`; the admin middleware checks only `request.user.role` loaded by the server.
- Expired shares are treated as inactive in permission helper logic. Missing/null `expiresAt` remains permanent for legacy compatibility.

## Upload and input controls

- Multer uses memory storage and caps uploads at 50 MiB.
- The controller checks a MIME allowlist and sanitizes client filenames.
- File/version ID parameters are validated with Mongoose ObjectId validation.
- Sharing permission and expiry tokens are allowlisted; admin status body must contain exactly a Boolean `isActive` field.
- Admin list search escapes regex metacharacters and caps search length; pagination is bounded.

MIME type originates from multipart metadata and is not a substitute for byte-level file inspection. Future hardening could inspect file signatures and scan content.

## Private storage and signed URLs

Storage calls use a server-side Supabase client. Files are stored in the configured bucket without public URLs. Preview/download use signed URLs with a 60-second lifetime only after authorization. A signed URL is a bearer credential: someone who obtains it may use it until expiry. Revocation/expiry blocks future API authorization but cannot invalidate already-issued signed URLs immediately. Hiding browser toolbar controls does not prevent screenshots or other capture.

## Version integrity

Each new version uses a unique server-generated object path and appends historical metadata. An owner/current-version compare-and-set reduces conflicting current updates. The controller does not overwrite existing objects. On metadata error/conflict, cleanup checks whether only the new path is referenced; if state cannot be verified it retains the object to prevent data loss. This favors preservation but may leave orphan objects.

Restore changes top-level current metadata and current version number; it does not delete history. File deletion currently does not clean every historical object, a lifecycle limitation requiring future work.

## Sessions, CORS, and transport

`server/app.js` configures Helmet, CORS, rate limiting, parsers, and session middleware. Production uses Secure cookies. TLS termination is not configured in repository source and must be provided by the deployment environment. The default CORS fallback and exact production origin policy should be reviewed before deployment.

## Error handling and logging

- API clients receive generic unexpected-error responses.
- Safe diagnostics sanitize common URL/connection/credential patterns.
- Activity metadata only allows filename, MIME type, size, permission, reason.
- Activity logging is best effort; audit write failure does not change successful primary operation responses.
- Do not log request bodies, passwords, cookies, tokens, signed URLs, storage paths, file contents, or environment values.

## Known limitations and recommendations

- Signed URLs remain valid to their expiry after revocation.
- Add byte-signature checks, malware scanning, rate limits per account/action, and storage lifecycle reconciliation.
- Add CSRF controls appropriate to the deployment origin/cookie topology; current source uses SameSite Lax and CORS credentials but no separate CSRF token middleware was found.
- Review session-store MongoDB privileges; a prior startup investigation observed an Atlas permission issue for session index creation. Confirm current deployment permissions separately.
- Perform dependency updates, threat modeling, security testing, backup/recovery exercises, and deployment configuration review before production use.

These controls are meaningful safeguards but do not make SecureCloud immune to attacks.