/**
 * SAFECIRCLE Firestore Security Rules Verification Matrix (Dirty Dozen)
 * Run with @firebase/rules-unit-testing against the local Firestore emulator:
 *   firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payloadSummary: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  { id: 1, name: 'Identity Spoofing on Contact', collection: 'trusted_contacts/c1', operation: 'create', expected: 'PERMISSION_DENIED', payloadSummary: 'userA creates contact with ownerId="userB"' },
  { id: 2, name: 'Self-Assigned Admin Role', collection: 'users/userA', operation: 'create', expected: 'PERMISSION_DENIED', payloadSummary: 'userA sets role="admin" on registration' },
  { id: 3, name: 'Unverified Admin Email Spoof', collection: 'admin_users/a1', operation: 'get', expected: 'PERMISSION_DENIED', payloadSummary: 'email matches admin with email_verified=false' },
  { id: 4, name: 'Shadow Ghost Field Injection', collection: 'safety_reports/r1', operation: 'create', expected: 'PERMISSION_DENIED', payloadSummary: 'injects undeclared field isVerified=true' },
  { id: 5, name: 'Client Forged Timestamp', collection: 'emergency_alerts/e1', operation: 'create', expected: 'PERMISSION_DENIED', payloadSummary: 'createdAt != request.time' },
  { id: 6, name: 'ID Poisoning Attack', collection: 'journeys/' + 'a'.repeat(150), operation: 'create', expected: 'PERMISSION_DENIED', payloadSummary: 'doc ID exceeds 128-char guard' },
  { id: 7, name: 'PII Cross-User Read', collection: 'users/userA', operation: 'get', expected: 'PERMISSION_DENIED', payloadSummary: 'userB attempts to read userA profile' },
  { id: 8, name: 'Moderation Bypass', collection: 'safe_places/p1', operation: 'update', expected: 'PERMISSION_DENIED', payloadSummary: 'non-admin switches verificationStatus to verified' },
  { id: 9, name: 'Terminal State Reopen', collection: 'emergency_alerts/e1', operation: 'update', expected: 'PERMISSION_DENIED', payloadSummary: 'owner reopens resolved alert back to active' },
  { id: 10, name: 'Value Poisoning on Update', collection: 'safety_reports/r1', operation: 'update', expected: 'PERMISSION_DENIED', payloadSummary: 'description > 800 chars or non-string type' },
  { id: 11, name: 'Unbounded Array Injection', collection: 'journeys/j1', operation: 'create', expected: 'PERMISSION_DENIED', payloadSummary: 'contactIds length 50 > max 10' },
  { id: 12, name: 'Volunteer Privilege Escalation', collection: 'volunteers/v1', operation: 'create', expected: 'PERMISSION_DENIED', payloadSummary: 'verificationStatus set to verified by applicant' },
];
