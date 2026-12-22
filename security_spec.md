# MathHelp Firestore Security Spec (Phase 0)

## 1. Data Invariants
1. **Owner-Only PII Isolation**: A `/users/{userId}` document contains `email` and personal preferences. Only the authenticated owner (`request.auth.uid == userId`) can `get`, `create`, `update`, or `delete` it.
2. **No Enumeration**: `allow list` is explicitly denied (`false`) on `/users/{userId}` so no client can scrape accounts.
3. **Immutable Identity & Timestamps**: `uid` must equal `request.auth.uid` and `userId`, and both `uid` and `createdAt` cannot change on update. `createdAt` and `updatedAt` must equal `request.time`.
4. **No Shadow Fields**: Creates enforce exact required/allowed keysets (`hasAll` + `hasOnly`). Updates enforce `affectedKeys().hasOnly(...)` per action plus full `isValidUserProfile(incoming())`.
5. **Bounded Values**: Every string, number, enum, and list (`completedIds.size() <= 30`) is strictly typed and bounded.
6. **No Admin Privilege Escalation**: `role` is restricted to `'student' | 'instructor'` (UI personalization only).

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated read of `/users/u1` → DENIED.
2. User A (`uA`) reading User B (`/users/uB`) → DENIED.
3. Listing `/users` collection → DENIED.
4. Creating `/users/uA` with `uid: "uB"` → DENIED.
5. Creating `/users/uA` with shadow field `isAdmin: true` → DENIED.
6. Creating `/users/uA` with `role: "admin"` → DENIED.
7. Creating `/users/uA` with client-forged `createdAt` != `request.time` → DENIED.
8. Creating `/users/uA` with `displayName` > 80 chars → DENIED.
9. Updating `/users/uA` changing immutable `uid` or `createdAt` → DENIED.
10. Updating `/users/uA` with `themeMode: "neon"` → DENIED.
11. Updating `/users/uA` with `autoLightStartHour: 25` or `animationSpeed: 99` → DENIED.
12. Updating `/users/uA` with `completedIds` array of 50 items or non-string first element → DENIED.

## 3. Red Team Audit Summary
- **Identity Spoofing**: Blocked by `isOwner(userId)` and `data.uid == request.auth.uid`.
- **Shadow Updates**: Blocked by `hasOnly` on both create and update.
- **PII Blanket Read**: Blocked — `get` strictly requires `isOwner(userId)` and `list` is `false`.
- **Value Poisoning**: Blocked — `isValidUserProfile(incoming())` runs on both `create` and `update`.
- **Path Variable Poisoning**: Blocked — `isValidId(userId)` gates `get`, `create`, `update`, and `delete`.
