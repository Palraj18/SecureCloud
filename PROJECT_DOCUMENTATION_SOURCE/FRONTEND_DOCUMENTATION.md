# SecureCloud Frontend Documentation

## Framework and entry points

The client is a JavaScript React application built with Vite. `client/index.html` contains the root element and loads `src/main.jsx`. `main.jsx` renders `App` inside React StrictMode. `App.jsx` owns authentication state and renders login/register or the authenticated Dashboard.

## API communication

`client/src/api.js` centralizes fetch calls. Requests include `credentials: 'include'` to carry the session cookie. JSON requests set `Content-Type`; multipart uploads leave it to the browser. Network failures are converted into friendly messages and API JSON errors are surfaced to components.

The Vite development server proxies `/api` to `http://localhost:3000`. No client-side Supabase SDK or credential is present. The client receives short-lived signed URLs only after calling an authenticated API endpoint.

## Main interface areas

- **AuthPanel/LoginForm:** email/password validation, API login, inline error/loading state.
- **RegisterForm:** name, email, password length validation, registration API call, success message and navigation to login. It does not currently request password confirmation.
- **Dashboard:** sidebar navigation, session user, alerts/notices, owned/shared files, upload controls, share/manage-access dialogs, PDF preview, version history, and admin panel.
- **FileTable:** file name, size/date, preview for PDFs, download controls, share/manage access/delete for owned files, and version history action. Client controls are convenience; server authorization remains mandatory.
- **AdminPanel:** stats cards, searchable/paginated users, activate/deactivate control, activity listing/pagination, loading/empty/error states.
- **ThemeToggle:** light/dark theme stored in `localStorage` key `securecloud-theme`.
- **PDF preview:** React-PDF `Document`/`Page`; PDF.js worker is bundled with Vite. The preview modal provides page navigation and zoom, but no dedicated download/print/drawing controls.

## File/version UI flow

The shared file table’s Version History action calls `getFileVersions`. The modal sorts versions descending and shows number, filename, size, upload date, uploader identifier, and current badge. Owners receive upload-version and restore controls; shared users do not. Preview and download requests pass file ID and version number to backend APIs. Read-only share UI omits download, and the backend independently rejects it.

Version uploader display currently shortens the uploader ObjectId to its last characters; the API does not populate uploader profile names in version entries.

## Sharing UI

The share dialog collects recipient email, `read`/`download` permission, and `24h`, `7d`, `30d`, or `never` duration. The API sends these choices to the backend; expiration is calculated there. Owner access management displays recipient identity, permission, expiry status, and Unshare. Shared-with-me rows show permission and expiry state.

## Responsive and theme behavior

Styles are in `App.css` and `index.css`, using CSS variables for surfaces, text, lines, and accent colors. Responsive media queries adapt the dashboard, tables/modals, and auth layout. The selected theme is persisted in browser localStorage.

## Error and loading states

Authentication forms, file operations, admin sections, version history, and PDF rendering use loading/error/notice feedback. Signed URLs may expire; preview messages instruct users to close and reopen preview. User-interface validation improves usability but does not replace server validation.

## Frontend limitations

- No React Router package is configured; Dashboard pages use component state rather than URL routes.
- No dedicated admin activity action filter in the current UI, though the API supports action filtering.
- Remember-me and password recovery are not implemented as backend capabilities.
- Registration form does not have a confirmation-password field.
- Client hides controls based on permission, but backend enforcement is the security boundary.
- PDF.js’s worker creates a large build asset; Vite currently warns about bundle size.