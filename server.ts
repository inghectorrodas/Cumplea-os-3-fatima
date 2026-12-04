import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';

interface GuestRecord {
  id: string;
  group: string;
  orderNumber: string;
  name: string;
  phone: string;
  adults: number;
  boys: number;
  girls: number;
  unspecifiedKids: number;
  status: 'pending' | 'confirmed' | 'declined';
  notes: string;
  confirmedAt?: string;
}

interface GuestStoreData {
  updatedAt: string;
  guests: GuestRecord[];
}

const ADMIN_PIN = '4760';
const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'guests-store.json');

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.startsWith('00503') && digits.length >= 9) {
    return digits.slice(5);
  }
  if (digits.startsWith('503') && digits.length >= 7) {
    return digits.slice(3);
  }
  if (digits.startsWith('1') && digits.length === 11) {
    return digits.slice(1);
  }
  return digits;
}

function phoneMatchesQuery(guestPhone: string, queryDigits: string): boolean {
  if (!guestPhone || queryDigits.length < 2) return false;
  const normQueryDigits = normalizePhone(queryDigits);
  const queryCandidates = Array.from(
    new Set([queryDigits, normQueryDigits].filter((q) => q.length >= 2)),
  );
  const segments = guestPhone
    .split(/[/,;|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const seg of segments) {
    const rawDigits = seg.replace(/\D/g, '');
    const normDigits = normalizePhone(seg);
    for (const q of queryCandidates) {
      if (normDigits.includes(q) || rawDigits.includes(q)) {
        return true;
      }
    }
  }
  return false;
}

function readStore(): GuestStoreData | null {
  try {
    if (!fs.existsSync(STORE_PATH)) return null;
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<GuestStoreData>;
    if (Array.isArray(parsed.guests)) {
      return {
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
        guests: parsed.guests,
      };
    }
  } catch {
    // Ignore corrupted store file
  }
  return null;
}

function writeStore(guests: GuestRecord[]): GuestStoreData {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const payload: GuestStoreData = {
    updatedAt: new Date().toISOString(),
    guests,
  };
  fs.writeFileSync(STORE_PATH, JSON.stringify(payload, null, 2), 'utf8');
  return payload;
}

function sanitizeGuest(raw: unknown): GuestRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const g = raw as Record<string, unknown>;
  const name = typeof g.name === 'string' ? g.name.trim() : '';
  const id = typeof g.id === 'string' ? g.id.trim() : '';
  if (!name || !id) return null;

  const status =
    g.status === 'confirmed' || g.status === 'declined' || g.status === 'pending'
      ? g.status
      : 'pending';

  const toCount = (val: unknown) => {
    const num = typeof val === 'number' ? val : Number.parseInt(String(val ?? 0), 10);
    return Number.isFinite(num) && num >= 0 ? Math.floor(num) : 0;
  };

  return {
    id,
    group: typeof g.group === 'string' && g.group.trim() ? g.group.trim().toUpperCase() : 'OTROS',
    orderNumber: typeof g.orderNumber === 'string' ? g.orderNumber.trim() : '',
    name,
    phone: typeof g.phone === 'string' ? g.phone.trim() : '',
    adults: toCount(g.adults),
    boys: toCount(g.boys),
    girls: toCount(g.girls),
    unspecifiedKids: toCount(g.unspecifiedKids),
    status,
    notes: typeof g.notes === 'string' ? g.notes.trim() : '',
    confirmedAt: typeof g.confirmedAt === 'string' ? g.confirmedAt : undefined,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/guests/status', (_req, res) => {
    const store = readStore();
    if (!store) {
      res.json({ initialized: false, hasPhones: false, phoneCount: 0, totalCount: 0 });
      return;
    }
    const phoneCount = store.guests.filter((g) => normalizePhone(g.phone).length >= 7).length;
    res.json({
      initialized: true,
      hasPhones: phoneCount > 0,
      phoneCount,
      totalCount: store.guests.length,
      updatedAt: store.updatedAt,
    });
  });

  app.get('/api/guests/search', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const normQuery = normalizeText(q);
    const digitsQuery = normalizePhone(q);

    const store = readStore();
    if (!store) {
      res.json({ initialized: false, hasPhones: false, matches: [] });
      return;
    }

    const hasPhones = store.guests.some((g) => normalizePhone(g.phone).length >= 7);
    if (normQuery.length < 3 && digitsQuery.length < 4) {
      res.json({ initialized: true, hasPhones, matches: [] });
      return;
    }

    const tokens = normQuery.split(/\s+/).filter((t) => t.length > 0);
    const matches = store.guests
      .filter((g) => {
        const normName = normalizeText(g.name);
        const nameMatch =
          normQuery.length >= 3 &&
          (normName.includes(normQuery) ||
            (tokens.length > 1 && tokens.every((tok) => normName.includes(tok))));
        const phoneMatch = digitsQuery.length >= 4 && phoneMatchesQuery(g.phone, digitsQuery);
        return nameMatch || phoneMatch;
      })
      .slice(0, 8)
      .map((g) => {
        const matchedFullPhone = digitsQuery.length >= 7 && phoneMatchesQuery(g.phone, digitsQuery);
        return {
          ...g,
          // Only reveal the full stored phone number when the visitor proved knowledge of >= 7 digits
          phone: matchedFullPhone ? g.phone : '',
          hasPhone: normalizePhone(g.phone).length >= 7,
        };
      });

    res.json({ initialized: true, hasPhones, matches });
  });

  app.get('/api/guests', (req, res) => {
    const pin = req.header('x-admin-pin');
    if (pin !== ADMIN_PIN) {
      res.status(401).json({ error: 'PIN de administrador requerido.' });
      return;
    }
    const store = readStore();
    res.json({
      initialized: Boolean(store),
      guests: store?.guests ?? null,
      updatedAt: store?.updatedAt ?? null,
    });
  });

  app.put('/api/guests', (req, res) => {
    const pin = req.header('x-admin-pin');
    if (pin !== ADMIN_PIN) {
      res.status(401).json({ error: 'PIN de administrador requerido.' });
      return;
    }
    const rawGuests = req.body?.guests;
    if (!Array.isArray(rawGuests)) {
      res.status(400).json({ error: 'Formato de lista inválido.' });
      return;
    }
    const sanitized = (rawGuests as unknown[])
      .map(sanitizeGuest)
      .filter((g: GuestRecord | null): g is GuestRecord => g !== null);

    const saved = writeStore(sanitized);
    res.json({ ok: true, count: saved.guests.length, updatedAt: saved.updatedAt });
  });

  app.post('/api/guests/confirm', (req, res) => {
    const guest = sanitizeGuest(req.body?.guest);
    const isNew = Boolean(req.body?.isNew);
    if (!guest) {
      res.status(400).json({ error: 'Datos de confirmación inválidos.' });
      return;
    }

    let store = readStore();
    if (!store) {
      const seedRaw = Array.isArray(req.body?.seedGuests) ? (req.body.seedGuests as unknown[]) : [];
      const sanitizedSeed = seedRaw
        .map(sanitizeGuest)
        .filter((g: GuestRecord | null): g is GuestRecord => g !== null);
      store = writeStore(sanitizedSeed);
    }

    const exists = store.guests.some((g) => g.id === guest.id);
    const nextGuests =
      !exists || isNew
        ? [guest, ...store.guests.filter((g) => g.id !== guest.id)]
        : store.guests.map((g) => (g.id === guest.id ? guest : g));

    const saved = writeStore(nextGuests);
    res.json({ ok: true, guest, updatedAt: saved.updatedAt });
  });

  app.get('/api/sheets/public-csv', async (req, res) => {
    const spreadsheetId = typeof req.query.spreadsheetId === 'string' ? req.query.spreadsheetId.trim() : '';
    const gid = typeof req.query.gid === 'string' ? req.query.gid.trim() : '';

    if (!/^[a-zA-Z0-9-_]{10,120}$/.test(spreadsheetId)) {
      res.status(400).json({ ok: false, message: 'ID de hoja de cálculo inválido.' });
      return;
    }
    if (gid && !/^\d+$/.test(gid)) {
      res.status(400).json({ ok: false, message: 'GID inválido.' });
      return;
    }

    const exportUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/export?format=csv${
      gid ? `&gid=${encodeURIComponent(gid)}` : ''
    }`;

    try {
      const response = await fetch(exportUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0',
          Accept: 'text/csv,text/plain,*/*',
        },
        redirect: 'follow',
      });

      const contentType = response.headers.get('content-type') || '';
      const body = await response.text();

      if (
        !response.ok ||
        contentType.includes('text/html') ||
        body.trim().startsWith('<!DOCTYPE') ||
        body.includes('accounts.google.com')
      ) {
        res.json({
          ok: false,
          requiresAuth: true,
          message:
            'La hoja es privada. Inicia sesión con Google arriba o cambia los permisos en Google Sheets a "Cualquier persona con el enlace (Lector)".',
        });
        return;
      }

      res.json({ ok: true, csv: body });
    } catch {
      res.status(502).json({
        ok: false,
        message: 'No se pudo conectar con Google Sheets desde el servidor.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(process.cwd(), 'dist');
    const distIndexPath = path.join(distDir, 'index.html');
    const defaultPreOrigin = 'https://fatima.wasmer.app';
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      try {
        let html = fs.readFileSync(distIndexPath, 'utf8');
        const forwardedHost = req.header('x-forwarded-host') || req.get('host') || '';
        const cleanHost = forwardedHost.split(',')[0].trim();
        if (cleanHost && !cleanHost.startsWith('localhost') && !cleanHost.startsWith('127.0.0.1') && !cleanHost.startsWith('ais-dev-')) {
          const proto = (req.header('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
          html = html.replaceAll(defaultPreOrigin, `${proto}://${cleanHost}`);
        }
        res.type('html').send(html);
      } catch {
        res.sendFile(distIndexPath);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
