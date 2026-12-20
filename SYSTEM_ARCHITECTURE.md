# SecureCloud System Architecture

This document describes the inspected implementation as of 2026-11-03. It describes source-level behavior; it does not assert production deployment.

## 1. High-Level Architecture

```mermaid
flowchart LR
  Human[User or administrator] --> Browser[React 19 + Vite browser client]
  Browser -->|relative /api requests; credentials included| Proxy[Vite dev proxy]
  Proxy -->|http://localhost:3000/api| Express[Express application]
  Express --> Sessions[express-session middleware]
  Sessions --> SessionStore[(MongoDB sessions collection)]
  Express --> AuthRouter[/api/auth]
  Express --> FileRouter[/api/files]
  Express --> AdminRouter[/api/admin]
  AuthRouter --> AuthController[Authentication controller]
  FileRouter --> FileController[File controller]
  AdminRouter --> AdminController[Admin controller]
  AuthController --> UserModel[Mongoose User model]
  FileController --> FileModel[Mongoose File model]
  AdminController --> ActivityModel[Mongoose ActivityLog model]
  AuthController --> ActivityService[Activity service]
  FileController --> ActivityService
  AdminController --> ActivityService
  UserModel --> Mongo[(MongoDB Atlas)]
  FileModel --> Mongo
  ActivityModel --> Mongo
  FileController --> StorageService[Storage service]
  StorageService -->|server-side credentials; private bucket| Supabase[(Supabase Storage)]
  StorageService -->|60-second signed URL after authorization| Browser
```

The Vite development proxy is defined in `client/vite.config.js` and targets `http://localhost:3000`. The backend entrypoint is root `server.js`, which loads dotenv, checks `SESSION_SECRET`, connects MongoDB, and starts the Express application exported by `server/app.js`.

## 2. Component Responsibilities

| Component | Responsibility |
|---|---|
| `client/src/App.jsx` | Auth screens, dashboard, file actions, sharing dialogs, version history, PDF.js preview, admin interface. |
| `client/src/api.js` | Fetch wrapper, JSON/multipart handling, cookie inclusion, user/file/version/admin API calls. |
| `server.js` | Environment loading, startup checks, MongoDB connection, HTTP listener. |
| `server/app.js` | Helmet, CORS, body parsing, rate limiting, MongoDB session store, API router mounts and generic error response. |
| `server/routes/*` | Maps methods and paths to middleware and controllers. |
| `server/middleware/require-authentication.js` | Resolves session user, excludes password from query, denies disabled accounts. |
| `server/middleware/require-admin.js` | Requires the server-loaded user role to equal `admin`. |
| `server/controllers/*` | Validates input, enforces policy, coordinates models and services, shapes responses. |
| `server/models/*` | Mongoose schemas for users, file metadata/version/share entries, and activity events. |
| `server/services/storage-service.js` | Private Supabase upload/remove and signed URL creation. |
| `server/services/activity-service.js` | Validates activity action and allowlists metadata. |
| `server/utils/file-permissions.js` | ObjectId-safe owner/share and download permission decisions. |
| `server/utils/safe-diagnostics.js` | Sanitizes diagnostic messages for error handling. |

## 3. Authentication and Session Flow

```mermaid
sequenceDiagram
  participant C as React client
  participant E as Express API
  participant A as Auth controller
  participant U as MongoDB User
  participant S as MongoDB session store
  C->>E: POST /api/auth/login (email/password)
  E->>A: Validate and verify bcrypt hash
  A->>U: Find normalized email; select password for comparison
  U-->>A: User record
  A->>A: Reject invalid password or isActive === false
  A->>S: Regenerate and save session with userId
  A-->>C: 200 public user; session cookie set
  C->>E: GET /api/auth/me (credentials included)
  E->>S: Resolve session
  E->>U: Load user by session userId; exclude password
  E->>E: Reject disabled user; assign request.user
  E-->>C: Public user details
```

The session cookie name in the app is `securecloud.sid`; cookie options set `httpOnly`, `sameSite: 'lax'`, production `secure`, and a one-day max age. Registration does not accept a role field and creates ordinary users.

## 4. File Upload Workflow

```mermaid
sequenceDiagram
  participant C as React client
  participant R as File router
  participant M as Auth + Multer middleware
  participant FC as File controller
  participant ST as Storage service
  participant SB as Private Supabase bucket
  participant DB as MongoDB File collection
  C->>R: POST /api/files (multipart field file)
  R->>M: requireAuthentication; Multer memory storage (50 MB max)
  M->>FC: request.user and request.file
  FC->>FC: Validate file, MIME allowlist, sanitize filename
  FC->>ST: Upload bytes to server-generated path
  ST->>SB: upload(upsert=false)
  FC->>DB: Create File metadata and owner
  FC->>FC: Best-effort upload activity
  FC-->>C: 201 safe file metadata
```

The client does not choose the owner ID or storage path. The file controller accepts PDF, Office Open XML document/spreadsheet/presentation, GIF, JPEG, PNG, WebP, CSV, and plain text MIME types; size is capped at 50 MiB by Multer and the schema.

## 5. Preview and Download Workflow

```mermaid
sequenceDiagram
  participant C as Client
  participant R as File router
  participant A as Authentication middleware
  participant FC as File controller
  participant P as Permission utility
  participant ST as Storage service
  participant SB as Private Supabase bucket
  C->>R: GET /api/files/:id/preview or /download
  R->>A: requireAuthentication
  A-->>FC: request.user
  FC->>FC: Validate ID; load File metadata
  FC->>P: Check owner/share; download additionally requires download permission
  P-->>FC: Allow or deny
  FC->>ST: Create signed URL only after authorization
  ST->>SB: createSignedUrl(path, 60 seconds)
  ST-->>FC: Signed URL
  FC-->>C: URL, filename, MIME type, expiry timestamp
  C->>SB: Browser PDF.js fetch or download using URL
```

Preview accepts owners and active share recipients; it is restricted to `application/pdf`. Download accepts owners and active `download` shares. `read` shares receive HTTP 403 for download. These permissions are also enforced on version-specific routes.

A signed URL already issued is a bearer URL and may remain usable until it expires, even if a share is subsequently revoked or expires. The current service uses a 60-second lifetime.

## 6. Sharing and Permission Verification

```mermaid
sequenceDiagram
  participant Owner as Owner client
  participant FC as File controller
  participant DB as MongoDB
  participant Recipient as Recipient client
  Owner->>FC: POST /api/files/:id/share {email, permission, expiresIn}
  FC->>FC: Validate file ID, email, permission, duration
  FC->>DB: Find file scoped to owner; find registered recipient
  FC->>DB: Update/append sharedWith user, permission, server-computed expiresAt
  FC-->>Owner: Safe share confirmation
  Recipient->>FC: Preview/download/list request with session
  FC->>DB: Read current file and share entry
  FC->>FC: Treat absent/null expiry as permanent; deny expired entries
  FC->>FC: For download require download permission
  FC-->>Recipient: Authorized result or safe 403/404
  Owner->>FC: DELETE /api/files/:id/share/:userId
  FC->>DB: Owner-scoped removal of matching recipient entry
```

Supported duration tokens are `24h`, `7d`, `30d`, and `never`; the server computes expiration from its clock. Existing records without `expiresAt` remain non-expiring. Owner management output includes expiry/status; recipient shared listing filters expired records. Manual revoke applies regardless of whether the share is expired.

## 7. Version Upload and Restoration

```mermaid
sequenceDiagram
  participant Owner as Owner client
  participant FC as File controller
  participant ST as Storage service
  participant SB as Private Supabase bucket
  participant DB as MongoDB File document
  Owner->>FC: POST /api/files/:id/versions (multipart file)
  FC->>DB: Find file by ID and owner
  FC->>FC: Compute next version number; synthesize legacy Version 1 if needed
  FC->>ST: Upload to new unique version path (no overwrite)
  ST->>SB: upload(upsert=false)
  FC->>DB: Compare currentVersionNumber; set current fields and append versions
  alt Update succeeds
    FC-->>Owner: 201 new version details
  else Update fails/conflicts
    FC->>DB: Check whether this exact new path is referenced
    FC->>SB: Remove only new object if confirmed unreferenced
    FC-->>Owner: Error or 409; existing versions retained
  end
  Owner->>FC: PATCH /api/files/:id/versions/:versionNumber/restore
  FC->>DB: Owner-scoped lookup; set current fields to historical metadata
  Note over DB: Version array and all stored historical objects remain
```

Version history returns safe metadata and omits storage paths. A legacy File document without an array is displayed as virtual Version 1. If MongoDB cannot establish whether a newly uploaded object was committed, cleanup retains it to avoid deleting a live object; this can leave an orphan for later reconciliation. Current file deletion removes the current object but does not yet iterate through old-version objects.

## 8. Admin Workflow

```mermaid
sequenceDiagram
  participant C as Admin client
  participant R as /api/admin router
  participant Auth as requireAuthentication
  participant Role as requireAdmin
  participant AC as Admin controller
  participant DB as MongoDB
  C->>R: GET /stats, /users, /activity or PATCH /users/:id/status
  R->>Auth: Resolve session user; reject disabled account
  Auth->>Role: request.user
  Role->>Role: Verify role === admin
  Role->>AC: Continue only for admin
  AC->>DB: Aggregate/count/page/search/update
  AC-->>C: Safe statistics, users, activity, or status result
```

Admin routes are mounted at `/api/admin`. The status endpoint rejects extra/missing fields, only updates `isActive`, disallows self-deactivation, and leaves passwords and timestamps unchanged. Public registration cannot set an admin role.

## 9. Request/Data Boundaries

- Browser never receives MongoDB connection configuration or the Supabase service-role key.
- API responses intentionally omit `storagePath`; signed URLs are returned only for authorized preview/download operations.
- Upload bodies contain file bytes transiently in Multer memory; files are not placed in MongoDB.
- `activity-service.js` accepts only enumerated actions and metadata keys `filename`, `mimeType`, `size`, `permission`, and `reason`.
- The activity query is admin protected and projects a safe subset without populating User/File records.

## 10. Local Development Topology

Root scripts: `npm start`, `npm run dev`, and `npm test`. Client scripts in `client/package.json`: `npm run dev`, `npm run build`, `npm run lint`, and `npm run preview`. Vite proxies `/api` to the backend’s configured development target on port 3000.

No container/orchestration, deployment pipeline, or production hosting configuration is present in the inspected repository. Such deployment details are **To be confirmed** if required by the submission.