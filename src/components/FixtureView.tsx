import { useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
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
    <div className="space-y-6">
      {/* Constraint verification banner */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Verificación de restricciones del rol de partidos
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {audit.totalMatches} partidos distribuidos en {detail.days.length}{' '}
                jornada(s) · {detail.tournament.team_count} equipos
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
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
              Apertura única por equipo:{' '}
              {audit.firstOfDayViolations === 0
                ? 'Cumplida'
                : `${audit.firstOfDayViolations} repetida(s)`}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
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
              Sin partidos seguidos:{' '}
              {audit.consecutiveViolations === 0
                ? 'Cumplida'
                : `${audit.consecutiveViolations} seguido(s)`}
            </span>

            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200">
              Descanso ≥ 2 partidos: {audit.twoOrMoreRestPct}%
            </span>
          </div>
        </div>

        {audit.warnings.length > 0 && (
          <div className="mt-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-4 py-2.5 text-xs space-y-1">
            {audit.warnings.map((w, i) => (
              <p key={i}>• {w}</p>
            ))}
          </div>
        )}

        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between no-print">
          <button
            onClick={() => setShowTeamAudit((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600"
          >
            {showTeamAudit ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
            {showTeamAudit
              ? 'Ocultar detalle por bolillo'
              : 'Ver detalle de descansos y aperturas por equipo'}
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir rol
          </button>
        </div>

        {showTeamAudit && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-y border-slate-200">
                  <th className="py-2 px-3">Equipo / Bolillo</th>
                  <th className="py-2 px-3 text-center">1.er partido del día</th>
                  <th className="py-2 px-3 text-center">Partidos seguidos</th>
                  <th className="py-2 px-3 text-center">Descanso mín. mismo día</th>
                  {detail.days.map((d) => (
                    <th key={d.day_number} className="py-2 px-3 text-center">
                      {d.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {audit.perTeam.map((t) => (
                  <tr key={t.slotNumber}>
                    <td className="py-2 px-3 font-semibold text-slate-800">
                      {getTeamLabel(t.slotNumber)}
                    </td>
                    <td className="py-2 px-3 text-center">
                      {t.firstOfDayCount === 0
                        ? 'Ninguno'
                        : `Día ${t.firstOfDayDays.join(', ')}`}
                    </td>
                    <td className="py-2 px-3 text-center">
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
                    <td className="py-2 px-3 text-center">
                      {t.minSameDayRest === null
                        ? '1 partido/día'
                        : `${t.minSameDayRest} partido(s)`}
                    </td>
                    {detail.days.map((d) => (
                      <td
                        key={d.day_number}
                        className="py-2 px-3 text-center text-slate-600"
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

      {/* Day filter pills */}
      <div className="flex items-center gap-2 flex-wrap no-print">
        <button
          onClick={() => setSelectedDay('all')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
            selectedDay === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Todas las jornadas ({detail.matches.length})
        </button>
        {detail.days.map((day) => (
          <button
            key={day.day_number}
            onClick={() => setSelectedDay(Number(day.day_number))}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
              selectedDay === Number(day.day_number)
                ? 'bg-indigo-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {day.label} ({day.match_count})
          </button>
        ))}
      </div>

      {/* Matches grouped by day */}
      <div className="space-y-6">
        {visibleDays.map((day) => {
          const dayMatches = detail.matches.filter(
            (m) => Number(m.day_number) === Number(day.day_number),
          );
          return (
            <section
              key={day.day_number}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
            >
              <div className="px-5 py-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <CalendarDays className="h-5 w-5 text-emerald-400" />
                  <div>
                    <h3 className="font-bold text-base leading-tight">
                      {day.label}
                      {day.event_date ? ` · ${day.event_date}` : ''}
                    </h3>
                    <p className="text-xs text-slate-300">
                      {dayMatches.length} encuentro(s) programados
                    </p>
                  </div>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs bg-white/10 px-3 py-1.5 rounded-lg">
                  <Clock className="h-3.5 w-3.5 text-emerald-300" />
                  <span>
                    Inicio {day.start_time} · Fin estimado {day.end_time}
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
                      <div
                        key={m.id}
                        className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-[155px]">
                          <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-slate-100 text-slate-900 font-mono font-bold text-sm">
                            {m.scheduled_time}
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-slate-500">
                              Partido #{m.order_in_day}
                            </p>
                            {isFirst && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full mt-0.5">
                                <Sunrise className="h-3 w-3" />
                                Apertura del día
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                          <div className="flex items-center justify-end gap-2 text-right">
                            <span className="font-semibold text-slate-900 text-sm sm:text-base">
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

                          <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-900 font-bold text-sm min-w-[74px] text-center tabular-nums">
                            {m.status === 'played' &&
                            m.home_score !== null &&
                            m.away_score !== null
                              ? `${m.home_score} - ${m.away_score}`
                              : 'vs'}
                          </div>

                          <div className="flex items-center justify-start gap-2 text-left">
                            <span
                              className="h-3 w-3 rounded-full shrink-0"
                              style={{
                                backgroundColor: getTeamColor(
                                  Number(m.away_slot),
                                ),
                              }}
                            />
                            <span className="font-semibold text-slate-900 text-sm sm:text-base">
                              {getTeamLabel(Number(m.away_slot))}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 min-w-[130px] no-print">
                          <span
                            className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                              m.status === 'played'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {m.status === 'played' ? 'Finalizado' : 'Programado'}
                          </span>
                          {isAdmin && (
                            <button
                              onClick={() => openScoreModal(m)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition-colors"
                              title="Registrar o editar marcador"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Marcador
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Score Modal */}
      {editingMatch && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900">Registrar Marcador</h3>
                <p className="text-xs text-slate-500">
                  Día {editingMatch.day_number} · {editingMatch.scheduled_time}
                </p>
              </div>
              <button
                onClick={() => setEditingMatch(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleScoreSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 truncate">
                    {getTeamLabel(Number(editingMatch.home_slot))}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={homeScore}
                    onChange={(e) => setHomeScore(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2.5 text-center text-lg font-bold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 truncate">
                    {getTeamLabel(Number(editingMatch.away_slot))}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={awayScore}
                    onChange={(e) => setAwayScore(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2.5 text-center text-lg font-bold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Observaciones (opcional)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej. Cancha 1, ganado por W.O., etc."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setHomeScore('');
                    setAwayScore('');
                  }}
                  className="text-xs font-medium text-slate-500 hover:text-red-600"
                >
                  Limpiar marcador
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingMatch(null)}
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl disabled:opacity-60"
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
