import { Guest, PartyTotals } from '../types/guest';

export const WHATSAPP_DISPLAY = '7687-4760';
export const WHATSAPP_E164 = '50376874760';

export const EVENT_INFO = {
  honoree: 'Fátima Belén',
  age: 3,
  dateLabel: 'Domingo 27 de diciembre de 2026',
  shortDate: '27 de diciembre',
  timeLabel: 'A partir de las 2:00 PM',
  locationShort: 'Ereguayquín, Usulután',
  locationDetail: 'Donde siempre, en Ereguayquín después de la cancha de fútbol de las Paolas',
  mapsUrl: 'https://maps.app.goo.gl/cemQ8vXWPi18mNAM7?g_st=ac',
  posterUrl: '/assets/aistudio/Invitaci_n_de_cumplea_os_-_Alegre_y_colorida_20261204_063225_0000_53adf91a.png',
  photoSnowWhiteUrl: '/assets/aistudio/Screenshot_20261128-111655_6fed45b3.jpg',
  photoPinkBoxUrl: '/assets/aistudio/Screenshot_20261204-063015_f61b7609.jpg',
  introVideoUrl: '/assets/aistudio/667073424_1796389412193462_19d50bec.mp4',
};

export const INITIAL_RAW_CSV = `,,,NOMBRES,CANTIDAD,NIÑOS,BARÓN,HEMBRA,TELEFONO
1,HECTOR,1,Roxanita,3,2,1,1,+503 7886 3942
1,HECTOR,2,Karla,2,,,,+503 7886 1113
1,HECTOR,3,Graciela,3,1,1,,+503 7258 9060
1,HECTOR,4,Amílcar,4,2,1,1,6308 7091
1,HECTOR,5,Tío Óscar,1,,,,6197 0517 / +503 7688 4727
1,HECTOR,6,Daniela,1,,,,50377394477
1,HECTOR,7,Alejandra,1,,,,+503 7525 9395 / +503 6002 1259
1,HECTOR,8,Tía Roxana,3,,,,+503 7799 0020
1,HECTOR,9,Roberto Ulises,4,2,,2,+503 7245 4699
1,HECTOR,10,Julio Arturo,5,3,3,,+503 7749 6875
1,HECTOR,11,Alejandra tío Arturo,3,1,1,,+503 7292 0011
1,HECTOR,12,Tío Arturo,3,,,,7616 5143
1,HECTOR,13,Tía josefita y Víctor Manuel,2,,,,+503 7439 7626
1,HECTOR,14,Jorge Rodas,2,,,,+503 7497 2431
1,HECTOR,15,Ana Lucía,3,1,1,,7742 1966
1,HECTOR,16,Niña gloria,1,,,,7736 3673
1,HECTOR,17,Oscar,0,0,,0,7107 1904 / +503 7103 1904
1,HECTOR,18,Danny Prim Oscars,3,1,1,,+503 7742 0592
1,HECTOR,19,Mauricio,6,2,1,1,+503 7600 4119
1,HECTOR,20,JORGE LUIS RODAS,2,1,,,7986 6421 / 7824 9210
1,HECTOR,21,Señora jefa de Jorge,4,1,,1,+503 7900 9918
1,HECTOR,22,don José y niña Tere,4,,,,+503 6149 4382 / 7714 6613
1,HECTOR,23,tía aura,2,,,,7849 7683
1,HECTOR,24,Melissa,3,,,,+503 7809 5984 / +503 7860 4022
1,HECTOR,25,tío Herbert,1,,,,+1 (323) 365-8433
1,HECTOR,26,tía Sonia,1,,,,+1 (323) 331-1042
1,HECTOR,27,ricky,1,,,,+1 323-303-6647
1,HECTOR,30,niña Araceli,2,,,,+503 7696 4238
1,HECTOR,31,TIO MARIO,2,,,,7286 4948
1,HECTOR,32,Madrina Lorena,3,,,,+503 7717 6091
,HECTOR,33,Milton ,2,,,,503 77344853
,,,,,,,,+503 7734 4853
,,,,,,,,7914 2716 / 7741 2031
,,,NOMBRES,CANTIDAD,NIÑOS,BARÓN,HEMBRA,TELEFONO
2,ELIA,1,Goyo,5,1,1,,+503 7020 3386 / +503 7084 0376
2,ELIA,2,Tía Rosa María,1,,,,7367 7433 / 7022 0576 / 7491 5392
2,ELIA,3,La Vane amiga Elia,3,1,,1,7277 5515 / 7492 4828
2,ELIA,4,La Eileen amiga Elia,3,1,1,,7828 3502 / +503 7834 1398 / +503 6034 9383
2,ELIA,5,Luis Mario cuñado Óscar,3,1,1,,+503 7922 4338
2,ELIA,6,Sindi Lorena,5,1,1,,+503 7789 5209 / +503 7246 2217
2,ELIA,7,Wendy Cárcamo,2,1,,1,7455 1975
2,ELIA,8,elsa,5,3,2,1,+503 7288 1230
2,ELIA,9,tío Dani,2,2,,2,7669 3915
2,ELIA,10,el Carlos el sullo,2,2,,2,+503 6001 6000 / 7932 3178 / +503 7753 0039
2,ELIA,11,la compadre pollitos,5,,,,+503 7112 4622
2,ELIA,12,loco me cago JULIA,4,2,1,1,7290 0412
2,ELIA,13,Meybelin,4,2,1,1,7559 9401
2,ELIA,15,a la que le ase las uñas en ereguaquin,3,,,,7216 6530 / 7065 8226 / 7757 9110
2,ELIA,16,EMPE,7,,,,+503 7006 8309
2,ELIA,17,joya messenger ,2,,,,7914 2716 / 7741 2031
2,ELIA,18,Melissa ,2,1,,1,+503 7809 5984 / +503 7860 4022
2,ELIA,19,Cecilia,2,1,,1,6120 7829 / 7673 2344 / +503 7255 7055
,,,NOMBRES,CANTIDAD,NIÑOS,BARÓN,HEMBRA,TELEFONO
3,MARELIN,1,Luis Chiroquero,4,2,1,1,7952 2590 / +503 7746 4723 / 7754 7866
3,MARELIN,2,Luisa amiga Mare,3,2,1,1,7038 8511
3,MARELIN,3,Hilda amiga Mare,4,2,2,,7019 3782
3,MARELIN,4,Sonia amiga Mare,3,2,1,1,+503 7755 2439 / 7986 4606
3,MARELIN,5,Walter amiga Mare,3,1,1,,+503 7742 3066
3,MARELIN,6,Luci amiga Mare,2,,,,7742 1966
3,MARELIN,7,Fátima amiga Mare,2,,,,7660 7269
3,MARELIN,8,Pati (Mare),1,,,,+503 7748 7827 / +503 7817 9857
3,MARELIN,9,Sara (Mare),4,2,2,,+503 7061 8596
3,MARELIN,10,Niña Homadai tisbde Oscar,2,,,,
3,MARELIN,11,Niña Yadi tía de Oscar,2,,,,
3,MARELIN,12,marchal,3,1,,1,+503 7726 9170
3,MARELIN,13,noe,3,2,,2,7350 2282
3,MARELIN,14,don guen,5,3,1,2,+503 7871 8136 / 7230 8509
3,MARELIN,15,memo,3,1,,1,+503 7245 0223 / +503 6685 1558
3,MARELIN,16,Melissa 2 niños,,,,,7190 1260 / +503 6154 8111
3,MARELIN,17,Maricel. 2 niños,,,,,7160 9822
3,MARELIN,18,Emérita 2 niños,,,,,
3,MARELIN,19,Beatriz 2 niños,,,,,+503 7780 7784
3,MARELIN,20,Zuleyma 2 niños,,,,,+503 7195 1150
,,,NOMBRES,CANTIDAD,NIÑOS,BARÓN,HEMBRA,TELEFONO
4,NIÑA JESUS,1,REINA INTERIANO,9,,,3,7442 5038
4,NIÑA JESUS,2,CECILIA INTERIANO,2,1,1,,6120 7829 / 7673 2344 / +503 7255 7055
4,NIÑA JESUS,3,CENAIDA,5,2,2,,7179 5308
4,NIÑA JESUS,4,CRUZ,2,,,,7123 3921
4,NIÑA JESUS,5,MILENA,4,2,1,1,
4,NIÑA JESUS,6,ESTELITA,2,,,,+503 7458 3543
4,NIÑA JESUS,7,VERALI,2,,,,
4,NIÑA JESUS,8,NIÑA ESTER,2,,,,+503 6148 0644
4,NIÑA JESUS,9,AGUSTIN,4,,,,+503 6984 7321 / 7563 5179
4,NIÑA JESUS,10,NIÑA DEICI,7,4,2,2,7746 2197 / 7018 3636
,,,NOMBRES,CANTIDAD,NIÑOS,BARÓN,HEMBRA,TELEFONO
5,MI MAMA,1,Lupita,1,,,,7645 9805
5,MI MAMA,2,Diego niña Lupita,3,1,,1,+503 7596 4574
5,MI MAMA,3,niña Silvia,1,,,,7432 5272 / +503 7923 9228
5,MI MAMA,4,Silvana hija de niña Silvia,3,2,2,,7943 5759
5,MI MAMA,5,Gerardo novia de pepo,3,1,,1,6003 8613 / 7855 0368
5,MI MAMA,6,Beatriz amiga de mi mama,3,,,,+503 7780 7784
5,MI MAMA,7,tía aura,2,,,,7849 7683
5,MI MAMA,9,niña lilian,2,,,,+1 (713) 517-5346
5,MI MAMA,10,catocha,3,,,,78897378
5,MI MAMA,11,blanca Ofelia ,4,,,,+503 7195 2277`;

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function normalizePhone(value: string): string {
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

export function phoneMatchesQuery(guestPhone: string, queryDigits: string): boolean {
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

export function formatPhoneDisplay(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.includes('/')) {
    const formattedParts = trimmed
      .split('/')
      .map((part) => formatPhoneDisplay(part))
      .filter(Boolean);
    return Array.from(new Set(formattedParts)).join(' / ');
  }
  const digits = normalizePhone(trimmed);
  if (digits.length === 8) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  return trimmed;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseIntSafe(value: string | undefined): number {
  if (!value) return 0;
  const parsed = Number.parseInt(value.replace(/[^\d-]/g, ''), 10);
  return Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
}

export const DEFAULT_GOOGLE_SHEET_ID = '1HGfpzKxp_86PsV7pW8rNv2-RU896RKf-Pa0qMLNr9_M';
export const DEFAULT_GOOGLE_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1HGfpzKxp_86PsV7pW8rNv2-RU896RKf-Pa0qMLNr9_M/edit?usp=drivesdk';

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  return trimmed;
}

export function extractSpreadsheetGid(input: string): string {
  const match = input.match(/[?&#]gid=(\d+)/);
  return match && match[1] ? match[1] : '';
}

export function parseGuestsFromRows(rows: string[][], defaultGroup = ''): Guest[] {
  if (!rows || rows.length === 0) return [];

  const nonEmptyRows = rows.filter((row) =>
    row.some((cell) => String(cell ?? '').trim().length > 0),
  );
  if (nonEmptyRows.length === 0) return [];

  const findHeaderInRow = (row: string[]) => {
    const normRow = row.map((h) => normalizeText(String(h ?? '')));
    const findCol = (keywords: string[]) =>
      normRow.findIndex((cell) => keywords.some((kw) => cell.includes(kw)));
    const hasName = findCol(['nombre', 'invitado', 'encargado', 'familia', 'persona']) !== -1;
    const hasPhone =
      findCol(['telefono', 'celular', 'whatsapp', 'phone', 'movil', 'tel', 'contacto', 'cel']) !== -1;
    const hasCount = findCol(['cantidad', 'total', 'adulto']) !== -1;
    const hasKids = findCol(['ninos', 'nino', 'baron', 'varon', 'hembra', 'nina']) !== -1;
    const looksLikeDataPhone = row.some((cell) => {
      const digits = String(cell ?? '').replace(/\D/g, '');
      return digits.length >= 7 && digits.length <= 15;
    });

    const score =
      (hasName ? 1 : 0) +
      (hasPhone ? 1 : 0) +
      (hasCount ? 1 : 0) +
      (hasKids ? 1 : 0);
    return { normRow, findCol, score, hasName, hasPhone, looksLikeDataPhone };
  };

  let headerRowIdx = -1;
  let bestHeader: ReturnType<typeof findHeaderInRow> | null = null;
  const maxHeaderScan = Math.min(12, nonEmptyRows.length);
  for (let r = 0; r < maxHeaderScan; r += 1) {
    const candidate = findHeaderInRow(nonEmptyRows[r]);
    if (candidate.score >= 2 && (!bestHeader || candidate.score > bestHeader.score)) {
      headerRowIdx = r;
      bestHeader = candidate;
    }
  }
  if (headerRowIdx === -1) {
    for (let r = 0; r < maxHeaderScan; r += 1) {
      const candidate = findHeaderInRow(nonEmptyRows[r]);
      if ((candidate.hasName || candidate.hasPhone) && !candidate.looksLikeDataPhone) {
        headerRowIdx = r;
        bestHeader = candidate;
        break;
      }
    }
  }

  const findCol = bestHeader
    ? bestHeader.findCol
    : (_keywords: string[]) => -1;

  const colGroup = findCol(['lista', 'grupo', 'anfitrion']);
  const colOrder = findCol(['n°', 'orden', 'no.']);
  let colPhone = findCol([
    'telefono',
    'celular',
    'whatsapp',
    'phone',
    'movil',
    'tel',
    'contacto',
    'cel',
  ]);
  if (colPhone === -1) {
    const numeroIdx = findCol(['numero']);
    if (numeroIdx !== -1) {
      const sampleStart = headerRowIdx !== -1 ? headerRowIdx + 1 : 0;
      const hasPhoneDigits = nonEmptyRows
        .slice(sampleStart, sampleStart + 10)
        .some((r) => {
          const digits = String(r[numeroIdx] ?? '').replace(/\D/g, '');
          return digits.length >= 7 && digits.length <= 15;
        });
      if (hasPhoneDigits) {
        colPhone = numeroIdx;
      }
    }
  }

  let colName = findCol(['nombre', 'invitado', 'encargado', 'familia', 'persona']);
  const colAdults = findCol(['adulto']);
  const colTotal = findCol(['cantidad', 'total']);
  const colKids = findCol(['ninos', 'nino']);
  const colBoys = findCol(['baron', 'varon', 'nino (v)']);
  const colGirls = findCol(['hembra', 'nina']);
  const colStatus = findCol(['estado', 'confirmo', 'confirmacion', 'status', 'notas']);

  const startIndex = headerRowIdx !== -1 ? headerRowIdx + 1 : 0;

  // Auto-detect phone column if header is missing or unnamed (e.g., blank column D or extra column)
  if (colPhone === -1) {
    const phoneHits = new Map<number, number>();
    const excludedCols = new Set(
      [colName, colAdults, colTotal, colKids, colBoys, colGirls].filter((idx) => idx !== -1),
    );
    for (let i = startIndex; i < nonEmptyRows.length; i += 1) {
      const row = nonEmptyRows[i];
      for (let c = 0; c < row.length; c += 1) {
        if (excludedCols.has(c)) continue;
        const digits = String(row[c] ?? '').replace(/\D/g, '');
        if (digits.length >= 7 && digits.length <= 15) {
          phoneHits.set(c, (phoneHits.get(c) || 0) + 1);
        }
      }
    }
    let bestCol = -1;
    let bestCount = 0;
    for (const [colIdx, count] of phoneHits.entries()) {
      if (count > bestCount) {
        bestCount = count;
        bestCol = colIdx;
      }
    }
    if (bestCount >= 1) {
      colPhone = bestCol;
    }
  }

  // Auto-detect name column if header was missing
  if (colName === -1) {
    const sampleRows = nonEmptyRows.slice(startIndex, startIndex + 12);
    const col4HasText = sampleRows.some((r) => /[a-zA-ZÀ-ÿ]{2,}/.test(String(r[4] ?? '')));
    if (col4HasText) {
      colName = 4;
    } else {
      const excluded = new Set(
        [colPhone, colAdults, colTotal, colKids, colBoys, colGirls, colOrder].filter(
          (idx) => idx !== -1,
        ),
      );
      let bestTextCol = -1;
      let bestTextScore = 0;
      const maxCols = sampleRows.reduce((m, r) => Math.max(m, r.length), 0);
      for (let c = 0; c < maxCols; c += 1) {
        if (excluded.has(c)) continue;
        let score = 0;
        for (const r of sampleRows) {
          const val = String(r[c] ?? '').trim();
          const digits = val.replace(/\D/g, '');
          if (/[a-zA-ZÀ-ÿ]{2,}/.test(val) && digits.length < 7) {
            score += 1;
          }
        }
        if (score > bestTextScore) {
          bestTextScore = score;
          bestTextCol = c;
        }
      }
      colName = bestTextCol !== -1 ? bestTextCol : 0;
    }
  }

  const guests: Guest[] = [];

  for (let i = startIndex; i < nonEmptyRows.length; i += 1) {
    const cells = nonEmptyRows[i].map((c) => String(c ?? '').trim());
    const joinedLower = normalizeText(cells.join(' '));

    if (
      !joinedLower ||
      joinedLower.includes('total por ninos') ||
      /^total\b/.test(joinedLower) ||
      joinedLower.includes('total general') ||
      joinedLower.includes('total confirmados')
    ) {
      continue;
    }

    const rawName = (cells[colName] || '').trim();
    const normRawName = normalizeText(rawName);
    if (!rawName) {
      // If a continuation row has only extra phone numbers (no name), append them to the previous guest
      if (guests.length > 0 && colPhone !== -1 && cells[colPhone]) {
        const extraPhone = formatPhoneDisplay(cells[colPhone]);
        if (extraPhone && !guests[guests.length - 1].phone.includes(extraPhone)) {
          guests[guests.length - 1].phone = guests[guests.length - 1].phone
            ? `${guests[guests.length - 1].phone} / ${extraPhone}`
            : extraPhone;
        }
      }
      continue;
    }
    if (
      normRawName.startsWith('total') ||
      normRawName === 'nombres' ||
      normRawName === 'nombre' ||
      normRawName === 'invitado'
    ) {
      continue;
    }
    // Skip rows where the "name" cell is actually just a row number
    if (/^\d+$/.test(rawName)) {
      continue;
    }

    const groupIdx = colGroup !== -1 ? colGroup : 1;
    const rawGroup =
      colGroup !== -1 || cells.length > 4
        ? (cells[groupIdx] || '').trim()
        : defaultGroup;
    const orderIdx = colOrder !== -1 ? colOrder : 2;
    const orderNumber = colOrder !== -1 || cells.length > 4 ? (cells[orderIdx] || '').trim() : '';

    let rawPhone = colPhone !== -1 ? cells[colPhone] || '' : '';
    if (!rawPhone) {
      const excludedForPhone = new Set(
        [colName, colAdults, colTotal, colKids, colBoys, colGirls, colGroup, colOrder].filter(
          (idx) => idx !== -1,
        ),
      );
      const fallbackIdx = cells.findIndex((val, idx) => {
        if (excludedForPhone.has(idx)) return false;
        const digits = val.replace(/\D/g, '');
        return digits.length >= 7 && digits.length <= 15;
      });
      if (fallbackIdx !== -1) {
        rawPhone = cells[fallbackIdx];
      }
    }

    const boysIdx = colBoys !== -1 ? colBoys : 7;
    const girlsIdx = colGirls !== -1 ? colGirls : 8;
    const kidsIdx = colKids !== -1 ? colKids : 6;
    const totalIdx = colTotal !== -1 ? colTotal : 5;
    const statusIdx = colStatus !== -1 ? colStatus : 9;

    const boys = parseIntSafe(cells[boysIdx]);
    const girls = parseIntSafe(cells[girlsIdx]);
    const kidsCell = parseIntSafe(cells[kidsIdx]);
    const effectiveKids = Math.max(kidsCell, boys + girls);
    const unspecifiedKids = Math.max(0, effectiveKids - (boys + girls));

    let adults = 0;
    if (colAdults !== -1) {
      adults = parseIntSafe(cells[colAdults]);
    } else if (colTotal !== -1 || cells.length > 5) {
      const totalCantidad = parseIntSafe(cells[totalIdx]);
      adults = Math.max(0, totalCantidad - effectiveKids);
    } else {
      adults = 1;
    }

    const statusText = normalizeText(cells[statusIdx] || '');
    const allNotes = normalizeText(cells.slice(Math.max(9, statusIdx)).join(' '));
    let status: Guest['status'] = 'pending';
    if (
      statusText.includes('no asist') ||
      statusText.includes('declin') ||
      statusText.includes('cancel')
    ) {
      status = 'declined';
    } else if (
      statusText.includes('confirmo') ||
      statusText.includes('confirmado') ||
      allNotes.includes('confirmo')
    ) {
      status = 'confirmed';
    }

    guests.push({
      id: `guest-${i}-${normalizeText(rawName).replace(/[^a-z0-9]+/g, '-').slice(0, 20)}`,
      group: (rawGroup || defaultGroup || 'OTROS').toUpperCase(),
      orderNumber,
      name: rawName,
      phone: formatPhoneDisplay(rawPhone),
      adults,
      boys,
      girls,
      unspecifiedKids,
      status,
      notes: (cells[statusIdx] || '').trim(),
    });
  }

  return guests;
}

export function mergeGuestsWithIncoming(
  existing: Guest[],
  incoming: Guest[],
): { guests: Guest[]; matchedPhones: number; addedGuests: number } {
  const result = existing.map((g) => ({ ...g }));
  let matchedPhones = 0;
  let addedGuests = 0;

  for (const inc of incoming) {
    const incNormName = normalizeText(inc.name);
    const incDigits = normalizePhone(inc.phone);

    let matchIdx = -1;
    if (incDigits.length >= 7) {
      matchIdx = result.findIndex((g) => normalizePhone(g.phone) === incDigits);
    }
    if (matchIdx === -1 && incNormName.length >= 2) {
      matchIdx = result.findIndex((g) => normalizeText(g.name) === incNormName);
    }

    if (matchIdx !== -1) {
      const cur = result[matchIdx];
      const nextPhone = inc.phone || cur.phone;
      if (inc.phone && normalizePhone(cur.phone) !== normalizePhone(inc.phone)) {
        matchedPhones += 1;
      }
      result[matchIdx] = {
        ...cur,
        phone: nextPhone,
        group: cur.group === 'OTROS' && inc.group !== 'OTROS' ? inc.group : cur.group,
        orderNumber: cur.orderNumber || inc.orderNumber,
      };
    } else {
      addedGuests += 1;
      result.push({
        ...inc,
        id: `${inc.id}-${addedGuests}`,
      });
    }
  }

  return { guests: result, matchedPhones, addedGuests };
}

export function parseGuestsFromCsv(csvText: string): Guest[] {
  const rawLines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);

  if (rawLines.length === 0) return [];

  const firstLine = rawLines[0];
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const delimiter = semiCount > commaCount ? ';' : ',';

  const rows = rawLines.map((line) => splitCsvLine(line, delimiter));
  return parseGuestsFromRows(rows);
}

export const INITIAL_GUESTS: Guest[] = parseGuestsFromCsv(INITIAL_RAW_CSV);

export function getGuestTotal(guest: Guest): number {
  return guest.adults + guest.boys + guest.girls + guest.unspecifiedKids;
}

export function getGuestKidsTotal(guest: Guest): number {
  return guest.boys + guest.girls + guest.unspecifiedKids;
}

export function calculateTotals(guests: Guest[]): PartyTotals {
  return guests.reduce<PartyTotals>(
    (acc, guest) => {
      const guestTotal = getGuestTotal(guest);
      acc.totalFamilies += 1;
      if (guest.status === 'confirmed') acc.confirmedFamilies += 1;
      else if (guest.status === 'declined') acc.declinedFamilies += 1;
      else acc.pendingFamilies += 1;

      if (guest.status !== 'declined') {
        acc.listedGuests += guestTotal;
        acc.listedAdults += guest.adults;
        acc.listedBoys += guest.boys;
        acc.listedGirls += guest.girls;
        acc.listedUnspecifiedKids += guest.unspecifiedKids;
      }

      if (guest.status === 'confirmed') {
        acc.confirmedGuests += guestTotal;
        acc.confirmedAdults += guest.adults;
        acc.confirmedBoys += guest.boys;
        acc.confirmedGirls += guest.girls;
        acc.confirmedUnspecifiedKids += guest.unspecifiedKids;
      }

      return acc;
    },
    {
      totalFamilies: 0,
      confirmedFamilies: 0,
      pendingFamilies: 0,
      declinedFamilies: 0,
      listedGuests: 0,
      listedAdults: 0,
      listedBoys: 0,
      listedGirls: 0,
      listedUnspecifiedKids: 0,
      confirmedGuests: 0,
      confirmedAdults: 0,
      confirmedBoys: 0,
      confirmedGirls: 0,
      confirmedUnspecifiedKids: 0,
    },
  );
}

export function buildWhatsAppConfirmationMessage(guest: Guest): string {
  const total = getGuestTotal(guest);

  if (guest.status === 'declined') {
    return [
      `¡Hola! Soy ${guest.name}.`,
      `Muchas gracias por la invitación al cumpleaños #3 de Fátima Belén, pero lamentablemente no podremos asistir.`,
      `¡Le deseamos un muy feliz cumpleaños! 🎂💕`,
    ].join('\n');
  }

  const breakdownParts: string[] = [
    `${guest.adults === 1 ? 'Adulto' : 'Adultos'}: ${guest.adults}`,
  ];
  if (guest.boys > 0) {
    breakdownParts.push(`${guest.boys} : ${guest.boys === 1 ? 'Niño' : 'Niños'}`);
  }
  if (guest.girls > 0) {
    breakdownParts.push(`${guest.girls} : ${guest.girls === 1 ? 'Niña' : 'Niñas'}`);
  }
  if (guest.unspecifiedKids > 0) {
    breakdownParts.push(
      `${guest.unspecifiedKids} : ${guest.unspecifiedKids === 1 ? 'Niño/a' : 'Niños/as'}`,
    );
  }

  const lines = [
    `¡Hola! 😊 Confirmo mi asistencia al cumpleaños #3 de Fátima Belén, el 27 de diciembre a las 2:00 p. m.`,
    `Familia: ${guest.name}`,
    breakdownParts.join(' | '),
    `Total de asistentes: ${total}`,
    `¡Gracias por la invitación! 🎂💕`,
  ];

  if (guest.notes && !normalizeText(guest.notes).includes('confirmo')) {
    lines.push(`Mensaje: ${guest.notes}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(guest: Guest): string {
  const message = buildWhatsAppConfirmationMessage(guest);
  return `https://wa.me/${WHATSAPP_E164}?text=${encodeURIComponent(message)}`;
}

export interface GuestPhoneTarget {
  display: string;
  e164: string;
}

export function extractPhoneTargets(rawPhone: string): GuestPhoneTarget[] {
  if (!rawPhone || !rawPhone.trim()) return [];
  const segments = rawPhone
    .split(/[/,;|]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const targets: GuestPhoneTarget[] = [];

  for (const seg of segments) {
    const rawDigits = seg.replace(/\D/g, '');
    let e164 = '';
    if (rawDigits.startsWith('00503') && rawDigits.length >= 13) {
      e164 = rawDigits.slice(2);
    } else if (rawDigits.startsWith('503') && rawDigits.length === 11) {
      e164 = rawDigits;
    } else if (rawDigits.startsWith('1') && rawDigits.length === 11) {
      e164 = rawDigits;
    } else if (rawDigits.length === 8) {
      e164 = `503${rawDigits}`;
    } else if (rawDigits.length >= 10) {
      e164 = rawDigits;
    }

    if (e164 && !seen.has(e164)) {
      seen.add(e164);
      targets.push({
        display: formatPhoneDisplay(seg),
        e164,
      });
    }
  }

  return targets;
}

export function buildGuestInviteMessage(guest: Guest, inviteUrl: string): string {
  return [
    `¡Hola, ${guest.name}! 🎉🎂`,
    `Te invitamos con mucho cariño a celebrar el cumpleaños #3 de *${EVENT_INFO.honoree}* 💕`,
    ``,
    `📅 *Fecha:* ${EVENT_INFO.dateLabel}`,
    `⏰ *Hora:* ${EVENT_INFO.timeLabel}`,
    `📍 *Lugar:* ${EVENT_INFO.locationDetail}`,
    `🗺️ *Ubicación en Google Maps:* ${EVENT_INFO.mapsUrl}`,
    ``,
    `✨ Abre tu invitación y confirma tu asistencia aquí:`,
    inviteUrl,
    ``,
    `¡Te esperamos, no faltes! 🎈🌈`,
  ].join('\n');
}

export function buildGuestInviteWhatsAppUrl(
  guest: Guest,
  phoneE164: string,
  inviteUrl: string,
): string {
  const message = buildGuestInviteMessage(guest, inviteUrl);
  return `https://wa.me/${phoneE164}?text=${encodeURIComponent(message)}`;
}

export const PUBLIC_INVITE_URL = 'https://fatima.wasmer.app/?inv=3anos';

export function getPublicInviteUrl(): string {
  if (typeof window === 'undefined') return PUBLIC_INVITE_URL;
  const host = window.location.hostname;
  if (host.startsWith('ais-dev-') || host === 'localhost' || host === '127.0.0.1') {
    return PUBLIC_INVITE_URL;
  }
  return `${window.location.origin}${window.location.pathname}?inv=3anos`;
}

export function buildShareInvitationText(inviteUrl: string): string {
  return [
    `¡Estás invitado al cumpleaños #3 de *Fátima Belén*!`,
    ``,
    `Fecha: Domingo 27 de diciembre`,
    `Hora: A partir de las 2:00 PM`,
    `Lugar: Ereguayquín, Usulután (después de la cancha de fútbol de las Paolas)`,
    `Ubicación en Google Maps: ${EVENT_INFO.mapsUrl}`,
    ``,
    `Abre la invitación y confirma tu asistencia aquí:`,
    inviteUrl,
  ].join('\n');
}

export function buildShareInvitationWhatsAppUrl(inviteUrl: string): string {
  return `https://wa.me/?text=${encodeURIComponent(buildShareInvitationText(inviteUrl))}`;
}

export async function shareInvitationWithPoster(inviteUrl: string): Promise<'shared' | 'fallback'> {
  const text = buildShareInvitationText(inviteUrl);

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const response = await fetch(EVENT_INFO.posterUrl);
      const blob = await response.blob();
      const file = new File([blob], 'Invitacion_Fatima_Belen_3_Anos.png', {
        type: blob.type || 'image/png',
      });

      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Fátima Belén cumple 3 años · ¡Estás invitado!',
          text,
        });
        return 'shared';
      }

      await navigator.share({
        title: 'Fátima Belén cumple 3 años · ¡Estás invitado!',
        text,
        url: inviteUrl,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  return 'fallback';
}

export async function shareGuestInviteWithPoster(
  guest: Guest,
  inviteUrl: string,
): Promise<'shared' | 'fallback'> {
  const text = buildGuestInviteMessage(guest, inviteUrl);

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const response = await fetch(EVENT_INFO.posterUrl);
      const blob = await response.blob();
      const file = new File(
        [blob],
        `Invitacion_Fatima_Belen_${guest.name.replace(/[^a-zA-Z0-9]/g, '_')}.png`,
        {
          type: blob.type || 'image/png',
        },
      );

      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Invitación Fátima Belén - ${guest.name}`,
          text,
        });
        return 'shared';
      }

      await navigator.share({
        title: `Invitación Fátima Belén - ${guest.name}`,
        text,
        url: inviteUrl,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  return 'fallback';
}

export function exportGuestsToCsv(guests: Guest[]): string {
  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    'GRUPO',
    'ORDEN',
    'TELEFONO',
    'NOMBRES',
    'CANTIDAD',
    'ADULTOS',
    'NINOS_TOTAL',
    'BARON',
    'HEMBRA',
    'NINOS_SIN_ESPECIFICAR',
    'ESTADO',
  ];

  const rows = guests.map((g) => {
    const statusLabel =
      g.status === 'confirmed'
        ? 'ya confirmo'
        : g.status === 'declined'
          ? 'no asistira'
          : 'pendiente';
    return [
      g.group,
      g.orderNumber,
      g.phone,
      g.name,
      getGuestTotal(g),
      g.adults,
      getGuestKidsTotal(g),
      g.boys,
      g.girls,
      g.unspecifiedKids,
      statusLabel,
    ]
      .map(escapeCsv)
      .join(',');
  });

  const totals = calculateTotals(guests);
  const summaryRow = [
    '',
    '',
    '',
    'TOTAL CONFIRMADOS',
    totals.confirmedGuests,
    totals.confirmedAdults,
    totals.confirmedBoys + totals.confirmedGirls + totals.confirmedUnspecifiedKids,
    totals.confirmedBoys,
    totals.confirmedGirls,
    totals.confirmedUnspecifiedKids,
    `${totals.confirmedFamilies} familias`,
  ]
    .map(escapeCsv)
    .join(',');

  const allListedRow = [
    '',
    '',
    '',
    'TOTAL EN LISTA',
    totals.listedGuests,
    totals.listedAdults,
    totals.listedBoys + totals.listedGirls + totals.listedUnspecifiedKids,
    totals.listedBoys,
    totals.listedGirls,
    totals.listedUnspecifiedKids,
    `${totals.totalFamilies} familias`,
  ]
    .map(escapeCsv)
    .join(',');

  return `\uFEFF${headers.join(',')}\n${rows.join('\n')}\n\n${summaryRow}\n${allListedRow}`;
}
