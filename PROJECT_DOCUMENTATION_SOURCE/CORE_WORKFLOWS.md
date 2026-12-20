# SecureCloud Core Workflows

## Registration and login

```mermaid
sequenceDiagram
  participant UI as React client
  participant API as Express
  participant Auth as Auth controller
  participant DB as MongoDB
  UI->>API: POST /api/auth/register {name,email,password}
  API->>Auth: Validate and normalize fields
  Auth->>Auth: bcrypt.hash(password, 12)
  Auth->>DB: Create User with default role
  Auth-->>UI: 201 public user fields
  UI->>API: POST /api/auth/login
  API->>Auth: Find user and compare hash
  Auth->>Auth: Reject invalid password or inactive user
  Auth->>DB: Regenerate and save server session
  Auth-->>UI: 200 public user + session cookie
  UI->>API: GET /api/auth/me with cookie
  API->>DB: Load current user and active state
```

## File upload

```mermaid
sequenceDiagram
  participant UI as Browser
  participant API as Express/Multer
  participant FC as File controller
  participant SB as Private Supabase Storage
  participant DB as MongoDB
  UI->>API: POST /api/files multipart file + session
  API->>FC: Authenticated user and memory buffer
  FC->>FC: Size/MIME/name validation; server creates IDs/path
  FC->>SB: Upload object (upsert false)
  FC->>DB: Create File metadata
  alt Metadata creation fails
    FC->>SB: Attempt cleanup of newly uploaded object only
  else Success
    FC-->>UI: 201 safe metadata
  end
```

## Preview and download

```mermaid
flowchart TD
  Request[Authenticated request with file/version ID] --> Lookup[Load file metadata]
  Lookup --> Owner{Is owner?}
  Owner -->|Yes| Type{Preview or download?}
  Owner -->|No| Share{Active share entry?}
  Share -->|No/expired| Deny[404 not found]
  Share -->|Yes| Permission{Permission}
  Permission -->|Preview| Type
  Permission -->|Download and read-only| DenyDownload[403 download permission required]
  Permission -->|Download permission| Type
  Type -->|Preview: PDF only| Sign[Create private signed URL, 60 seconds]
  Type -->|Download authorized| Sign
  Sign --> Response[Return signed URL and safe filename/MIME/expiry]
```

## Sharing and revocation

```mermaid
sequenceDiagram
  participant O as Owner client
  participant FC as File controller
  participant DB as MongoDB
  participant R as Recipient client
  O->>FC: POST /api/files/:id/share (email, permission, expiry token)
  FC->>FC: Validate ID/email/permission/duration
  FC->>DB: Owner-scoped file lookup and recipient lookup
  FC->>FC: Compute expiresAt using server clock
  FC->>DB: Update existing share or append new embedded share
  FC-->>O: Share result and expiry
  R->>FC: Preview/download request
  FC->>DB: Load current share state
  FC->>FC: Enforce expiry and read/download permission
  O->>FC: DELETE /api/files/:id/share/:userId
  FC->>DB: Remove matching embedded share
```

Old signed URLs are not invalidated by share changes; they expire by provider TTL.

## Version upload and restore

```mermaid
sequenceDiagram
  participant Owner as Owner
  participant FC as File controller
  participant SB as Supabase Storage
  participant DB as MongoDB
  Owner->>FC: POST /api/files/:id/versions with file
  FC->>DB: Find file scoped to owner
  FC->>FC: Compute next version; synthesize legacy Version 1 if needed
  FC->>SB: Upload under unique version path
  FC->>DB: Compare current version and atomically set current metadata + append history
  alt Error or compare conflict
    FC->>DB: Check if new object path is referenced
    FC->>SB: Remove only new object if confirmed unreferenced
  end
  Owner->>FC: PATCH /api/files/:id/versions/:n/restore
  FC->>DB: Owner-scoped compare-and-set current fields to retained version
  Note over DB: No historical entry or storage object is deleted
```

## Admin workflow

```mermaid
sequenceDiagram
  participant Browser
  participant Routes as Admin router
  participant Auth as requireAuthentication
  participant Role as requireAdmin
  participant Controller as Admin controller
  participant DB as MongoDB
  Browser->>Routes: GET stats/users/activity or PATCH status
  Routes->>Auth: Resolve session; deny missing/disabled user
  Auth->>Role: Set request.user
  Role->>Role: Check role === admin
  Role->>Controller: Authorized handler
  Controller->>DB: Count/aggregate/query/update
  Controller-->>Browser: Safe projection
```

## Error and partial-failure behavior

Validation errors return client errors; unexpected controller errors are passed to `next(error)` and receive a generic 500 response. Activity recording is best effort. Initial upload metadata failure attempts to clean the just-uploaded object. Version metadata update failure checks references before cleanup and retains the object if the check cannot establish safety.