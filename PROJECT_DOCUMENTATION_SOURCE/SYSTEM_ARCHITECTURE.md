# SecureCloud System Architecture

This architecture is derived from the inspected source. It describes local application structure, not a deployed production topology.

## High-level architecture

```mermaid
flowchart LR
  User[User/Admin] --> Browser[React + Vite client]
  Browser -->|relative /api requests; credentials included| Vite[Vite development proxy]
  Vite -->|target localhost:3000| Express[Express API]
  Express --> Session[express-session + connect-mongo]
  Session --> Mongo[(MongoDB Atlas)]
  Express --> AuthRouter[/api/auth]
  Express --> FileRouter[/api/files]
  Express --> AdminRouter[/api/admin]
  AuthRouter --> AuthController[Auth controller]
  FileRouter --> FileController[File controller]
  AdminRouter --> AdminController[Admin controller]
  AuthController --> UserModel[User model]
  FileController --> FileModel[File model]
  AdminController --> ActivityModel[ActivityLog model]
  AuthController --> ActivityService[Activity service]
  FileController --> ActivityService
  AdminController --> ActivityService
  UserModel --> Mongo
  FileModel --> Mongo
  ActivityModel --> Mongo
  FileController --> StorageService[Storage service]
  StorageService -->|private bucket operations| Supabase[(Supabase Storage)]
  StorageService -->|60-second signed URLs after authorization| Browser
```

## Responsibilities

| Layer | Responsibility |
|---|---|
| React/Vite | Forms, file and sharing UI, version history, PDF.js preview, admin interface, responsive theme |
| `client/src/api.js` | Fetch wrapper, JSON/multipart serialization, cookie credentials, endpoint functions |
| Express app | Security middleware, parsers, rate limiting, session configuration, router mounting, generic error response |
| Auth middleware | Resolve session user, exclude password, reject disabled accounts |
| Admin middleware | Check server-loaded role, not request-provided role |
| Controllers | Validate requests, enforce owner/share/admin authorization, coordinate persistence/storage, construct safe output |
| Mongoose models | Document definitions and validation for User/File/ActivityLog |
| Storage service | Supabase upload/remove/private signed URL methods |
| Activity service | Enumerated audit action and metadata filtering |
| Utilities | ObjectId-safe permission checks and safe diagnostic shaping |

## Authentication/session sequence

```mermaid
sequenceDiagram
  participant UI as React client
  participant API as Express
  participant Auth as Auth controller
  participant DB as MongoDB
  UI->>API: POST /api/auth/login
  API->>Auth: Validate email/password
  Auth->>DB: Find user, explicitly select password hash
  Auth->>Auth: bcrypt.compare; reject inactive account
  Auth->>DB: Regenerate/save session with userId
  Auth-->>UI: 200 public user; HTTP-only cookie
  UI->>API: GET /api/auth/me with cookie
  API->>DB: Load session user, exclude password
  API-->>UI: Safe public user
```

## Upload sequence

```mermaid
sequenceDiagram
  participant UI as Client
  participant API as Express/Multer
  participant FC as File controller
  participant S as Supabase private bucket
  participant DB as MongoDB
  UI->>API: POST /api/files (multipart file)
  API->>FC: Authenticated user + buffered file
  FC->>FC: Validate size/type/name; create IDs/path
  FC->>S: Upload with upsert=false
  FC->>DB: Create File metadata
  alt DB creation fails
    FC->>S: Attempt cleanup of newly uploaded object
  else success
    FC-->>UI: 201 safe metadata
  end
```

## Share access sequence

```mermaid
sequenceDiagram
  participant Owner
  participant API as File controller
  participant DB as MongoDB
  participant Recipient
  Owner->>API: Share email, permission, duration
  API->>API: Validate IDs/email/permission/duration
  API->>DB: Owner-scoped file + recipient lookup
  API->>API: Compute expiresAt using server clock
  API->>DB: Update embedded sharedWith record
  Recipient->>API: Preview/download request
  API->>DB: Load current share record
  API->>API: Reject expired; enforce read/download rules
  API-->>Recipient: Authorized result or safe denial
```

## Version sequence

```mermaid
sequenceDiagram
  participant Owner
  participant FC as File controller
  participant Store as Supabase Storage
  participant DB as MongoDB
  Owner->>FC: POST /api/files/:id/versions
  FC->>DB: Owner-scoped lookup; calculate next version
  FC->>Store: Upload new object at unique path
  FC->>DB: Compare current version; set current fields and append history
  alt Update error/conflict
    FC->>DB: Check whether new path is referenced
    FC->>Store: Remove only new object if confirmed unreferenced
  end
  Owner->>FC: PATCH /api/files/:id/versions/:n/restore
  FC->>DB: Owner-scoped compare-and-set current fields
  Note over DB: Historical versions remain in array; restore deletes no object
```

## Admin sequence

```mermaid
sequenceDiagram
  participant UI as Admin UI
  participant R as Admin router
  participant A as requireAuthentication
  participant G as requireAdmin
  participant C as Admin controller
  participant DB as MongoDB
  UI->>R: GET stats/users/activity or PATCH status
  R->>A: Resolve session, reject disabled account
  A->>G: Set request.user
  G->>G: Check role === admin
  G->>C: Continue if administrator
  C->>DB: Count/aggregate/page/search/update
  C-->>UI: Safe mapped response
```

## Interfaces and trust boundaries

The API accepts JSON except file uploads, which use multipart field `file`. Session cookies cross the client/API boundary through credentialed fetch. The service-role key and MongoDB URI stay server-side. MongoDB stores references and metadata; Supabase stores object bytes. Signed URLs are bearer URLs and can be used until their 60-second expiry even after authorization changes.