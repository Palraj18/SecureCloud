# Manual checks for sharing and version restore

Use a test deployment and two test accounts in separate browser profiles. Sign in as the owner in one and the recipient in the other. Prepare two harmless PDFs with visibly different text, “Version 1” and “Version 2”.

## 1. Revoke a download share

1. As the owner, upload the first PDF and grant the recipient download access.
2. As the recipient, open Shared with me and download the PDF. Check that it says “Version 1”.
3. As the owner, revoke the share.
4. As the recipient, refresh Shared with me. The file should disappear. If a stale tab still offers Download, try it and check that a fresh request cannot obtain a new download URL.

An existing signed URL can remain valid until it expires. A cached preview or a previously downloaded copy does not demonstrate continued access. Keep signed URLs out of reports.

## 2. Restore the first version without losing the second

1. As the owner, upload the second PDF as a new version of the same file. Confirm the current download says “Version 2”.
2. Restore version 1 from the version history, then refresh the page.
3. Download the current file again. It should say “Version 1”.
4. Open version history and download version 2 directly. It should still say “Version 2”.
5. Confirm the recipient still cannot see the file after refreshing.

Record the build, browser, expected result and actual result for each check. Mark skipped steps as untested. Delete the test file when finished.
