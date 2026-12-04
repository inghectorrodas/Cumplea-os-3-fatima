import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  calculatePartyTotals,
  EVENT_INFO,
  getGuestKidsTotal,
  getGuestTotal,
  HOST_WHATSAPP_DISPLAY,
} from '../data/initialGuests';
import { Guest } from '../types/guest';

function statusText(status: Guest['status']): string {
  if (status === 'confirmed') return 'Confirmado';
  if (status === 'declined') return 'No asiste';
  return 'Pendiente';
}

export function generatePartyPdfReport(guests: Guest[]): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
  });

  const totals = calculatePartyTotals(guests);
  const nowStr = new Date().toLocaleString('es-SV', {
    dateStyle: 'long',
    timeStyle: 'short',
  });

  // Header Banner
  doc.setFillColor(123, 79, 147); // #7B4F93
  doc.rect(0, 0, 216, 36, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Cumpleaños #3 de Fátima Belén · Reporte de Invitados', 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `${EVENT_INFO.dateLabel} · ${EVENT_INFO.timeLabel} · ${EVENT_INFO.locationShort}`,
    14,
    22
  );
  doc.text(
    `Generado: ${nowStr}   |   WhatsApp confirmación: ${HOST_WHATSAPP_DISPLAY}`,
    14,
    28
  );

  // Executive Summary Section
  doc.setTextColor(43, 27, 56);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(
    '1. Conteo General por Categoría (Confirmados vs. En Lista)',
    14,
    45
  );

  const confirmedKids =
    totals.confirmedBoys +
    totals.confirmedGirls +
    totals.confirmedUnspecifiedKids;
  const listedKids =
    totals.listedBoys + totals.listedGirls + totals.listedUnspecifiedKids;

  autoTable(doc, {
    startY: 49,
    head: [
      [
        'Categoría',
        'Confirmados (Asistirán)',
        'Total en Lista (Activos)',
        'Detalle / Uso en Fiesta',
      ],
    ],
    body: [
      [
        'TOTAL GENERAL DE INVITADOS',
        `${totals.confirmedGuests} personas`,
        `${totals.listedGuests} personas`,
        `${totals.confirmedFamilies} de ${totals.totalFamilies} familias confirmadas (${totals.pendingFamilies} pendientes)`,
      ],
      [
        'Adultos (Color Morado)',
        `${totals.confirmedAdults}`,
        `${totals.listedAdults}`,
        'Mesas, sillas y platos de adultos',
      ],
      [
        'Niños (Color Azul)',
        `${totals.confirmedBoys}`,
        `${totals.listedBoys}`,
        'Bolsas de regalo / dulceros para niño',
      ],
      [
        'Niñas (Color Rosa)',
        `${totals.confirmedGirls}`,
        `${totals.listedGirls}`,
        'Bolsas de regalo / dulceros para niña',
      ],
      [
        'Niños/as por definir',
        `${totals.confirmedUnspecifiedKids}`,
        `${totals.listedUnspecifiedKids}`,
        'Pendientes de especificar niño o niña',
      ],
      [
        'TOTAL NIÑOS + NIÑAS',
        `${confirmedKids}`,
        `${listedKids}`,
        'Total de sorpresas infantiles y piñata',
      ],
    ],
    theme: 'grid',
    headStyles: {
      fillColor: [123, 79, 147],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9.5,
    },
    bodyStyles: {
      fontSize: 9,
      textColor: [43, 27, 56],
    },
    didParseCell: (data) => {
      if (data.section === 'body') {
        if (data.row.index === 0 || data.row.index === 5) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fillColor = [247, 240, 252];
        } else if (data.row.index === 1) {
          // Adultos -> Morado
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.textColor = [107, 62, 140];
          data.cell.styles.fillColor = [244, 235, 251];
        } else if (data.row.index === 2) {
          // Niños -> Azul
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.textColor = [30, 110, 158];
          data.cell.styles.fillColor = [232, 246, 254];
        } else if (data.row.index === 3) {
          // Niñas -> Rosa
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.textColor = [194, 45, 116];
          data.cell.styles.fillColor = [255, 240, 246];
        }
      }
    },
  });

  // Group Breakdown Table
  const afterSummaryY =
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
      .finalY + 9;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('2. Resumen por Lista / Anfitrión', 14, afterSummaryY);

  const groups = Array.from(new Set(guests.map((g) => g.group)));
  const groupRows = groups.map((grp) => {
    const grpGuests = guests.filter(
      (g) => g.group === grp && g.status !== 'declined'
    );
    const confirmedGrp = grpGuests.filter((g) => g.status === 'confirmed');
    const adults = grpGuests.reduce((s, g) => s + g.adults, 0);
    const boys = grpGuests.reduce((s, g) => s + g.boys, 0);
    const girls = grpGuests.reduce((s, g) => s + g.girls, 0);
    const unspec = grpGuests.reduce((s, g) => s + g.unspecifiedKids, 0);
    const total = grpGuests.reduce((s, g) => s + getGuestTotal(g), 0);
    const confTotal = confirmedGrp.reduce((s, g) => s + getGuestTotal(g), 0);

    return [
      grp,
      `${grpGuests.length}`,
      `${adults}`,
      `${boys}`,
      `${girls}`,
      `${unspec}`,
      `${total}`,
      `${confTotal}`,
    ];
  });

  autoTable(doc, {
    startY: afterSummaryY + 4,
    head: [
      [
        'Lista',
        'Familias',
        'Adultos',
        'Niños',
        'Niñas',
        'Sin esp.',
        'Total Lista',
        'Confirmados',
      ],
    ],
    body: groupRows,
    theme: 'grid',
    headStyles: {
      fillColor: [214, 64, 134],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [43, 27, 56],
    },
    didParseCell: (data) => {
      if (data.section === 'head') {
        if (data.column.index === 2) data.cell.styles.fillColor = [107, 62, 140];
        if (data.column.index === 3) data.cell.styles.fillColor = [40, 129, 179];
        if (data.column.index === 4) data.cell.styles.fillColor = [214, 64, 134];
      }
      if (data.section === 'body') {
        if (data.column.index === 2) {
          data.cell.styles.textColor = [107, 62, 140];
          data.cell.styles.fillColor = [248, 242, 253];
          data.cell.styles.fontStyle = 'bold';
        }
        if (data.column.index === 3) {
          data.cell.styles.textColor = [30, 110, 158];
          data.cell.styles.fillColor = [238, 248, 254];
          data.cell.styles.fontStyle = 'bold';
        }
        if (data.column.index === 4) {
          data.cell.styles.textColor = [194, 45, 116];
          data.cell.styles.fillColor = [255, 242, 248];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  // Detailed Guest Roster
  const afterGroupsY =
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
      .finalY + 9;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('3. Listado Detallado de Invitados', 14, afterGroupsY);

  const guestRows = guests.map((g, index) => [
    `${index + 1}`,
    g.group,
    g.name,
    g.phone || '—',
    `${g.adults}`,
    `${g.boys}`,
    `${g.girls}`,
    `${getGuestKidsTotal(g)}`,
    `${getGuestTotal(g)}`,
    statusText(g.status),
  ]);

  autoTable(doc, {
    startY: afterGroupsY + 4,
    head: [
      [
        '#',
        'Lista',
        'Invitado / Familia',
        'Teléfono',
        'Adultos',
        'Niños',
        'Niñas',
        'Tot. Niños',
        'Total',
        'Estado',
      ],
    ],
    body: guestRows,
    theme: 'striped',
    headStyles: {
      fillColor: [123, 79, 147],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [43, 27, 56],
    },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 22 },
      2: { cellWidth: 46 },
      3: { cellWidth: 26 },
      4: {
        cellWidth: 15,
        halign: 'center',
        textColor: [107, 62, 140],
        fontStyle: 'bold',
      },
      5: {
        cellWidth: 14,
        halign: 'center',
        textColor: [30, 110, 158],
        fontStyle: 'bold',
      },
      6: {
        cellWidth: 14,
        halign: 'center',
        textColor: [194, 45, 116],
        fontStyle: 'bold',
      },
      7: { cellWidth: 16, halign: 'center' },
      8: { cellWidth: 13, halign: 'center', fontStyle: 'bold' },
      9: { cellWidth: 20, halign: 'center' },
    },
    didParseCell: (data) => {
      if (data.section === 'head') {
        if (data.column.index === 4) data.cell.styles.fillColor = [107, 62, 140];
        if (data.column.index === 5) data.cell.styles.fillColor = [40, 129, 179];
        if (data.column.index === 6) data.cell.styles.fillColor = [214, 64, 134];
      }
      if (data.section === 'body') {
        if (data.column.index === 4) {
          data.cell.styles.fillColor = [246, 239, 252];
        } else if (data.column.index === 5) {
          data.cell.styles.fillColor = [235, 247, 254];
        } else if (data.column.index === 6) {
          data.cell.styles.fillColor = [255, 241, 247];
        } else if (data.column.index === 9) {
          const val = String(data.cell.raw);
          if (val === 'Confirmado') {
            data.cell.styles.textColor = [21, 128, 61];
            data.cell.styles.fontStyle = 'bold';
          } else if (val === 'No asiste') {
            data.cell.styles.textColor = [185, 28, 28];
          }
        }
      }
    },
  });

  doc.save('Reporte_Cumpleanos_Fatima_Belen_3_Anos.pdf');
}

/**
 * Reporte exclusivo de invitados CONFIRMADOS para el conteo de platos
 * (Adultos + Niños + Niñas) y bolsas de regalo (Niños y Niñas), con
 * disposición por color para Adultos (Morado), Niños (Azul) y Niñas (Rosa).
 */
export function generateConfirmedPlateReport(guests: Guest[]): void {
  const confirmedGuests = guests.filter((g) => g.status === 'confirmed');

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
  });

  const nowStr = new Date().toLocaleString('es-SV', {
    dateStyle: 'long',
    timeStyle: 'short',
  });

  const totalAdults = confirmedGuests.reduce((s, g) => s + g.adults, 0);
  const totalBoys = confirmedGuests.reduce((s, g) => s + g.boys, 0);
  const totalGirls = confirmedGuests.reduce((s, g) => s + g.girls, 0);
  const totalUnspec = confirmedGuests.reduce(
    (s, g) => s + g.unspecifiedKids,
    0
  );
  const totalKids = totalBoys + totalGirls + totalUnspec;
  const totalPlates = totalAdults + totalKids;

  // Header Banner
  doc.setFillColor(21, 105, 66); // Verde confirmación #156942
  doc.rect(0, 0, 216, 36, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(
    'Reporte de Confirmados · Conteo de Platos y Bolsas de Regalo',
    14,
    15
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `Cumpleaños #3 de ${EVENT_INFO.honoree} · ${EVENT_INFO.dateLabel} (${EVENT_INFO.timeLabel})`,
    14,
    22
  );
  doc.text(
    `Generado: ${nowStr}   |   Familias confirmadas: ${confirmedGuests.length}`,
    14,
    28
  );

  // Color Legend Pills
  doc.setFillColor(244, 235, 251);
  doc.roundedRect(14, 40, 58, 8, 2, 2, 'F');
  doc.setTextColor(107, 62, 140);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(`ADULTOS (MORADO): ${totalAdults}`, 18, 45.3);

  doc.setFillColor(232, 246, 254);
  doc.roundedRect(76, 40, 58, 8, 2, 2, 'F');
  doc.setTextColor(30, 110, 158);
  doc.text(`NIÑOS (AZUL): ${totalBoys}`, 80, 45.3);

  doc.setFillColor(255, 240, 246);
  doc.roundedRect(138, 40, 64, 8, 2, 2, 'F');
  doc.setTextColor(194, 45, 116);
  doc.text(`NIÑAS (ROSA): ${totalGirls}`, 142, 45.3);

  // 1. Resumen de Platos y Bolsas de Regalo (Solo Confirmados)
  doc.setTextColor(43, 27, 56);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(
    '1. Resumen de Platos de Comida y Bolsas de Regalo (Solo Confirmados)',
    14,
    55
  );

  autoTable(doc, {
    startY: 59,
    head: [
      [
        'Concepto / Categoría por Color',
        'Cantidad Confirmada',
        'Uso para Organización del Evento',
      ],
    ],
    body: [
      [
        'TOTAL DE PLATOS A SERVIR (Adultos + Niños + Niñas)',
        `${totalPlates} platos`,
        `Total de personas confirmadas en ${confirmedGuests.length} familias`,
      ],
      [
        'Platos para Adultos (Color Morado)',
        `${totalAdults} platos`,
        'Porciones y sillas para adultos confirmados',
      ],
      [
        'Platos Infantiles (Niños + Niñas)',
        `${totalKids} platos`,
        'Porciones de comida y pastel para niños y niñas confirmados',
      ],
      [
        'Bolsas de Regalo para NIÑOS (Color Azul)',
        `${totalBoys} bolsas`,
        'Dulceros / sorpresas exclusivas para niño',
      ],
      [
        'Bolsas de Regalo para NIÑAS (Color Rosa)',
        `${totalGirls} bolsas`,
        'Dulceros / sorpresas exclusivas para niña',
      ],
      ...(totalUnspec > 0
        ? [
            [
              'Bolsas de Regalo por definir (Niño/a)',
              `${totalUnspec} bolsas`,
              'Niños confirmados pendientes de especificar niño o niña',
            ],
          ]
        : []),
      [
        'TOTAL BOLSAS DE REGALO (Niños + Niñas)',
        `${totalKids} bolsas`,
        'Total de bolsas de regalo infantiles a preparar',
      ],
    ],
    theme: 'grid',
    headStyles: {
      fillColor: [21, 105, 66],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9.5,
    },
    bodyStyles: {
      fontSize: 9.5,
      textColor: [43, 27, 56],
    },
    didParseCell: (data) => {
      if (data.section === 'body') {
        const label = String(data.row.raw?.[0] || '');
        if (label.startsWith('TOTAL')) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fillColor = [235, 250, 242];
          data.cell.styles.textColor = [20, 83, 53];
        } else if (label.includes('Adultos')) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.textColor = [107, 62, 140];
          data.cell.styles.fillColor = [244, 235, 251];
        } else if (label.includes('NIÑOS')) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.textColor = [30, 110, 158];
          data.cell.styles.fillColor = [232, 246, 254];
        } else if (label.includes('NIÑAS')) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.textColor = [194, 45, 116];
          data.cell.styles.fillColor = [255, 240, 246];
        }
      }
    },
  });

  // 2. Lista de Invitados Confirmados
  const afterSummaryY =
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
      .finalY + 10;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(
    '2. Listado Exclusivo de Familias e Invitados Confirmados',
    14,
    afterSummaryY
  );

  if (confirmedGuests.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(107, 88, 126);
    doc.text(
      'Aún no hay invitados marcados como "Confirmado". Cuando confirmen su asistencia aparecerán aquí.',
      14,
      afterSummaryY + 8
    );
  } else {
    const confirmedRows = confirmedGuests.map((g, index) => [
      `${index + 1}`,
      g.group,
      g.name,
      g.phone || '—',
      `${g.adults}`,
      `${g.boys}`,
      `${g.girls}`,
      `${getGuestKidsTotal(g)}`,
      `${getGuestTotal(g)}`,
    ]);

    confirmedRows.push([
      '',
      '',
      'TOTALES CONFIRMADOS (PLATOS Y BOLSAS)',
      '',
      `${totalAdults}`,
      `${totalBoys}`,
      `${totalGirls}`,
      `${totalKids}`,
      `${totalPlates}`,
    ]);

    autoTable(doc, {
      startY: afterSummaryY + 4,
      head: [
        [
          '#',
          'Lista',
          'Familia / Invitado Confirmado',
          'Teléfono',
          'Adultos',
          'Niños (Bolsas)',
          'Niñas (Bolsas)',
          'Total Bolsas',
          'Total Platos',
        ],
      ],
      body: confirmedRows,
      theme: 'grid',
      headStyles: {
        fillColor: [123, 79, 147],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      bodyStyles: {
        fontSize: 8.5,
        textColor: [43, 27, 56],
      },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 22 },
        2: { cellWidth: 50 },
        3: { cellWidth: 26 },
        4: {
          cellWidth: 16,
          halign: 'center',
          textColor: [107, 62, 140],
          fontStyle: 'bold',
        },
        5: {
          cellWidth: 18,
          halign: 'center',
          textColor: [30, 110, 158],
          fontStyle: 'bold',
        },
        6: {
          cellWidth: 18,
          halign: 'center',
          textColor: [194, 45, 116],
          fontStyle: 'bold',
        },
        7: { cellWidth: 16, halign: 'center', fontStyle: 'bold' },
        8: { cellWidth: 16, halign: 'center', fontStyle: 'bold' },
      },
      didParseCell: (data) => {
        if (data.section === 'head') {
          if (data.column.index === 4) {
            data.cell.styles.fillColor = [107, 62, 140];
          } else if (data.column.index === 5) {
            data.cell.styles.fillColor = [40, 129, 179];
          } else if (data.column.index === 6) {
            data.cell.styles.fillColor = [214, 64, 134];
          }
        }
        if (data.section === 'body') {
          if (data.row.index === confirmedRows.length - 1) {
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.fillColor = [235, 250, 242];
            data.cell.styles.textColor = [20, 83, 53];
            if (data.column.index === 4) {
              data.cell.styles.fillColor = [235, 220, 248];
              data.cell.styles.textColor = [107, 62, 140];
            } else if (data.column.index === 5) {
              data.cell.styles.fillColor = [216, 239, 253];
              data.cell.styles.textColor = [30, 110, 158];
            } else if (data.column.index === 6) {
              data.cell.styles.fillColor = [253, 224, 237];
              data.cell.styles.textColor = [194, 45, 116];
            }
          } else {
            if (data.column.index === 4) {
              data.cell.styles.fillColor = [246, 239, 252];
            } else if (data.column.index === 5) {
              data.cell.styles.fillColor = [235, 247, 254];
            } else if (data.column.index === 6) {
              data.cell.styles.fillColor = [255, 241, 247];
            }
          }
        }
      },
    });
  }

  doc.save('Reporte_Confirmados_Platos_y_Bolsas_Fatima_Belen.pdf');
}
