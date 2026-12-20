# SecureCloud Database Schema

MongoDB is accessed through Mongoose. These are document models, not SQL tables. Mongoose references are ObjectId references managed by application code; MongoDB does not enforce foreign keys. Collection names below follow Mongoose’s default model-name pluralization unless an explicit collection option is supplied. The session collection is explicitly named `sessions`.

## User model → `users`

| Field | Type | Constraints/default | Notes |
|---|---|---|---|
| `_id` | ObjectId | Mongoose default | User identity |
| `name` | String | required; trim; 2–100 chars | Display name |
| `email` | String | required; unique; lowercase; trim; max 254 | Login/share lookup key |
| `password` | String | required; `select: false` | bcrypt hash stored; excluded from normal reads |
| `role` | String | enum `user`, `admin`; default `user` | Admin gate uses server-loaded role |
| `isActive` | Boolean | default `true` | Explicit false is denied by auth middleware |
| `createdAt`, `updatedAt` | Date | timestamps | Added by schema timestamps |

## File model → `files`

| Field | Type | Constraints/default | Notes |
|---|---|---|---|
| `_id` | ObjectId | Mongoose default | Stable file identity retained across versions |
| `owner` | ObjectId → User | required; indexed | Owner-only upload/version/restore/delete/share operations |
| `originalFilename` | String | required; trim; max 255 | Current version display name |
| `storagePath` | String | required; unique | Internal current object path; never return it in normal API responses |
| `mimeType` | String | required; max 127 | Current version MIME type |
| `size` | Number | required; 1 to 50 MiB | Current version byte size |
| `versions` | Embedded document array | default `[]` | Historical and current version snapshots; subdocuments get Mongoose IDs by default |
| `currentVersionNumber` | Number | optional; min 1 | Missing value is treated as 1 in controller logic |
| `sharedWith` | Embedded document array | default `[]` | Access records; subdocuments get Mongoose IDs by default |
| `createdAt`, `updatedAt` | Date | timestamps | File record timestamps |

### Embedded version fields

| Field | Type | Constraints/default |
|---|---|---|
| `originalFilename` | String | required, trimmed, max 255 |
| `storagePath` | String | required; internal |
| `size` | Number | required, 1 to 50 MiB |
| `mimeType` | String | required, max 127 |
| `versionNumber` | Number | required, min 1 |
| `uploadedAt` | Date | required, default `Date.now` |
| `uploadedBy` | ObjectId → User | required |

Legacy File documents with no version array are represented as a virtual Version 1 from top-level current fields; listing does not require a destructive migration.

### Embedded share fields

| Field | Type | Constraints/default |
|---|---|---|
| `user` | ObjectId → User | required |
| `permission` | String | required enum `read`, `download` |
| `expiresAt` | Date or null | default null; missing/null means no expiry |
| `createdAt` | Date | default `Date.now` |

No dedicated index for `sharedWith.user`, `expiresAt`, or `currentVersionNumber` was found in the schema. `owner` is indexed. `storagePath` has a unique index.

## ActivityLog model → `activitylogs`

| Field | Type | Constraints/default |
|---|---|---|
| `_id` | ObjectId | Mongoose default |
| `actor` | ObjectId → User | required |
| `action` | String | required enum below |
| `targetUser` | ObjectId → User | optional |
| `file` | ObjectId → File | optional |
| `metadata` | Mixed | defaults to a fresh empty object |
| `createdAt` | Date | default `Date.now`; descending index `{ createdAt: -1 }` declared once |

Allowed actions: `register`, `login`, `logout`, `upload`, `download`, `delete`, `share`, `revoke_share`, `version_upload`, `version_restore`, `enable_user`, `disable_user`.

The activity service permits metadata keys only: `filename`, `mimeType`, `size`, `permission`, and `reason`.

## Session documents → `sessions`

`connect-mongo` stores Express session records in MongoDB collection `sessions`. The application session payload includes a user ID. Exact internal `connect-mongo` document structure is dependency-managed and is not treated as an application schema.

## Relationships

```mermaid
erDiagram
  USER ||--o{ FILE : owns
  USER ||--o{ FILE_SHARE : receives
  FILE ||--o{ FILE_VERSION : retains
  USER ||--o{ FILE_VERSION : uploads
  USER ||--o{ ACTIVITY_LOG : acts
  USER o|--o{ ACTIVITY_LOG : target
  FILE o|--o{ ACTIVITY_LOG : related
  USER ||--o{ SESSION : authenticates
```

`FILE_SHARE` and `FILE_VERSION` in this diagram represent embedded subdocuments, not separate MongoDB collections. No schema migration or database operation was performed as part of this documentation.