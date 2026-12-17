import { useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  Minus,
  Plus,
  Printer,
  ShieldCheck,
  Sunrise,
  X,
} from 'lucide-react';
import type {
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
  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all');
  const [showTeamAudit, setShowTeamAudit] = useState(false);
  const [editingMatch, setEditingMatch] = useState<MatchRecord | null>(null);
  const [homeScore, setHomeScore] = useState('');
  const [awayScore, setAwayScore] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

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
    return slotMap.get(slotNumber)?.color || '#2563eb';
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

  const visibleDays =
    selectedDay === 'all'
      ? detail.days
      : detail.days.filter((d) => Number(d.day_number) === selectedDay);

  const { audit } = detail;

  return (
    <div className="space-y-5">
      {/* Constraint verification card */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900">
              Restricciones del rol de partidos
            </h2>
            <p className="text-xs text-slate-500">
              {audit.totalMatches} partidos · {detail.days.length} jornada(s) ·{' '}
              {detail.tournament.team_count} equipos
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
              audit.firstOfDayViolations === 0
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}
          >
            {audit.firstOfDayViolations === 0 ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" />
            )}
            Apertura única:{' '}
            {audit.firstOfDayViolations === 0
              ? 'OK'
              : `${audit.firstOfDayViolations} rep.`}
          </span>

          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
              audit.consecutiveViolations === 0
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            {audit.consecutiveViolations === 0 ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" />
            )}
            Sin seguidos:{' '}
            {audit.consecutiveViolations === 0
              ? 'OK'
              : audit.consecutiveViolations}
          </span>

          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200">
            Descanso ≥ 2: {audit.twoOrMoreRestPct}%
          </span>
        </div>

        {audit.warnings.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-3.5 py-2.5 text-xs space-y-1">
            {audit.warnings.map((w, i) => (
              <p key={i}>• {w}</p>
            ))}
          </div>
        )}

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 no-print">
          <button
            onClick={() => setShowTeamAudit((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 active:text-indigo-600 py-1"
          >
            {showTeamAudit ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
            {showTeamAudit ? 'Ocultar detalle' : 'Ver descansos por equipo'}
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 active:bg-slate-100"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir
          </button>
        </div>

        {showTeamAudit && (
          <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
            <table className="w-full text-xs text-left border-collapse min-w-[440px]">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-y border-slate-200">
                  <th className="py-2 px-2.5">Equipo</th>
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
              <tbody className="divide-y divide-slate-100">
                {audit.perTeam.map((t) => (
                  <tr key={t.slotNumber}>
                    <td className="py-2 px-2.5 font-semibold text-slate-800">
                      {getTeamLabel(t.slotNumber)}
                    </td>
                    <td className="py-2 px-2 text-center">
                      {t.firstOfDayCount === 0
                        ? '—'
                        : `Día ${t.firstOfDayDays.join(', ')}`}
                    </td>
                    <td className="py-2 px-2 text-center">
                      <span
                        className={
                          t.consecutiveViolations === 0
                            ? 'text-emerald-600 font-semibold'
                            : 'text-red-600 font-bold'
                        }
                      >
                        {t.consecutiveViolations}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-center">
                      {t.minSameDayRest === null
                        ? '1/día'
                        : `${t.minSameDayRest} part.`}
                    </td>
                    {detail.days.map((d) => (
                      <td
                        key={d.day_number}
                        className="py-2 px-2 text-center text-slate-600"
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

      {/* Swipeable day filter pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 no-print">
        <button
          onClick={() => setSelectedDay('all')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
            selectedDay === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-600'
          }`}
        >
          Todas ({detail.matches.length})
        </button>
        {detail.days.map((day) => (
          <button
            key={day.day_number}
            onClick={() => setSelectedDay(Number(day.day_number))}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
              selectedDay === Number(day.day_number)
                ? 'bg-indigo-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            {day.label} ({day.match_count})
          </button>
        ))}
      </div>

      {/* Matches grouped by day — mobile-first cards */}
      <div className="space-y-5">
        {visibleDays.map((day) => {
          const dayMatches = detail.matches.filter(
            (m) => Number(m.day_number) === Number(day.day_number),
          );
          return (
            <section
              key={day.day_number}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-emerald-400 shrink-0" />
                  <div>
                    <h3 className="font-bold text-sm sm:text-base leading-tight">
                      {day.label}
                      {day.event_date ? ` · ${day.event_date}` : ''}
                    </h3>
                    <p className="text-[11px] text-slate-300">
                      {dayMatches.length} encuentro(s)
                    </p>
                  </div>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs bg-white/10 px-2.5 py-1 rounded-lg">
                  <Clock className="h-3.5 w-3.5 text-emerald-300" />
                  <span>
                    {day.start_time} – {day.end_time}
                  </span>
                </div>
              </div>

              {dayMatches.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Sin partidos asignados en esta jornada.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {dayMatches.map((m) => {
                    const isFirst = Number(m.order_in_day) === 1;
                    return (
                      <div key={m.id} className="p-4 sm:px-5 space-y-3">
                        {/* Top meta row */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 text-slate-900 font-mono font-extrabold text-sm">
                              {m.scheduled_time}
                            </span>
                            <span className="text-xs font-semibold text-slate-500">
                              Partido #{m.order_in_day}
                            </span>
                            {isFirst && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                                <Sunrise className="h-3 w-3" />
                                Apertura
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 no-print">
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                                m.status === 'played'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {m.status === 'played' ? 'Finalizado' : 'Pendiente'}
                            </span>
                            {isAdmin && (
                              <button
                                onClick={() => openScoreModal(m)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-50 active:bg-indigo-100"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                Marcador
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Matchup row */}
                        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5 bg-slate-50/80 rounded-xl px-3 py-2.5">
                          <div className="flex items-center justify-end gap-2 text-right min-w-0">
                            <span className="font-bold text-slate-900 text-sm sm:text-base truncate">
                              {getTeamLabel(Number(m.home_slot))}
                            </span>
                            <span
                              className="h-3 w-3 rounded-full shrink-0"
                              style={{
                                backgroundColor: getTeamColor(
                                  Number(m.home_slot),
                                ),
                              }}
                            />
                          </div>

                          <div className="px-3 py-1 rounded-lg bg-white border border-slate-200 text-slate-900 font-extrabold text-sm min-w-[64px] text-center tabular-nums">
                            {m.status === 'played' &&
                            m.home_score !== null &&
                            m.away_score !== null
                              ? `${m.home_score} - ${m.away_score}`
                              : 'vs'}
                          </div>

                          <div className="flex items-center justify-start gap-2 text-left min-w-0">
                            <span
                              className="h-3 w-3 rounded-full shrink-0"
                              style={{
                                backgroundColor: getTeamColor(
                                  Number(m.away_slot),
                                ),
                              }}
                            />
                            <span className="font-bold text-slate-900 text-sm sm:text-base truncate">
                              {getTeamLabel(Number(m.away_slot))}
                            </span>
                          </div>
                        </div>

                        {m.notes && (
                          <p className="text-xs text-slate-500 px-1">
                            Nota: {m.notes}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Touch-friendly Score Modal */}
      {editingMatch && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900">Registrar Marcador</h3>
                <p className="text-xs text-slate-500">
                  Día {editingMatch.day_number} · {editingMatch.scheduled_time}
                </p>
              </div>
              <button
                onClick={() => setEditingMatch(null)}
                className="p-2 rounded-xl text-slate-400 active:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleScoreSubmit} className="p-5 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 text-center truncate">
                    {getTeamLabel(Number(editingMatch.home_slot))}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => bumpScore(homeScore, setHomeScore, -1)}
                      className="h-11 w-10 rounded-xl bg-slate-100 flex items-center justify-center active:bg-slate-200"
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
                      className="w-full h-11 text-center text-xl font-extrabold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => bumpScore(homeScore, setHomeScore, 1)}
                      className="h-11 w-10 rounded-xl bg-slate-100 flex items-center justify-center active:bg-slate-200"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 text-center truncate">
                    {getTeamLabel(Number(editingMatch.away_slot))}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => bumpScore(awayScore, setAwayScore, -1)}
                      className="h-11 w-10 rounded-xl bg-slate-100 flex items-center justify-center active:bg-slate-200"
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
                      className="w-full h-11 text-center text-xl font-extrabold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => bumpScore(awayScore, setAwayScore, 1)}
                      className="h-11 w-10 rounded-xl bg-slate-100 flex items-center justify-center active:bg-slate-200"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Observaciones (opcional)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej. Cancha 1, ganado por W.O., etc."
                  className="w-full px-3.5 py-2.5 text-base sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 pb-2">
                <button
                  type="button"
                  onClick={() => {
                    setHomeScore('');
                    setAwayScore('');
                  }}
                  className="text-xs font-semibold text-slate-500 active:text-red-600 py-2"
                >
                  Limpiar
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingMatch(null)}
                    className="px-4 py-2.5 text-sm font-semibold text-slate-600 active:bg-slate-100 rounded-xl"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2.5 text-sm font-semibold bg-indigo-600 active:bg-indigo-700 text-white rounded-xl disabled:opacity-60"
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
