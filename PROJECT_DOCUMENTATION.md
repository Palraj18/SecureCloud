# SecureCloud: Cloud-Based File Storage and Access Management System

## MCA Project Report

**Project type:** Distributed Systems and Cloud Computing

## 1. Cover Page

**Project title:** SecureCloud – Cloud-Based File Storage and Access Management System  
**Student name:** [Student Name]  
**Roll number:** [Roll Number]  
**College:** [College Name]  
**Department:** [Department Name]  
**Academic year:** [Academic Year]  
**Project guide:** [Guide Name]  
**Submission date:** [Submission Date]

[Insert institution logo and approved cover-page formatting here.]

## 2. Certificate

This is to certify that the project entitled **“SecureCloud – Cloud-Based File Storage and Access Management System”** is submitted by **[Student Name]**, Roll Number **[Roll Number]**, in partial fulfilment of the requirements for the **Master of Computer Applications** degree during **[Academic Year]**. The work was carried out under my guidance.

**Project Guide:** [Name and signature]  
**Head of Department:** [Name and signature]  
**Date:** [Date]  
**Institution seal:** [Placeholder]

## 3. Declaration

I, **[Student Name]**, declare that this project report is based on work carried out for the MCA programme. Sources and third-party technologies used are acknowledged. Project results, tests, and deployment statements in this report are limited to what has actually been implemented or verified.

**Student signature:** [Signature]  
**Date:** [Date]

## 4. Acknowledgement

I thank **[Project Guide]**, the faculty of **[Department/College]**, and my peers and family for their guidance and support. I also acknowledge the maintainers of the open-source libraries used by SecureCloud and the providers of the development services used by the project.

## 5. Abstract

SecureCloud is a web application for authenticated storage and controlled sharing of files. It separates file binaries from application metadata: binaries are stored in a private Supabase Storage bucket, while MongoDB stores user, ownership, file metadata, sharing, version, and activity records. A React and Vite frontend communicates with an Express API. The backend uses Mongoose, server-side sessions stored in MongoDB, and bcrypt password hashing.

Implemented capabilities include registration and login, owner-scoped file operations, read/download shares with expiry, file version history and restore, administrator statistics and account management, and activity logs. Preview and download are mediated by backend authorization and short-lived Supabase signed URLs. The project includes mocked Node.js tests for selected controller permissions and data-flow cases. These tests do not replace integration testing against deployed MongoDB, Supabase, cookies, or browsers.

## 6. Executive Summary

SecureCloud addresses the need for a simple, centralized file workspace with explicit ownership and sharing controls. The application uses a browser client, an API server, a metadata database, and a private object-storage service. Authorization decisions occur on the backend, not solely in the interface.

The design keeps credentials server-side, uses sessions rather than client-managed bearer tokens, keeps uploaded files outside MongoDB, and records key account/file events. Current limitations include incomplete handling of storage objects when deleting a file with historical versions, signed URLs that remain valid until expiry after a share is revoked, no automated end-to-end tests, and no evidence of a production deployment in the repository.

## 7. Project Overview

SecureCloud is an academic full-stack project demonstrating web application architecture, cloud object storage, database-backed access control, and administrative monitoring. Users can register, store files, preview PDFs, download authorized files, share with users, and manage versions. Administrators can inspect high-level metrics, list/search users, alter account status, and inspect activity records.

## 8. Introduction

Organizations and individuals increasingly use cloud services to store and distribute documents. A storage system must do more than transfer bytes: it must identify users, preserve ownership, control sharing, maintain file metadata, and respond safely when permissions change. SecureCloud demonstrates these concerns with a browser interface and a server-side policy boundary.

## 9. Problem Statement

Basic file-transfer tools often lack a unified view of ownership, sharing permissions, account management, and historical versions. Directly exposing permanent object URLs also makes access difficult to revoke. SecureCloud addresses these problems by keeping the bucket private, retaining metadata in MongoDB, and authorizing access through an authenticated backend.

## 10. Project Objectives

1. Provide registration and session-based authentication.
2. Store file binaries in private object storage and metadata in MongoDB.
3. Enforce file ownership and shared access on backend routes.
4. Support read-only and download permissions with optional expiry.
5. Preserve previous file versions and allow owner restoration.
6. Provide administrators with statistics, user controls, and activity visibility.
7. Keep API responses limited to fields required by the client.
8. Validate important security behavior with automated tests.

## 11. Scope of the Project

The repository implements the above features for a single application. It does not show production deployment configuration, organization/team tenancy, billing, malware scanning, full-text search, bulk operations, or a formal disaster-recovery process. These are potential future enhancements rather than current capabilities.

## 12. Existing System

The baseline system for this project is ordinary manual file sharing through email, local drives, or generic cloud links. Such workflows can lead to duplicated files, unclear ownership, weak revocation, and limited auditability.

## 13. Limitations of Existing System

- Access may be based on persistent links rather than application authorization.
- Permission changes may not be reflected consistently.
- File history may be absent or difficult to identify.
- Administrative oversight may not exist.
- Metadata and file bytes may be managed by unrelated tools.

These are general project motivations, not a measured comparison of a named commercial product.

## 14. Proposed System

SecureCloud provides a single authenticated workflow. Express verifies sessions and applies ownership/share/admin checks. MongoDB stores structured records. Supabase Storage holds binary objects in a private bucket. The client requests short-lived URLs only after the backend authorizes preview or download.

## 15. Advantages of Proposed System

- Explicit ownership on each file record.
- Separation of file data and metadata.
- Backend-enforced permissions.
- Temporary, signed object access.
- Auditable account and file events.
- Version metadata and restoration without deleting earlier version records.

## 16. Functional Requirements

- Register, log in, inspect current user, and log out.
- Upload supported files up to 50 MB.
- List owned files and shared files.
- Preview PDFs, download authorized files, and delete owned files.
- Share with a registered account using `read` or `download` access.
- Set sharing duration to 24 hours, 7 days, 30 days, or no expiry; revoke shares.
- Upload versions, list history, preview/download authorized versions, and restore as owner.
- Admin: view statistics, search/list users, activate/deactivate accounts, and view logs.

## 17. Non-Functional Requirements

- **Security:** backend authorization, password hashing, private object storage, secret separation.
- **Usability:** responsive interface, clear status/error messages, accessible labels on key controls.
- **Maintainability:** separate models, controllers, routes, middleware, services, and utilities.
- **Reliability:** upload-before-metadata sequencing and guarded cleanup for new-version update failures.
- **Performance:** paginated administrative listings and direct object storage for large binaries.

The repository does not establish service-level objectives, measured performance, availability targets, or accessibility conformance certification.

## 18. Hardware Requirements

For development, a modern computer capable of running Node.js, a browser, and an editor is sufficient. Exact RAM/CPU minimums are not specified by the repository and should be recorded from the institution’s test environment.

## 19. Software Requirements

- Node.js and npm.
- Modern browser.
- MongoDB Atlas account/cluster and database user.
- Supabase project and private Storage bucket.
- Git and a code editor.

Exact minimum versions should be confirmed for deployment. Root and client package manifests provide the dependency versions.

## 20. Technology Stack and Dependencies

| Layer | Technologies |
|---|---|
| Client | React 19, Vite 8, JavaScript, React-PDF, PDF.js |
| API | Node.js, Express 5 |
| Persistence | MongoDB Atlas, Mongoose 9 |
| Binary storage | Supabase Storage JavaScript SDK |
| Authentication | bcrypt, express-session, connect-mongo |
| Request handling | Multer memory storage, validator |
| Security middleware | Helmet, CORS, express-rate-limit |
| Testing | Node built-in `node:test` |

Dependencies are described in the root and `client/package.json` files. No claim is made that every package listed is used by every workflow.

## 21. System Architecture

```mermaid
flowchart LR
  U[User or administrator browser] --> C[React + Vite client]
  C -->|Relative /api calls, credentials included| E[Express application]
  E --> M[Authentication middleware]
  M --> R[Auth, file, admin routers]
  R --> CT[Controllers]
  CT --> DB[(MongoDB Atlas via Mongoose)]
  CT --> SS[Storage service]
  SS -->|Private bucket API| S[(Supabase Storage)]
  SS -->|60-second signed URL after authorization| C
```

## 22. Architecture Components and Responsibilities

- **React client:** form state, navigation, file tables, version dialogs, share controls, PDF.js rendering, and admin views.
- **Vite:** frontend development/build tooling and `/api` development proxy.
- **Express app:** middleware, session setup, route mounting, and centralized error response.
- **Authentication middleware:** loads the session user, excludes password from query results, and rejects disabled accounts.
- **Admin middleware:** checks the server-loaded user role.
- **Controllers:** validate input, apply ownership/permission rules, orchestrate storage and MongoDB operations.
- **Mongoose models:** define document structure and constraints.
- **Storage service:** private-bucket upload/removal and short-lived signed URLs.
- **Activity service:** stores enumerated activity records with whitelisted metadata.

## 23. System Modules and Detailed Functionality

### Authentication

Registration validates name/email/password, normalizes email, hashes passwords with bcrypt cost 12, and does not accept a public role field. Login checks credentials and disabled-account status before creating a session. Session regeneration mitigates session fixation. Logout destroys the server-side session and clears the named cookie.

### File storage

Multer uses memory storage and a 50 MB request-size limit. The backend sanitizes names, checks a MIME allowlist, builds an owner/file-based storage path, uploads bytes to private Supabase Storage, and records metadata in MongoDB. Storage objects are not stored as MongoDB file contents.

### Sharing

A file owner selects a registered recipient email and `read` or `download` permission. A server-computed expiry may be applied. Owners can revoke shares. Expired and revoked records do not grant new backend access.

### Versions

The File document contains embedded version metadata. Existing records without version history are represented as virtual Version 1. New versions use distinct storage paths and an atomic owner/current-version-scoped update. Restore changes current file metadata to point at a prior version and leaves historical entries intact.

### Administration

Admin endpoints expose aggregate statistics, paginated/searchable safe user fields, account status updates, and paginated activity records. Admin routes apply authentication before admin-role middleware.

## 24. Authentication and Session Management

The session cookie is HTTP-only, uses `sameSite: 'lax'`, and is marked secure when `NODE_ENV` is production. The session store uses the MongoDB URL and the `sessions` collection. The session stores a user ID, not a password. Client API calls use `credentials: 'include'`.

The authentication middleware reloads the User document on protected requests and rejects `isActive === false` with HTTP 403. Legacy users without `isActive` remain active. Login also rejects disabled users before session creation.

## 25. File Upload and Storage Workflow

1. Browser submits `multipart/form-data` with field name `file` and the session cookie.
2. Multer buffers up to 50 MB.
3. Controller validates presence, sanitized filename, and allowed MIME type.
4. Backend creates the file ID and storage path; the client cannot provide owner/path.
5. Storage service uploads with `upsert: false` to the configured private bucket.
6. MongoDB stores metadata and owner.
7. If initial metadata creation fails after storage upload, the controller attempts to remove that new object.
8. A successful upload activity event is recorded best-effort.

## 26. File Preview and Download Workflow

1. Client requests the file/version endpoint with the session cookie.
2. Backend validates the file/version identifier and loads metadata.
3. Owner/share permission is checked before signed URL creation.
4. Preview requires PDF MIME type; owners and active share recipients may preview.
5. Download permits owners and active `download` recipients; `read` recipients receive 403.
6. Supabase returns a signed URL currently configured for 60 seconds.
7. Client uses PDF.js for PDF preview or opens/downloads the returned URL.

A signed URL already issued remains usable until its expiry even if the share is revoked or expires afterward.

## 27. File Sharing and Permission Management

The owner shares by normalized registered-user email. Duplicate entries are updated. `read` permits listing/preview; `download` also permits file download. Sharing does not grant owner operations such as upload-version, restore, or delete. Revoke removes the recipient from the embedded array.

## 28. Expiring Share Links

The UI sends one of `24h`, `7d`, `30d`, or `never`. The server validates the token and computes a Date from server time. `never` is stored as `null`; older records missing `expiresAt` are treated as non-expiring. Permission helpers reject expired entries for new access checks, and shared listing omits expired shares. The UI presents date/status as display information only.

## 29. File Version History and Restoration

Each version includes filename, private storage path, size, MIME type, version number, upload time, and uploader ID. Paths are not returned in version API responses. Version history is sorted newest-first. Owner-only version upload appends entries and changes the current fields using a compare-and-set condition. Owner-only restore changes current metadata without removing version records.

If a metadata update fails, cleanup checks whether the newly uploaded object is referenced before removing it. If reference status cannot be verified, the object is retained to avoid deleting a committed version. This can leave an orphan for later reconciliation. **Current limitation:** deleting a file removes its current storage object and MongoDB document; historical version objects may remain orphaned in Supabase because deletion does not iterate and remove every version object.

## 30. Admin Dashboard and User Management

Admin APIs include total user/file/storage statistics, paginated user search/listing, account enable/disable, and activity listing. User responses select safe fields. Public registration creates normal users; admin promotion is a separate one-time script rather than a public endpoint. The current UI provides the Administration view, user controls, and activity table. The status route prevents self-deactivation and updates only `isActive`.

## 31. Activity Logging and Monitoring

The ActivityLog schema permits registration, login, logout, upload, download, delete, share, revoke, version upload/restore, enable, and disable actions. The service restricts metadata to filename, MIME type, size, permission, and reason. Controller wrappers treat activity writes as best-effort so an audit-write failure does not undo a successful primary action. Logs are available through the admin-only activity endpoint.

## 32. Database Design and Data Models

MongoDB collections are inferred from Mongoose model names: `users`, `files`, `activitylogs`; the session store collection is explicitly `sessions`. See [DATABASE_DOCUMENTATION.md](DATABASE_DOCUMENTATION.md) for field tables, indexes, and relationships. Mongoose references are application-level ObjectId references, not SQL foreign keys.

## 33. API Design and Communication

The client uses relative `/api` fetch URLs and includes credentials. JSON is used for normal requests; uploads use multipart form data. The Vite proxy targets the backend’s default local port. API errors are converted to user-readable messages by the shared client helper. Full endpoint contracts are in [API_DOCUMENTATION.md](API_DOCUMENTATION.md).

## 34. Security Architecture

Controls include password hashing, HTTP-only sessions, account-status checks, admin authorization, owner-scoped file operations, share permission checks, expiring active-share checks, private Supabase storage, server-generated paths, bounded upload size, MIME validation, and safe response projections. See [SECURITY_DOCUMENTATION.md](SECURITY_DOCUMENTATION.md) for limitations and recommended improvements. These controls reduce risk but do not prove immunity to attacks.

## 35. Error Handling and Validation

Controllers return client errors for invalid input and missing/unauthorized resources, and pass unexpected errors to the Express error handler. The global handler responds with a generic 500 message. Diagnostic utilities sanitize message content. Upload/storage operations log safe diagnostic metadata; secrets and request bodies must not be logged.

## 36. User Interface and Responsive Design

The React application uses a shared dashboard shell, file table, share/manage-access dialogs, PDF preview modal, and admin panels. CSS uses theme variables with light/dark modes and responsive breakpoints. PDF.js renders document pages with page and zoom controls. The login/register UI uses email/password validation; **registration does not currently include a password-confirmation field**, despite that being a common UX enhancement.

## 37. Testing Strategy

The repository uses Node’s built-in `node:test`; tests mock Mongoose models, service calls, and module dependencies. This isolates controller logic and avoids a live database or cloud dependency in those tests. The client has a production build command and Oxlint script.

## 38. Test Cases and Test Results

At documentation preparation, `npm test` was run and reported **20 tests passed, 0 failed**. The suites cover disabled-account login, current file owner/share preview/download authorization, version permissions, legacy Version 1 behavior, share expiry/legacy permanent shares, revocation, restore retention, concurrent version conflict, and metadata-update cleanup/reference behavior. The frontend build succeeded; Vite reported a non-blocking large-bundle warning due to PDF.js.

These are automated mocked tests, not manual Postman results. No Postman test evidence was found in the repository. Record manual execution date, environment, test account roles, and results here only after running the checks.

## 39. Implementation Challenges and Solutions

- **Private binary storage vs queryable metadata:** separated Supabase objects from MongoDB records.
- **Authorization before object access:** checks identity/ownership/share permission before signed URL creation.
- **Legacy records:** virtual Version 1 and missing expiry are treated compatibly without destructive migration.
- **Concurrent version changes:** owner/current-version matching prevents a stale upload from silently becoming current.
- **Partial storage/database failure:** guarded cleanup removes only a new object verified as unreferenced; ambiguous references are retained.
- **Audit reliability:** activity logging is best-effort and does not block successful operations.

## 40. System Limitations

- A signed URL already issued may remain usable for up to 60 seconds after revocation/expiry.
- Deleting a file currently removes the current object but may leave older version objects in Supabase.
- Ambiguous version update failures may retain orphan objects intentionally.
- Tests are mocked and do not verify live provider integration, session cookies, or browser PDF rendering.
- No production deployment, monitoring provider, backup policy, malware scanning, or rate/load test results are included in the repository.
- Registration has no confirm-password field.
- Admin activity page is implemented, but no dedicated activity action filter is exposed in the UI.

## 41. Future Enhancements

1. Clean up all version objects safely during file deletion, with retryable cleanup tracking.
2. Consider a backend streaming/proxy option where immediate revocation is required.
3. Add end-to-end tests with isolated test services and browser automation.
4. Add account recovery, email verification, and password confirmation.
5. Add configurable retention, quotas, antivirus scanning, and upload content inspection.
6. Add audit filters/export and operational monitoring.
7. Optimize code splitting for the PDF.js worker bundle.
8. Establish deployment, backup, recovery, and access-review procedures.

## 42. Conclusion

SecureCloud demonstrates a layered cloud file system in which the frontend presents workflows, Express applies authentication and authorization, MongoDB stores structured records, and private Supabase Storage stores file binaries. Versioning and expiring sharing extend the basic storage workflow while preserving backward compatibility. Automated mocks provide useful regression coverage, while live cloud and deployment validation remain separate tasks.

## 43. References

- React documentation: https://react.dev/ (consulted 2026-11-03)
- Vite documentation: https://vite.dev/ (consulted 2026-11-03)
- Express documentation: https://expressjs.com/ (consulted 2026-11-03)
- Mongoose documentation: https://mongoosejs.com/docs/ (consulted 2026-11-03)
- MongoDB documentation: https://www.mongodb.com/docs/ (consulted 2026-11-03)
- Supabase Storage documentation: https://supabase.com/docs/guides/storage (consulted 2026-11-03)
- PDF.js documentation: https://mozilla.github.io/pdf.js/ (consulted 2026-11-03)
- React-PDF documentation: https://github.com/wojtekmaj/react-pdf (consulted 2026-11-03)
- Node.js test runner: https://nodejs.org/api/test.html (consulted 2026-11-03)

## Abbreviations

| Abbreviation | Meaning |
|---|---|
| API | Application Programming Interface |
| CORS | Cross-Origin Resource Sharing |
| CRUD | Create, Read, Update, Delete |
| HTTP | Hypertext Transfer Protocol |
| JSON | JavaScript Object Notation |
| MCA | Master of Computer Applications |
| MIME | Multipurpose Internet Mail Extensions |
| ODM | Object Document Mapper |
| PDF | Portable Document Format |
| RBAC | Role-Based Access Control |
| REST | Representational State Transfer |
| UI | User Interface |
| URL | Uniform Resource Locator |

## Glossary

| Term | Definition |
|---|---|
| Activity log | Timestamped record of an enumerated account or file event. |
| Active share | A matching share whose expiry is absent/null or in the future. |
| Current version | The version metadata currently projected in the File document’s top-level file fields. |
| Object storage | Storage optimized for opaque binary objects rather than relational rows. |
| Signed URL | Time-limited URL granting access to a private object. |
| Session | Server-managed authenticated state associated with a browser cookie. |
| Virtual Version 1 | Compatibility representation of an older file document with no explicit versions array. |
