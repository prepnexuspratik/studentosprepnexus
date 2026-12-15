# STUDENT OS Security Specification

## 1. Data Invariants
1. Every document across `/users/{userId}` and its 11 subcollections (`habits`, `dailyRecords`, `subjects`, `syllabusTopics`, `studySessions`, `tasks`, `moodLogs`, `scheduleEvents`, `goals`, `journalNotes`, `books`) is strictly owned by `userId`.
2. Every authenticated write requires `request.auth != null`, `request.auth.token.email_verified == true`, and `request.auth.uid == userId`.
3. Every document contains an immutable `ownerId` matching `request.auth.uid`.
4. All string fields enforce explicit `.size()` caps and IDs enforce `^[a-zA-Z0-9_-]+$` (`<= 128` chars) to block 1MB payload poisoning and ID spoofing.
5. All `createdAt` and `updatedAt` timestamps must match `request.time`.
6. Subcollection creates require the parent `/users/{userId}` profile document to exist (`exists(...)`), preventing orphaned writes.
7. List queries explicitly enforce `resource.data.ownerId == request.auth.uid` on top of the bound `userId` wildcard.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Cross-user read: User B requests `get /users/userA/dailyRecords/2026-12-15` -> `PERMISSION_DENIED`.
2. Unverified email write: User A with `email_verified: false` writes to `/users/userA` -> `PERMISSION_DENIED`.
3. Identity spoofing on create: User A creates a task under `/users/userA/tasks/t1` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
4. Shadow field injection: User A creates a habit with an extra undocumented field `isAdmin: true` -> `PERMISSION_DENIED`.
5. Immutable ownerId mutation: User A updates a task attempting to change `ownerId` -> `PERMISSION_DENIED`.
6. Timestamp forgery: User A creates a studySession with a backdated `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`.
7. Document ID poisoning: User A attempts to create `/users/userA/tasks/bad..slash` or a 200-char ID -> `PERMISSION_DENIED`.
8. Unbounded string payload: User A writes a 50,000-character `title` on a task -> `PERMISSION_DENIED`.
9. Unbounded array payload: User A writes 200 items into `completedHabitIds` on a dailyRecord -> `PERMISSION_DENIED`.
10. Invalid enum value: User A writes `mood: "DIAGNOSED"` on a moodLog -> `PERMISSION_DENIED`.
11. Orphaned subcollection write: User A writes to `/users/userA/habits/h1` before `/users/userA` exists -> `PERMISSION_DENIED`.
12. Cross-user list scrape: User B lists `/users/userA/journalNotes` -> `PERMISSION_DENIED`.
