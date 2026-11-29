# SIMPUL — Security Specification & Payload-First Security TDD

## 1. Data Invariants
1. **Strict Multi-Tenant UID Isolation**: Every document in `/users/{uid}` and its subcollections (`notes`, `notebooks`, `folders`, `tags`, `noteLinks`, `attachments`, `tasks`, `projects`, `templates`, `reminders`) MUST only be readable or writable by a verified authenticated user whose `request.auth.uid == uid` and whose document payload `ownerId == uid` (or `uid == request.auth.uid` for profile).
2. **Email Verification Mandate**: All writes require `request.auth.token.email_verified == true`.
3. **Path Variable & ID Hardening**: All path IDs (`uid`, `noteId`, `notebookId`, `folderId`, `tagId`, `linkId`, `attachmentId`, `taskId`, `projectId`, `templateId`, `reminderId`) must match `^[a-zA-Z0-9_\-]+$` with length <= 128 and match the payload `id` field.
4. **Master Gate Relational Sync**: Every subcollection write under `/users/{uid}/*` requires the parent `/users/{uid}` profile document to exist (`exists(/databases/$(database)/documents/users/$(uid))`).
5. **Strict Schema & Anti-Update-Gap**: Every `create` and `update` must validate the complete entity schema with `hasAll` and `hasOnly`, enforcing strict string length limits, bounded array sizes, and enum validation.
6. **Temporal & Immortal Field Integrity**: `createdAt` must equal `request.time` on `create` and remain immutable (`incoming().createdAt == existing().createdAt`) on `update`. `updatedAt` must equal `request.time` on both `create` and `update`. `ownerId` and `id` are immutable on `update`.
7. **Attachment Bounds**: Attachment `size` must be `> 0` and `<= 26214400` (25 MB limit per PRD §4.5) and `mimeType` must never be an executable type.

## 2. The "Dirty Dozen" Payloads (Designed to Break Identity, Integrity, and State)

1. **Cross-Tenant Note Read/Write (Identity Spoofing)**:
   Authenticated as `user_attacker`, attempting to write to `/users/user_victim/notes/note_1` with `ownerId: "user_victim"`.
   Expected: `PERMISSION_DENIED`.
2. **Unverified Email Write (Email Spoofing)**:
   Authenticated as `user_1` with `email_verified: false`, attempting to create `/users/user_1`.
   Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection on Note Update (Anti-Update-Gap)**:
   Authenticated as `user_1`, updating `/users/user_1/notes/note_1` with an unauthorized field `isAdmin: true`.
   Expected: `PERMISSION_DENIED`.
4. **Orphan Subcollection Write Without Parent User Profile (Master Gate Bypass)**:
   Authenticated as `user_no_profile`, creating `/users/user_no_profile/notes/note_1` when `/users/user_no_profile` does not exist.
   Expected: `PERMISSION_DENIED`.
5. **ID Poisoning Attack (Path Variable Mismatch / Regex Failure)**:
   Authenticated as `user_1`, creating `/users/user_1/notes/bad$id!` or payload `{ id: "different_id" }`.
   Expected: `PERMISSION_DENIED`.
6. **Denial of Wallet Oversized Title/Content String (Boundary Overflow)**:
   Authenticated as `user_1`, creating a note with `title` of length 500 (exceeding `maxLength: 300`).
   Expected: `PERMISSION_DENIED`.
7. **Unbounded Array Bomb on `tagIds` (Total Array Guarding)**:
   Authenticated as `user_1`, creating a note with 25 tags in `tagIds` (exceeding `maxLength: 20`).
   Expected: `PERMISSION_DENIED`.
8. **Immortal Field Mutation (`createdAt` or `ownerId` Tampering on Update)**:
   Authenticated as `user_1`, updating `/users/user_1/notes/note_1` and changing `ownerId` to `"user_2"`.
   Expected: `PERMISSION_DENIED`.
9. **Client Timestamp Forgery (Temporal Integrity Violation)**:
   Authenticated as `user_1`, creating a note with a past or future `createdAt` instead of `request.time`.
   Expected: `PERMISSION_DENIED`.
10. **PII Leak on User Profile (`get` / `list` by Non-Owner)**:
    Authenticated as `user_2`, reading `/users/user_1` containing `email`.
    Expected: `PERMISSION_DENIED`.
11. **Oversized or Executable Attachment Upload Metadata**:
    Authenticated as `user_1`, creating `/users/user_1/attachments/att_1` with `size: 50000000` (> 25MB) or `mimeType: "application/x-msdownload"`.
    Expected: `PERMISSION_DENIED`.
12. **Invalid Enum State Injection on Task**:
    Authenticated as `user_1`, updating `/users/user_1/tasks/task_1` with `status: "hacked_status"`.
    Expected: `PERMISSION_DENIED`.
