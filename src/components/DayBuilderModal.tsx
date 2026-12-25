import { useMemo, useState } from 'react';
import {
  Dices,
  Loader2,
  Lock,
  Minus,
  Plus,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { previewPunctualTimes } from '../lib/schedulePreview';
import type { TournamentDetail } from '../types/tournament';

interface DayBuilderModalProps {
  detail: TournamentDetail;
  bolilloMode: boolean;
  onClose: () => void;
  onAddManualMatch: (
    dayNumber: number,
    payload: {
      homeSlot: number;
      awaySlot: number;
      scheduledTime?: string;
      eventDate?: string | null;
      label?: string;
      notes?: string;
    },
  ) => Promise<void>;
  onDrawDayMatches: (
    dayNumber: number,
    payload: {
      matchCount: number;
      startTime?: string;
      endTime?: string;
      eventDate?: string | null;
      label?: string;
    },
  ) => Promise<void>;
  onClearDayMatches: (dayNumber: number) => Promise<void>;
  onDeleteMatch: (matchId: number) => Promise<void>;
}

export default function DayBuilderModal({
  detail,
  bolilloMode,
  onClose,
  onAddManualMatch,
  onDrawDayMatches,
  onClearDayMatches,
  onDeleteMatch,
}: DayBuilderModalProps) {
  const teamCount = Math.max(
    Number(detail.tournament.team_count) || 0,
    detail.teamSlots.length,
  );
  const totalPossiblePairs = (teamCount * (teamCount - 1)) / 2;

  const initialDaysCount = Math.max(
    3,
    Number(detail.tournament.days_count) || 1,
    detail.days.length,
  );
  const [maxDayTabs, setMaxDayTabs] = useState(initialDaysCount);

  const getDayLockReason = (d: number): string | null => {
    if (d <= 1) return null;
    const prevDay = d - 1;
    const prevMatches = detail.matches.filter(
      (m) => Number(m.day_number) === prevDay,
    );
    if (prevMatches.length === 0) {
      return `Primero debes armar y finalizar los partidos del Día ${prevDay}.`;
    }
    const unfinished = prevMatches.filter(
      (m) => m.status !== 'played' && m.status !== 'suspended',
    ).length;
    if (unfinished > 0) {
      return `Faltan finalizar ${unfinished} partido(s) del Día ${prevDay} para habilitar el Día ${d}.`;
    }
    return null;
  };

  // Default to the first unlocked empty day, otherwise the latest unlocked day
  const defaultDay = useMemo(() => {
    let latestUnlocked = 1;
    for (let d = 1; d <= initialDaysCount; d++) {
      const prevMatches =
        d === 1
          ? []
          : detail.matches.filter((m) => Number(m.day_number) === d - 1);
      const locked =
        d > 1 &&
        (prevMatches.length === 0 ||
          prevMatches.some(
            (m) => m.status !== 'played' && m.status !== 'suspended',
          ));
      if (locked) break;
      latestUnlocked = d;
      const cnt = detail.matches.filter((m) => Number(m.day_number) === d).length;
      if (cnt === 0) return d;
    }
    return latestUnlocked;
  }, [detail.matches, initialDaysCount]);

  const [activeDay, setActiveDay] = useState<number>(defaultDay);
  const [mode, setMode] = useState<'manual' | 'draw'>('manual');
  const activeDayLockReason = getDayLockReason(activeDay);

  const activeDayObj = detail.days.find(
    (d) => Number(d.day_number) === activeDay,
  );
  const activeDayMatches = detail.matches.filter(
    (m) => Number(m.day_number) === activeDay,
  );

  // Pair keys already used across the ENTIRE tournament vs OTHER days
  const allUsedPairKeys = useMemo(() => {
    const s = new Set<string>();
    for (const m of detail.matches) {
      const a = Math.min(Number(m.home_slot), Number(m.away_slot));
      const b = Math.max(Number(m.home_slot), Number(m.away_slot));
      s.add(`${a}-${b}`);
    }
    return s;
  }, [detail.matches]);

  const otherDaysUsedCount = useMemo(() => {
    const s = new Set<string>();
    for (const m of detail.matches) {
      if (Number(m.day_number) === activeDay) continue;
      const a = Math.min(Number(m.home_slot), Number(m.away_slot));
      const b = Math.max(Number(m.home_slot), Number(m.away_slot));
      s.add(`${a}-${b}`);
    }
    return s.size;
  }, [detail.matches, activeDay]);

  const remainingForTournament = Math.max(
    0,
    totalPossiblePairs - allUsedPairKeys.size,
  );
  const maxDrawableForActiveDay = Math.max(
    0,
    totalPossiblePairs - otherDaysUsedCount,
  );

  // Manual form state
  const [homeSlot, setHomeSlot] = useState<number>(1);
  const [awaySlot, setAwaySlot] = useState<number>(teamCount >= 2 ? 2 : 1);
  const [manualTime, setManualTime] = useState<string>('');
  const [manualDate, setManualDate] = useState<string>(
    activeDayObj?.event_date || '',
  );

  // Draw form state
  const [drawCount, setDrawCount] = useState<number>(
    Math.min(8, Math.max(1, remainingForTournament || maxDrawableForActiveDay || 1)),
  );
  const [drawStartTime, setDrawStartTime] = useState<string>('');
  const [drawEndTime, setDrawEndTime] = useState<string>('');
  const [drawDate, setDrawDate] = useState<string>(
    activeDayObj?.event_date || '',
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getTeamName = (slotNum: number) => {
    const slot = detail.teamSlots.find((s) => Number(s.slot_number) === slotNum);
    if (!slot) return `Equipo ${slotNum}`;
    if (bolilloMode || !slot.real_name) return slot.placeholder_name;
    return slot.real_name;
  };

  const selectDay = (d: number) => {
    setActiveDay(d);
    setError(null);
    const obj = detail.days.find((x) => Number(x.day_number) === d);
    setManualDate(obj?.event_date || '');
    setDrawDate(obj?.event_date || '');
    const isPlaceholder =
      !obj || (obj.start_time === '00:00' && obj.end_time === '23:59');
    setDrawStartTime(isPlaceholder ? '' : obj.start_time || '');
    setDrawEndTime(isPlaceholder ? '' : obj.end_time || '');
  };

  const selectedPairKey = `${Math.min(homeSlot, awaySlot)}-${Math.max(homeSlot, awaySlot)}`;
  const isDuplicatePair =
    homeSlot !== awaySlot && allUsedPairKeys.has(selectedPairKey);

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (homeSlot === awaySlot) {
      setError('Selecciona dos equipos diferentes.');
      return;
    }
    if (isDuplicatePair) {
      setError('Estos dos equipos ya tienen un partido programado.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onAddManualMatch(activeDay, {
        homeSlot,
        awaySlot,
        scheduledTime: manualTime.trim(),
        eventDate: manualDate.trim() || null,
        label: activeDayObj?.label || `Día ${activeDay}`,
      });
      setManualTime('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo agregar el partido',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDrawDay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (maxDrawableForActiveDay === 0) {
      setError('Ya no quedan cruces disponibles por sortear.');
      return;
    }
    const clampedCount = Math.max(
      1,
      Math.min(maxDrawableForActiveDay, drawCount),
    );
    const hasStart = drawStartTime.trim().length > 0;
    const hasEnd = drawEndTime.trim().length > 0;
    if (hasStart !== hasEnd) {
      setError(
        'Ingresa tanto hora de inicio como hora de fin, o deja ambas vacías para horarios manuales.',
      );
      return;
    }
    if (
      activeDayMatches.length > 0 &&
      !window.confirm(
        `El Día ${activeDay} ya tiene ${activeDayMatches.length} partido(s). ¿Reemplazarlos con un nuevo sorteo?`,
      )
    ) {
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await onDrawDayMatches(activeDay, {
        matchCount: clampedCount,
        startTime: drawStartTime.trim(),
        endTime: drawEndTime.trim(),
        eventDate: drawDate.trim() || null,
        label: activeDayObj?.label || `Día ${activeDay}`,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo sortear el día',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleClearDay = async () => {
    if (
      !window.confirm(
        `¿Eliminar todos los partidos del Día ${activeDay}? Este día dejará de mostrarse al público hasta que agregues nuevos partidos.`,
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onClearDayMatches(activeDay);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo vaciar el día');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveMatch = async (matchId: number) => {
    setBusy(true);
    setError(null);
    try {
      await onDeleteMatch(matchId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo eliminar el partido',
      );
    } finally {
      setBusy(false);
    }
  };

  const drawTimesPreview =
    drawStartTime.trim() && drawEndTime.trim() && drawCount > 0
      ? previewPunctualTimes(
          drawStartTime.trim(),
          drawEndTime.trim(),
          Math.min(maxDrawableForActiveDay || drawCount, drawCount),
        )
      : [];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
      <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto animate-modal-spring">
        <div className="px-5 py-4 bg-[#0b1117] text-white flex items-center justify-between sticky top-0 z-10">
          <div>
            <h3 className="font-display font-bold text-base">
              Elaborar fixture por día
            </h3>
            <p className="text-xs text-orange-300">
              {detail.matches.length} de {totalPossiblePairs} cruces programados · Faltan {remainingForTournament}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Day selector pills */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Selecciona el día
              </span>
              <span className="text-[11px] text-slate-400">
                Los días vacíos no se muestran al público
              </span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {Array.from({ length: maxDayTabs }, (_, i) => i + 1).map((d) => {
                const count = detail.matches.filter(
                  (m) => Number(m.day_number) === d,
                ).length;
                const active = activeDay === d;
                const locked = getDayLockReason(d) !== null;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => selectDay(d)}
                    className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                      active
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 shadow-sm'
                        : locked
                          ? 'bg-slate-100 text-slate-400'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {locked && <Lock className="h-3 w-3 shrink-0" />}
                    Día {d} ({count})
                  </button>
                );
              })}
              {maxDayTabs < 7 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = maxDayTabs + 1;
                    setMaxDayTabs(next);
                    selectDay(next);
                  }}
                  className="px-2.5 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 shrink-0"
                  title="Agregar otro día"
                >
                  + Día
                </button>
              )}
            </div>
          </div>

          {activeDayLockReason ? (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-center space-y-2">
              <Lock className="h-6 w-6 text-amber-600 mx-auto" />
              <p className="text-xs font-extrabold text-amber-950">
                Día {activeDay} bloqueado
              </p>
              <p className="text-xs text-amber-800">{activeDayLockReason}</p>
            </div>
          ) : (
            <>
              {/* Mode toggle: Manual vs Automatic Draw */}
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setMode('manual');
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold transition-all ${
                    mode === 'manual'
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5 text-orange-500" />
                  Manual (elegir cruces)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('draw');
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold transition-all ${
                    mode === 'draw'
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  <Dices className="h-3.5 w-3.5 text-orange-500" />
                  Sortear Día {activeDay}
                </button>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

          {mode === 'manual' ? (
            <form
              onSubmit={handleAddManual}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3"
            >
              <p className="text-xs font-bold text-slate-800">
                Agregar partido manual al Día {activeDay}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Equipo Local
                  </label>
                  <select
                    value={homeSlot}
                    onChange={(e) => {
                      setHomeSlot(Number(e.target.value));
                      setError(null);
                    }}
                    className="w-full px-3 py-2.5 text-xs font-bold bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    {detail.teamSlots.map((slot) => (
                      <option key={slot.slot_number} value={slot.slot_number}>
                        {getTeamName(Number(slot.slot_number))}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Equipo Visitante
                  </label>
                  <select
                    value={awaySlot}
                    onChange={(e) => {
                      setAwaySlot(Number(e.target.value));
                      setError(null);
                    }}
                    className="w-full px-3 py-2.5 text-xs font-bold bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    {detail.teamSlots.map((slot) => (
                      <option key={slot.slot_number} value={slot.slot_number}>
                        {getTeamName(Number(slot.slot_number))}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Hora (opcional)
                  </label>
                  <input
                    type="time"
                    value={manualTime}
                    onChange={(e) => setManualTime(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Fecha del día (opcional)
                  </label>
                  <input
                    type="date"
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              {isDuplicatePair && (
                <p className="text-[11px] font-semibold text-amber-700">
                  Este cruce ya está programado en el campeonato.
                </p>
              )}

              <button
                type="submit"
                disabled={busy || homeSlot === awaySlot || isDuplicatePair}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 text-xs font-extrabold shadow-xs disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Agregar al Día {activeDay}
              </button>
            </form>
          ) : (
            <form
              onSubmit={handleDrawDay}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Sorteo automático · Día {activeDay}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Elige cruces pendientes sin partidos seguidos ({maxDrawableForActiveDay} disponibles).
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-3 py-2">
                <span className="text-xs font-bold text-slate-700">
                  Cantidad de partidos:
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDrawCount((c) => Math.max(1, c - 1))}
                    className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center active:bg-slate-200"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-display text-base font-extrabold text-slate-900 w-7 text-center tabular-nums">
                    {Math.min(maxDrawableForActiveDay || 1, drawCount)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDrawCount((c) =>
                        Math.min(Math.max(1, maxDrawableForActiveDay), c + 1),
                      )
                    }
                    className="h-8 w-8 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center active:bg-orange-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                    Fecha (opcional)
                  </label>
                  <input
                    type="date"
                    value={drawDate}
                    onChange={(e) => setDrawDate(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                    Hora inicio (opcional)
                  </label>
                  <input
                    type="time"
                    value={drawStartTime}
                    onChange={(e) => setDrawStartTime(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                    Hora fin (opcional)
                  </label>
                  <input
                    type="time"
                    value={drawEndTime}
                    onChange={(e) => setDrawEndTime(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              {drawTimesPreview.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[10px] font-bold text-slate-400 mr-1">
                    Horarios:
                  </span>
                  {drawTimesPreview.map((t, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 text-[10px] font-bold tabular-nums"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}

              <button
                type="submit"
                disabled={busy || maxDrawableForActiveDay === 0}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 text-xs font-extrabold shadow-xs disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Dices className="h-4 w-4" />
                )}
                {activeDayMatches.length > 0
                  ? `Volver a sortear Día ${activeDay}`
                  : `Sortear partidos del Día ${activeDay}`}
              </button>
            </form>
          )}
            </>
          )}

          {/* Current matches list for activeDay */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-800">
                Partidos del Día {activeDay} ({activeDayMatches.length})
              </span>
              {activeDayMatches.length > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleClearDay}
                  className="text-[11px] font-bold text-red-600 hover:underline disabled:opacity-50"
                >
                  Vaciar Día {activeDay}
                </button>
              )}
            </div>

            {activeDayMatches.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-400">
                Aún no hay partidos en el Día {activeDay}. Este día permanece oculto para el público.
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                {activeDayMatches.map((m, idx) => (
                  <div
                    key={m.id}
                    className="px-3 py-2.5 flex items-center gap-2 text-xs bg-white"
                  >
                    <span className="font-display text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md tabular-nums shrink-0">
                      {m.scheduled_time || `#${idx + 1}`}
                    </span>
                    <div className="flex-1 min-w-0 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
                      <span className="font-bold text-slate-900 text-right truncate">
                        {getTeamName(Number(m.home_slot))}
                      </span>
                      <span className="text-[10px] font-extrabold text-orange-600 uppercase">
                        vs
                      </span>
                      <span className="font-bold text-slate-900 text-left truncate">
                        {getTeamName(Number(m.away_slot))}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRemoveMatch(m.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                      title="Quitar partido"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
