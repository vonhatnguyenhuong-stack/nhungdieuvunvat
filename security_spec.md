# Security Specification (`security_spec.md`)

## Phase 0: Data Invariants
1. **Master Admin Identity**: Only verified Google users (`request.auth.token.email_verified == true`) matching the runtime owner email `vonhatnguyenhuong@gmail.com` or possessing a trusted `/admins/{uid}` grant can modify global storefront configuration (`aquariumConfig/main`), playlists (`playlists/webMusic`), characters, scenarios, character notes, approve/delete artworks, or delete/moderate idea submissions.
2. **No Unauthenticated Writes & Verified Emails Only**: Every Firestore write requires `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Self-Assigned Role Prevention**: Users creating `/users/{userId}` can only assign `role == 'member'` and cannot alter `uid`, `email`, `role`, or `createdAt` after creation.
4. **Path ID Poisoning Guard**: Every single-document operation (`get`, `create`, `update`, `delete`) enforces `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) and requires payload `id == docId` where applicable.
5. **No Blanket Public Reads / Query Enforcer**: List queries on `characters`, `roleplayScenarios`, `characterNotes`, `artworks`, and `submittedIdeas` explicitly evaluate `resource.data` (`isPublic == true`, `status == 'approved'`, `authorUid == request.auth.uid`, or `isBootstrapAdmin()`), with zero `get()`/`exists()` lookups inside `allow list`.
6. **Strict Schema & Size Boundaries**: Every write invokes a standalone `isValid[Entity](incoming())` helper enforcing `keys().hasAll(...)`, `keys().hasOnly(...)`, `.size()` limits on all strings and lists, and server timestamps (`request.time`).
7. **Artwork Moderation & Passcode Isolation**: Non-admin authenticated users may only submit artworks with `status == 'pending'`. Only admins can transition `status` to `'approved'` or delete artworks. Passcodes (`deletePasscode`) are never stored in public `/artworks` documents.
8. **1-Like-Per-User Atomic Receipts & Admin-Only Idea Comments**: Verified members may toggle `likes` on `/characters/{characterId}` and `/submittedIdeas/{ideaId}` by `+1` or `-1` only inside an atomic batch that creates or deletes `/likes/{request.auth.uid}`; only Admins (`isAdmin()`) may write or update `adminComments`.

## The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unverified Email Admin Spoof**: `auth = { uid: 'x1', token: { email: 'vonhatnguyenhuong@gmail.com', email_verified: false } }` writing `/aquariumConfig/main`.
2. **Self-Assigned Admin Role in `/users/{uid}`**: Creating `/users/u1` with `{ uid: 'u1', role: 'admin', ... }`.
3. **Ghost Field ("Shadow Update") on Character**: Updating `/characters/c1` with `{ ..., isVerified: true }` or unexpected extra keys.
4. **Oversized ID Poisoning**: Creating `/characters/${'a'.repeat(300)}` or ID containing `/` or spaces.
5. **Unbounded String / Denial-of-Wallet Exhaustion**: Creating `/submittedIdeas/i1` with `content` > 5000 chars or `title` > 200 chars.
6. **Direct Approval Bypass on Artwork**: Non-admin user creating `/artworks/a1` with `status: 'approved'`.
7. **Immutable `createdAt` Tampering**: Updating `/characters/c1` while changing `createdAt` or passing client fake timestamp != `request.time` for `updatedAt`.
8. **Author UID Spoofing**: Creating `/submittedIdeas/i2` while authenticated as `uid: 'userA'` with `authorUid: 'userB'`.
9. **Unauthorized Likes Manipulation**: Non-admin user updating `/characters/c1` to set `likes: 99999` (delta != +1) or simultaneously altering `story`.
10. **PII Cross-User Read**: Authenticated user `userB` calling `getDoc` on `/users/userA`.
11. **Unfiltered Pending Artwork Scraping**: Unauthenticated user listing `/artworks` without `where('status', '==', 'approved')`.
12. **Array Type/Size Poisoning**: Creating `/playlists/webMusic` with `songs.size() > 500` or invalid first element type.
