import { Guest, PartyTotals } from '../types/guest';

export const HOST_WHATSAPP_DISPLAY = '7687-4760';
export const HOST_WHATSAPP_E164 = '50376874760';

export const EVENT_INFO = {
  honoree: 'Fátima Belén',
  age: 3,
  dateLabel: 'Domingo 27 de diciembre de 2026',
  shortDate: '27 de diciembre',
  timeLabel: 'A partir de las 2:00 PM',
  locationShort: 'Ereguayquín, Usulután',
  locationDetail:
    'Donde siempre, en Ereguayquín después de la cancha de fútbol de las Paolas',
  mapsUrl: 'https://maps.app.goo.gl/cemQ8vXWPi18mNAM7?g_st=ac',
  posterUrl:
    '/assets/aistudio/Invitaci_n_de_cumplea_os_-_Alegre_y_colorida_20261204_063225_0000_53adf91a.png',
  photoSnowWhiteUrl: '/assets/aistudio/Screenshot_20261128-111655_6fed45b3.jpg',
  photoPinkBoxUrl: '/assets/aistudio/Screenshot_20261204-063015_f61b7609.jpg',
  introVideoUrl: '/assets/aistudio/667073424_1796389412193462_19d50bec.mp4',
};

/**
 * Datos íntegros de la hoja de Google Sheets 2026:
 * https://docs.google.com/spreadsheets/d/1HGfpzKxp_86PsV7pW8rNv2-RU896RKf-Pa0qMLNr9_M/edit
 */
const RAW_GUEST_CSV = `,,,NOMBRES,CANTIDAD,NIÑOS,BARÓN,HEMBRA,TELEFONO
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
1,HECTOR,15,Ana Lucía,3,1,1,,7742 1966,Confirmado - Ahí estarémos mi princesa te amo mucho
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
1,HECTOR,32,Madrina Lorena,3,,,,+503 7717 609
1,HECTOR,33,Milton ,2,,,,503 77344853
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

export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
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

export function phoneMatchesQuery(
  storedPhoneField: string,
  queryDigits: string
): boolean {
  if (!storedPhoneField || queryDigits.length < 2) return false;
  const normalizedQuery = normalizePhone(queryDigits);
  const candidates = Array.from(
    new Set([queryDigits, normalizedQuery].filter((q) => q.length >= 2))
  );

  const parts = storedPhoneField
    .split(/[/,;|]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  for (const part of parts) {
    const rawDigits = part.replace(/\D/g, '');
    const localDigits = normalizePhone(part);
    for (const q of candidates) {
      if (localDigits.includes(q) || rawDigits.includes(q)) {
        return true;
      }
    }
  }
  return false;
}

export function formatPhoneDisplay(phone: string): string {
  const trimmed = phone.trim();
  if (!trimmed) return '';
  if (trimmed.includes('/')) {
    const parts = trimmed
      .split('/')
      .map((p) => formatPhoneDisplay(p))
      .filter(Boolean);
    return Array.from(new Set(parts)).join(' / ');
  }
  const digits = normalizePhone(trimmed);
  if (digits.length === 8) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  return trimmed;
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function parseNumber(val: string | undefined): number {
  if (!val) return 0;
  const n = Number.parseInt(val.replace(/[^\d-]/g, ''), 10);
  return Number.isNaN(n) || n < 0 ? 0 : n;
}

export const ACTIVE_GOOGLE_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1HGfpzKxp_86PsV7pW8rNv2-RU896RKf-Pa0qMLNr9_M/edit?usp=drivesdk';

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) {
    return match[1];
  }
  return trimmed;
}

export function extractSheetGid(input: string): string {
  const match = input.match(/[?&#]gid=(\d+)/);
  return match && match[1] ? match[1] : '';
}

export function parseGuestsFromRows(
  rows: (string | number | null | undefined)[][],
  defaultGroup = ''
): Guest[] {
  if (!rows || rows.length === 0) return [];

  const nonEmptyRows = rows.filter((row) =>
    row.some((cell) => String(cell ?? '').trim().length > 0)
  );
  if (nonEmptyRows.length === 0) return [];

  const inspectRow = (row: (string | number | null | undefined)[]) => {
    const normRow = row.map((c) => normalizeSearchText(String(c ?? '')));
    const findCol = (keywords: string[]) =>
      normRow.findIndex((cell) => keywords.some((k) => cell.includes(k)));

    const hasName =
      findCol(['nombre', 'invitado', 'encargado', 'familia', 'persona']) !== -1;
    const hasPhone =
      findCol([
        'telefono',
        'celular',
        'whatsapp',
        'phone',
        'movil',
        'tel',
        'contacto',
        'cel',
      ]) !== -1;
    const hasTotal = findCol(['cantidad', 'total', 'adulto']) !== -1;
    const hasKids =
      findCol(['ninos', 'nino', 'baron', 'varon', 'hembra', 'nina']) !== -1;

    const looksLikeDataPhone = row.some((c) => {
      const d = String(c ?? '').replace(/\D/g, '');
      return d.length >= 7 && d.length <= 15;
    });

    const score =
      (hasName ? 1 : 0) +
      (hasPhone ? 1 : 0) +
      (hasTotal ? 1 : 0) +
      (hasKids ? 1 : 0);

    return {
      normRow,
      findCol,
      score,
      hasName,
      hasPhone,
      looksLikeDataPhone,
    };
  };

  let headerIdx = -1;
  let bestHeader: ReturnType<typeof inspectRow> | null = null;
  const maxHeaderScan = Math.min(12, nonEmptyRows.length);

  for (let i = 0; i < maxHeaderScan; i += 1) {
    const info = inspectRow(nonEmptyRows[i]);
    if (info.score >= 2 && (!bestHeader || info.score > bestHeader.score)) {
      headerIdx = i;
      bestHeader = info;
    }
  }

  if (headerIdx === -1) {
    for (let i = 0; i < maxHeaderScan; i += 1) {
      const info = inspectRow(nonEmptyRows[i]);
      if ((info.hasName || info.hasPhone) && !info.looksLikeDataPhone) {
        headerIdx = i;
        bestHeader = info;
        break;
      }
    }
  }

  const findCol = bestHeader ? bestHeader.findCol : () => -1;

  const groupIdx = findCol(['lista', 'grupo', 'anfitrion']);
  const orderIdx = findCol(['n°', 'orden', 'no.']);
  let phoneIdx = findCol([
    'telefono',
    'celular',
    'whatsapp',
    'phone',
    'movil',
    'tel',
    'contacto',
    'cel',
  ]);
  if (phoneIdx === -1) {
    const numCol = findCol(['numero']);
    if (numCol !== -1) {
      const sampleStart = headerIdx === -1 ? 0 : headerIdx + 1;
      const sampleHasPhones = nonEmptyRows
        .slice(sampleStart, sampleStart + 10)
        .some((r) => {
          const digits = String(r[numCol] ?? '').replace(/\D/g, '');
          return digits.length >= 7 && digits.length <= 15;
        });
      if (sampleHasPhones) phoneIdx = numCol;
    }
  }

  let nameIdx = findCol([
    'nombre',
    'invitado',
    'encargado',
    'familia',
    'persona',
  ]);
  const adultsIdx = findCol(['adulto']);
  const totalIdx = findCol(['cantidad', 'total']);
  const kidsIdx = findCol(['ninos', 'nino']);
  const boysIdx = findCol(['baron', 'varon', 'nino (v)']);
  const girlsIdx = findCol(['hembra', 'nina']);
  const statusIdx = findCol([
    'estado',
    'confirmo',
    'confirmacion',
    'status',
    'notas',
  ]);

  const startIdx = headerIdx === -1 ? 0 : headerIdx + 1;

  if (phoneIdx === -1) {
    const colPhoneHits = new Map<number, number>();
    const reservedCols = new Set(
      [nameIdx, adultsIdx, totalIdx, kidsIdx, boysIdx, girlsIdx].filter(
        (c) => c !== -1
      )
    );
    for (let i = startIdx; i < nonEmptyRows.length; i += 1) {
      const r = nonEmptyRows[i];
      for (let c = 0; c < r.length; c += 1) {
        if (reservedCols.has(c)) continue;
        const digits = String(r[c] ?? '').replace(/\D/g, '');
        if (digits.length >= 7 && digits.length <= 15) {
          colPhoneHits.set(c, (colPhoneHits.get(c) || 0) + 1);
        }
      }
    }
    let bestCol = -1;
    let bestHits = 0;
    for (const [col, hits] of colPhoneHits.entries()) {
      if (hits > bestHits) {
        bestHits = hits;
        bestCol = col;
      }
    }
    if (bestHits >= 1) {
      phoneIdx = bestCol;
    }
  }

  if (nameIdx === -1) {
    const sampleRows = nonEmptyRows.slice(startIdx, startIdx + 12);
    const col3LooksLikeName = sampleRows.some((r) =>
      /[a-zA-ZÀ-ÿ]{2,}/.test(String(r[3] ?? ''))
    );
    if (col3LooksLikeName) {
      nameIdx = 3;
    } else {
      const reservedCols = new Set(
        [
          phoneIdx,
          adultsIdx,
          totalIdx,
          kidsIdx,
          boysIdx,
          girlsIdx,
          orderIdx,
        ].filter((c) => c !== -1)
      );
      let bestNameCol = -1;
      let bestTextHits = 0;
      const maxCols = sampleRows.reduce((m, r) => Math.max(m, r.length), 0);
      for (let c = 0; c < maxCols; c += 1) {
        if (reservedCols.has(c)) continue;
        let hits = 0;
        for (const r of sampleRows) {
          const val = String(r[c] ?? '').trim();
          const digits = val.replace(/\D/g, '');
          if (/[a-zA-ZÀ-ÿ]{2,}/.test(val) && digits.length < 7) {
            hits += 1;
          }
        }
        if (hits > bestTextHits) {
          bestTextHits = hits;
          bestNameCol = c;
        }
      }
      nameIdx = bestNameCol !== -1 ? bestNameCol : 0;
    }
  }

  const guests: Guest[] = [];

  for (let i = startIdx; i < nonEmptyRows.length; i += 1) {
    const cols = nonEmptyRows[i].map((c) => String(c ?? '').trim());
    const joinedNorm = normalizeSearchText(cols.join(' '));
    if (
      !joinedNorm ||
      joinedNorm.includes('total por ninos') ||
      /^total\b/.test(joinedNorm) ||
      joinedNorm.includes('total general') ||
      joinedNorm.includes('total confirmados')
    ) {
      continue;
    }

    const name = (cols[nameIdx] || '').trim();
    const normName = normalizeSearchText(name);

    if (!name) {
      if (guests.length > 0 && phoneIdx !== -1 && cols[phoneIdx]) {
        const extraPhone = formatPhoneDisplay(cols[phoneIdx]);
        if (
          extraPhone &&
          !guests[guests.length - 1].phone.includes(extraPhone)
        ) {
          guests[guests.length - 1].phone = guests[guests.length - 1].phone
            ? `${guests[guests.length - 1].phone} / ${extraPhone}`
            : extraPhone;
        }
      }
      continue;
    }

    if (
      normName.startsWith('total') ||
      normName === 'nombres' ||
      normName === 'nombre' ||
      normName === 'invitado' ||
      /^\d+$/.test(name)
    ) {
      continue;
    }

    const groupCol = groupIdx !== -1 ? groupIdx : 1;
    const rawGroup =
      groupIdx !== -1 || cols.length > 4
        ? (cols[groupCol] || '').trim()
        : defaultGroup;

    const orderCol = orderIdx !== -1 ? orderIdx : 2;
    const orderNumber =
      orderIdx !== -1 || cols.length > 4 ? (cols[orderCol] || '').trim() : '';

    let rawPhone = phoneIdx !== -1 ? cols[phoneIdx] || '' : '';
    if (!rawPhone) {
      const reservedCols = new Set(
        [
          nameIdx,
          adultsIdx,
          totalIdx,
          kidsIdx,
          boysIdx,
          girlsIdx,
          groupIdx,
          orderIdx,
        ].filter((c) => c !== -1)
      );
      const fallbackPhoneCol = cols.findIndex((val, idx) => {
        if (reservedCols.has(idx)) return false;
        const digits = val.replace(/\D/g, '');
        return digits.length >= 7 && digits.length <= 15;
      });
      if (fallbackPhoneCol !== -1) {
        rawPhone = cols[fallbackPhoneCol];
      }
    }

    const bIdx = boysIdx !== -1 ? boysIdx : 6;
    const gIdx = girlsIdx !== -1 ? girlsIdx : 7;
    const kIdx = kidsIdx !== -1 ? kidsIdx : 5;
    const tIdx = totalIdx !== -1 ? totalIdx : 4;
    const sIdx = statusIdx !== -1 ? statusIdx : 9;

    const boys = parseNumber(cols[bIdx]);
    const girls = parseNumber(cols[gIdx]);
    const totalKidsCol = parseNumber(cols[kIdx]);

    const effectiveKids = Math.max(totalKidsCol, boys + girls);
    const unspecifiedKids = Math.max(0, effectiveKids - (boys + girls));

    let adults = 0;
    if (adultsIdx !== -1) {
      adults = parseNumber(cols[adultsIdx]);
    } else if (totalIdx !== -1 || cols.length > 4) {
      const rawTotal = parseNumber(cols[tIdx]);
      adults = Math.max(0, rawTotal - effectiveKids);
    } else {
      adults = 1;
    }

    const statusColText = normalizeSearchText(cols[sIdx] || '');
    const trailingText = normalizeSearchText(
      cols.slice(Math.max(9, sIdx)).join(' ')
    );

    let status: Guest['status'] = 'pending';
    if (
      statusColText.includes('no asist') ||
      statusColText.includes('declin') ||
      statusColText.includes('cancel')
    ) {
      status = 'declined';
    } else if (
      statusColText.includes('confirmo') ||
      statusColText.includes('confirmado') ||
      trailingText.includes('confirmo') ||
      trailingText.includes('confirmado')
    ) {
      status = 'confirmed';
    }

    guests.push({
      id: `guest-${i}-${normalizeSearchText(name)
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 20)}`,
      group: (rawGroup || defaultGroup || 'OTROS').toUpperCase(),
      orderNumber,
      name,
      phone: formatPhoneDisplay(rawPhone),
      adults,
      boys,
      girls,
      unspecifiedKids,
      status,
      notes: (cols[sIdx] || '').trim(),
    });
  }

  return guests;
}

export function mergeGuestsWithImported(
  existingGuests: Guest[],
  importedGuests: Guest[]
): {
  guests: Guest[];
  matchedPhones: number;
  addedGuests: number;
} {
  const result = existingGuests.map((g) => ({ ...g }));
  let matchedPhones = 0;
  let addedGuests = 0;

  for (const incoming of importedGuests) {
    const incomingNormName = normalizeSearchText(incoming.name);
    const incomingPhone = normalizePhone(incoming.phone);

    let matchIdx = -1;
    if (incomingPhone.length >= 7) {
      matchIdx = result.findIndex(
        (g) => normalizePhone(g.phone) === incomingPhone
      );
    }
    if (matchIdx === -1 && incomingNormName.length >= 2) {
      matchIdx = result.findIndex(
        (g) => normalizeSearchText(g.name) === incomingNormName
      );
    }

    if (matchIdx !== -1) {
      const current = result[matchIdx];
      const nextPhone = incoming.phone || current.phone;
      if (
        incoming.phone &&
        normalizePhone(current.phone) !== normalizePhone(incoming.phone)
      ) {
        matchedPhones += 1;
      }
      result[matchIdx] = {
        ...current,
        phone: nextPhone,
        group:
          current.group === 'OTROS' && incoming.group !== 'OTROS'
            ? incoming.group
            : current.group,
        orderNumber: current.orderNumber || incoming.orderNumber,
      };
    } else {
      addedGuests += 1;
      result.push({
        ...incoming,
        id: `${incoming.id}-${addedGuests}`,
      });
    }
  }

  return {
    guests: result,
    matchedPhones,
    addedGuests,
  };
}

export function parseCsvToGuests(rawCsv: string): Guest[] {
  const lines = rawCsv
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];

  const firstLine = lines[0];
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const delimiter = semiCount > commaCount ? ';' : ',';

  const rows = lines.map((line) => splitDelimitedLine(line, delimiter));
  return parseGuestsFromRows(rows);
}

export const INITIAL_GUESTS: Guest[] = parseCsvToGuests(RAW_GUEST_CSV);

export function getGuestTotal(g: Guest): number {
  return g.adults + g.boys + g.girls + g.unspecifiedKids;
}

export function getGuestKidsTotal(g: Guest): number {
  return g.boys + g.girls + g.unspecifiedKids;
}

export function calculatePartyTotals(guests: Guest[]): PartyTotals {
  return guests.reduce<PartyTotals>(
    (acc, g) => {
      const total = getGuestTotal(g);
      acc.totalFamilies += 1;
      if (g.status === 'confirmed') acc.confirmedFamilies += 1;
      else if (g.status === 'declined') acc.declinedFamilies += 1;
      else acc.pendingFamilies += 1;

      if (g.status !== 'declined') {
        acc.listedGuests += total;
        acc.listedAdults += g.adults;
        acc.listedBoys += g.boys;
        acc.listedGirls += g.girls;
        acc.listedUnspecifiedKids += g.unspecifiedKids;
      }

      if (g.status === 'confirmed') {
        acc.confirmedGuests += total;
        acc.confirmedAdults += g.adults;
        acc.confirmedBoys += g.boys;
        acc.confirmedGirls += g.girls;
        acc.confirmedUnspecifiedKids += g.unspecifiedKids;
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
    }
  );
}

export function buildWhatsAppConfirmMessage(guest: Guest): string {
  const total = getGuestTotal(guest);

  if (guest.status === 'declined') {
    return [
      `¡Hola! Soy ${guest.name}.`,
      `Muchas gracias por la invitación al cumpleaños #3 de Fátima Belén, pero lamentablemente no podremos asistir.`,
      `¡Le deseamos un muy feliz cumpleaños! 🎂💕`,
    ].join('\n');
  }

  const parts: string[] = [
    `${guest.adults === 1 ? 'Adulto' : 'Adultos'}: ${guest.adults}`,
  ];
  if (guest.boys > 0) {
    parts.push(`${guest.boys} : ${guest.boys === 1 ? 'Niño' : 'Niños'}`);
  }
  if (guest.girls > 0) {
    parts.push(`${guest.girls} : ${guest.girls === 1 ? 'Niña' : 'Niñas'}`);
  }
  if (guest.unspecifiedKids > 0) {
    parts.push(
      `${guest.unspecifiedKids} : ${guest.unspecifiedKids === 1 ? 'Niño/a' : 'Niños/as'}`
    );
  }

  const lines = [
    `¡Hola! 😊 Confirmo mi asistencia al cumpleaños #3 de Fátima Belén, el 27 de diciembre a las 2:00 p. m.`,
    `Familia: ${guest.name}`,
    parts.join(' | '),
    `Total de asistentes: ${total}`,
    `¡Gracias por la invitación! 🎂💕`,
  ];

  if (
    guest.notes &&
    !normalizeSearchText(guest.notes).includes('confirmo')
  ) {
    lines.push(`Mensaje: ${guest.notes}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppConfirmUrl(guest: Guest): string {
  const message = buildWhatsAppConfirmMessage(guest);
  return `https://wa.me/${HOST_WHATSAPP_E164}?text=${encodeURIComponent(message)}`;
}

export function extractGuestPhoneTargets(
  phoneField: string
): { display: string; e164: string }[] {
  if (!phoneField || !phoneField.trim()) return [];
  const parts = phoneField
    .split(/[/,;|]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const targets: { display: string; e164: string }[] = [];

  for (const part of parts) {
    const rawDigits = part.replace(/\D/g, '');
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
        display: formatPhoneDisplay(part),
        e164,
      });
    }
  }
  return targets;
}

export function buildGuestDirectInviteMessage(
  guest: Guest,
  inviteUrl: string
): string {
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

export function buildGuestDirectInviteUrl(
  guest: Guest,
  e164Phone: string,
  inviteUrl: string
): string {
  const message = buildGuestDirectInviteMessage(guest, inviteUrl);
  return `https://wa.me/${e164Phone}?text=${encodeURIComponent(message)}`;
}

export const PUBLIC_INVITE_SHARE_URL =
  'https://fatima.wasmer.app/?inv=3anos-v4';

export function getPublicInviteUrl(): string {
  if (typeof window === 'undefined') return PUBLIC_INVITE_SHARE_URL;
  const host = window.location.hostname;
  if (
    host.startsWith('ais-dev-') ||
    host === 'localhost' ||
    host === '127.0.0.1'
  ) {
    return PUBLIC_INVITE_SHARE_URL;
  }
  return `${window.location.origin}${window.location.pathname}?inv=3anos-v4`;
}

export function buildInviteShareText(inviteUrl: string): string {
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

export function buildInviteShareWhatsAppUrl(inviteUrl: string): string {
  const text = buildInviteShareText(inviteUrl);
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function shareInvitationCardWithPoster(
  inviteUrl: string
): Promise<'shared' | 'fallback'> {
  const text = buildInviteShareText(inviteUrl);

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function'
  ) {
    try {
      const response = await fetch(EVENT_INFO.posterUrl);
      const blob = await response.blob();
      const file = new File([blob], 'Invitacion_Fatima_Belen_3_Anos.png', {
        type: blob.type || 'image/png',
      });

      if (
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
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
  inviteUrl: string
): Promise<'shared' | 'fallback'> {
  const text = buildGuestDirectInviteMessage(guest, inviteUrl);

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function'
  ) {
    try {
      const response = await fetch(EVENT_INFO.posterUrl);
      const blob = await response.blob();
      const file = new File(
        [blob],
        `Invitacion_Fatima_Belen_${guest.name.replace(/[^a-zA-Z0-9]/g, '_')}.png`,
        {
          type: blob.type || 'image/png',
        }
      );

      if (
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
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
