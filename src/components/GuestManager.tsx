import {
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  MessageCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  Utensils,
  X,
} from 'lucide-react';
import React, { useMemo, useRef, useState } from 'react';
import {
  buildGuestDirectInviteUrl,
  calculatePartyTotals,
  EVENT_INFO,
  extractGuestPhoneTargets,
  formatPhoneDisplay,
  getGuestKidsTotal,
  getGuestTotal,
  getPublicInviteUrl,
  mergeGuestsWithImported,
  normalizePhone,
  normalizeSearchText,
  parseCsvToGuests,
  phoneMatchesQuery,
  shareGuestInviteWithPoster,
} from '../data/initialGuests';
import { ConfirmationStatus, Guest } from '../types/guest';
import {
  generateConfirmedPlateReport,
  generatePartyPdfReport,
} from '../utils/pdfReport';
import { GoogleSheetsSyncCard } from './GoogleSheetsSyncCard';

interface GuestManagerProps {
  guests: Guest[];
  onUpdateGuest: (guest: Guest) => void;
  onAddGuest: (guest: Guest) => void;
  onDeleteGuest: (id: string) => void;
  onImportGuests: (guests: Guest[]) => void;
  onResetGuests: () => void;
  onRefreshCloud?: () => Promise<{ changed: boolean }>;
}

export function GuestManager({
  guests,
  onUpdateGuest,
  onAddGuest,
  onDeleteGuest,
  onImportGuests,
  onResetGuests,
  onRefreshCloud,
}: GuestManagerProps) {
  const [isRefreshingCloud, setIsRefreshingCloud] = useState(false);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ConfirmationStatus>(
    'ALL'
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [importBanner, setImportBanner] = useState<string | null>(null);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const [deletingGuest, setDeletingGuest] = useState<Guest | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState('HECTOR');
  const [newPhone, setNewPhone] = useState('');
  const [newAdults, setNewAdults] = useState(2);
  const [newBoys, setNewBoys] = useState(0);
  const [newGirls, setNewGirls] = useState(0);

  const totals = useMemo(() => calculatePartyTotals(guests), [guests]);
  const groups = useMemo(
    () => Array.from(new Set(guests.map((g) => g.group))),
    [guests]
  );

  const filteredGuests = useMemo(() => {
    const q = normalizeSearchText(search);
    const qDigits = normalizePhone(search);

    return guests.filter((g) => {
      if (groupFilter !== 'ALL' && g.group !== groupFilter) return false;
      if (statusFilter !== 'ALL' && g.status !== statusFilter) return false;
      if (!q && !qDigits) return true;

      const matchName = q.length > 0 && normalizeSearchText(g.name).includes(q);
      const matchGroup =
        q.length > 0 && normalizeSearchText(g.group).includes(q);
      const matchPhone =
        qDigits.length >= 2 && phoneMatchesQuery(g.phone, qDigits);
      return matchName || matchGroup || matchPhone;
    });
  }, [guests, search, groupFilter, statusFilter]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const created: Guest = {
      id: `admin-${Date.now()}`,
      group: newGroup.trim().toUpperCase() || 'OTROS',
      orderNumber: `${guests.filter((g) => g.group === newGroup).length + 1}`,
      name: newName.trim(),
      phone: formatPhoneDisplay(newPhone),
      adults: Math.max(0, newAdults),
      boys: Math.max(0, newBoys),
      girls: Math.max(0, newGirls),
      unspecifiedKids: 0,
      status: 'pending',
    };

    onAddGuest(created);
    setNewName('');
    setNewPhone('');
    setNewAdults(2);
    setNewBoys(0);
    setNewGirls(0);
    setShowAddForm(false);
    setImportBanner(`Invitado "${created.name}" agregado a la lista.`);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseCsvToGuests(text);
      if (parsed.length > 0) {
        const merged = mergeGuestsWithImported(guests, parsed);
        onImportGuests(merged.guests);
        setImportBanner(
          `Archivo importado: ${merged.matchedPhones} teléfonos actualizados y ${merged.addedGuests} invitados nuevos.`
        );
      }
    } catch {
      setImportBanner('No se pudo leer el archivo CSV.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleNumericEdit = (
    guest: Guest,
    field: 'adults' | 'boys' | 'girls',
    rawValue: string
  ) => {
    const value = Math.max(0, Number.parseInt(rawValue || '0', 10) || 0);
    onUpdateGuest({
      ...guest,
      [field]: value,
    });
  };

  const handleStatusChange = (guest: Guest, nextStatus: ConfirmationStatus) => {
    onUpdateGuest({
      ...guest,
      status: nextStatus,
      confirmedAt:
        nextStatus === 'confirmed'
          ? guest.confirmedAt || new Date().toISOString()
          : guest.confirmedAt,
    });
  };

  const handleSendInviteToGuest = async (guest: Guest, e164Phone: string) => {
    const inviteUrl = getPublicInviteUrl();
    const directWhatsAppUrl = buildGuestDirectInviteUrl(
      guest,
      e164Phone,
      inviteUrl
    );
    const result = await shareGuestInviteWithPoster(guest, inviteUrl);
    if (result === 'fallback') {
      const link = document.createElement('a');
      link.href = directWhatsAppUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const confirmedKidsTotal =
    totals.confirmedBoys +
    totals.confirmedGirls +
    totals.confirmedUnspecifiedKids;
  const listedKidsTotal =
    totals.listedBoys + totals.listedGirls + totals.listedUnspecifiedKids;

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE2F8] px-3 py-1 text-xs font-bold text-[#6B3E8C]">
            Panel de Organización · Cumpleaños #3
          </span>
          <h1 className="font-display mt-2 text-2xl font-extrabold text-[#2B1B38] sm:text-3xl">
            Control de Invitados, Platos y Bolsas de Regalo
          </h1>
          <p className="mt-1 text-sm text-[#524063]">
            Disposición por colores: <strong className="text-[#6B3E8C]">Adultos (Morado)</strong> ·{' '}
            <strong className="text-[#1E6E9E]">Niños (Azul)</strong> ·{' '}
            <strong className="text-[#C22D74]">Niñas (Rosa)</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onRefreshCloud && (
            <button
              type="button"
              disabled={isRefreshingCloud}
              onClick={async () => {
                setIsRefreshingCloud(true);
                try {
                  const res = await onRefreshCloud();
                  setImportBanner(
                    res.changed
                      ? 'Se encontraron cambios en la base de datos y la lista fue actualizada.'
                      : 'Sin cambios nuevos en la base de datos (datos al día).'
                  );
                } finally {
                  setIsRefreshingCloud(false);
                }
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#DFD2EC] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#5B3570] shadow-2xs transition-colors hover:bg-[#F3EBF9] disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`h-4 w-4 ${isRefreshingCloud ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Actualizar confirmaciones
            </button>
          )}

          <button
            type="button"
            onClick={() => generateConfirmedPlateReport(guests)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#156942] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#105233] cursor-pointer"
          >
            <Utensils className="h-4 w-4" aria-hidden="true" />
            Reporte Platos y Bolsas (Solo Confirmados)
          </button>

          <button
            type="button"
            onClick={() => generatePartyPdfReport(guests)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#7B4F93] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#663E7C] cursor-pointer"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            Reporte PDF General
          </button>
        </div>
      </div>

      {/* Color-Coded Summary Cards */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#BCE5D0] bg-[#EDFBF3] p-4">
          <div className="text-xs font-semibold text-[#156942]">
            Total Confirmados (Platos)
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#145335] tabular-nums">
            {totals.confirmedGuests}{' '}
            <span className="text-xs font-normal text-[#285E43]">
              / {totals.listedGuests}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-[#285E43]">
            {totals.confirmedFamilies} de {totals.totalFamilies} familias
          </div>
        </div>

        <div className="rounded-2xl border-2 border-[#C8A8E4] bg-[#F4EBFB] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#6B3E8C]">
              Adultos (Morado)
            </span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#6B3E8C]" />
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#6B3E8C] tabular-nums">
            {totals.confirmedAdults}{' '}
            <span className="text-xs font-normal text-[#5E3A7A]">
              / {totals.listedAdults}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-[#5E3A7A]">
            Platos de adultos confirmados
          </div>
        </div>

        <div className="rounded-2xl border-2 border-[#8CD3F5] bg-[#E8F6FE] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#1E6E9E]">
              Niños (Azul)
            </span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#2881B3]" />
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#1E6E9E] tabular-nums">
            {totals.confirmedBoys}{' '}
            <span className="text-xs font-normal text-[#2A5E7E]">
              / {totals.listedBoys}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-[#2A5E7E]">
            Bolsas de regalo de niño
          </div>
        </div>

        <div className="rounded-2xl border-2 border-[#F49AC1] bg-[#FFF0F6] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#C22D74]">
              Niñas (Rosa)
            </span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#D64086]" />
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#C22D74] tabular-nums">
            {totals.confirmedGirls}{' '}
            <span className="text-xs font-normal text-[#7E3459]">
              / {totals.listedGirls}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-[#7E3459]">
            Bolsas de regalo de niña
          </div>
        </div>

        <div className="col-span-2 rounded-2xl border border-[#FCE878] bg-[#FFF8DC] p-4 sm:col-span-1">
          <div className="text-xs font-bold text-[#7A590C]">
            Total Niños + Niñas
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#946800] tabular-nums">
            {confirmedKidsTotal}{' '}
            <span className="text-xs font-normal text-[#7A590C]">
              / {listedKidsTotal}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-[#7A590C]">
            Total bolsas infantiles confirmadas
          </div>
        </div>
      </div>

      <GoogleSheetsSyncCard
        guests={guests}
        onApplyGuests={(nextGuests, summary) => {
          onImportGuests(nextGuests);
          setImportBanner(summary);
        }}
      />

      {importBanner && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-[#A5DFC1] bg-[#EDFBF3] px-4 py-3 text-xs font-semibold text-[#145335]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{importBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setImportBanner(null)}
            className="text-[#145335] hover:underline cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Controls Bar */}
      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-[#DFD2EC] bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B4F93]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, teléfono o grupo..."
              className="min-h-[38px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] py-1.5 pr-3 pl-9 text-xs text-[#2B1B38] focus:border-[#7B4F93] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Filtrar por lista"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="min-h-[38px] rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3 py-1.5 text-xs font-semibold text-[#4B3261] focus:border-[#7B4F93] focus:outline-none"
          >
            <option value="ALL">Todas las listas ({guests.length})</option>
            {groups.map((grp) => (
              <option key={grp} value={grp}>
                Lista: {grp}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por estado"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ALL' | ConfirmationStatus)
            }
            className="min-h-[38px] rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3 py-1.5 text-xs font-semibold text-[#4B3261] focus:border-[#7B4F93] focus:outline-none"
          >
            <option value="ALL">Todos los estados</option>
            <option value="confirmed">
              Confirmados ({totals.confirmedFamilies})
            </option>
            <option value="pending">
              Pendientes ({totals.pendingFamilies})
            </option>
            <option value="declined">
              No asisten ({totals.declinedFamilies})
            </option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#D64086] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#BE3173] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Agregar invitado
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DFD2EC] bg-white px-3 py-1.5 text-xs font-semibold text-[#524063] hover:bg-[#F3EBF9] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Importar CSV
          </button>

          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DFD2EC] bg-white px-3 py-1.5 text-xs font-semibold text-[#6B587E] hover:bg-[#F3EBF9] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Restaurar original
          </button>
        </div>
      </div>

      {showResetConfirm && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F5D0DA] bg-[#FFF5F7] p-4 text-xs text-[#7D2239]">
          <span>
            ¿Restaurar la lista original de Google Sheets 2026? Se reiniciarán
            los cambios manuales.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowResetConfirm(false)}
              className="rounded-lg px-3 py-1.5 font-semibold text-[#524063] hover:bg-white cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                onResetGuests();
                setShowResetConfirm(false);
                setImportBanner('Lista restaurada a los datos originales 2026.');
              }}
              className="rounded-lg bg-[#B42348] px-3 py-1.5 font-semibold text-white hover:bg-[#931B39] cursor-pointer"
            >
              Sí, restaurar
            </button>
          </div>
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="mb-5 rounded-2xl border border-[#DFD2EC] bg-white p-5 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#2B1B38]">
              Nuevo invitado / familia
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs font-semibold text-[#6B587E] hover:text-[#2B1B38] cursor-pointer"
            >
              Cerrar
            </button>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-6">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#4B3261]">
                Nombre / Familia
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ej: Familia Centeno"
                className="mt-1 min-h-[38px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3 py-1.5 text-xs text-[#2B1B38]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4B3261]">
                Lista / Grupo
              </label>
              <input
                type="text"
                value={newGroup}
                onChange={(e) => setNewGroup(e.target.value)}
                className="mt-1 min-h-[38px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3 py-1.5 text-xs text-[#2B1B38]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4B3261]">
                Teléfono WhatsApp
              </label>
              <input
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="Ej: 7687-4760"
                className="mt-1 min-h-[38px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3 py-1.5 font-mono text-xs text-[#2B1B38]"
              />
            </div>
            <div className="grid grid-cols-3 gap-2 sm:col-span-2">
              <div>
                <label className="block text-xs font-bold text-[#6B3E8C]">
                  Adultos
                </label>
                <input
                  type="number"
                  min={0}
                  value={newAdults}
                  onChange={(e) => setNewAdults(Number(e.target.value) || 0)}
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-[#C8A8E4] bg-[#F4EBFB] px-2 text-center font-mono text-xs font-bold text-[#6B3E8C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1E6E9E]">
                  Niños
                </label>
                <input
                  type="number"
                  min={0}
                  value={newBoys}
                  onChange={(e) => setNewBoys(Number(e.target.value) || 0)}
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-[#8CD3F5] bg-[#E8F6FE] px-2 text-center font-mono text-xs font-bold text-[#1E6E9E]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#C22D74]">
                  Niñas
                </label>
                <input
                  type="number"
                  min={0}
                  value={newGirls}
                  onChange={(e) => setNewGirls(Number(e.target.value) || 0)}
                  className="mt-1 min-h-[38px] w-full rounded-xl border border-[#F49AC1] bg-[#FFF0F6] px-2 text-center font-mono text-xs font-bold text-[#C22D74]"
                />
              </div>
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#7B4F93] px-4 py-2 text-xs font-semibold text-white hover:bg-[#663E7C] cursor-pointer"
            >
              Guardar en lista
            </button>
          </div>
        </form>
      )}

      {/* Guests Table */}
      <div className="overflow-hidden rounded-2xl border border-[#DFD2EC] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5D9F0] bg-[#F7F2FB] text-[11px] font-bold uppercase tracking-wider text-[#524063]">
                <th className="px-3 py-3">Lista</th>
                <th className="px-4 py-3">Invitado / Familia</th>
                <th className="px-3 py-3">Teléfono</th>
                <th className="bg-[#F4EBFB] px-2 py-3 text-center text-[#6B3E8C]">
                  Adultos
                </th>
                <th className="bg-[#E8F6FE] px-2 py-3 text-center text-[#1E6E9E]">
                  Niños
                </th>
                <th className="bg-[#FFF0F6] px-2 py-3 text-center text-[#C22D74]">
                  Niñas
                </th>
                <th className="px-3 py-3 text-center">Total</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Enviar Invitación</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE7F6]">
              {filteredGuests.map((g) => {
                const total = getGuestTotal(g);
                const phoneTargets = extractGuestPhoneTargets(g.phone);

                return (
                  <tr
                    key={g.id}
                    className="transition-colors hover:bg-[#FAF7FC]"
                  >
                    <td className="px-3 py-2.5 font-semibold text-[#6B587E]">
                      {g.group}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-[#2B1B38]">
                        {g.name}
                      </div>
                      {g.notes && g.notes.trim().length > 0 && (
                        <div className="mt-0.5 max-w-[200px] truncate text-[11px] text-[#5E4973]">
                          {g.notes}
                        </div>
                      )}
                      {g.unspecifiedKids > 0 && (
                        <span className="mt-0.5 inline-block rounded-md bg-[#FFF8DC] px-1.5 py-0.5 text-[10px] font-semibold text-[#8F6500]">
                          +{g.unspecifiedKids} niño/a por definir
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="tel"
                        aria-label={`Teléfono de ${g.name}`}
                        value={g.phone}
                        placeholder="Sin teléfono"
                        onChange={(e) =>
                          onUpdateGuest({ ...g, phone: e.target.value })
                        }
                        onBlur={(e) =>
                          onUpdateGuest({
                            ...g,
                            phone: formatPhoneDisplay(e.target.value),
                          })
                        }
                        className="w-44 rounded-lg border border-transparent bg-[#FAF7FC] px-2.5 py-1 font-mono text-xs text-[#2B1B38] placeholder:text-[#9A89AC] hover:border-[#DFD2EC] focus:border-[#7B4F93] focus:bg-white focus:outline-none tabular-nums"
                      />
                    </td>
                    <td className="bg-[#F4EBFB]/45 px-2 py-2.5 text-center">
                      <input
                        type="number"
                        min={0}
                        aria-label={`Adultos para ${g.name}`}
                        value={g.adults}
                        onChange={(e) =>
                          handleNumericEdit(g, 'adults', e.target.value)
                        }
                        className="w-14 rounded-lg border border-[#D4BBE8] bg-white py-1 text-center font-mono text-xs font-bold text-[#6B3E8C] focus:border-[#7B4F93] focus:outline-none tabular-nums"
                      />
                    </td>
                    <td className="bg-[#E8F6FE]/50 px-2 py-2.5 text-center">
                      <input
                        type="number"
                        min={0}
                        aria-label={`Niños para ${g.name}`}
                        value={g.boys}
                        onChange={(e) =>
                          handleNumericEdit(g, 'boys', e.target.value)
                        }
                        className="w-14 rounded-lg border border-[#BCE3FA] bg-white py-1 text-center font-mono text-xs font-bold text-[#1E6E9E] focus:border-[#2881B3] focus:outline-none tabular-nums"
                      />
                    </td>
                    <td className="bg-[#FFF0F6]/55 px-2 py-2.5 text-center">
                      <input
                        type="number"
                        min={0}
                        aria-label={`Niñas para ${g.name}`}
                        value={g.girls}
                        onChange={(e) =>
                          handleNumericEdit(g, 'girls', e.target.value)
                        }
                        className="w-14 rounded-lg border border-[#F7C3DA] bg-white py-1 text-center font-mono text-xs font-bold text-[#C22D74] focus:border-[#D64086] focus:outline-none tabular-nums"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono text-sm font-semibold text-[#2B1B38] tabular-nums">
                      {total}
                    </td>
                    <td className="px-4 py-2.5">
                      <select
                        aria-label={`Estado de ${g.name}`}
                        value={g.status}
                        onChange={(e) =>
                          handleStatusChange(
                            g,
                            e.target.value as ConfirmationStatus
                          )
                        }
                        className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer focus:outline-none ${
                          g.status === 'confirmed'
                            ? 'bg-[#E6F6EE] text-[#156942]'
                            : g.status === 'declined'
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
                              onClick={() =>
                                handleSendInviteToGuest(g, target.e164)
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#EDFBF3] px-2.5 py-1 text-xs font-semibold text-[#156942] hover:bg-[#DDF7E8] whitespace-nowrap cursor-pointer shadow-2xs"
                              title={`Enviar invitación con imagen y mensaje a ${target.display}`}
                            >
                              <img
                                src={EVENT_INFO.posterUrl}
                                alt=""
                                className="h-5 w-4 rounded-xs object-cover bg-white shrink-0 border border-[#A5DFC1]"
                              />
                              <MessageCircle
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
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
                          onClick={() => setEditingGuest({ ...g })}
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
                          onClick={() => setEditingGuest({ ...g })}
                          aria-label={`Editar a ${g.name}`}
                          title="Modificar / editar"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5D9F0] bg-[#FAF7FC] text-[#5B3570] transition-colors hover:bg-[#EFE2F8] cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingGuest(g)}
                          aria-label={`Eliminar a ${g.name}`}
                          title="Eliminar invitado"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#F5D0DA] bg-[#FFF5F7] text-[#B42348] transition-colors hover:bg-[#FCE6EC] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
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
                <p className="text-xs font-semibold text-[#7B4F93]">
                  Modificar invitado
                </p>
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

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!editingGuest || !editingGuest.name.trim()) return;
                const saved: Guest = {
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
                onUpdateGuest(saved);
                setEditingGuest(null);
                setImportBanner(
                  `Invitado "${saved.name}" actualizado correctamente.`
                );
              }}
              className="mt-5 space-y-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="edit-guest-name"
                    className="block text-xs font-semibold text-[#4B3261]"
                  >
                    Nombre completo / Familia
                  </label>
                  <input
                    id="edit-guest-name"
                    type="text"
                    required
                    value={editingGuest.name}
                    onChange={(e) =>
                      setEditingGuest({
                        ...editingGuest,
                        name: e.target.value,
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3 py-2 text-sm text-[#2B1B38] focus:border-[#7B4F93] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-guest-group"
                    className="block text-xs font-semibold text-[#4B3261]"
                  >
                    Lista / Grupo
                  </label>
                  <input
                    id="edit-guest-group"
                    type="text"
                    value={editingGuest.group}
                    onChange={(e) =>
                      setEditingGuest({
                        ...editingGuest,
                        group: e.target.value,
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3 py-2 text-sm text-[#2B1B38] focus:border-[#7B4F93] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-guest-status"
                    className="block text-xs font-semibold text-[#4B3261]"
                  >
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
                  <label
                    htmlFor="edit-guest-phone"
                    className="block text-xs font-semibold text-[#4B3261]"
                  >
                    Teléfono(s) de WhatsApp (separa varios con /)
                  </label>
                  <input
                    id="edit-guest-phone"
                    type="tel"
                    value={editingGuest.phone}
                    onChange={(e) =>
                      setEditingGuest({
                        ...editingGuest,
                        phone: e.target.value,
                      })
                    }
                    placeholder="Ej: 7687-4760 o 7886-3942 / 7886-1113"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3 py-2 font-mono text-sm text-[#2B1B38] focus:border-[#7B4F93] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label
                    htmlFor="edit-guest-adults"
                    className="block text-xs font-bold text-[#6B3E8C]"
                  >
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
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#C8A8E4] bg-[#F4EBFB] px-2.5 text-center font-mono text-sm font-bold text-[#6B3E8C]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-guest-boys"
                    className="block text-xs font-bold text-[#1E6E9E]"
                  >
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
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#8CD3F5] bg-[#E8F6FE] px-2.5 text-center font-mono text-sm font-bold text-[#1E6E9E]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-guest-girls"
                    className="block text-xs font-bold text-[#C22D74]"
                  >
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
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#F49AC1] bg-[#FFF0F6] px-2.5 text-center font-mono text-sm font-bold text-[#C22D74]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-guest-unspec"
                    className="block text-xs font-semibold text-[#8F6500]"
                  >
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
                        unspecifiedKids: Math.max(
                          0,
                          Number(e.target.value) || 0
                        ),
                      })
                    }
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-2.5 text-center font-mono text-sm font-semibold text-[#8F6500]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-guest-notes"
                  className="block text-xs font-semibold text-[#4B3261]"
                >
                  Notas / Mensaje
                </label>
                <input
                  id="edit-guest-notes"
                  type="text"
                  value={editingGuest.notes || ''}
                  onChange={(e) =>
                    setEditingGuest({
                      ...editingGuest,
                      notes: e.target.value,
                    })
                  }
                  placeholder="Opcional"
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-[#DFD2EC] bg-[#FAF7FC] px-3 py-2 text-sm text-[#2B1B38] focus:border-[#7B4F93] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="rounded-2xl border border-[#BCE5D0] bg-[#F2FBF6] p-3.5">
                <div className="flex items-center gap-2.5">
                  <img
                    src={EVENT_INFO.posterUrl}
                    alt="Miniatura tarjeta"
                    className="h-11 w-9 rounded-md object-cover bg-white border border-[#A5DFC1] shadow-xs"
                  />
                  <div>
                    <div className="text-xs font-semibold text-[#145335]">
                      Enviar invitación con miniatura y mensaje
                    </div>
                    <div className="text-[11px] text-[#285E43]">
                      Comparte la tarjeta de Fátima Belén directamente por
                      WhatsApp.
                    </div>
                  </div>
                </div>
                {extractGuestPhoneTargets(editingGuest.phone).length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {extractGuestPhoneTargets(editingGuest.phone).map(
                      (target) => (
                        <button
                          key={target.e164}
                          type="button"
                          onClick={() =>
                            handleSendInviteToGuest(editingGuest, target.e164)
                          }
                          className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-[#1E8E5A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#177348] cursor-pointer shadow-2xs"
                        >
                          <MessageCircle
                            className="h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>Enviar con foto al {target.display}</span>
                        </button>
                      )
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-[#524063]">
                    Escribe arriba un número válido (ej. 7687-4760) para
                    habilitar el envío directo con foto.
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
              Se eliminará a{' '}
              <strong className="text-[#2B1B38]">{deletingGuest.name}</strong> (
              {deletingGuest.group}) de tu lista actual.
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
                onClick={() => {
                  const removedName = deletingGuest.name;
                  onDeleteGuest(deletingGuest.id);
                  setDeletingGuest(null);
                  if (editingGuest?.id === deletingGuest.id) {
                    setEditingGuest(null);
                  }
                  setImportBanner(
                    `Se eliminó a "${removedName}" de la lista.`
                  );
                }}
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
