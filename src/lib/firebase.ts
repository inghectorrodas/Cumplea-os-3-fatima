import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Guest } from '../types/guest';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const EVENT_SCOPE_ID = 'fatima-belen-3anos';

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

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

export function sanitizeGuestId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `guest-${Date.now()}`;
}

export interface FirestoreGuestDoc extends Guest {
  eventId: string;
  deleted?: boolean;
}

export function toFirestoreGuestPayload(
  guest: Guest,
  deleted = false
): FirestoreGuestDoc {
  const safeId = sanitizeGuestId(guest.id);
  const payload: FirestoreGuestDoc = {
    id: safeId,
    eventId: EVENT_SCOPE_ID,
    group: (guest.group || 'OTROS').slice(0, 60),
    orderNumber: String(guest.orderNumber || '').slice(0, 20),
    name: (guest.name || 'Invitado').slice(0, 140),
    phone: String(guest.phone || '').slice(0, 120),
    adults: Math.max(0, Math.min(50, Math.floor(Number(guest.adults) || 0))),
    boys: Math.max(0, Math.min(50, Math.floor(Number(guest.boys) || 0))),
    girls: Math.max(0, Math.min(50, Math.floor(Number(guest.girls) || 0))),
    unspecifiedKids: Math.max(
      0,
      Math.min(50, Math.floor(Number(guest.unspecifiedKids) || 0))
    ),
    status:
      guest.status === 'confirmed' || guest.status === 'declined'
        ? guest.status
        : 'pending',
  };

  if (guest.notes !== undefined && guest.notes !== null) {
    payload.notes = String(guest.notes).slice(0, 500);
  }
  if (guest.confirmedAt) {
    payload.confirmedAt = String(guest.confirmedAt).slice(0, 64);
  }
  if (deleted) {
    payload.deleted = true;
  }

  return payload;
}

export async function upsertGuestInFirestore(
  guest: Guest,
  deleted = false
): Promise<void> {
  const payload = toFirestoreGuestPayload(guest, deleted);
  const docPath = `guests/${payload.id}`;
  try {
    await setDoc(doc(db, 'guests', payload.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function fetchFirestoreGuestsOnce(): Promise<FirestoreGuestDoc[]> {
  const q = query(
    collection(db, 'guests'),
    where('eventId', '==', EVENT_SCOPE_ID),
    limit(300)
  );
  try {
    const snapshot = await getDocs(q);
    const docs: FirestoreGuestDoc[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as FirestoreGuestDoc;
      if (data && data.id) {
        docs.push(data);
      }
    });
    return docs;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'guests');
  }
}

export function subscribeToFirestoreGuests(
  onUpdate: (cloudDocs: FirestoreGuestDoc[]) => void
): () => void {
  const q = query(
    collection(db, 'guests'),
    where('eventId', '==', EVENT_SCOPE_ID),
    limit(300)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const docs: FirestoreGuestDoc[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as FirestoreGuestDoc;
        if (data && data.id) {
          docs.push(data);
        }
      });
      onUpdate(docs);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'guests');
      } catch {
        // Logged by handleFirestoreError
      }
    }
  );
}
