# SecureCloud Directory Structure

The following omits `.env`, `node_modules`, build output, and generated dependency contents. It reflects the inspected source layout; optional generated files can vary by checkout.

```text
SecureCloud/
├── client/
│   ├── public/                 # Static public assets
│   ├── src/
│   │   ├── assets/             # React/Vite and UI assets
│   │   ├── api.js              # Credentialed API helper and endpoint functions
│   │   ├── App.jsx             # Auth, file workspace, version, sharing, admin UI
│   │   ├── App.css             # Application components and responsive layouts
│   │   ├── index.css           # Global typography/reset
│   │   └── main.jsx            # React createRoot entry point
│   ├── index.html              # Vite HTML entry
│   ├── vite.config.js           # React plugin and /api development proxy
│   ├── package.json             # Client dependencies and scripts
│   └── package-lock.json
├── scripts/
│   └── promote-palraj-admin.js # One-time guarded account promotion utility
├── server/
│   ├── config/
│   │   ├── database.js          # Mongoose connection from environment
│   │   └── supabase.js          # Server-side Supabase client
│   ├── controllers/
│   │   ├── auth-controller.js
│   │   ├── file-controller.js
│   │   └── admin-controller.js
│   ├── middleware/
│   │   ├── require-authentication.js
│   │   └── require-admin.js
│   ├── models/
│   │   ├── user.js
│   │   ├── file.js
│   │   └── activity-log.js
│   ├── routes/
│   │   ├── auth-routes.js
│   │   ├── file-routes.js
│   │   └── admin-routes.js
│   ├── services/
│   │   ├── storage-service.js
│   │   └── activity-service.js
│   ├── utils/
│   │   ├── file-permissions.js
│   │   └── safe-diagnostics.js
│   └── app.js                  # Express middleware and router mounting
├── test/
│   ├── disabled-account-login.test.js
│   ├── file-access-permissions.test.js
│   └── file-version-sharing.test.js
├── server.js                   # Backend startup
├── package.json                # Root/backend scripts and dependencies
├── package-lock.json
├── .env.example                # Placeholder variable names only
└── README.md
```

## Request flow by ownership

- `server.js`: loads local environment, validates session secret presence, connects MongoDB, then starts the app.
- `server/app.js`: configures HTTP middleware and mounts routers.
- Routers bind HTTP paths and middleware.
- Controllers implement validation, authorization-dependent operations, and response mapping.
- Models define persisted document structures.
- Services isolate Supabase and activity persistence.
- Utilities centralize permission evaluation and safe diagnostics.