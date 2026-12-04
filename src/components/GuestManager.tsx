import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  FileSpreadsheet,
  FileText,
  MessageCircle,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  EVENT_INFO,
  buildGuestInviteWhatsAppUrl,
  calculateTotals,
  exportGuestsToCsv,
  extractPhoneTargets,
  formatPhoneDisplay,
  getGuestTotal,
  getPublicInviteUrl,
  normalizePhone,
  normalizeText,
  parseGuestsFromCsv,
  phoneMatchesQuery,
  shareGuestInviteWithPoster,
} from '../data/initialGuests';
import { ConfirmationStatus, Guest } from '../types/guest';
import { generateConfirmedPlateReport, generatePartyPdfReport } from '../utils/pdfReport';
import { GoogleSheetsSyncCard } from './GoogleSheetsSyncCard';

interface GuestManagerProps {
  guests: Guest[];
  onUpdateGuest: (guest: Guest) => void;
  onAddGuest: (guest: Guest) => void;
  onDeleteGuest: (guestId: string) => void;
  onImportGuests: (imported: Guest[]) => void;
  onResetGuests: () => void;
}

type StatusFilter = 'all' | 'confirmed' | 'pending' | 'declined';

export function GuestManager({
  guests,
  onUpdateGuest,
  onAddGuest,
  onDeleteGuest,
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
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const [deletingGuest, setDeletingGuest] = useState<Guest | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const inviteUrl = useMemo(() => getPublicInviteUrl(), []);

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

  const handleSendInviteWithPhoto = async (guestToInvite: Guest, targetE164: string) => {
    const shared = await shareGuestInviteWithPoster(guestToInvite, inviteUrl);
    if (shared === 'fallback') {
      window.open(buildGuestInviteWhatsAppUrl(guestToInvite, targetE164, inviteUrl), '_blank');
    }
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

  const handleSaveEditedGuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGuest || !editingGuest.name.trim()) return;
    const cleaned: Guest = {
      ...editingGuest,
      name: editingGuest.name.trim(),
      group: editingGuest.group.trim().toUpperCase() || 'OTROS',
      phone: formatPhoneDisplay(editingGuest.phone),
      adults: Math.max(0, editingGuest.adults),
      boys: Math.max(0, editingGuest.boys),
      girls: Math.max(0, editingGuest.girls),
      unspecifiedKids: Math.max(0, editingGuest.unspecifiedKids),
      notes: editingGuest.notes?.trim() || '',
      confirmedAt:
        editingGuest.status === 'confirmed'
          ? editingGuest.confirmedAt || new Date().toISOString()
          : editingGuest.confirmedAt,
    };
    onUpdateGuest(cleaned);
    setEditingGuest(null);
    setImportNotice(`Invitado "${cleaned.name}" actualizado correctamente.`);
  };

  const handleConfirmDeleteGuest = () => {
    if (!deletingGuest) return;
    const deletedName = deletingGuest.name;
    onDeleteGuest(deletingGuest.id);
    setDeletingGuest(null);
    if (editingGuest?.id === deletingGuest.id) {
      setEditingGuest(null);
    }
    setImportNotice(`Se eliminó a "${deletedName}" de la lista.`);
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
              onClick={() => generateConfirmedPlateReport(guests)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#1E8E5A] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#177348] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Platos y Regalos (Confirmados)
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
            <div className="text-xs font-medium text-[#6B587E]">Niños</div>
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
            <div className="text-xs font-medium text-[#6B587E]">Niñas</div>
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
                <th scope="col" className="px-3 py-3 text-center">Niños</th>
                <th scope="col" className="px-3 py-3 text-center">Niñas</th>
                <th scope="col" className="px-3 py-3 text-center">Total</th>
                <th scope="col" className="px-4 py-3">Estado</th>
                <th scope="col" className="px-4 py-3">Invitación WA</th>
                <th scope="col" className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3ECF9] bg-white">
              {filteredGuests.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-sm text-[#6B587E]">
                    No hay invitados que coincidan con este filtro.
                  </td>
                </tr>
              ) : (
                filteredGuests.map((guest) => {
                  const total = getGuestTotal(guest);
                  const phoneTargets = extractPhoneTargets(guest.phone);
                  return (
                    <tr key={guest.id} className="hover:bg-[#FCF9FE]">
                      <td className="px-4 py-2.5 text-xs font-medium text-[#6B587E] whitespace-nowrap">
                        {guest.group}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[#2B1B38]">
                        <button
                          type="button"
                          onClick={() => setEditingGuest({ ...guest })}
                          className="text-left hover:text-[#7B4F93] hover:underline underline-offset-2 cursor-pointer"
                        >
                          {guest.name}
                        </button>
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
                          className="w-36 sm:w-44 rounded-lg border border-transparent bg-[#FAF7FC] px-2.5 py-1 font-mono text-xs text-[#2B1B38] placeholder:text-[#9A89AC] hover:border-[#DFD2EC] focus:border-[#7B4F93] focus:bg-white focus:outline-none tabular-nums"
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
                          aria-label={`Niños para ${guest.name}`}
                          value={guest.boys}
                          onChange={(e) => handleNumberChange(guest, 'boys', e.target.value)}
                          className="w-14 rounded-lg border border-[#EFE7F6] bg-[#FAF7FC] py-1 text-center font-mono text-xs font-semibold text-[#2881B3] focus:border-[#2881B3] focus:bg-white focus:outline-none tabular-nums"
                        />
                      </td>
                      <td className="px-2 py-2.5 text-center">
                        <input
                          type="number"
                          min={0}
                          aria-label={`Niñas para ${guest.name}`}
                          value={guest.girls}
                          onChange={(e) => handleNumberChange(guest, 'girls', e.target.value)}
                          className="w-14 rounded-lg border border-[#EFE7F6] bg-[#FAF7FC] py-1 text-center font-mono text-xs font-semibold text-[#D64086] focus:border-[#D64086] focus:bg-white focus:outline-none tabular-nums"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-sm font-semibold text-[#2B1B38] tabular-nums">
                        {total}
                      </td>
                      <td className="px-4 py-2.5">
                        <select
                          aria-label={`Estado de ${guest.name}`}
                          value={guest.status}
                          onChange={(e) =>
                            handleStatusCycle(guest, e.target.value as ConfirmationStatus)
                          }
                          className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer focus:outline-none ${
                            guest.status === 'confirmed'
                              ? 'bg-[#E6F6EE] text-[#156942]'
                              : guest.status === 'declined'
                                ? 'bg-[#FCEBF0] text-[#9F3A56]'
                                : 'bg-[#F3EBF9] text-[#5B3570]'
                          }`}
                        >
                          <option value="pending">Pendiente</option>
                          <option value="confirmed">Confirmado</option>
                          <option value="declined">No asiste</option>
                        </select>
                      </td>
                      <td className="px-4 py-2.5">
                        {phoneTargets.length > 0 ? (
                          <div className="flex flex-col items-start gap-1.5">
                            {phoneTargets.map((target) => (
                              <button
                                key={target.e164}
                                type="button"
                                onClick={() => handleSendInviteWithPhoto(guest, target.e164)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#EDFBF3] px-2.5 py-1 text-xs font-semibold text-[#156942] hover:bg-[#DDF7E8] whitespace-nowrap cursor-pointer shadow-2xs"
                                title={`Enviar invitación con imagen y mensaje a ${target.display}`}
                              >
                                <img
                                  src={EVENT_INFO.posterUrl}
                                  alt=""
                                  className="h-5 w-4 rounded-xs object-cover bg-white shrink-0 border border-[#A5DFC1]"
                                />
                                <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>
                                  {phoneTargets.length === 1
                                    ? 'Enviar con foto'
                                    : `Enviar con foto · ${target.display}`}
                                </span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setEditingGuest({ ...guest })}
                            className="text-xs font-medium text-[#8A789D] hover:text-[#7B4F93] hover:underline whitespace-nowrap cursor-pointer"
                          >
                            + Agregar tel.
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingGuest({ ...guest })}
                            aria-label={`Editar a ${guest.name}`}
                            title="Modificar / editar"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5D9F0] bg-[#FAF7FC] text-[#5B3570] transition-colors hover:bg-[#EFE2F8] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingGuest(guest)}
                            aria-label={`Eliminar a ${guest.name}`}
                            title="Eliminar invitado"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#F5D0DA] bg-[#FFF5F7] text-[#B42348] transition-colors hover:bg-[#FCE6EC] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Guest Modal */}
      {editingGuest && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Editar invitado"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1027]/75 p-4 backdrop-blur-xs"
          onClick={() => setEditingGuest(null)}
        >
          <div
            className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E5D9F0] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#7B4F93]">Modificar invitado</p>
                <h3 className="font-display text-xl font-bold text-[#2B1B38]">
                  {editingGuest.name || 'Editar registro'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingGuest(null)}
                aria-label="Cerrar edición"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B587E] hover:bg-[#F3EBF9] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedGuest} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="edit-guest-name" className="block text-xs font-semibold text-[#4B3261]">
                    Nombre completo / Familia
                  </label>
                  <input
                    id="edit-guest-name"
                    type="text"
                    required
                    value={editingGuest.name}
                    onChange={(e) =>
                      setEditingGuest({ ...editingGuest, name: e.target.value })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3 py-2 text-sm text-[#2B1B38] focus:border-[#7B4F93] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="edit-guest-group" className="block text-xs font-semibold text-[#4B3261]">
                    Lista / Grupo
                  </label>
                  <input
                    id="edit-guest-group"
                    type="text"
                    value={editingGuest.group}
                    onChange={(e) =>
                      setEditingGuest({ ...editingGuest, group: e.target.value })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3 py-2 text-sm text-[#2B1B38] focus:border-[#7B4F93] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="edit-guest-status" className="block text-xs font-semibold text-[#4B3261]">
                    Estado
                  </label>
                  <select
                    id="edit-guest-status"
                    value={editingGuest.status}
                    onChange={(e) =>
                      setEditingGuest({
                        ...editingGuest,
                        status: e.target.value as ConfirmationStatus,
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3 py-2 text-sm font-medium text-[#2B1B38] focus:border-[#7B4F93] focus:bg-white focus:outline-none"
                  >
                    <option value="pending">Pendiente</option>
                    <option value="confirmed">Confirmado</option>
                    <option value="declined">No asiste</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="edit-guest-phone" className="block text-xs font-semibold text-[#4B3261]">
                    Teléfono(s) de WhatsApp (separa varios con /)
                  </label>
                  <input
                    id="edit-guest-phone"
                    type="tel"
                    value={editingGuest.phone}
                    onChange={(e) =>
                      setEditingGuest({ ...editingGuest, phone: e.target.value })
                    }
                    placeholder="Ej: 7687-4760 o 7886-3942 / 7886-1113"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3 py-2 font-mono text-sm text-[#2B1B38] focus:border-[#7B4F93] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label htmlFor="edit-guest-adults" className="block text-xs font-semibold text-[#4B3261]">
                    Adultos
                  </label>
                  <input
                    id="edit-guest-adults"
                    type="number"
                    min={0}
                    value={editingGuest.adults}
                    onChange={(e) =>
                      setEditingGuest({
                        ...editingGuest,
                        adults: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-2.5 text-center font-mono text-sm font-semibold text-[#2B1B38]"
                  />
                </div>
                <div>
                  <label htmlFor="edit-guest-boys" className="block text-xs font-semibold text-[#2881B3]">
                    Niños
                  </label>
                  <input
                    id="edit-guest-boys"
                    type="number"
                    min={0}
                    value={editingGuest.boys}
                    onChange={(e) =>
                      setEditingGuest({
                        ...editingGuest,
                        boys: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-2.5 text-center font-mono text-sm font-semibold text-[#2881B3]"
                  />
                </div>
                <div>
                  <label htmlFor="edit-guest-girls" className="block text-xs font-semibold text-[#D64086]">
                    Niñas
                  </label>
                  <input
                    id="edit-guest-girls"
                    type="number"
                    min={0}
                    value={editingGuest.girls}
                    onChange={(e) =>
                      setEditingGuest({
                        ...editingGuest,
                        girls: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-2.5 text-center font-mono text-sm font-semibold text-[#D64086]"
                  />
                </div>
                <div>
                  <label htmlFor="edit-guest-unspec" className="block text-xs font-semibold text-[#8F6500]">
                    Sin género
                  </label>
                  <input
                    id="edit-guest-unspec"
                    type="number"
                    min={0}
                    value={editingGuest.unspecifiedKids}
                    onChange={(e) =>
                      setEditingGuest({
                        ...editingGuest,
                        unspecifiedKids: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-2.5 text-center font-mono text-sm font-semibold text-[#8F6500]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="edit-guest-notes" className="block text-xs font-semibold text-[#4B3261]">
                  Notas / Mensaje
                </label>
                <input
                  id="edit-guest-notes"
                  type="text"
                  value={editingGuest.notes || ''}
                  onChange={(e) =>
                    setEditingGuest({ ...editingGuest, notes: e.target.value })
                  }
                  placeholder="Opcional"
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3 py-2 text-sm text-[#2B1B38] focus:border-[#7B4F93] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Direct WhatsApp send section inside modal */}
              <div className="rounded-2xl border border-[#BCE5D0] bg-[#F2FBF6] p-3.5">
                <div className="flex items-center gap-2">
                  <img
                    src={EVENT_INFO.posterUrl}
                    alt="Miniatura tarjeta"
                    className="h-10 w-8 rounded-md object-cover bg-white border border-[#A5DFC1] shadow-xs"
                  />
                  <div>
                    <div className="text-xs font-semibold text-[#145335]">
                      Enviar invitación con miniatura y mensaje
                    </div>
                    <div className="text-[11px] text-[#285E43]">
                      Comparte la tarjeta de Fátima Belén directamente por WhatsApp.
                    </div>
                  </div>
                </div>
                {extractPhoneTargets(editingGuest.phone).length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {extractPhoneTargets(editingGuest.phone).map((target) => (
                      <button
                        key={target.e164}
                        type="button"
                        onClick={() => handleSendInviteWithPhoto(editingGuest, target.e164)}
                        className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-[#1E8E5A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#177348] cursor-pointer shadow-2xs"
                      >
                        <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Enviar con foto al {target.display}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-[#524063]">
                    Escribe arriba un número válido (ej. 7687-4760) para habilitar el envío directo con foto.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE7F6] pt-4">
                <button
                  type="button"
                  onClick={() => setDeletingGuest(editingGuest)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#F5D0DA] bg-[#FFF5F7] px-3.5 py-2 text-xs font-semibold text-[#B42348] hover:bg-[#FCE6EC] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Eliminar
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingGuest(null)}
                    className="min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold text-[#524063] hover:bg-[#F3EBF9] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="min-h-[40px] rounded-xl bg-[#7B4F93] px-5 py-2 text-xs font-semibold text-white hover:bg-[#663E7C] cursor-pointer"
                  >
                    Guardar cambios
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingGuest && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar eliminación de invitado"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1027]/75 p-4 backdrop-blur-xs"
          onClick={() => setDeletingGuest(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-[#F5D0DA] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold text-[#2B1B38]">
              ¿Eliminar invitado?
            </h3>
            <p className="mt-2 text-sm text-[#524063]">
              Se eliminará a <strong className="text-[#2B1B38]">{deletingGuest.name}</strong> ({deletingGuest.group}) de tu lista actual.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingGuest(null)}
                className="min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold text-[#524063] hover:bg-[#F3EBF9] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteGuest}
                className="min-h-[40px] rounded-xl bg-[#B42348] px-4 py-2 text-xs font-semibold text-white hover:bg-[#931B39] cursor-pointer"
              >
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
