# Security Specification — Cupboard & Crumb

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document lives under `/users/{userId}/...` and requires `request.auth != null`, `request.auth.uid == userId`, and `data.ownerId == request.auth.uid` (or `data.uid == request.auth.uid` for profile).
2. **Email Verification for Writes**: All create/update/delete operations require `request.auth.token.email_verified == true` (Google Sign-In provides verified email tokens).
3. **Zero PII Stored**: User profiles store only `uid`, `displayName`, `unitSystem`, `seededStarters`, and timestamps — never email, phone, or address.
4. **Immutable Ownership & Timestamps**: `ownerId`/`uid` and `createdAt` cannot change after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. **Bounded Payloads & Safe URLs**: Strings enforce strict `maxLength`, arrays enforce `size() <= MAX` with element-0 type guards, and `photoUrl` permits only `''` or `https://` URLs (no `data:` blobs or `javascript:` URIs).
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
10. **Oversized Array Exhaustion**: User A creates a recipe with `steps` containing 50 items (> 30 max).
11. **Unsafe Image URI Injection**: User A sets `photoUrl: "javascript:alert(1)"` or `"data:image/png;base64,..."`.
12. **Arbitrary Profile Doc ID**: User A writes `/users/userA/profile/admin` instead of `info`.
