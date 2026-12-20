# SecureCloud Admin Module

## Authorization

Admin endpoints are mounted under `/api/admin`. Each route applies `requireAuthentication` followed by `requireAdmin`. Authentication resolves the session user, rejects disabled accounts, and stores the server-loaded User document in `request.user`. Admin middleware permits only `request.user.role === 'admin'`. Client-supplied role values are not trusted. Public registration creates default-role users and does not accept a role field.

## Dashboard statistics

`GET /api/admin/stats` executes user/file counts and a MongoDB aggregation summing `File.size`. Response:

```json
{
  "stats": {
    "totalUsers": 0,
    "totalFiles": 0,
    "totalStorageBytes": 0
  }
}
```

An empty file collection yields zero storage bytes. The values come from MongoDB metadata, not a live Supabase bucket inventory.

## User listing

`GET /api/admin/users?page=1&limit=20&search=...` returns safe fields: ID, name, email, role, `isActive`, and registration timestamp, plus pagination metadata. Page must be a positive integer; limit is 1–100; search is optional, capped at 100 characters, escaped, and applied case-insensitively to name/email. Legacy users missing `isActive` are represented as active.

## Account status

`PATCH /api/admin/users/:id/status` accepts exactly one JSON field, Boolean `isActive`. It validates ObjectId and account existence, disallows an admin from disabling their own account, updates only `isActive`, uses no upsert, and disables timestamp modification for that update. It returns safe user details. Subsequent protected requests for an inactive account return 403.

## Activity log

`GET /api/admin/activity?page=1&limit=20&action=upload` supports pagination and an allowlisted action filter. Results are newest-first and contain activity ID, actor ID, action, optional target user/file IDs, safe metadata, and timestamp. The controller does not populate user/file documents and maps metadata through a whitelist.

## Activity sources

Auth, file, version, share/revoke, and status controllers call the activity service after successful operations. Those calls are best effort and do not fail the primary operation if logging fails.

## Administrative bootstrap

There is no public admin-creation endpoint. The repository includes a one-time promotion script under `scripts/` that targets one normalized email with a match-count guard; it is a privileged utility and must only be run with explicit operational authorization. This documentation does not execute it or identify any account as promoted.