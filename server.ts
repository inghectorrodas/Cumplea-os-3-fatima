import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  INITIAL_GUESTS,
  normalizePhone,
  normalizeSearchText,
  phoneMatchesQuery,
} from './src/data/initialGuests';
import { Guest } from './src/types/guest';

const PORT = 3000;
const ADMIN_PIN = '4760';
const STORE_PATH = path.resolve(process.cwd(), '.guests-store.json');

function loadStoredGuests(): Guest[] {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial guests
  }
  return [...INITIAL_GUESTS];
}

function saveStoredGuests(list: Guest[]) {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(list, null, 2), 'utf-8');
  } catch {
    // Ignore write failure in read-only environments
  }
}

let guestsStore: Guest[] = loadStoredGuests();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.use((req, res, next) => {
    if (
      req.path === '/' ||
      req.path.endsWith('.html') ||
      req.path === '/version.json'
    ) {
      res.setHeader(
        'Cache-Control',
        'no-store, no-cache, must-revalidate, proxy-revalidate'
      );
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    next();
  });

  app.get('/api/guests/status', (_req, res) => {
    const hasPhones = guestsStore.some((g) => (g.phone || '').trim().length > 0);
    res.json({
      initialized: guestsStore.length > 0,
      hasPhones,
      count: guestsStore.length,
    });
  });

  app.get('/api/guests/search', (req, res) => {
    const q = String(req.query.q || '').trim();
    const norm = normalizeSearchText(q);
    const digits = normalizePhone(q);

    if (norm.length < 2 && digits.length < 2) {
      res.json({ matches: [] });
      return;
    }

    const matches = guestsStore
      .filter((g) => {
        const nameMatch =
          norm.length >= 2 && normalizeSearchText(g.name).includes(norm);
        const phoneMatch =
          digits.length >= 2 && phoneMatchesQuery(g.phone, digits);
        return nameMatch || phoneMatch;
      })
      .slice(0, 8);

    res.json({ matches });
  });

  app.post('/api/guests/confirm', (req, res) => {
    const { guest, isNew, seedGuests } = req.body as {
      guest?: Guest;
      isNew?: boolean;
      seedGuests?: Guest[];
    };

    if (
      guestsStore.length === 0 &&
      Array.isArray(seedGuests) &&
      seedGuests.length > 0
    ) {
      guestsStore = [...seedGuests];
    }

    if (!guest || !guest.id) {
      res.status(400).json({ error: 'Datos de invitado inválidos.' });
      return;
    }

    const cleanDigits = normalizePhone(guest.phone || '');

    if (isNew) {
      const existingIdx = guestsStore.findIndex(
        (g) =>
          g.id === guest.id ||
          (cleanDigits.length >= 7 && phoneMatchesQuery(g.phone, cleanDigits))
      );
      if (existingIdx !== -1) {
        guestsStore[existingIdx] = {
          ...guestsStore[existingIdx],
          ...guest,
          id: guestsStore[existingIdx].id,
        };
      } else {
        guestsStore = [guest, ...guestsStore];
      }
    } else {
      let updated = false;
      guestsStore = guestsStore.map((g) => {
        if (
          g.id === guest.id ||
          (cleanDigits.length >= 7 &&
            phoneMatchesQuery(g.phone, cleanDigits) &&
            normalizeSearchText(g.name) === normalizeSearchText(guest.name))
        ) {
          updated = true;
          return { ...g, ...guest, id: g.id };
        }
        return g;
      });
      if (!updated) {
        guestsStore = [guest, ...guestsStore];
      }
    }

    saveStoredGuests(guestsStore);
    res.json({ ok: true, guest });
  });

  app.get('/api/guests', (req, res) => {
    const pin = String(req.headers['x-admin-pin'] || '');
    if (pin !== ADMIN_PIN) {
      res.status(401).json({ error: 'PIN no autorizado' });
      return;
    }
    res.json({
      initialized: guestsStore.length > 0,
      guests: guestsStore,
    });
  });

  app.put('/api/guests', (req, res) => {
    const pin = String(req.headers['x-admin-pin'] || '');
    if (pin !== ADMIN_PIN) {
      res.status(401).json({ error: 'PIN no autorizado' });
      return;
    }
    const { guests } = req.body as { guests?: Guest[] };
    if (Array.isArray(guests)) {
      guestsStore = guests;
      saveStoredGuests(guestsStore);
    }
    res.json({ ok: true, count: guestsStore.length });
  });

  app.get('/api/sheets/public-csv', async (req, res) => {
    const spreadsheetId = String(req.query.spreadsheetId || '').trim();
    const gid = String(req.query.gid || '').trim();

    if (!spreadsheetId || !/^[a-zA-Z0-9-_]+$/.test(spreadsheetId)) {
      res.status(400).json({ error: 'ID de hoja de cálculo inválido.' });
      return;
    }

    const gidParam = gid && /^\d+$/.test(gid) ? `&gid=${gid}` : '';
    const csvUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv${gidParam}`;

    try {
      const response = await fetch(csvUrl);
      if (!response.ok) {
        res.status(response.status).json({
          error:
            'No se pudo leer la hoja de Google Sheets. Verifica que tenga acceso de lectura para cualquier persona con el enlace.',
        });
        return;
      }
      const csv = await response.text();
      res.json({ csv });
    } catch {
      res.status(500).json({
        error: 'Error al conectar con Google Sheets.',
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
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
