# SecureCloud Screenshot Checklist

Capture screenshots only from a local/test environment using disposable accounts and non-sensitive sample documents. Mask email addresses, IDs, filenames, signed URLs, and any personal information. Never capture `.env`, terminal secrets, cookies, or service credentials.

| ID | Suggested filename | Screen/action | Suggested caption |
|---|---|---|---|
| 01 | `SCREENSHOT-01-Registration.png` | Registration form with safe sample values | Account registration interface |
| 02 | `SCREENSHOT-02-Login.png` | Login form | Session-based sign-in interface |
| 03 | `SCREENSHOT-03-Dashboard.png` | User dashboard | SecureCloud workspace overview |
| 04 | `SCREENSHOT-04-My-Files.png` | Owned file list | Owner-scoped file metadata listing |
| 05 | `SCREENSHOT-05-Upload-Complete.png` | Successful disposable upload | File upload confirmation |
| 06 | `SCREENSHOT-06-PDF-Preview.png` | PDF.js page with controls | In-app PDF page preview |
| 07 | `SCREENSHOT-07-Share-Dialog.png` | Permission and duration controls | Read/download share options and expiry selection |
| 08 | `SCREENSHOT-08-Shared-With-Me.png` | Recipient view showing permission/expiry | Active shared files for recipient |
| 09 | `SCREENSHOT-09-Manage-Access.png` | Owner share list and revoke control | Owner-controlled share management |
| 10 | `SCREENSHOT-10-Version-History.png` | Version rows and current badge | Newest-first file version history |
| 11 | `SCREENSHOT-11-Version-Restore.png` | Restore confirmation/current version | Non-destructive historical restore |
| 12 | `SCREENSHOT-12-Admin-Statistics.png` | Admin stat cards | Administrative aggregate statistics |
| 13 | `SCREENSHOT-13-Admin-Users.png` | Searchable/paginated users | Admin user and account-status management |
| 14 | `SCREENSHOT-14-Admin-Activity.png` | Activity table | Administrative activity audit view |
| 15 | `SCREENSHOT-15-Mobile-Layout.png` | Narrow viewport | Responsive SecureCloud interface |
| 16 | `SCREENSHOT-16-Dark-Theme.png` | Dark theme | Persisted dark appearance |
| 17 | `SCREENSHOT-17-Validation-Error.png` | Safe validation message | Client/server validation feedback |

## Evidence record

For each capture, note date, browser/version, local build/commit identifier, test account role (not account credentials), and whether the screen came from a live local run or a static mock. Do not label a mock as a successful live integration test.