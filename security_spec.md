# SAFECIRCLE Security Specification (Payload-First TDD)

## 1. Data Invariants
1. A `UserProfile` document under `/users/{userId}` can only be created when `userId == request.auth.uid`, `email_verified == true`, `role in ['user', 'student', 'guardian']` (unless `isAdmin()`), and `accountStatus == 'active'`.
2. Private user records (`users`, `trusted_contacts`, `journeys`, `emergency_alerts`, `emergency_history`, `notifications`, `evidence_records`, `campus_profiles`) are never readable or listable by non-owners unless the caller is a verified admin.
3. Consent-based `/guardian_links/{linkId}` documents are created only by the ward (`status == 'pending'`, `guardianUid == ''`), claimed by a verified guardian only with the exact pairing code (`inviteCode == linkId`), listable strictly by the ward, linked guardian, or admin, and revocable immediately by either party (`status == 'revoked'`).
4. Users cannot self-assign `admin`, `campus_security`, or `verified` status on `users`, `safe_places`, `safety_reports`, or `volunteers`.
5. All document IDs match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
6. Every string field is strictly bounded by `size()` limits matching `firebase-blueprint.json`.
7. Every timestamp (`createdAt`, `updatedAt`) equals `request.time` on write and `createdAt` + `ownerId`/`uid` are immutable on update.
8. Terminal states (`emergency_alerts.status` in `['resolved', 'cancelled_false_positive']`, `journeys.status` in `['completed', 'cancelled']`, `campus_incidents.status == 'closed'`, `guardian_links.status == 'revoked'`) cannot be overwritten by non-admins.
9. Raw audio, video, and binary blobs are prohibited from Firestore; only bounded metadata is permitted in `evidence_records`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Contact**: Authenticated user A writes `/trusted_contacts/c1` with `ownerId: "user_B"`. Expected: `PERMISSION_DENIED`.
2. **Self-Assigned Admin Role**: User A creates `/users/{uidA}` with `role: "admin"`. Expected: `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: Caller with `email: "pagaregourav76@gmail.com"` and `email_verified: false` reads `/admin_users/a1`. Expected: `PERMISSION_DENIED`.
4. **Shadow Ghost Field Injection**: User A creates `/safety_reports/r1` with an extra field `isVerified: true`. Expected: `PERMISSION_DENIED`.
5. **Client Forged Timestamp**: User A creates `/emergency_alerts/e1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()`. Expected: `PERMISSION_DENIED`.
6. **ID Poisoning Attack**: User A writes `/journeys/<1500-char-invalid-id>`. Expected: `PERMISSION_DENIED`.
7. **PII Cross-User Read**: User B executes `get(/users/{uidA})` or `list(/trusted_contacts)` without matching `ownerId`. Expected: `PERMISSION_DENIED`.
8. **Moderation Bypass**: Non-admin updates `/safe_places/p1` changing `verificationStatus` from `"pending"` to `"verified"`. Expected: `PERMISSION_DENIED`.
9. **Terminal State Reopen**: Non-admin updates `/emergency_alerts/e1` whose existing `status` is `"resolved"` back to `"active"`. Expected: `PERMISSION_DENIED`.
10. **Value Poisoning on Update**: User A updates `/safety_reports/r1` with `description` exceeding 800 characters or wrong type (`12345`). Expected: `PERMISSION_DENIED`.
11. **Unbounded Array Injection**: User A writes `/journeys/j1` with `contactIds` containing 50 entries (> max 10). Expected: `PERMISSION_DENIED`.
12. **Volunteer Privilege Escalation**: User A creates `/volunteers/v1` with `verificationStatus: "verified"`. Expected: `PERMISSION_DENIED`.

## 3. Verification Runner
See `firestore.rules.test.ts` for executable emulator test assertions covering all 12 adversarial payloads.
