import { auth } from '../firebase.js';

export const ADMIN_BOOTSTRAP_EMAIL = 'pagaregourav76@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  code: string;
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function logFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): void {
  const firebaseError = error as { code?: string; message?: string };
  const errInfo: FirestoreErrorInfo = {
    error: firebaseError?.message || (error instanceof Error ? error.message : String(error)),
    code: firebaseError?.code || 'unknown',
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error(`[Firestore ${operationType}] ${path || '(unknown path)'}: ${errInfo.code}: ${errInfo.error}`, errInfo);
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  logFirestoreError(error, operationType, path);
  throw new Error(error instanceof Error ? error.message : String(error));
}
