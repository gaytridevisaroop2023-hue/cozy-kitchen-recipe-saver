# Security Specification — Cupboard & Crumb

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document lives under `/users/{userId}/...` and requires `request.auth != null`, `request.auth.uid == userId`, and `data.ownerId == request.auth.uid` (or `data.uid == request.auth.uid` for profile).
2. **Email Verification for Writes**: All create/update/delete operations require `request.auth.token.email_verified == true` (Google Sign-In provides verified email tokens).
3. **Zero PII Stored**: User profiles store only `uid`, `displayName`, `unitSystem`, `seededStarters`, and timestamps — never email, phone, or address.
4. **Immutable Ownership & Timestamps**: `ownerId`/`uid` and `createdAt` cannot change after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. **Bounded Payloads & Safe URLs**: Strings enforce strict `maxLength`, `ingredients` (1–40) and `steps` (1–30) validate every single element (indices `0..39` and `0..29`) for exact shape, types, and length limits, and `photoUrl` permits only `''` or `https://` URLs (no `data:` blobs or `javascript:` URIs).
6. **No Blanket Reads**: `list` queries on `recipes`, `collections`, and `groceries` enforce both path ownership (`isOwner(userId)`) and document field ownership (`resource.data.ownerId == request.auth.uid`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Cross-User Read**: User A reads `/users/userB/recipes/rec1`.
2. **Cross-User List Scraping**: User A lists `/users/userB/recipes`.
3. **Identity Spoofing on Create**: User A writes `/users/userA/recipes/rec1` with `{ ownerId: "userB", ... }`.
4. **Unverified Token Write**: Authenticated user with `email_verified: false` creates a recipe.
5. **Shadow / Ghost Field Injection**: User A creates a recipe containing an extra key `{ isAdmin: true }`.
6. **Path ID Poisoning**: User A writes `/users/userA/recipes/bad$id with spaces and 200 chars...`.
7. **Owner Mutation on Update**: User A updates recipe changing `ownerId` from `"userA"` to `"userB"`.
8. **Backdated Timestamp Spoofing**: User A creates a recipe with `createdAt: Timestamp(2020-01-01)` instead of `request.time`.
9. **Value Poisoning on Update**: User A toggles `isFavorite` with `"yes"` (string) instead of boolean.
10. **Oversized Array Exhaustion / Non-First Element Poisoning**: User A creates a recipe with `steps` containing 50 items (> 30 max) or an invalid ingredient/step beyond index `0` (e.g., index `1`, `29`, or `39`).
11. **Unsafe Image URI Injection**: User A sets `photoUrl: "javascript:alert(1)"` or `"data:image/png;base64,..."`.
12. **Arbitrary Profile Doc ID**: User A writes `/users/userA/profile/admin` instead of `info`.

## 3. Firebase Storage & Shared Download URL Privacy
- **`storage.rules` Access**: Direct `get` (including `getDownloadURL()` and un-tokenized REST reads) and `list` are restricted to the authenticated owner (`request.auth.uid == userId`). `create`, `update`, and `delete` additionally require `email_verified == true`, valid image filename extensions, `image/jpeg|png|webp` MIME type, and file size `<= 5 MB`.
- **Tokenized Download URL Implications**: Firebase's `getDownloadURL()` returns a capability URL containing a long-lived `?alt=media&token=<uuid>` parameter. Anyone who obtains that exact URL (for example, by receiving a shared recipe link or forwarded message) can fetch the image **bypassing `storage.rules`**, and browsers/CDNs may cache it (`cacheControl: public, max-age=31536000`).
- **Revocation**: Revoking a shared recipe link removes the `/sharedRecipes/{shareId}` document, which stops new visitors from opening the recipe page, **but does not invalidate a previously copied image download URL**. To revoke an image URL immediately, delete the recipe photo (or object in Storage) or revoke its download token in the Firebase Console.
- **No Sensitive Photos**: Users should avoid uploading photos that contain sensitive personal information (faces, addresses, labels) if they intend to share those recipes publicly.
- **Verification Note**: `firestore.rules.test.ts` includes a max-size 40-ingredient + 30-step recipe test so the runtime Firestore expression budget (1,000 expressions per request) can be verified whenever `npm run test:rules` is run in an environment with Java installed.
