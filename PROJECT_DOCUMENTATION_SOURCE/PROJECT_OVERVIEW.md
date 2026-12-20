# SecureCloud Project Overview

**Project title:** SecureCloud – Secure Cloud File Storage and Sharing System  
**Course context:** DSCC Lab (Data Structures and Cloud Computing Lab)  
**Project category:** Full-stack cloud file management application  
**Status basis:** Repository inspected 2026-11-03. No production deployment is claimed.

## Purpose

SecureCloud lets registered users store files in private cloud object storage, manage file metadata, share files with controlled read/download rights, and retain prior file versions. An administrator can inspect aggregate statistics, manage account status, and review audit events.

## Implemented capabilities verified in source

- Registration, login, logout, current-session lookup.
- MongoDB-backed server-side sessions and disabled-account rejection.
- Authenticated upload, owner file listing, PDF preview, authorized download, and owner deletion.
- Sharing by registered email with `read` or `download` permission.
- Expiry durations `24h`, `7d`, `30d`, and `never`, calculated on the server.
- Manual share revocation and active-share authorization checks.
- Embedded file version history, new version upload, history listing, version-specific preview/download, and owner restore.
- Admin statistics, paginated/searchable users, account activation/deactivation, and paginated activity logs.
- React/Vite user interface, theme persistence, React-PDF/PDF.js preview, and version/share controls.
- Node built-in mocked controller/security tests.

## System boundary

The browser communicates with the Express API using relative `/api` paths and credentialed requests. MongoDB stores structured application records. Supabase Storage stores binary objects in a private bucket. The Supabase service-role credential is used only by backend configuration and must never be shipped to the browser.

## Verified validation snapshot

At the time of this documentation preparation, `npm test` reported 20 passing tests and no failures. The client production build succeeded with a non-blocking large-bundle warning related to PDF.js. These are local automated validations, not evidence of production deployment or live provider integration tests.

## Known limitations to disclose

- Already-issued signed URLs may remain usable until their 60-second expiration after revocation or share expiry.
- File deletion removes the current file object and MongoDB record; historical version objects are not iterated for deletion and may remain in private storage.
- A failed/ambiguous version metadata update may retain an object if MongoDB cannot confirm whether it is referenced; this favors data preservation but can leave an orphan.
- Automated tests are mocked; no live Postman/browser-to-cloud test results are included here.
- Registration UI validates name/email/password length but has no confirm-password field.
- A dedicated AdminPanel exists in the frontend. Confirm exact visual/user acceptance behavior with screenshots/manual testing before submission.

## Related source documents

See the other files in this folder for architecture, schemas, API details, security, testing, installation, user instructions, limitations, and screenshot planning.