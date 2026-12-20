# SecureCloud Documentation Source Index

This folder contains verified technical source material for generating one consolidated DSCC Lab project report. It supplements, rather than replaces, the application source. Facts were checked against the repository on 2026-11-03; fill placeholders and capture your own manual-test evidence before submission.

| File | Purpose |
|---|---|
| `PROJECT_OVERVIEW.md` | Problem context, project summary, features, scope, status |
| `SYSTEM_ARCHITECTURE.md` | Components and Mermaid interaction/workflow diagrams |
| `TECHNOLOGY_STACK.md` | Verified runtimes, packages, scripts, and rationale |
| `DIRECTORY_STRUCTURE.md` | Relevant repository layout and module ownership |
| `DATABASE_SCHEMA.md` | Mongoose models, embedded records, indexes, relationships |
| `COMPLETE_API_REFERENCE.md` | Actual route inventory and request/response contracts |
| `CORE_WORKFLOWS.md` | Authentication, file, share, version, admin sequences |
| `FRONTEND_DOCUMENTATION.md` | React screens, components, client APIs, states, UI limits |
| `BACKEND_DOCUMENTATION.md` | Express startup, routing, middleware, controller/service behavior |
| `SECURITY_DOCUMENTATION.md` | Implemented controls, trust boundaries, limitations, recommendations |
| `FILE_STORAGE_AND_VERSIONING.md` | Private object storage, metadata, versions, restoration, cleanup |
| `ADMIN_MODULE_DOCUMENTATION.md` | Admin statistics, user listing/status, activity routes |
| `TESTING_DOCUMENTATION.md` | Real test files, test scope, verified current results |
| `INSTALLATION_AND_EXECUTION.md` | Local prerequisites, env names, install/run/build/test steps |
| `USER_MANUAL.md` | End-user and admin operating instructions |
| `PROJECT_LIMITATIONS_AND_FUTURE_SCOPE.md` | Current gaps and technically grounded next work |
| `SCREENSHOT_CHECKLIST.md` | Suggested screenshots with captions and privacy checks |
| `DOCUMENTATION_INDEX.md` | This index and document-generation guidance |

## Accuracy rules for the final consolidated report

- Keep collection/model descriptions consistent with `DATABASE_SCHEMA.md`.
- Keep route paths and status/error conditions consistent with `COMPLETE_API_REFERENCE.md`.
- State automated tests separately from manual verification; repository tests are mocked.
- Do not assert live cloud integration, deployment, backup, or production readiness without separate evidence.
- Never include `.env` contents, private keys, session cookies, real file names, or personal account data.
- Mark institution-specific information as placeholders until supplied by the student.
