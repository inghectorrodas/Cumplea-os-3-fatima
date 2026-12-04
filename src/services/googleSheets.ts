import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = ['https://www.googleapis.com/auth/spreadsheets.readonly'];

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}

let isSigningIn = false;
// In-memory only token cache (never stored in localStorage/sessionStorage)
let cachedAccessToken: string | null = null;

export function initGoogleSheetsAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void,
) {
  void getRedirectResult(auth)
    .then((result) => {
      if (result) {
        const credential = GoogleAuthProvider.credentialFromResult(result);
        if (credential?.accessToken) {
          cachedAccessToken = credential.accessToken;
          onAuthSuccess?.(result.user, cachedAccessToken);
        }
      }
    })
    .catch(() => {
      // Ignore redirect errors if not returning from redirect
    });

  return onAuthStateChanged(auth, (user: User | null) => {
    if (user && cachedAccessToken) {
      onAuthSuccess?.(user, cachedAccessToken);
    } else if (!isSigningIn) {
      if (!user) {
        cachedAccessToken = null;
      }
      onAuthFailure?.();
    }
  });
}

export async function signInWithGoogleSheets(): Promise<{
  user: User;
  accessToken: string;
} | null> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('No se pudo obtener el permiso de lectura para Google Sheets.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';

    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, provider);
      return null;
    }
    throw err;
  } finally {
    isSigningIn = false;
  }
}

export async function signOutGoogleSheets(): Promise<void> {
  await auth.signOut();
  cachedAccessToken = null;
}

export function getCachedAccessToken(): string | null {
  return cachedAccessToken;
}

export interface SpreadsheetMetadata {
  title: string;
  sheetNames: string[];
}

export async function fetchSpreadsheetMetadata(
  spreadsheetId: string,
  accessToken: string,
): Promise<SpreadsheetMetadata> {
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=properties.title,sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(
      res.status === 403 || res.status === 401
        ? 'Permiso denegado o sesión vencida. Vuelve a iniciar sesión con Google.'
        : `No se pudo abrir la hoja (${res.status}): ${errText}`,
    );
  }

  const data = (await res.json()) as {
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  };

  const title = data.properties?.title || 'Hoja de cálculo';
  const sheetNames = (data.sheets || [])
    .map((s) => s.properties?.title)
    .filter((name): name is string => Boolean(name));

  return { title, sheetNames };
}

export async function fetchSheetRows(
  spreadsheetId: string,
  sheetName: string,
  accessToken: string,
): Promise<string[][]> {
  const encodedRange = encodeURIComponent(`'${sheetName.replace(/'/g, "''")}'!A1:AZ1000`);
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodedRange}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`No se pudieron leer las filas de "${sheetName}" (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { values?: string[][] };
  return data.values || [];
}

export async function fetchPublicSheetCsv(
  spreadsheetId: string,
  gid = '',
): Promise<{ ok: boolean; csv?: string; message?: string }> {
  const params = new URLSearchParams({ spreadsheetId });
  if (gid) params.set('gid', gid);

  try {
    const res = await fetch(`/api/sheets/public-csv?${params.toString()}`);
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      return (await res.json()) as { ok: boolean; csv?: string; message?: string };
    }
  } catch {
    // Static host without /api backend; try direct gviz CSV fetch
  }

  try {
    const directUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
      spreadsheetId,
    )}/gviz/tq?tqx=out:csv${gid ? `&gid=${encodeURIComponent(gid)}` : ''}`;
    const directRes = await fetch(directUrl);
    const body = await directRes.text();
    if (!directRes.ok || body.trim().startsWith('<!DOCTYPE') || body.includes('accounts.google.com')) {
      return {
        ok: false,
        message:
          'No se pudo leer directo. Asegúrate de que la hoja esté compartida como "Cualquier persona con el enlace (Lector)" o usa Sign in with Google.',
      };
    }
    return { ok: true, csv: body };
  } catch {
    return {
      ok: false,
      message: 'No se pudo conectar con Google Sheets desde este navegador.',
    };
  }
}
