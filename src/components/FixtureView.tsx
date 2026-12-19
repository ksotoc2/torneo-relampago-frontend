import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  FileDown,
  Lock,
  Minus,
  Plus,
  Printer,
  ShieldCheck,
  Sunrise,
  X,
} from 'lucide-react';
import {
  exportFixtureOptionToPdf,
  exportOfficialFixtureToPdf,
} from '../lib/fixturePdf';
import type {
  FixtureOptionRecord,
  MatchRecord,
  TeamSlot,
  TournamentDetail,
} from '../types/tournament';

interface FixtureViewProps {
  detail: TournamentDetail;
  bolilloMode: boolean;
  isAdmin: boolean;
  onSaveScore: (
    matchId: number,
    homeScore: number | null,
    awayScore: number | null,
    notes: string,
  ) => Promise<void>;
}

export default function FixtureView({
  detail,
  bolilloMode,
  isAdmin,
  onSaveScore,
}: FixtureViewProps) {
  const lockedOptions = detail.fixtureOptions.filter((o) => o.is_locked);
  const hasOfficialFixture = detail.matches.length > 0;

  const [selectedLockedId, setSelectedLockedId] = useState<number | null>(
    lockedOptions.length > 0 ? Number(lockedOptions[0].id) : null,
  );
  const [selectedDay, setSelectedDay] = useState<number>(
    detail.days.length > 0 ? Number(detail.days[0].day_number) : 1,
  );
  const [showAllDays, setShowAllDays] = useState(false);
  const [showTeamAudit, setShowTeamAudit] = useState(false);
  const [editingMatch, setEditingMatch] = useState<MatchRecord | null>(null);
  const [homeScore, setHomeScore] = useState('');
  const [awayScore, setAwayScore] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (detail.days.length > 0) {
      setSelectedDay(Number(detail.days[0].day_number));
    }
  }, [detail.tournament.id, detail.days]);

  useEffect(() => {
    if (lockedOptions.length > 0) {
      const exists = lockedOptions.some(
        (o) => Number(o.id) === selectedLockedId,
      );
      if (!exists) {
        setSelectedLockedId(Number(lockedOptions[0].id));
      }
    }
  }, [lockedOptions, selectedLockedId]);

  // If no official fixture is selected yet, show public view of LOCKED fixture options (for sharing before draw!)
  if (!hasOfficialFixture) {
    if (lockedOptions.length === 0) {
      return (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-10 text-center space-y-2">
          <p className="font-display text-base font-bold text-[#0b1117]">
            Fixture en preparación
          </p>
          <p className="text-xs text-stone-500 max-w-xs mx-auto">
            La organización está definiendo las opciones de fixture. Pronto
            podrás ver los horarios aquí.
          </p>
        </div>
      );
    }

    const activeOption: FixtureOptionRecord =
      lockedOptions.find((o) => Number(o.id) === selectedLockedId) ||
      lockedOptions[0];

    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0b1117]">
              <Lock className="h-3.5 w-3.5 text-emerald-600" />
              <span>Opciones de fixture fijadas para el sorteo</span>
            </div>
            <button
              type="button"
              onClick={() =>
                exportFixtureOptionToPdf(
                  detail.tournament,
                  activeOption,
                  [],
                  false,
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b1117] text-white text-[11px] font-bold shrink-0"
            >
              <FileDown className="h-3.5 w-3.5 text-emerald-400" />
              PDF
            </button>
          </div>
          <p className="text-xs text-stone-500">
            Elige la cantidad de equipos para ver o descargar el rol de partidos
            previsto antes del sorteo de bolillos.
          </p>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {lockedOptions.map((opt) => {
              const active = Number(opt.id) === Number(activeOption.id);
              return (
                <button
                  key={opt.id}
                  onClick={() => setSelectedLockedId(Number(opt.id))}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                    active
                      ? 'bg-[#0b1117] text-emerald-400'
                      : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-5">
          {activeOption.days_config.map((day) => {
            const dayMatches = activeOption.matches_data.filter(
              (m) => m.dayNumber === day.dayNumber,
            );
            return (
              <section key={day.dayNumber} className="space-y-2">
                <div className="flex items-baseline justify-between px-1">
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-stone-800">
                    {day.label}
                    {day.eventDate ? ` · ${day.eventDate}` : ''}
                  </h2>
                  <span className="text-[11px] font-medium text-stone-400">
                    {day.startTime} – {day.endTime}
                  </span>
                </div>

                <div className="bg-white rounded-2xl border border-stone-200/80 divide-y divide-stone-100 overflow-hidden">
                  {dayMatches.map((m) => (
                    <div
                      key={m.globalOrder}
                      className="px-4 py-3.5 flex items-center gap-3"
                    >
                      <div className="w-12 shrink-0 text-center">
                        <p className="font-display text-sm font-bold text-[#0b1117] tabular-nums">
                          {m.scheduledTime}
                        </p>
                      </div>
                      <div className="w-px h-8 bg-stone-100 shrink-0" />
                      <div className="flex-1 min-w-0 space-y-1">
                        <p className="text-sm font-semibold text-[#0b1117]">
                          Equipo {m.homeSlot}
                        </p>
                        <p className="text-sm font-semibold text-[#0b1117]">
                          Equipo {m.awaySlot}
                        </p>
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-stone-300">
                        vs
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  const slotMap = new Map<number, TeamSlot>(
    detail.teamSlots.map((s) => [Number(s.slot_number), s]),
  );

  const getTeamLabel = (slotNumber: number) => {
    const slot = slotMap.get(slotNumber);
    if (!slot) return `Equipo ${slotNumber}`;
    if (bolilloMode || !slot.real_name) return slot.placeholder_name;
    return slot.real_name;
  };

  const getTeamColor = (slotNumber: number) => {
    return slotMap.get(slotNumber)?.color || '#10b981';
  };

  const openScoreModal = (m: MatchRecord) => {
    setEditingMatch(m);
    setHomeScore(m.home_score !== null ? String(m.home_score) : '');
    setAwayScore(m.away_score !== null ? String(m.away_score) : '');
    setNotes(m.notes || '');
  };

  const bumpScore = (
    current: string,
    setter: (v: string) => void,
    delta: number,
  ) => {
    const base = current.trim() === '' ? 0 : Number(current);
    const next = Math.max(0, (Number.isNaN(base) ? 0 : base) + delta);
    setter(String(next));
  };

  const handleScoreSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMatch) return;
    setSaving(true);
    try {
      const hs = homeScore.trim() === '' ? null : Number(homeScore);
      const as = awayScore.trim() === '' ? null : Number(awayScore);
      await onSaveScore(editingMatch.id, hs, as, notes);
      setEditingMatch(null);
    } finally {
      setSaving(false);
    }
  };

  const visibleDays = showAllDays
    ? detail.days
    : detail.days.filter((d) => Number(d.day_number) === selectedDay);

  const { audit } = detail;

  const hasRealTeams = detail.teamSlots.some(
    (s) => s.real_name && s.real_name.trim().length > 0,
  );

  return (
    <div className="space-y-4">
      {/* Day selector + compact PDF download */}
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {detail.days.map((day) => {
            const active =
              !showAllDays && Number(day.day_number) === selectedDay;
            return (
              <button
                key={day.day_number}
                onClick={() => {
                  setShowAllDays(false);
                  setSelectedDay(Number(day.day_number));
                }}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'bg-[#0b1117] text-white shadow-sm'
                    : 'bg-white text-stone-600 border border-stone-200/80 active:bg-stone-100'
                }`}
              >
                {day.label}
                {day.event_date ? (
                  <span className="ml-1.5 font-normal opacity-70">
                    {day.event_date.slice(5)}
                  </span>
                ) : null}
              </button>
            );
          })}

          {detail.days.length > 1 && (
            <button
              onClick={() => setShowAllDays(true)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                showAllDays
                  ? 'bg-[#0b1117] text-white shadow-sm'
                  : 'bg-white text-stone-500 border border-stone-200/80 active:bg-stone-100'
              }`}
            >
              Todos
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {hasRealTeams && (
            <button
              type="button"
              onClick={() =>
                exportOfficialFixtureToPdf(
                  detail.tournament,
                  detail.days,
                  detail.matches,
                  detail.teamSlots,
                  true,
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-600 text-white text-[11px] font-bold shadow-xs"
              title="Descargar fixture oficial en PDF con equipos asignados"
            >
              <FileDown className="h-3.5 w-3.5" />
              PDF Equipos
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              exportOfficialFixtureToPdf(
                detail.tournament,
                detail.days,
                detail.matches,
                detail.teamSlots,
                false,
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-stone-200 text-stone-700 text-[11px] font-bold shadow-xs"
            title="Descargar fixture en PDF en modo bolillos (sin equipos)"
          >
            <FileDown className="h-3.5 w-3.5 text-emerald-600" />
            PDF{hasRealTeams ? ' Bolillos' : ''}
          </button>
        </div>
      </div>

      {/* Matches list */}
      <div className="space-y-5">
        {visibleDays.map((day) => {
          const dayMatches = detail.matches.filter(
            (m) => Number(m.day_number) === Number(day.day_number),
          );
          return (
            <section key={day.day_number} className="space-y-2.5">
              <div className="flex items-baseline justify-between px-1">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-stone-800">
                  {day.label}
                  {day.event_date ? ` · ${day.event_date}` : ''}
                </h2>
                <span className="text-[11px] font-medium text-stone-400">
                  {day.start_time} – {day.end_time}
                </span>
              </div>

              <div className="bg-white rounded-2xl border border-stone-200/80 divide-y divide-stone-100 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                {dayMatches.map((m) => {
                  const isFirst = Number(m.order_in_day) === 1;
                  const isPlayed =
                    m.status === 'played' &&
                    m.home_score !== null &&
                    m.away_score !== null;
                  const homeWon =
                    isPlayed && Number(m.home_score) > Number(m.away_score);
                  const awayWon =
                    isPlayed && Number(m.away_score) > Number(m.home_score);

                  return (
                    <div
                      key={m.id}
                      className="px-3.5 sm:px-5 py-3.5 flex items-center gap-3"
                    >
                      <div className="w-12 sm:w-14 shrink-0 text-center">
                        <p className="font-display text-sm font-bold text-[#0b1117] tabular-nums">
                          {m.scheduled_time}
                        </p>
                        {isAdmin && isFirst && (
                          <span
                            title="Primer partido del día"
                            className="inline-flex items-center justify-center text-amber-500 mt-0.5"
                          >
                            <Sunrise className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>

                      <div className="w-px h-9 bg-stone-100 shrink-0" />

                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{
                                backgroundColor: getTeamColor(
                                  Number(m.home_slot),
                                ),
                              }}
                            />
                            <span
                              className={`text-sm truncate ${
                                homeWon
                                  ? 'font-extrabold text-[#0b1117]'
                                  : isPlayed
                                    ? 'font-medium text-stone-500'
                                    : 'font-semibold text-[#0b1117]'
                              }`}
                            >
                              {getTeamLabel(Number(m.home_slot))}
                            </span>
                          </div>
                          {isPlayed && (
                            <span
                              className={`font-display text-sm tabular-nums ${
                                homeWon
                                  ? 'font-bold text-emerald-600'
                                  : 'font-semibold text-stone-400'
                              }`}
                            >
                              {m.home_score}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{
                                backgroundColor: getTeamColor(
                                  Number(m.away_slot),
                                ),
                              }}
                            />
                            <span
                              className={`text-sm truncate ${
                                awayWon
                                  ? 'font-extrabold text-[#0b1117]'
                                  : isPlayed
                                    ? 'font-medium text-stone-500'
                                    : 'font-semibold text-[#0b1117]'
                              }`}
                            >
                              {getTeamLabel(Number(m.away_slot))}
                            </span>
                          </div>
                          {isPlayed && (
                            <span
                              className={`font-display text-sm tabular-nums ${
                                awayWon
                                  ? 'font-bold text-emerald-600'
                                  : 'font-semibold text-stone-400'
                              }`}
                            >
                              {m.away_score}
                            </span>
                          )}
                        </div>

                        {m.notes && (
                          <p className="text-[11px] text-stone-400 truncate">
                            {m.notes}
                          </p>
                        )}
                      </div>

                      {isAdmin ? (
                        <button
                          onClick={() => openScoreModal(m)}
                          className="shrink-0 p-2.5 rounded-xl bg-stone-100 text-stone-700 active:bg-emerald-100 active:text-emerald-800 transition-colors no-print"
                          title="Editar marcador"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                      ) : !isPlayed ? (
                        <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-stone-300">
                          vs
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Admin-only constraint audit */}
      {isAdmin && (
        <section className="bg-white rounded-2xl border border-stone-200/80 p-4 space-y-3 no-print">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span className="text-xs font-bold text-stone-800">
                Auditoría de restricciones (Admin)
              </span>
            </div>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 text-xs font-semibold text-stone-700"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimir
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${
                audit.firstOfDayViolations === 0
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {audit.firstOfDayViolations === 0 ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <AlertTriangle className="h-3 w-3" />
              )}
              Apertura única:{' '}
              {audit.firstOfDayViolations === 0
                ? 'OK'
                : `${audit.firstOfDayViolations} rep.`}
            </span>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${
                audit.consecutiveViolations === 0
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-red-50 text-red-700'
              }`}
            >
              {audit.consecutiveViolations === 0 ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <AlertTriangle className="h-3 w-3" />
              )}
              Sin seguidos:{' '}
              {audit.consecutiveViolations === 0
                ? 'OK'
                : audit.consecutiveViolations}
            </span>

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-100 text-stone-700">
              Descanso ≥ 2: {audit.twoOrMoreRestPct}%
            </span>
          </div>

          <button
            onClick={() => setShowTeamAudit((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 active:text-stone-900"
          >
            {showTeamAudit ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
            {showTeamAudit ? 'Ocultar detalle' : 'Ver detalle por bolillo'}
          </button>

          {showTeamAudit && (
            <div className="overflow-x-auto -mx-4 px-4">
              <table className="w-full text-xs text-left border-collapse min-w-[420px]">
                <thead>
                  <tr className="bg-stone-50 text-stone-500 border-y border-stone-200">
                    <th className="py-2 px-2">Equipo</th>
                    <th className="py-2 px-2 text-center">Apertura</th>
                    <th className="py-2 px-2 text-center">Seguidos</th>
                    <th className="py-2 px-2 text-center">Desc. mín.</th>
                    {detail.days.map((d) => (
                      <th key={d.day_number} className="py-2 px-2 text-center">
                        {d.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {audit.perTeam.map((t) => (
                    <tr key={t.slotNumber}>
                      <td className="py-2 px-2 font-semibold text-stone-800">
                        {getTeamLabel(t.slotNumber)}
                      </td>
                      <td className="py-2 px-2 text-center text-stone-600">
                        {t.firstOfDayCount === 0
                          ? '—'
                          : `Día ${t.firstOfDayDays.join(', ')}`}
                      </td>
                      <td className="py-2 px-2 text-center font-semibold">
                        <span
                          className={
                            t.consecutiveViolations === 0
                              ? 'text-emerald-600'
                              : 'text-red-600'
                          }
                        >
                          {t.consecutiveViolations}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-center text-stone-600">
                        {t.minSameDayRest === null
                          ? '1/día'
                          : `${t.minSameDayRest} part.`}
                      </td>
                      {detail.days.map((d) => (
                        <td
                          key={d.day_number}
                          className="py-2 px-2 text-center text-stone-500"
                        >
                          {t.matchesPerDay[d.day_number] ?? 0}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Score Modal */}
      {editingMatch && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-[#0b1117]">
                  Registrar Marcador
                </h3>
                <p className="text-xs text-stone-500">
                  Día {editingMatch.day_number} · {editingMatch.scheduled_time}
                </p>
              </div>
              <button
                onClick={() => setEditingMatch(null)}
                className="p-2 rounded-xl text-stone-400 active:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleScoreSubmit} className="p-5 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-stone-700 text-center truncate">
                    {getTeamLabel(Number(editingMatch.home_slot))}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => bumpScore(homeScore, setHomeScore, -1)}
                      className="h-11 w-10 rounded-xl bg-stone-100 flex items-center justify-center active:bg-stone-200"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={homeScore}
                      onChange={(e) =>
                        setHomeScore(e.target.value.replace(/\D/g, '').slice(0, 3))
                      }
                      placeholder="0"
                      className="w-full h-11 text-center font-display text-xl font-bold border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => bumpScore(homeScore, setHomeScore, 1)}
                      className="h-11 w-10 rounded-xl bg-stone-100 flex items-center justify-center active:bg-stone-200"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-stone-700 text-center truncate">
                    {getTeamLabel(Number(editingMatch.away_slot))}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => bumpScore(awayScore, setAwayScore, -1)}
                      className="h-11 w-10 rounded-xl bg-stone-100 flex items-center justify-center active:bg-stone-200"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={awayScore}
                      onChange={(e) =>
                        setAwayScore(e.target.value.replace(/\D/g, '').slice(0, 3))
                      }
                      placeholder="0"
                      className="w-full h-11 text-center font-display text-xl font-bold border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => bumpScore(awayScore, setAwayScore, 1)}
                      className="h-11 w-10 rounded-xl bg-stone-100 flex items-center justify-center active:bg-stone-200"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                  Nota (opcional)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Cancha, penales, W.O..."
                  className="w-full px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 pb-2">
                <button
                  type="button"
                  onClick={() => {
                    setHomeScore('');
                    setAwayScore('');
                  }}
                  className="text-xs font-semibold text-stone-400 active:text-red-600 py-2"
                >
                  Limpiar
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingMatch(null)}
                    className="px-4 py-2.5 text-sm font-semibold text-stone-600 active:bg-stone-100 rounded-xl"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2.5 text-sm font-bold bg-[#0b1117] active:bg-stone-800 text-white rounded-xl disabled:opacity-60"
                  >
                    {saving ? 'Guardando...' : 'Guardar'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
