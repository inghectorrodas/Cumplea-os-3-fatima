import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { calculateTotals, EVENT_INFO, getGuestTotal } from '../data/initialGuests';
import { Guest } from '../types/guest';

type JsPdfWithAutoTable = jsPDF & {
  lastAutoTable?: {
    finalY: number;
  };
};

export function generatePartyPdfReport(guests: Guest[]): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' }) as JsPdfWithAutoTable;
  const totals = calculateTotals(guests);
  const generatedDate = new Date().toLocaleString('es-SV', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  // Top Header Banner
  doc.setFillColor(123, 79, 147); // Plum lavender from invitation art
  doc.rect(0, 0, 216, 30, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(`Reporte de Asistencia · ${EVENT_INFO.honoree} (${EVENT_INFO.age} años)`, 14, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`${EVENT_INFO.dateLabel} · ${EVENT_INFO.timeLabel} · ${EVENT_INFO.locationShort}`, 14, 20);
  doc.text(`Generado: ${generatedDate}`, 14, 25.5);

  // Executive Summary Table
  autoTable(doc, {
    startY: 36,
    head: [['Resumen General', 'Confirmados', 'Total en Lista']],
    body: [
      ['Familias / Invitaciones', String(totals.confirmedFamilies), String(totals.totalFamilies)],
      ['Total Personas', String(totals.confirmedGuests), String(totals.listedGuests)],
      ['Adultos', String(totals.confirmedAdults), String(totals.listedAdults)],
      ['Niños (Varones)', String(totals.confirmedBoys), String(totals.listedBoys)],
      ['Niñas (Hembras)', String(totals.confirmedGirls), String(totals.listedGirls)],
      [
        'Niños sin género especificado',
        String(totals.confirmedUnspecifiedKids),
        String(totals.listedUnspecifiedKids),
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [123, 79, 147], textColor: 255, fontStyle: 'bold', fontSize: 9.5 },
    styles: { fontSize: 9, cellPadding: 2.5 },
    columnStyles: {
      0: { fontStyle: 'bold' },
      1: { halign: 'center', fontStyle: 'bold', textColor: [21, 105, 66] },
      2: { halign: 'center' },
    },
  });

  // Section 1: Confirmed Guests with Phone & Manager/Guest Name
  const confirmedGuests = guests.filter((g) => g.status === 'confirmed');
  let nextY = (doc.lastAutoTable?.finalY ?? 85) + 10;

  doc.setTextColor(43, 27, 56);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`1. Invitados Confirmados (${confirmedGuests.length} familias)`, 14, nextY);

  autoTable(doc, {
    startY: nextY + 3,
    head: [['#', 'Encargado / Invitado', 'Lista', 'Teléfono que confirmó', 'Adultos', 'Niños (V)', 'Niñas (H)', 'Total']],
    body:
      confirmedGuests.length > 0
        ? confirmedGuests.map((g, idx) => [
            String(idx + 1),
            g.name,
            g.group,
            g.phone || 'Sin teléfono',
            String(g.adults),
            String(g.boys),
            String(g.girls),
            String(getGuestTotal(g)),
          ])
        : [['-', 'Aún no hay confirmados', '-', '-', '0', '0', '0', '0']],
    foot: [
      [
        '',
        'TOTAL CONFIRMADOS',
        '',
        `${confirmedGuests.length} familias`,
        String(totals.confirmedAdults),
        String(totals.confirmedBoys),
        String(totals.confirmedGirls),
        String(totals.confirmedGuests),
      ],
    ],
    theme: 'striped',
    headStyles: { fillColor: [30, 142, 90], textColor: 255, fontSize: 8.5 },
    footStyles: { fillColor: [230, 246, 238], textColor: [20, 83, 53], fontStyle: 'bold', fontSize: 8.5 },
    styles: { fontSize: 8.2, cellPadding: 2 },
    columnStyles: {
      0: { halign: 'center', cellWidth: 9 },
      4: { halign: 'center', cellWidth: 16 },
      5: { halign: 'center', cellWidth: 18 },
      6: { halign: 'center', cellWidth: 18 },
      7: { halign: 'center', fontStyle: 'bold', cellWidth: 14 },
    },
  });

  // Section 2: Boys Breakdown (Niños Varones)
  const boysList = guests.filter((g) => g.status !== 'declined' && g.boys > 0);
  nextY = (doc.lastAutoTable?.finalY ?? 140) + 10;
  if (nextY > 235) {
    doc.addPage();
    nextY = 18;
  }

  doc.setTextColor(40, 129, 179);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`2. Desglose de Niños (Varones) — Confirmados: ${totals.confirmedBoys} / En lista: ${totals.listedBoys}`, 14, nextY);

  autoTable(doc, {
    startY: nextY + 3,
    head: [['#', 'Encargado / Invitado', 'Lista', 'Teléfono', 'Estado', 'Niños (Varones)']],
    body:
      boysList.length > 0
        ? boysList.map((g, idx) => [
            String(idx + 1),
            g.name,
            g.group,
            g.phone || 'Sin teléfono',
            g.status === 'confirmed' ? 'Confirmado' : 'Pendiente',
            String(g.boys),
          ])
        : [['-', 'No hay niños varones registrados', '-', '-', '-', '0']],
    foot: [
      [
        '',
        'TOTAL NIÑOS (VARONES)',
        '',
        '',
        `Confirmados: ${totals.confirmedBoys}`,
        String(totals.listedBoys),
      ],
    ],
    theme: 'striped',
    headStyles: { fillColor: [40, 129, 179], textColor: 255, fontSize: 8.5 },
    footStyles: { fillColor: [232, 246, 253], textColor: [20, 74, 107], fontStyle: 'bold', fontSize: 8.5 },
    styles: { fontSize: 8.2, cellPadding: 2 },
    columnStyles: {
      0: { halign: 'center', cellWidth: 9 },
      5: { halign: 'center', fontStyle: 'bold', cellWidth: 28 },
    },
  });

  // Section 3: Girls Breakdown (Niñas Hembras)
  const girlsList = guests.filter((g) => g.status !== 'declined' && g.girls > 0);
  nextY = (doc.lastAutoTable?.finalY ?? 180) + 10;
  if (nextY > 235) {
    doc.addPage();
    nextY = 18;
  }

  doc.setTextColor(214, 64, 134);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`3. Desglose de Niñas (Hembras) — Confirmadas: ${totals.confirmedGirls} / En lista: ${totals.listedGirls}`, 14, nextY);

  autoTable(doc, {
    startY: nextY + 3,
    head: [['#', 'Encargado / Invitado', 'Lista', 'Teléfono', 'Estado', 'Niñas (Hembras)']],
    body:
      girlsList.length > 0
        ? girlsList.map((g, idx) => [
            String(idx + 1),
            g.name,
            g.group,
            g.phone || 'Sin teléfono',
            g.status === 'confirmed' ? 'Confirmado' : 'Pendiente',
            String(g.girls),
          ])
        : [['-', 'No hay niñas hembras registradas', '-', '-', '-', '0']],
    foot: [
      [
        '',
        'TOTAL NIÑAS (HEMBRAS)',
        '',
        '',
        `Confirmadas: ${totals.confirmedGirls}`,
        String(totals.listedGirls),
      ],
    ],
    theme: 'striped',
    headStyles: { fillColor: [214, 64, 134], textColor: 255, fontSize: 8.5 },
    footStyles: { fillColor: [253, 242, 247], textColor: [148, 30, 86], fontStyle: 'bold', fontSize: 8.5 },
    styles: { fontSize: 8.2, cellPadding: 2 },
    columnStyles: {
      0: { halign: 'center', cellWidth: 9 },
      5: { halign: 'center', fontStyle: 'bold', cellWidth: 28 },
    },
  });

  // Section 4: Pending & Declined Guests
  const otherGuests = guests.filter((g) => g.status !== 'confirmed');
  if (otherGuests.length > 0) {
    nextY = (doc.lastAutoTable?.finalY ?? 200) + 10;
    if (nextY > 235) {
      doc.addPage();
      nextY = 18;
    }

    doc.setTextColor(75, 50, 97);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`4. Invitados Pendientes o No Asisten (${otherGuests.length} familias)`, 14, nextY);

    autoTable(doc, {
      startY: nextY + 3,
      head: [['#', 'Encargado / Invitado', 'Lista', 'Teléfono', 'Adultos', 'Niños (V)', 'Niñas (H)', 'Estado']],
      body: otherGuests.map((g, idx) => [
        String(idx + 1),
        g.name,
        g.group,
        g.phone || 'Sin teléfono',
        String(g.adults),
        String(g.boys),
        String(g.girls),
        g.status === 'declined' ? 'No asiste' : 'Pendiente',
      ]),
      theme: 'striped',
      headStyles: { fillColor: [118, 100, 137], textColor: 255, fontSize: 8.2 },
      styles: { fontSize: 8, cellPadding: 1.8 },
      columnStyles: {
        0: { halign: 'center', cellWidth: 9 },
        4: { halign: 'center', cellWidth: 15 },
        5: { halign: 'center', cellWidth: 17 },
        6: { halign: 'center', cellWidth: 17 },
      },
    });
  }

  doc.save('Reporte_Cumpleanos_Fatima_Belen_3_Anos.pdf');
}
