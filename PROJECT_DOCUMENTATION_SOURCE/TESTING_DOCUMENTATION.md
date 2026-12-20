# SecureCloud Testing Documentation

## Test framework and execution

The root `package.json` defines:

```bash
npm test
```

which runs Node’s built-in test runner (`node --test`). Tests are CommonJS JavaScript under `test/`. The version/access suites stub `Module._load` dependencies so controllers use fake model and storage implementations; the disabled-login suite mocks User/bcrypt/activity dependencies. No real MongoDB or Supabase connection is needed by these tests.

## Verified test files and scenarios

### `test/disabled-account-login.test.js`

- A disabled user with a correct password receives 403.
- Session regeneration/save are not called.
- No login activity is recorded for the rejected login.

### `test/file-access-permissions.test.js`

- Owner can preview and download.
- Read-only share can preview but cannot download.
- Download share can preview/download.
- Unrelated user cannot preview/download.
- After revoke, new preview/download requests fail.

### `test/file-version-sharing.test.js`

- Legacy file appears as virtual Version 1 without mutating it.
- Owner version preview/download.
- Read and download share version permissions.
- Outsider and expired share denial.
- Legacy missing expiry remains non-expiring.
- Server-side 24-hour expiry calculation; No Expiry null; invalid duration rejection.
- Owner can revoke an expired record.
- Restore updates current metadata and keeps all history/objects.
- Successful new version appends Version 1 and Version 2.
- Concurrent update conflict returns 409 and only cleans an unreferenced new object.
- Metadata update failure preserves original state and cleans only a confirmed-unreferenced new object.
- Ambiguous/reference-positive state retains the uploaded object.

## Current verified result

The latest verified `npm test` run reported **20 tests passed, 0 failed**. Verify again immediately before submission using `npm test`; test results are time- and code-state-specific.

The latest verified client production build used:

```bash
npm --prefix client run build
```

It succeeded. Vite emitted a non-blocking chunk-size warning for the bundled PDF.js worker.

## Test limitations

These are mocked controller tests. They do not prove live MongoDB index/permission behavior, Supabase bucket configuration, browser cookie behavior, CORS deployment configuration, PDF rendering against a real file, or end-to-end UI journeys. No Postman/manual test execution evidence is checked into the repository. Do not describe manual tests as completed unless separately run and recorded.

## Suggested additional tests

- Active share just before expiry and exact expiry boundary.
- Expiry malformed/null/missing edge cases and reshare after expiration.
- Upload-service failure and cleanup-service failure paths.
- Invalid/non-PDF version preview and invalid ObjectId/version inputs.
- Admin route 401/403 integration and status update request shape.
- Browser tests for session restoration, version dialog controls, and responsive layout.