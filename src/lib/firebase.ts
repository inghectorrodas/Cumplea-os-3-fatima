import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  increment,
  limit,
  onSnapshot,
  query,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Guest } from '../types/guest';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const EVENT_SCOPE_ID = 'fatima-belen-3anos';
export const APP_BUILD_VERSION = '1.0.0';

const SYNC_REVISION_KEY = 'fatima_belen_3anos_sync_revision_v1';
const RELOAD_GUARD_KEY = 'fatima_belen_3anos_reloaded_version';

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

export function getLocalSyncRevision(): number {
  try {
    const raw = localStorage.getItem(SYNC_REVISION_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function setLocalSyncRevision(revision: number): void {
  try {
    if (Number.isFinite(revision) && revision > 0) {
      localStorage.setItem(SYNC_REVISION_KEY, String(Math.floor(revision)));
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Comprueba una sola vez al recargar si existe una versión más nueva de la página
 * publicada en el servidor (evita caché antigua de 24h sin entrar en bucles).
 */
export async function checkAndRefreshPageCacheOnce(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { version?: string };
    const remoteVersion = data?.version?.trim();
    if (!remoteVersion || remoteVersion === APP_BUILD_VERSION) {
      return false;
    }

    const alreadyReloadedFor = sessionStorage.getItem(RELOAD_GUARD_KEY);
    if (alreadyReloadedFor === remoteVersion) {
      return false;
    }
    sessionStorage.setItem(RELOAD_GUARD_KEY, remoteVersion);

    if ('caches' in window) {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map((name) => caches.delete(name)));
    }

    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

export function sanitizeGuestId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `guest-${Date.now()}`;
}

export interface FirestoreGuestDoc extends Guest {
  eventId: string;
  deleted?: boolean;
}

export interface ConditionalSyncResult {
  changed: boolean;
  revision: number;
  docs: FirestoreGuestDoc[] | null;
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

/**
 * Guarda un invitado y actualiza atómicamente el marcador de revisión `/meta/fatima-belen-3anos`
 * usando `increment(1)` en el servidor (independiente de la hora/reloj de cada celular)
 * para que los demás dispositivos detecten el cambio en 1 sola lectura.
 */
export async function upsertGuestInFirestore(
  guest: Guest,
  deleted = false
): Promise<void> {
  const payload = toFirestoreGuestPayload(guest, deleted);
  const nowIso = new Date().toISOString();
  const docPath = `guests/${payload.id}`;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'guests', payload.id), payload);
    batch.set(
      doc(db, 'meta', EVENT_SCOPE_ID),
      {
        eventId: EVENT_SCOPE_ID,
        revision: increment(1),
        updatedAt: nowIso,
      },
      { merge: true }
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

/**
 * Escucha únicamente el documento de revisión `/meta/fatima-belen-3anos` (1 solo documento)
 * mientras el panel de administrador está abierto. Solo dispara una lectura de `/guests`
 * cuando realmente cambia la revisión en la base de datos.
 */
export function subscribeToMetaRevisionChanges(
  onRevisionChanged: (cloudRevision: number) => void
): () => void {
  const metaRef = doc(db, 'meta', EVENT_SCOPE_ID);
  return onSnapshot(
    metaRef,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as { revision?: number };
      const cloudRevision =
        typeof data?.revision === 'number' ? data.revision : 0;
      if (cloudRevision > 0 && cloudRevision > getLocalSyncRevision()) {
        onRevisionChanged(cloudRevision);
      }
    },
    (error) => {
      try {
        handleFirestoreError(
          error,
          OperationType.GET,
          `meta/${EVENT_SCOPE_ID}`
        );
      } catch {
        // Logged by handleFirestoreError
      }
    }
  );
}

let inFlightSyncPromise: Promise<ConditionalSyncResult> | null = null;

/**
 * Sincronización inteligente sin lecturas redundantes:
 * 1. Lee únicamente 1 documento (`/meta/fatima-belen-3anos`) directo del servidor.
 * 2. Si la revisión en la nube coincide con la guardada en el caché local, NO consulta `/guests`
 *    ni actualiza la interfaz (0 lecturas adicionales).
 * 3. Solo si existe un cambio real en la base de datos descarga `/guests` y actualiza el caché local.
 */
export async function checkAndSyncGuestsFromFirestore(): Promise<ConditionalSyncResult> {
  if (inFlightSyncPromise) {
    return inFlightSyncPromise;
  }

  inFlightSyncPromise = (async (): Promise<ConditionalSyncResult> => {
    const localRevision = getLocalSyncRevision();
    const metaRef = doc(db, 'meta', EVENT_SCOPE_ID);

    let cloudRevision = 0;
    try {
      const metaSnap = await getDocFromServer(metaRef);
      if (metaSnap.exists()) {
        const metaData = metaSnap.data() as { revision?: number };
        cloudRevision =
          typeof metaData?.revision === 'number' ? metaData.revision : 0;
      }
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes('the client is offline')
      ) {
        console.error('Please check your Firebase configuration.');
        return { changed: false, revision: localRevision, docs: null };
      }
      handleFirestoreError(
        error,
        OperationType.GET,
        `meta/${EVENT_SCOPE_ID}`
      );
    }

    // Sin cambios nuevos en la base de datos -> evitar lecturas redundantes en /guests
    if (cloudRevision === 0 && localRevision > 0) {
      return { changed: false, revision: localRevision, docs: null };
    }
    if (cloudRevision > 0 && cloudRevision <= localRevision) {
      return { changed: false, revision: localRevision, docs: null };
    }

    // Si es la primera vez que se abre sin meta todavía, o hay una revisión más reciente -> leer /guests
    const guestsQuery = query(
      collection(db, 'guests'),
      where('eventId', '==', EVENT_SCOPE_ID),
      limit(300)
    );

    try {
      const snapshot = await getDocs(guestsQuery);
      const docs: FirestoreGuestDoc[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as FirestoreGuestDoc;
        if (data && data.id) {
          docs.push(data);
        }
      });

      const resolvedRevision =
        cloudRevision > 0 ? cloudRevision : Math.max(1, localRevision);
      setLocalSyncRevision(resolvedRevision);

      return {
        changed: docs.length > 0 || cloudRevision > localRevision,
        revision: resolvedRevision,
        docs,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'guests');
    }
  })().finally(() => {
    inFlightSyncPromise = null;
  });

  return inFlightSyncPromise;
}
