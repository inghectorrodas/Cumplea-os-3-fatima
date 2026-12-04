import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  FileSpreadsheet,
  FileText,
  Plus,
  RotateCcw,
  Search,
  Upload,
} from 'lucide-react';
import {
  buildWhatsAppUrl,
  calculateTotals,
  exportGuestsToCsv,
  formatPhoneDisplay,
  getGuestTotal,
  normalizePhone,
  normalizeText,
  parseGuestsFromCsv,
  phoneMatchesQuery,
} from '../data/initialGuests';
import { ConfirmationStatus, Guest } from '../types/guest';
import { generatePartyPdfReport } from '../utils/pdfReport';
import { GoogleSheetsSyncCard } from './GoogleSheetsSyncCard';

interface GuestManagerProps {
  guests: Guest[];
  onUpdateGuest: (guest: Guest) => void;
  onAddGuest: (guest: Guest) => void;
  onImportGuests: (imported: Guest[]) => void;
  onResetGuests: () => void;
}

type StatusFilter = 'all' | 'confirmed' | 'pending' | 'declined';

export function GuestManager({
  guests,
  onUpdateGuest,
  onAddGuest,
  onImportGuests,
  onResetGuests,
}: GuestManagerProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newGuestName, setNewGuestName] = useState('');
  const [newGuestGroup, setNewGuestGroup] = useState('HECTOR');
  const [newGuestPhone, setNewGuestPhone] = useState('');
  const [newGuestAdults, setNewGuestAdults] = useState(1);
  const [newGuestBoys, setNewGuestBoys] = useState(0);
  const [newGuestGirls, setNewGuestGirls] = useState(0);
  const [importNotice, setImportNotice] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [showSheetsSync, setShowSheetsSync] = useState(() =>
    guests.filter((g) => g.phone.trim().length > 0).length < 5,
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totals = useMemo(() => calculateTotals(guests), [guests]);

  const availableGroups = useMemo(() => {
    const unique = Array.from(new Set(guests.map((g) => g.group || 'OTROS')));
    return unique;
  }, [guests]);

  const groupSummary = useMemo(() => {
    const map = new Map<
      string,
      { families: number; confirmedFamilies: number; totalPeople: number; confirmedPeople: number }
    >();
    for (const g of guests) {
      const key = g.group || 'OTROS';
      const entry = map.get(key) || {
        families: 0,
        confirmedFamilies: 0,
        totalPeople: 0,
        confirmedPeople: 0,
      };
      const people = getGuestTotal(g);
      entry.families += 1;
      if (g.status !== 'declined') entry.totalPeople += people;
      if (g.status === 'confirmed') {
        entry.confirmedFamilies += 1;
        entry.confirmedPeople += people;
      }
      map.set(key, entry);
    }
    return Array.from(map.entries());
  }, [guests]);

  const filteredGuests = useMemo(() => {
    const normSearch = normalizeText(search);
    const digitsSearch = normalizePhone(search);

    return guests.filter((g) => {
      if (statusFilter !== 'all' && g.status !== statusFilter) return false;
      if (groupFilter !== 'ALL' && g.group !== groupFilter) return false;
      if (normSearch) {
        const nameMatch = normalizeText(g.name).includes(normSearch);
        const groupMatch = normalizeText(g.group).includes(normSearch);
        const phoneMatch =
          digitsSearch.length >= 2 && phoneMatchesQuery(g.phone, digitsSearch);
        return nameMatch || groupMatch || phoneMatch;
      }
      return true;
    });
  }, [guests, search, statusFilter, groupFilter]);

  const handleNumberChange = (
    guest: Guest,
    field: 'adults' | 'boys' | 'girls' | 'unspecifiedKids',
    rawVal: string,
  ) => {
    const parsed = Number.parseInt(rawVal, 10);
    const safeVal = Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
    onUpdateGuest({ ...guest, [field]: safeVal });
  };

  const handleStatusCycle = (guest: Guest, nextStatus: ConfirmationStatus) => {
    onUpdateGuest({
      ...guest,
      status: nextStatus,
      confirmedAt: nextStatus === 'confirmed' ? new Date().toISOString() : guest.confirmedAt,
    });
  };

  const handleExportCsv = () => {
    const csvContent = exportGuestsToCsv(guests);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'invitados_fatima_belen_2026_actualizado.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseGuestsFromCsv(text);
      if (parsed.length === 0) {
        setImportNotice('No se encontraron filas válidas en el archivo CSV.');
      } else {
        onImportGuests(parsed);
        setImportNotice(
          `Se cargaron ${parsed.length} invitados desde "${file.name}".`,
        );
      }
    } catch {
      setImportNotice('No se pudo leer el archivo. Asegúrate de guardarlo como CSV desde Excel.');
    } finally {
      e.target.value = '';
    }
  };

  const handleCreateGuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGuestName.trim()) return;
    const created: Guest = {
      id: `guest-manual-${Date.now()}`,
      group: newGuestGroup.trim().toUpperCase() || 'OTROS',
      orderNumber: '',
      name: newGuestName.trim(),
      phone: formatPhoneDisplay(newGuestPhone),
      adults: newGuestAdults,
      boys: newGuestBoys,
      girls: newGuestGirls,
      unspecifiedKids: 0,
      status: 'pending',
    };
    onAddGuest(created);
    setNewGuestName('');
    setNewGuestPhone('');
    setNewGuestAdults(1);
    setNewGuestBoys(0);
    setNewGuestGirls(0);
    setShowAddForm(false);
  };

  return (
    <section id="conteo" className="border-t border-[#E5D9F0] bg-[#FAF7FC] py-12 md:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#7B4F93]">
              Libro de invitados 2026 · Control local
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#2B1B38]">
              Conteo general para la fiesta
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-[#524063]">
              Todos los cambios se guardan automáticamente en este navegador. Descarga tu reporte dividido en PDF o CSV en cualquier momento.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => generatePartyPdfReport(guests)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#D64086] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#BE3173] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Descargar Reporte PDF
            </button>
            <button
              type="button"
              onClick={() => setShowSheetsSync((prev) => !prev)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#A5DFC1] bg-[#EDFBF3] px-3.5 py-2 text-xs font-semibold text-[#145335] hover:bg-[#DDF7E8] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              Google Sheets 2026
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#DFD2EC] bg-white px-3.5 py-2 text-xs font-semibold text-[#4B3261] hover:bg-[#F4ECFC] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Importar CSV
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#DFD2EC] bg-white px-3.5 py-2 text-xs font-semibold text-[#4B3261] hover:bg-[#F4ECFC] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Descargar CSV
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#7B4F93] px-4 py-2 text-xs font-semibold text-white hover:bg-[#663E7C] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Agregar invitado
            </button>
          </div>
        </div>

        {showSheetsSync && (
          <GoogleSheetsSyncCard
            currentGuests={guests}
            onSyncedGuests={(nextGuests, summary) => {
              onImportGuests(nextGuests);
              setImportNotice(summary);
            }}
          />
        )}

        {importNotice && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-[#BCE5D0] bg-[#F2FBF6] px-4 py-2.5 text-sm text-[#145335]">
            <span>{importNotice}</span>
            <button
              type="button"
              onClick={() => setImportNotice('')}
              className="text-xs font-semibold underline cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* 4-column KPI strip for exact party headcount */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E5D9F0] bg-[#FAF7FC] p-5">
            <div className="text-xs font-medium text-[#6B587E]">Total invitados</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold text-[#2B1B38] tabular-nums">
                {totals.confirmedGuests}
              </span>
              <span className="text-xs text-[#6B587E] tabular-nums">
                confirmados / {totals.listedGuests} en lista
              </span>
            </div>
            <div className="mt-2 text-xs text-[#524063] tabular-nums">
              {totals.confirmedFamilies} de {totals.totalFamilies} familias confirmadas
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5D9F0] bg-[#FAF7FC] p-5">
            <div className="text-xs font-medium text-[#6B587E]">Adultos</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold text-[#7B4F93] tabular-nums">
                {totals.confirmedAdults}
              </span>
              <span className="text-xs text-[#6B587E] tabular-nums">
                confirmados / {totals.listedAdults} en lista
              </span>
            </div>
            <div className="mt-2 text-xs text-[#524063]">Conteo para platillos y asientos</div>
          </div>

          <div className="rounded-2xl border border-[#E5D9F0] bg-[#FAF7FC] p-5">
            <div className="text-xs font-medium text-[#6B587E]">Niños (Varones)</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold text-[#2881B3] tabular-nums">
                {totals.confirmedBoys}
              </span>
              <span className="text-xs text-[#6B587E] tabular-nums">
                confirmados / {totals.listedBoys} en lista
              </span>
            </div>
            <div className="mt-2 text-xs text-[#524063]">Para dulceros y sorpresas de niño</div>
          </div>

          <div className="rounded-2xl border border-[#E5D9F0] bg-[#FAF7FC] p-5">
            <div className="text-xs font-medium text-[#6B587E]">Niñas (Hembras)</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold text-[#D64086] tabular-nums">
                {totals.confirmedGirls}
              </span>
              <span className="text-xs text-[#6B587E] tabular-nums">
                confirmados / {totals.listedGirls} en lista
              </span>
            </div>
            <div className="mt-2 text-xs text-[#524063]">
              Para dulceros y sorpresas de niña
              {totals.listedUnspecifiedKids > 0 && (
                <span className="block text-[#8F6500] tabular-nums">
                  (+{totals.listedUnspecifiedKids} niño sin género definido)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Group breakdown strip */}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-[#EFE7F6] bg-[#FAF7FC] px-4 py-3 text-xs text-[#524063]">
          <span className="font-semibold text-[#2B1B38]">Por lista:</span>
          {groupSummary.map(([grp, info]) => (
            <button
              key={grp}
              type="button"
              onClick={() => setGroupFilter(groupFilter === grp ? 'ALL' : grp)}
              className={`tabular-nums transition-colors cursor-pointer ${
                groupFilter === grp
                  ? 'font-semibold text-[#D64086] underline underline-offset-4'
                  : 'hover:text-[#2B1B38]'
              }`}
            >
              {grp}: {info.confirmedPeople}/{info.totalPeople} pers. ({info.confirmedFamilies}/{info.families})
            </button>
          ))}
        </div>

        {/* Add Guest Inline Form */}
        {showAddForm && (
          <form
            onSubmit={handleCreateGuest}
            className="mt-6 rounded-2xl border border-[#DFD2EC] bg-[#FAF7FC] p-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#2B1B38]">
                Agregar nuevo invitado a la lista
              </h3>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="text-xs font-semibold text-[#6B587E] hover:text-[#2B1B38] cursor-pointer"
              >
                Cancelar
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div className="lg:col-span-2">
                <label className="block text-xs font-medium text-[#4B3261]">Nombre</label>
                <input
                  type="text"
                  required
                  value={newGuestName}
                  onChange={(e) => setNewGuestName(e.target.value)}
                  placeholder="Nombre del invitado"
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-[#DFD2EC] bg-white px-3 text-sm text-[#2B1B38]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B3261]">Teléfono</label>
                <input
                  type="tel"
                  value={newGuestPhone}
                  onChange={(e) => setNewGuestPhone(e.target.value)}
                  placeholder="7000-0000"
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-[#DFD2EC] bg-white px-3 font-mono text-sm text-[#2B1B38]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B3261]">Lista / Grupo</label>
                <input
                  type="text"
                  value={newGuestGroup}
                  onChange={(e) => setNewGuestGroup(e.target.value)}
                  placeholder="HECTOR"
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-[#DFD2EC] bg-white px-3 text-sm text-[#2B1B38]"
                />
              </div>
              <div className="grid grid-cols-3 gap-2 lg:col-span-2">
                <div>
                  <label className="block text-xs font-medium text-[#4B3261]">Adultos</label>
                  <input
                    type="number"
                    min={0}
                    value={newGuestAdults}
                    onChange={(e) => setNewGuestAdults(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#DFD2EC] bg-white px-2.5 font-mono text-sm text-[#2B1B38]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B3261]">Niños</label>
                  <input
                    type="number"
                    min={0}
                    value={newGuestBoys}
                    onChange={(e) => setNewGuestBoys(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#DFD2EC] bg-white px-2.5 font-mono text-sm text-[#2B1B38]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B3261]">Niñas</label>
                  <input
                    type="number"
                    min={0}
                    value={newGuestGirls}
                    onChange={(e) => setNewGuestGirls(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#DFD2EC] bg-white px-2.5 font-mono text-sm text-[#2B1B38]"
                  />
                </div>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                className="min-h-[40px] rounded-xl bg-[#D64086] px-5 py-2 text-xs font-semibold text-white hover:bg-[#BE3173] cursor-pointer"
              >
                Guardar en lista
              </button>
            </div>
          </form>
        )}

        {/* Filter & Search Toolbar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex w-full flex-wrap items-center gap-3 lg:w-auto">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#766489]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrar nombre o teléfono..."
                className="min-h-[40px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] py-2 pl-9 pr-3 text-sm text-[#2B1B38] placeholder:text-[#8A789D] focus:border-[#7B4F93] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F2EAF8] p-1">
              {(
                [
                  ['all', `Todos (${guests.length})`],
                  ['confirmed', `Confirmados (${totals.confirmedFamilies})`],
                  ['pending', `Pendientes (${totals.pendingFamilies})`],
                  ['declined', `No asisten (${totals.declinedFamilies})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === key
                      ? 'bg-white text-[#2B1B38] shadow-sm'
                      : 'text-[#524063] hover:text-[#2B1B38]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filtrar por lista de invitado"
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="min-h-[40px] rounded-xl border border-[#DFD2EC] bg-white px-3 text-xs font-semibold text-[#4B3261]"
            >
              <option value="ALL">Todas las listas</option>
              {availableGroups.map((grp) => (
                <option key={grp} value={grp}>
                  Lista: {grp}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-[#6B587E] hover:text-[#2B1B38] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restablecer Excel 2026
              </button>
            ) : (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#9F3A56] font-medium">¿Restablecer lista original?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetGuests();
                    setConfirmReset(false);
                  }}
                  className="font-semibold text-[#9F3A56] underline cursor-pointer"
                >
                  Sí, restablecer
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="font-medium text-[#524063] cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Guest Table */}
        <div className="mt-4 overflow-x-auto rounded-2xl border border-[#E5D9F0]">
          <table className="min-w-full divide-y divide-[#EFE7F6] text-left text-sm">
            <thead className="bg-[#FAF7FC] text-xs font-semibold text-[#524063]">
              <tr>
                <th scope="col" className="px-4 py-3">Lista</th>
                <th scope="col" className="px-4 py-3">Invitado / Familia</th>
                <th scope="col" className="px-4 py-3">Teléfono</th>
                <th scope="col" className="px-3 py-3 text-center">Adultos</th>
                <th scope="col" className="px-3 py-3 text-center">Niños (V)</th>
                <th scope="col" className="px-3 py-3 text-center">Niñas (H)</th>
                <th scope="col" className="px-3 py-3 text-center">Total</th>
                <th scope="col" className="px-4 py-3">Estado</th>
                <th scope="col" className="px-4 py-3 text-right">WhatsApp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3ECF9] bg-white">
              {filteredGuests.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-sm text-[#6B587E]">
                    No hay invitados que coincidan con este filtro.
                  </td>
                </tr>
              ) : (
                filteredGuests.map((guest) => {
                  const total = getGuestTotal(guest);
                  return (
                    <tr key={guest.id} className="hover:bg-[#FCF9FE]">
                      <td className="px-4 py-2.5 text-xs font-medium text-[#6B587E] whitespace-nowrap">
                        {guest.group}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[#2B1B38]">
                        <div>{guest.name}</div>
                        {guest.unspecifiedKids > 0 && (
                          <div className="text-[11px] font-normal text-[#8F6500] tabular-nums">
                            +{guest.unspecifiedKids} niño(a) sin género
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <input
                          type="tel"
                          aria-label={`Teléfono de ${guest.name}`}
                          value={guest.phone}
                          onChange={(e) =>
                            onUpdateGuest({ ...guest, phone: e.target.value })
                          }
                          onBlur={(e) =>
                            onUpdateGuest({
                              ...guest,
                              phone: formatPhoneDisplay(e.target.value),
                            })
                          }
                          placeholder="Agregar tel."
                          className="w-28 rounded-lg border border-transparent bg-[#FAF7FC] px-2.5 py-1 font-mono text-xs text-[#2B1B38] placeholder:text-[#9A89AC] hover:border-[#DFD2EC] focus:border-[#7B4F93] focus:bg-white focus:outline-none tabular-nums"
                        />
                      </td>
                      <td className="px-2 py-2.5 text-center">
                        <input
                          type="number"
                          min={0}
                          aria-label={`Adultos para ${guest.name}`}
                          value={guest.adults}
                          onChange={(e) => handleNumberChange(guest, 'adults', e.target.value)}
                          className="w-14 rounded-lg border border-[#EFE7F6] bg-[#FAF7FC] py-1 text-center font-mono text-xs font-semibold text-[#2B1B38] focus:border-[#7B4F93] focus:bg-white focus:outline-none tabular-nums"
                        />
                      </td>
                      <td className="px-2 py-2.5 text-center">
                        <input
                          type="number"
                          min={0}
                          aria-label={`Niños varones para ${guest.name}`}
                          value={guest.boys}
                          onChange={(e) => handleNumberChange(guest, 'boys', e.target.value)}
                          className="w-14 rounded-lg border border-[#EFE7F6] bg-[#FAF7FC] py-1 text-center font-mono text-xs font-semibold text-[#2881B3] focus:border-[#2881B3] focus:bg-white focus:outline-none tabular-nums"
                        />
                      </td>
                      <td className="px-2 py-2.5 text-center">
                        <input
                          type="number"
                          min={0}
                          aria-label={`Niñas hembras para ${guest.name}`}
                          value={guest.girls}
                          onChange={(e) => handleNumberChange(guest, 'girls', e.target.value)}
                          className="w-14 rounded-lg border border-[#EFE7F6] bg-[#FAF7FC] py-1 text-center font-mono text-xs font-semibold text-[#D64086] focus:border-[#D64086] focus:bg-white focus:outline-none tabular-nums"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-sm font-semibold text-[#2B1B38] tabular-nums">
                        {total}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleStatusCycle(
                                guest,
                                guest.status === 'confirmed' ? 'pending' : 'confirmed',
                              )
                            }
                            className={`inline-flex min-h-[30px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              guest.status === 'confirmed'
                                ? 'bg-[#E6F6EE] text-[#156942]'
                                : guest.status === 'declined'
                                  ? 'bg-[#FCEBF0] text-[#9F3A56]'
                                  : 'bg-[#F3EBF9] text-[#5B3570] hover:bg-[#E7D8F3]'
                            }`}
                          >
                            {guest.status === 'confirmed' && (
                              <Check className="h-3 w-3" aria-hidden="true" />
                            )}
                            {guest.status === 'confirmed'
                              ? 'Confirmado'
                              : guest.status === 'declined'
                                ? 'No asiste'
                                : 'Pendiente'}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <a
                          href={buildWhatsAppUrl(guest)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-[#1E8E5A] hover:underline whitespace-nowrap"
                        >
                          Enviar WA
                        </a>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
