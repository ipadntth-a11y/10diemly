import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, initializeFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDaEwUWKiPzWf5piYSx8ZU1-zfFpGBkD7k",
  authDomain: "diem10-ly.firebaseapp.com",
  projectId: "diem10-ly",
  storageBucket: "diem10-ly.firebasestorage.app",
  messagingSenderId: "683254735176",
  appId: "1:683254735176:web:ba17bfb2a5741eb4ae137d",
  measurementId: "G-GQR7PQLSG3"
};

export const FIRESTORE_DATABASE_ID = '(default)';

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  {
    experimentalForceLongPolling: true,
    experimentalLongPollingOptions: { timeoutSeconds: 15 },
  },
  FIRESTORE_DATABASE_ID
);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

if (typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) {
        getAnalytics(app);
      }
    })
    .catch(() => {
      // Ignore analytics errors when cookies/storage are restricted
    });
}

export function buildGoogleProvider(loginHint?: string): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  const params: Record<string, string> = { prompt: 'select_account' };
  if (loginHint && loginHint.trim()) {
    params.login_hint = loginHint.trim();
  }
  provider.setCustomParameters(params);
  return provider;
}

let testConnectionInFlight: Promise<void> | null = null;

export async function testConnection(): Promise<void> {
  if (testConnectionInFlight) return testConnectionInFlight;

  testConnectionInFlight = (async () => {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
        return;
      } catch (error) {
        const isOffline =
          error instanceof Error &&
          (error.message.includes('the client is offline') ||
            error.message.includes('client is offline'));
        if (!isOffline) {
          return;
        }
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 2000));
          continue;
        }
        console.error('Please check your Firebase configuration (client is offline).');
      }
    }
  })().finally(() => {
    testConnectionInFlight = null;
  });

  return testConnectionInFlight;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
