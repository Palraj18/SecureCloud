# SecureCloud User Manual

This guide describes the UI and backend workflows present in the inspected source. Replace screenshot placeholders with captures from your own local test environment. Use test accounts and disposable documents for demonstrations.

## 1. Register

1. Open the Vite frontend URL shown by `npm run dev`.
2. Choose **Create an account**.
3. Enter full name, email, and a password between 8 and 128 characters.
4. Submit the form; correct validation or server errors if shown.
5. After successful registration, the UI displays confirmation and returns to login.

The current registration form does not include a confirm-password field. Public registration creates a normal user, not an administrator.

**Screenshot placeholder:** `[SCREENSHOT-01-Registration.png]` — registration form with example-safe data (mask personal details).

## 2. Log in and session

1. Enter registered email and password.
2. Submit **Sign in**.
3. The app loads current user data and the dashboard.
4. Reload the page to observe session restoration through `/api/auth/me`.
5. Choose **Log out** and confirm.

The client sends session cookies automatically. A disabled account is rejected with HTTP 403.

**Screenshot placeholder:** `[SCREENSHOT-02-Login.png]`; `[SCREENSHOT-03-Dashboard.png]`.

## 3. Upload and list files

1. In Dashboard or My Files, choose **Upload file**.
2. Select a supported document/image, no larger than 50 MiB.
3. Wait for the upload success notice.
4. Verify the file appears in My Files after the list refreshes.

The backend accepts PDF, DOCX, XLSX, PPTX, GIF, JPEG, PNG, WebP, CSV, and plain text declared MIME types. File bytes go to private Supabase Storage; MongoDB stores metadata.

**Screenshot placeholder:** `[SCREENSHOT-04-My-Files.png]`.

## 4. Preview and download

1. Choose **Preview** on a PDF.
2. Use page navigation and zoom controls in the PDF.js modal.
3. Close and reopen if a short-lived preview link expires or loading fails.
4. Choose **Download** for an authorized file.

Owners can preview/download. A shared `read` user can preview but not download. A shared `download` user can do both. The backend enforces these rules; UI controls are not the security boundary.

**Screenshot placeholder:** `[SCREENSHOT-05-PDF-Preview.png]`.

## 5. Share a file

1. From an owned file row, select **Share**.
2. Enter a registered user’s email.
3. Choose **Read only** or **Download**.
4. Choose **24 Hours**, **7 Days**, **30 Days**, or **No Expiry**.
5. Submit and review the success notice.

Expiry is calculated by the server, not the browser clock. Existing records with no expiry remain permanent.

**Screenshot placeholder:** `[SCREENSHOT-06-Share-Dialog.png]`.

## 6. Manage and revoke access

1. On an owned file, select **Manage access**.
2. Review recipient, permission, expiry date/status.
3. Select **Unshare** and confirm.
4. Verify the recipient no longer sees the share and new preview/download API requests are denied.

Already-issued signed URLs may remain usable until their 60-second expiry.

**Screenshot placeholder:** `[SCREENSHOT-07-Manage-Access.png]`.

## 7. Version history

1. Select **Versions** beside an owned or shared file.
2. Review newest-first version rows: number, filename, size, date, and uploader identifier.
3. Use **Preview** for PDF versions.
4. Use **Download** only when owner or share permission allows it.
5. As owner, choose **Upload new version**, select a replacement file, and wait for confirmation.
6. As owner, choose **Restore** on an older version and confirm. The prior versions remain in history.

Shared users may inspect history and use authorized preview/download, but cannot upload/restore. Authorization is enforced by backend routes.

**Screenshot placeholder:** `[SCREENSHOT-08-Version-History.png]`; `[SCREENSHOT-09-Restore-Confirmation.png]`.

## 8. Administrator dashboard

1. Sign in with an administrator account provisioned through an authorized administrative process.
2. Open **Administration** in the sidebar.
3. Review total users, files, and metadata-derived storage bytes.
4. Search users by name/email and navigate pages.
5. Activate/deactivate accounts. Confirm the action; self-deactivation is blocked by backend.
6. Review activity events and use activity pagination.

A normal user should receive 403 when calling admin APIs. Do not expose admin credentials in screenshots.

**Screenshot placeholder:** `[SCREENSHOT-10-Admin-Statistics.png]`; `[SCREENSHOT-11-Admin-Users.png]`; `[SCREENSHOT-12-Admin-Activity.png]`.

## 9. Errors and recovery

- Invalid form data: correct fields based on inline message.
- Unsupported/oversized upload: select an allowed file within 50 MiB.
- 401: sign in again.
- 403 disabled account or insufficient download permission: contact the owner/admin as appropriate.
- 404 file/version: it may be deleted, revoked, expired, or inaccessible.
- Preview signed URL expiry: close and request a new preview.
- Server unavailable: confirm backend and frontend local services are running and check terminal diagnostics without sharing secrets.