import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Dices,
  FileDown,
  FolderPlus,
  Loader2,
  Lock,
  Minus,
  Pencil,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { api } from '../lib/api';
import { exportFixtureOptionToPdf } from '../lib/fixturePdf';
import type {
  FixtureOptionRecord,
  FixturePreviewResponse,
  TournamentDetail,
} from '../types/tournament';

interface FixtureBuilderProps {
  isAdmin: boolean;
  activeTournament: TournamentDetail | null;
  onRequestSignIn: () => void;
  onTournamentUpdated: (detail: TournamentDetail, toastMsg?: string) => void;
  onDeleteTournament: () => Promise<void>;
}

const TEAM_PRESETS = [4, 5, 6, 7, 8, 10, 12];
const DAY_PRESETS = [1, 2, 3, 4];

export default function FixtureBuilder({
  isAdmin,
  activeTournament,
  onRequestSignIn,
  onTournamentUpdated,
  onDeleteTournament,
}: FixtureBuilderProps) {
  // Tournament create / edit organizer state
  const [showNewTournamentForm, setShowNewTournamentForm] = useState(
    !activeTournament,
  );
  const [editingTournamentInfo, setEditingTournamentInfo] = useState(false);
  const [newName, setNewName] = useState('Campeonato Relámpago 2026');
  const [organizerSector, setOrganizerSector] = useState('');
  const [organizerDelegateOne, setOrganizerDelegateOne] = useState('');
  const [organizerDelegateTwo, setOrganizerDelegateTwo] = useState('');
  const [winPoints, setWinPoints] = useState('3');
  const [drawPoints, setDrawPoints] = useState('1');
  const [lossPoints, setLossPoints] = useState('0');
  const [creatingTournament, setCreatingTournament] = useState(false);

  // Simplified single-list fixture generator state (ONLY teamCount & daysCount)
  const [editingOptionId, setEditingOptionId] = useState<number | null>(null);
  const [optionLabel, setOptionLabel] = useState('');
  const [teamCount, setTeamCount] = useState(6);
  const [teamCountInput, setTeamCountInput] = useState('6');
  const [daysCount, setDaysCount] = useState(3);
  const [daysCountInput, setDaysCountInput] = useState('3');

  const [preview, setPreview] = useState<FixturePreviewResponse | null>(null);
  const [expandedOptionId, setExpandedOptionId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [savingOption, setSavingOption] = useState(false);
  const [actionOptionId, setActionOptionId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const totalExpectedMatches = (teamCount * (teamCount - 1)) / 2;

  const applyTeamAndDays = (newTeams: number, newDays: number) => {
    const clampedTeams = Math.max(2, Math.min(24, Math.round(newTeams)));
    const clampedDays = Math.max(1, Math.min(14, Math.round(newDays)));
    setTeamCount(clampedTeams);
    setTeamCountInput(String(clampedTeams));
    setDaysCount(clampedDays);
    setDaysCountInput(String(clampedDays));
    setPreview(null);
  };

  const handleTeamTextChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    setTeamCountInput(digits);
    if (digits !== '') {
      const parsed = Number(digits);
      if (parsed >= 2 && parsed <= 24) {
        setTeamCount(parsed);
        setPreview(null);
      }
    }
  };

  const handleTeamBlur = () => {
    const parsed = Number(teamCountInput);
    if (!teamCountInput || Number.isNaN(parsed)) {
      setTeamCountInput(String(teamCount));
      return;
    }
    applyTeamAndDays(parsed, daysCount);
  };

  const handleDaysTextChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    setDaysCountInput(digits);
    if (digits !== '') {
      const parsed = Number(digits);
      if (parsed >= 1 && parsed <= 14) {
        setDaysCount(parsed);
        setPreview(null);
      }
    }
  };

  const handleDaysBlur = () => {
    const parsed = Number(daysCountInput);
    if (!daysCountInput || Number.isNaN(parsed)) {
      setDaysCountInput(String(daysCount));
      return;
    }
    applyTeamAndDays(teamCount, parsed);
  };

  const openEditOrganizer = () => {
    if (!activeTournament) return;
    setEditingTournamentInfo(true);
    setShowNewTournamentForm(true);
    setNewName(activeTournament.tournament.name);
    setOrganizerSector(activeTournament.tournament.organizer_sector || '');
    setOrganizerDelegateOne(
      activeTournament.tournament.organizer_delegate_one || '',
    );
    setOrganizerDelegateTwo(
      activeTournament.tournament.organizer_delegate_two || '',
    );
  };

  const openCreateTournament = () => {
    setEditingTournamentInfo(false);
    setShowNewTournamentForm(true);
    setNewName('Campeonato Relámpago 2026');
    setOrganizerSector('');
    setOrganizerDelegateOne('');
    setOrganizerDelegateTwo('');
  };

  const handleSaveTournamentForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreatingTournament(true);
    try {
      if (editingTournamentInfo && activeTournament) {
        const updated = await api.updateTournament(
          activeTournament.tournament.id,
          {
            name: newName.trim() || activeTournament.tournament.name,
            organizerSector: organizerSector.trim(),
            organizerDelegateOne: organizerDelegateOne.trim(),
            organizerDelegateTwo: organizerDelegateTwo.trim(),
          },
        );
        setShowNewTournamentForm(false);
        setEditingTournamentInfo(false);
        onTournamentUpdated(
          updated,
          'Datos del campeonato y organizadores actualizados.',
        );
      } else {
        const created = await api.createTournament({
          name: newName.trim() || 'Campeonato Relámpago',
          organizerSector: organizerSector.trim(),
          organizerDelegateOne: organizerDelegateOne.trim(),
          organizerDelegateTwo: organizerDelegateTwo.trim(),
          winPoints: Math.max(0, Number(winPoints) || 0),
          drawPoints: Math.max(0, Number(drawPoints) || 0),
          lossPoints: Math.max(0, Number(lossPoints) || 0),
        });
        setShowNewTournamentForm(false);
        setEditingTournamentInfo(false);
        onTournamentUpdated(
          created,
          `Campeonato "${created.tournament.name}" creado. Ahora genera tus opciones de fixture.`,
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo guardar el campeonato',
      );
    } finally {
      setCreatingTournament(false);
    }
  };

  const handlePreviewMix = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await api.previewFixture({ teamCount, daysCount });
      setPreview(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al generar el fixture',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveOption = async () => {
    if (!activeTournament) return;
    setError(null);
    setSavingOption(true);
    try {
      const payload = {
        label: optionLabel.trim() || `Fixture ${teamCount} equipos`,
        teamCount,
        daysCount,
        matches: preview?.matches,
        audit: preview?.audit,
      };

      const updated = editingOptionId
        ? await api.updateFixtureOption(
            activeTournament.tournament.id,
            editingOptionId,
            payload,
          )
        : await api.saveFixtureOption(activeTournament.tournament.id, payload);

      setEditingOptionId(null);
      setOptionLabel('');
      setPreview(null);
      onTournamentUpdated(
        updated,
        editingOptionId
          ? 'Opción de fixture actualizada.'
          : `Fixture de ${teamCount} equipos guardado.`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la opción de fixture',
      );
    } finally {
      setSavingOption(false);
    }
  };

  const loadOptionForEditing = (opt: FixtureOptionRecord) => {
    if (opt.is_locked) return;
    setEditingOptionId(Number(opt.id));
    setOptionLabel(opt.label);
    setTeamCount(Number(opt.team_count));
    setTeamCountInput(String(opt.team_count));
    setDaysCount(Number(opt.days_count));
    setDaysCountInput(String(opt.days_count));
    setPreview({
      matches: opt.matches_data,
      audit: opt.audit_data,
    });
    window.scrollTo({ top: document.body.scrollHeight / 2, behavior: 'smooth' });
  };

  const handleLockOption = async (opt: FixtureOptionRecord) => {
    if (!activeTournament) return;
    if (
      !window.confirm(
        `¿Fijar "${opt.label}"? Una vez fijado, esta lista de partidos quedará bloqueada y ya no se podrá modificar ni eliminar.`,
      )
    ) {
      return;
    }
    setActionOptionId(Number(opt.id));
    setError(null);
    try {
      const updated = await api.lockFixtureOption(
        activeTournament.tournament.id,
        Number(opt.id),
      );
      if (editingOptionId === Number(opt.id)) {
        setEditingOptionId(null);
        setPreview(null);
      }
      onTournamentUpdated(
        updated,
        `"${opt.label}" fijado. Ya no se puede modificar y está listo para elegir.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al fijar fixture');
    } finally {
      setActionOptionId(null);
    }
  };

  const handleSelectOption = async (opt: FixtureOptionRecord) => {
    if (!activeTournament) return;
    if (
      !window.confirm(
        `¿Activar "${opt.label}" (${opt.team_count} equipos) como el fixture oficial del campeonato?`,
      )
    ) {
      return;
    }
    setActionOptionId(Number(opt.id));
    setError(null);
    try {
      const updated = await api.selectFixtureOption(
        activeTournament.tournament.id,
        Number(opt.id),
      );
      onTournamentUpdated(
        updated,
        `"${opt.label}" activado como fixture oficial. Ya puedes asignar días y horas manualmente.`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al seleccionar fixture',
      );
    } finally {
      setActionOptionId(null);
    }
  };

  const handleDeleteOption = async (opt: FixtureOptionRecord) => {
    if (!activeTournament || opt.is_locked) return;
    setActionOptionId(Number(opt.id));
    setError(null);
    try {
      const updated = await api.deleteFixtureOption(
        activeTournament.tournament.id,
        Number(opt.id),
      );
      if (editingOptionId === Number(opt.id)) {
        setEditingOptionId(null);
        setPreview(null);
      }
      onTournamentUpdated(updated, `Borrador "${opt.label}" eliminado.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al eliminar borrador',
      );
    } finally {
      setActionOptionId(null);
    }
  };

  if (!isAdmin) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
        <Lock className="h-7 w-7 text-slate-400 mx-auto" />
        <p className="text-sm text-slate-600">
          Esta sección es exclusiva para administradores.
        </p>
        <button
          onClick={onRequestSignIn}
          className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
        >
          Iniciar sesión
        </button>
      </div>
    );
  }

  const savedOptions = activeTournament?.fixtureOptions ?? [];

  return (
    <div className="space-y-5">
      {/* Section 1: Create or edit tournament & organizers */}
      {!activeTournament || showNewTournamentForm ? (
        <form
          onSubmit={handleSaveTournamentForm}
          className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-orange-50 text-orange-600">
                <FolderPlus className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  {editingTournamentInfo
                    ? 'Editar Campeonato y Organizadores'
                    : 'Crear Campeonato'}
                </h2>
                <p className="text-xs text-slate-500">
                  Define el sector organizador y sus 2 delegados organizadores.
                </p>
              </div>
            </div>
            {activeTournament && (
              <button
                type="button"
                onClick={() => {
                  setShowNewTournamentForm(false);
                  setEditingTournamentInfo(false);
                }}
                className="text-xs font-semibold text-slate-500"
              >
                Cancelar
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nombre del campeonato *
            </label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-base sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Organización del campeonato
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sector / Equipo organizador
              </label>
              <input
                type="text"
                maxLength={120}
                value={organizerSector}
                onChange={(e) => setOrganizerSector(e.target.value)}
                placeholder="Ej. Sector San Pedro"
                className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Delegado organizador 1
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={organizerDelegateOne}
                  onChange={(e) => setOrganizerDelegateOne(e.target.value)}
                  placeholder="Nombre completo"
                  className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Delegado organizador 2
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={organizerDelegateTwo}
                  onChange={(e) => setOrganizerDelegateTwo(e.target.value)}
                  placeholder="Nombre completo"
                  className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>
          </div>

          {!editingTournamentInfo && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Pts Ganar
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={winPoints}
                  onChange={(e) =>
                    setWinPoints(e.target.value.replace(/\D/g, '').slice(0, 2))
                  }
                  className="w-full px-3 py-2 text-center font-bold border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Pts Empate
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={drawPoints}
                  onChange={(e) =>
                    setDrawPoints(e.target.value.replace(/\D/g, '').slice(0, 2))
                  }
                  className="w-full px-3 py-2 text-center font-bold border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Pts Perder
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={lossPoints}
                  onChange={(e) =>
                    setLossPoints(e.target.value.replace(/\D/g, '').slice(0, 2))
                  }
                  className="w-full px-3 py-2 text-center font-bold border border-slate-300 rounded-xl"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={creatingTournament}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 text-sm font-extrabold shadow-sm disabled:opacity-60"
          >
            {creatingTournament ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {editingTournamentInfo ? 'Guardar cambios' : 'Crear campeonato'}
          </button>

          {editingTournamentInfo && activeTournament && (
            <div className="pt-4 mt-2 border-t border-red-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <p className="text-xs font-bold text-red-700">
                  Zona de peligro
                </p>
                <p className="text-[11px] text-slate-500">
                  Elimina permanentemente este campeonato, sus fixtures y partidos.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await onDeleteTournament();
                  setShowNewTournamentForm(false);
                  setEditingTournamentInfo(false);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 text-xs font-bold active:scale-95 transition-colors shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Eliminar campeonato
              </button>
            </div>
          )}
        </form>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-wrap items-center justify-between gap-2 shadow-xs">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 truncate">
              {activeTournament.tournament.name}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {activeTournament.tournament.organizer_sector
                ? `Organiza: ${activeTournament.tournament.organizer_sector}`
                : 'Sin sector organizador registrado'}
              {(activeTournament.tournament.organizer_delegate_one ||
                activeTournament.tournament.organizer_delegate_two) &&
                ` · ${[
                  activeTournament.tournament.organizer_delegate_one,
                  activeTournament.tournament.organizer_delegate_two,
                ]
                  .filter(Boolean)
                  .join(' / ')}`}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={openEditOrganizer}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1.5 rounded-lg"
            >
              <Pencil className="h-3 w-3" />
              Organizador
            </button>
            <button
              type="button"
              onClick={openCreateTournament}
              className="inline-flex items-center gap-1 text-xs font-bold text-orange-700 bg-orange-50 px-2.5 py-1.5 rounded-lg"
            >
              <Plus className="h-3.5 w-3.5" />
              Nuevo
            </button>
          </div>
        </div>
      )}

      {/* Section 2: Saved Fixture Options */}
      {activeTournament && (
        <section className="space-y-3">
          <div className="px-1">
            <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-slate-800">
              Fixtures guardados ({savedOptions.length})
            </h2>
            <p className="text-xs text-slate-500">
              Guarda distintas cantidades de equipos, descárgalos en PDF,
              fíjalos y elige el oficial en tu reunión.
            </p>
          </div>

          {savedOptions.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
              Todavía no guardaste opciones de fixture. Usa el generador de
              abajo para mezclar y guardar tu primera lista.
            </div>
          ) : (
            <div className="space-y-3">
              {savedOptions.map((opt) => {
                const isExpanded = expandedOptionId === Number(opt.id);
                const isBusyThis = actionOptionId === Number(opt.id);
                const hasAssignedForSelected =
                  opt.is_selected &&
                  activeTournament.teamSlots.some(
                    (s) => s.real_name && s.real_name.trim().length > 0,
                  );
                return (
                  <div
                    key={opt.id}
                    className={`bg-white rounded-2xl border p-4 space-y-3 shadow-xs ${
                      opt.is_selected
                        ? 'border-orange-500 ring-1 ring-orange-500/30'
                        : opt.is_locked
                          ? 'border-slate-300'
                          : 'border-slate-200/80'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-display text-sm font-bold text-slate-900">
                            {opt.label}
                          </h3>
                          {opt.is_selected ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-500 text-slate-950">
                              <Check className="h-3 w-3" />
                              Oficial en uso
                            </span>
                          ) : opt.is_locked ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-900 text-white">
                              <Lock className="h-3 w-3 text-orange-400" />
                              Fijado
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              Borrador
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {opt.team_count} equipos · {opt.days_count} días ·{' '}
                          {opt.matches_data.length} partidos
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            exportFixtureOptionToPdf(
                              activeTournament.tournament,
                              opt,
                              [],
                              false,
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold"
                        >
                          <FileDown className="h-3.5 w-3.5 text-orange-400" />
                          PDF{hasAssignedForSelected ? ' Bolillos' : ''}
                        </button>

                        {hasAssignedForSelected && (
                          <button
                            type="button"
                            onClick={() =>
                              exportFixtureOptionToPdf(
                                activeTournament.tournament,
                                opt,
                                activeTournament.teamSlots,
                                true,
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-bold"
                          >
                            <FileDown className="h-3.5 w-3.5" />
                            PDF Equipos
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedOptionId(
                              isExpanded ? null : Number(opt.id),
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                          {isExpanded ? 'Ocultar' : 'Ver lista'}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                      <span className="px-2 py-0.5 rounded-full bg-orange-50 text-orange-700">
                        Seguidos: {opt.audit_data?.consecutiveViolations ?? 0}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        Descanso ≥ 2: {opt.audit_data?.twoOrMoreRestPct ?? 100}%
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {!opt.is_locked && (
                        <>
                          <button
                            type="button"
                            onClick={() => loadOptionForEditing(opt)}
                            disabled={isBusyThis}
                            className="px-3 py-2 rounded-xl bg-slate-100 active:bg-slate-200 text-xs font-bold text-slate-800"
                          >
                            Volver a mezclar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleLockOption(opt)}
                            disabled={isBusyThis}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 active:bg-slate-800 text-xs font-bold text-white"
                          >
                            <Lock className="h-3.5 w-3.5 text-orange-400" />
                            Fijar fixture
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteOption(opt)}
                            disabled={isBusyThis}
                            className="p-2 rounded-xl text-slate-400 active:text-red-600 active:bg-red-50 ml-auto"
                            title="Eliminar borrador"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}

                      {opt.is_locked && !opt.is_selected && (
                        <button
                          type="button"
                          onClick={() => handleSelectOption(opt)}
                          disabled={isBusyThis}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 text-xs font-extrabold shadow-xs"
                        >
                          {isBusyThis ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          Usar este fixture como oficial
                        </button>
                      )}
                    </div>

                    {/* Expanded single-list preview */}
                    {isExpanded && (
                      <div className="pt-3 border-t border-slate-100 divide-y divide-slate-100 text-xs">
                        {opt.matches_data.map((m, i) => (
                          <div
                            key={m.globalOrder}
                            className="py-2 flex items-center gap-3"
                          >
                            <span className="font-display font-bold text-slate-400 w-7">
                              #{i + 1}
                            </span>
                            <div className="flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                              <span className="font-bold text-slate-900 text-right">
                                Equipo {m.homeSlot}
                              </span>
                              <span className="text-[10px] font-extrabold uppercase text-orange-600">
                                vs
                              </span>
                              <span className="font-bold text-slate-900 text-left">
                                Equipo {m.awaySlot}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Section 3: Simplified Single-List Generator (ONLY teamCount + daysCount) */}
      {activeTournament && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                {editingOptionId
                  ? 'Editando borrador de fixture'
                  : 'Generar fixture en lista única (Bolillos)'}
              </h2>
              <p className="text-xs text-slate-500">
                Solo elige cantidad de equipos y días. Los días y horarios de
                cada partido se asignan manualmente después.
              </p>
            </div>
            {editingOptionId && (
              <button
                type="button"
                onClick={() => {
                  setEditingOptionId(null);
                  setOptionLabel('');
                  setPreview(null);
                }}
                className="text-xs font-semibold text-slate-500"
              >
                Cancelar
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Etiqueta de esta opción (opcional)
            </label>
            <input
              type="text"
              maxLength={100}
              value={optionLabel}
              onChange={(e) => setOptionLabel(e.target.value)}
              placeholder={`Fixture ${teamCount} equipos`}
              className="w-full px-3.5 py-2.5 text-base sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Cantidad de equipos
                </label>
                <span className="text-xs font-bold text-orange-700 bg-orange-50 px-2.5 py-0.5 rounded-full">
                  {totalExpectedMatches} partidos
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => applyTeamAndDays(teamCount - 1, daysCount)}
                  disabled={teamCount <= 2}
                  className="h-12 w-12 rounded-xl bg-white border border-slate-300 flex items-center justify-center active:bg-slate-100 disabled:opacity-40 shrink-0"
                >
                  <Minus className="h-5 w-5" />
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={teamCountInput}
                  onChange={(e) => handleTeamTextChange(e.target.value)}
                  onBlur={handleTeamBlur}
                  className="flex-1 h-12 text-center font-display text-xl font-bold bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <button
                  type="button"
                  onClick={() => applyTeamAndDays(teamCount + 1, daysCount)}
                  disabled={teamCount >= 24}
                  className="h-12 w-12 rounded-xl bg-white border border-slate-300 flex items-center justify-center active:bg-slate-100 disabled:opacity-40 shrink-0"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {TEAM_PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => applyTeamAndDays(n, daysCount)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      teamCount === n
                        ? 'bg-slate-900 text-orange-400'
                        : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Días de campeonato
                </label>
                <span className="text-xs text-slate-500">Sin repartir aún</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => applyTeamAndDays(teamCount, daysCount - 1)}
                  disabled={daysCount <= 1}
                  className="h-12 w-12 rounded-xl bg-white border border-slate-300 flex items-center justify-center active:bg-slate-100 disabled:opacity-40 shrink-0"
                >
                  <Minus className="h-5 w-5" />
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={daysCountInput}
                  onChange={(e) => handleDaysTextChange(e.target.value)}
                  onBlur={handleDaysBlur}
                  className="flex-1 h-12 text-center font-display text-xl font-bold bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <button
                  type="button"
                  onClick={() => applyTeamAndDays(teamCount, daysCount + 1)}
                  disabled={daysCount >= 14}
                  className="h-12 w-12 rounded-xl bg-white border border-slate-300 flex items-center justify-center active:bg-slate-100 disabled:opacity-40 shrink-0"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {DAY_PRESETS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => applyTeamAndDays(teamCount, d)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      daysCount === d
                        ? 'bg-slate-900 text-orange-400'
                        : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    {d} {d === 1 ? 'día' : 'días'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-2 text-xs"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:flex sm:items-center sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={handlePreviewMix}
              disabled={busy}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 active:bg-slate-800 text-white text-sm font-bold disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Dices className="h-4 w-4 text-orange-400" />
              )}
              {preview ? 'Mezclar otro orden' : 'Mezclar bolillos'}
            </button>

            <button
              type="button"
              onClick={handleSaveOption}
              disabled={savingOption || !preview}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 text-sm font-extrabold shadow-xs disabled:opacity-50"
            >
              {savingOption ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {editingOptionId
                ? 'Actualizar borrador'
                : 'Guardar esta mezcla'}
            </button>
          </div>

          {/* Single flat list preview */}
          {preview && (
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Lista única ({preview.matches.length} partidos · {teamCount}{' '}
                  equipos)
                </h3>
                <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                  <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700">
                    Seguidos: {preview.audit.consecutiveViolations}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    Descanso ≥ 2: {preview.audit.twoOrMoreRestPct}%
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                {preview.matches.map((m, idx) => (
                  <div
                    key={m.globalOrder}
                    className="px-4 py-2.5 flex items-center gap-3 text-xs sm:text-sm"
                  >
                    <span className="font-display font-bold text-slate-400 w-7 shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                      <span className="font-bold text-slate-900 text-right">
                        Equipo {m.homeSlot}
                      </span>
                      <span className="text-[11px] font-extrabold uppercase text-orange-600">
                        vs
                      </span>
                      <span className="font-bold text-slate-900 text-left">
                        Equipo {m.awaySlot}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
