# SecureCloud Limitations and Future Scope

## Verified current limitations

1. **Signed URL revocation window:** Supabase URLs are signed for 60 seconds. A URL issued before share revocation/expiry can remain usable until it expires.
2. **Historical object deletion:** File deletion removes the current object and File record but does not enumerate every historical version object; old private objects may become orphaned.
3. **Ambiguous version update:** Cleanup verifies whether a new object is referenced. If MongoDB cannot answer, the object is retained to avoid possible data loss, which may leave an orphan.
4. **Automated test boundary:** Current tests mock storage/models and do not validate live provider, browser session, or full end-to-end behavior.
5. **No deployment evidence:** Repository inspection did not establish production hosting, TLS termination, domain, monitoring, backups, or disaster recovery.
6. **Registration UX:** Current registration form has no confirm-password field. No password recovery/email verification flow was found.
7. **PDF bundle size:** Production build succeeds but warns that the PDF.js worker contributes a large chunk.
8. **Admin UI scope:** Admin statistics/users/status/activity screens exist. Activity action filtering is supported by API but not exposed as a UI filter.
9. **Shared-user version controls:** Shared users can inspect history and use backend-authorized preview/download; new version upload and restore remain owner-only.

## Future enhancements

- Add a durable cleanup/outbox process for orphaned objects and deletion of all historical objects after explicit owner deletion.
- If immediate revocation is required, proxy downloads through the backend or use an architecture that can revoke server-mediated access; short-lived signed URLs alone cannot cancel already-issued links.
- Add integration and browser end-to-end tests with isolated staging services.
- Add content-signature validation, malware scanning, configurable quotas, and upload throttling by account.
- Add password confirmation, recovery, email verification, and stronger account lifecycle workflows.
- Add admin activity filters, export, retention policy, and audit integrity safeguards.
- Add pagination and indexes based on measured query workload; evaluate indexes for share recipient and version/current fields.
- Introduce code splitting/lazy loading for PDF.js and measure bundle/runtime performance.
- Define TLS, CORS allowlist, secrets management, database least privilege, backups, retention, incident response, and monitoring for deployment.
- Add folders, collaborative editing, notifications, and multi-tenant organization features only after requirements and authorization models are specified.

These are recommendations, not claims that the functionality already exists.