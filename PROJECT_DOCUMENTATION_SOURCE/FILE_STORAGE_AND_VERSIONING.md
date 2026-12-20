# File Storage, Sharing, and Versioning

## Binary and metadata separation

File bytes are uploaded to a private Supabase Storage bucket through `server/services/storage-service.js`. MongoDB `files` documents store file identifiers, owner reference, current filename/path/MIME/size, embedded version metadata, embedded share records, and timestamps. The API does not return internal storage paths. Supabase service-role credentials are server-side only.

## Initial upload

1. Client sends multipart field `file` with session cookie.
2. Multer memory storage accepts at most 50 MiB.
3. Controller sanitizes the filename and checks the declared MIME type against its allowlist.
4. Server creates the File ObjectId and path using authenticated owner ID, file ID, and sanitized name.
5. Storage service uploads with `upsert: false`.
6. File metadata is created in MongoDB.
7. On metadata creation failure, the controller attempts to remove that newly uploaded object.

Supported declared MIME types in source: PDF, DOCX, XLSX, PPTX, GIF, JPEG, PNG, WebP, CSV, and plain text. MIME-header validation does not establish that bytes are safe or genuinely match the declared type; content-signature inspection is a possible future improvement.

## File version representation

Top-level File fields describe the current version. Embedded `versions[]` stores snapshots with:

| Version field | Meaning |
|---|---|
| `originalFilename` | Sanitized uploaded name |
| `storagePath` | Private internal Supabase object path |
| `size` | Byte count |
| `mimeType` | Declared/validated MIME type |
| `versionNumber` | Positive integer sequence |
| `uploadedAt` | Version upload timestamp |
| `uploadedBy` | User ObjectId reference |

`currentVersionNumber` identifies the active version. A document without a version array is exposed as virtual Version 1 using its top-level fields; no migration is required just to list it.

## New version upload and consistency

Only the owner can call `POST /api/files/:id/versions`. The controller validates file ID, presence, filename, and type, computes the next sequence from existing history, makes a unique path, uploads a new object, then updates top-level current fields and appends version snapshots using a compare-and-set filter on the current version value.

If the metadata update throws or reports a concurrent change, the controller checks whether the exact newly generated path is referenced by current metadata or version history. It removes only that new path when confirmed unreferenced. If the reference check fails, it retains the object to avoid deleting a successfully committed object. Cleanup can therefore leave an orphan that requires later reconciliation, but prior versions/current bytes are not deliberately deleted.

## Restore

`PATCH /api/files/:id/versions/:versionNumber/restore` is owner-only. It selects a retained version and updates current top-level metadata to the version’s fields. The embedded history and Supabase objects are not deleted. A current-version compare condition detects concurrent modification and returns 409.

## Preview/download

Current file endpoints use current top-level metadata. Version-specific endpoints select the requested version internally. Each operation checks ownership or active share permission before requesting a Supabase signed URL. Preview is PDF-only and available to owner or active share recipient. Download requires owner or active `download` share; `read` users are denied. Signed URLs expire after 60 seconds and are returned without storage paths.

## Sharing expiry

An embedded `sharedWith` record has user, permission, nullable `expiresAt`, and `createdAt`. The share controller accepts `24h`, `7d`, `30d`, and `never`; the backend computes finite expirations using server time. `never` is persisted as null. Existing records missing expiry remain non-expiring. Permission lookup ignores expired entries. Shared listing omits expired records; owner file listing still returns share details with `status: expired` so owners can manage/revoke them. Manual revoke deletes the matching embedded share regardless of expiry.

## Operational limitations

- Deleting a File removes the top-level current object and deletes the File document, but the inspected delete controller does not enumerate historical version paths. Older objects may remain in the private bucket.
- A previously issued signed URL remains usable until its short expiry, even after share revoke/expiry.
- Version upload conflict/update failures can leave a retained orphan if MongoDB’s reference state cannot be confirmed.
- No live provider verification is implied by the mocked tests.