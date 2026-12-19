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
  Radio,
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
  MatchStatus,
  TeamSlot,
  TournamentDetail,
} from '../types/tournament';

interface FixtureViewProps {
  detail: TournamentDetail;
  bolilloMode: boolean;
  isAdmin: boolean;
  onSaveMatch: (
    matchId: number,
    payload: {
      homeScore: number | null;
      awayScore: number | null;
      status: MatchStatus;
      notes: string;
    },
  ) => Promise<void>;
}

const STATUS_OPTIONS: Array<{
  value: MatchStatus;
  label: string;
  shortLabel: string;
  isLive: boolean;
}> = [
  {
    value: 'scheduled',
    label: 'Programado',
    shortLabel: 'Programado',
    isLive: false,
  },
  {
    value: 'first_half',
    label: '1.er Tiempo',
    shortLabel: '1.er T',
    isLive: true,
  },
  {
    value: 'halftime',
    label: 'Entretiempo',
    shortLabel: 'ET',
    isLive: true,
  },
  {
    value: 'second_half',
    label: '2.do Tiempo',
    shortLabel: '2.do T',
    isLive: true,
  },
  {
    value: 'played',
    label: 'Finalizado',
    shortLabel: 'Final',
    isLive: false,
  },
];

function isLiveStatus(status: MatchStatus): boolean {
  return (
    status === 'first_half' ||
    status === 'halftime' ||
    status === 'second_half'
  );
}

function getStatusMeta(status: MatchStatus) {
  return (
    STATUS_OPTIONS.find((s) => s.value === status) || STATUS_OPTIONS[0]
  );
}

export default function FixtureView({
  detail,
  bolilloMode,
  isAdmin,
  onSaveMatch,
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
  const [matchStatus, setMatchStatus] = useState<MatchStatus>('scheduled');
  const [homeScore, setHomeScore] = useState('');
  const [awayScore, setAwayScore] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (detail.days.length > 0) {
      setSelectedDay((prev) =>
        detail.days.some((d) => Number(d.day_number) === prev)
          ? prev
          : Number(detail.days[0].day_number),
      );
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

  // Pre-draw view of locked fixture options
  if (!hasOfficialFixture) {
    if (lockedOptions.length === 0) {
      return (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center space-y-2 shadow-sm animate-fade-up">
          <p className="font-display text-base font-bold text-slate-900">
            Fixture en preparación
          </p>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">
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
      <div className="space-y-4 animate-fade-up">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
              <Lock className="h-3.5 w-3.5 text-orange-500" />
              <span>Opciones de fixture fijadas para el sorteo</span>
            </div>
            {isAdmin && (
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 text-[11px] font-extrabold shrink-0 shadow-xs active:scale-95 transition-transform"
              >
                <FileDown className="h-3.5 w-3.5" />
                PDF
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500">
            Elige la cantidad de equipos para ver el rol de partidos previsto
            antes del sorteo de bolillos.
          </p>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {lockedOptions.map((opt) => {
              const active = Number(opt.id) === Number(activeOption.id);
              return (
                <button
                  key={opt.id}
                  onClick={() => setSelectedLockedId(Number(opt.id))}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                    active
                      ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-5">
          {activeOption.days_config.map((day, dIdx) => {
            const dayMatches = activeOption.matches_data.filter(
              (m) => m.dayNumber === day.dayNumber,
            );
            return (
              <section
                key={day.dayNumber}
                className="space-y-2.5 animate-fade-up"
                style={{ animationDelay: `${dIdx * 60}ms` }}
              >
                <div className="flex items-baseline justify-between px-1">
                  <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-slate-800">
                    {day.label}
                    {day.eventDate ? ` · ${day.eventDate}` : ''}
                  </h2>
                  <span className="text-[11px] font-semibold text-orange-600">
                    {day.startTime} – {day.endTime}
                  </span>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden shadow-sm">
                  {dayMatches.map((m) => (
                    <div
                      key={m.globalOrder}
                      className="px-4 py-3.5 flex items-center gap-3 hover:bg-orange-50/30 transition-colors"
                    >
                      <span className="font-display text-xs sm:text-sm font-bold text-slate-900 bg-slate-100 px-2 py-1 rounded-lg tabular-nums shrink-0">
                        {m.scheduledTime}
                      </span>
                      <div className="flex-1 min-w-0 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 text-right truncate">
                          Equipo {m.homeSlot}
                        </span>
                        <span className="text-[11px] font-extrabold uppercase text-orange-600 px-1.5">
                          vs
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-slate-900 text-left truncate">
                          Equipo {m.awaySlot}
                        </span>
                      </div>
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
    return slotMap.get(slotNumber)?.color || '#f97316';
  };

  const openScoreModal = (m: MatchRecord) => {
    setEditingMatch(m);
    setMatchStatus(m.status);
    setHomeScore(m.home_score !== null ? String(m.home_score) : '');
    setAwayScore(m.away_score !== null ? String(m.away_score) : '');
    setNotes(m.notes || '');
  };

  const handleStatusPick = (nextStatus: MatchStatus) => {
    setMatchStatus(nextStatus);
    if (nextStatus === 'scheduled') {
      setHomeScore('');
      setAwayScore('');
    } else if (homeScore.trim() === '' && awayScore.trim() === '') {
      setHomeScore('0');
      setAwayScore('0');
    }
  };

  const bumpScore = (
    current: string,
    setter: (v: string) => void,
    delta: number,
  ) => {
    const base = current.trim() === '' ? 0 : Number(current);
    const next = Math.max(0, (Number.isNaN(base) ? 0 : base) + delta);
    setter(String(next));
    if (matchStatus === 'scheduled') {
      setMatchStatus('first_half');
      if (setter === setHomeScore && awayScore.trim() === '') setAwayScore('0');
      if (setter === setAwayScore && homeScore.trim() === '') setHomeScore('0');
    }
  };

  const handleScoreSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMatch) return;
    setSaving(true);
    try {
      const hs =
        matchStatus === 'scheduled'
          ? null
          : homeScore.trim() === ''
            ? 0
            : Number(homeScore);
      const as =
        matchStatus === 'scheduled'
          ? null
          : awayScore.trim() === ''
            ? 0
            : Number(awayScore);

      await onSaveMatch(editingMatch.id, {
        homeScore: hs,
        awayScore: as,
        status: matchStatus,
        notes,
      });
      setEditingMatch(null);
    } finally {
      setSaving(false);
    }
  };

  const liveMatches = detail.matches.filter((m) => isLiveStatus(m.status));
  const visibleDays = showAllDays
    ? detail.days
    : detail.days.filter((d) => Number(d.day_number) === selectedDay);

  const { audit } = detail;
  const hasRealTeams = detail.teamSlots.some(
    (s) => s.real_name && s.real_name.trim().length > 0,
  );

  return (
    <div className="space-y-5">
      {/* Live Broadcast Spotlight Banner when any match is currently LIVE */}
      {liveMatches.length > 0 && (
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0a0f18] via-[#171923] to-[#2b1407] text-white p-4 sm:p-5 shadow-[0_12px_32px_rgba(249,115,22,0.22)] border border-orange-500/30 animate-fade-up">
          {/* Animated top orange light sweep */}
          <div className="absolute top-0 inset-x-0 h-1 bg-orange-500/20 overflow-hidden">
            <div className="h-full w-1/2 bg-gradient-to-r from-transparent via-orange-400 to-transparent animate-live-sweep" />
          </div>

          <div className="flex items-center justify-between mb-3">
            <div className="inline-flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-85" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-orange-500" />
              </span>
              <span className="font-display text-xs font-extrabold uppercase tracking-[0.14em] text-orange-400">
                En Vivo Ahora
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              Actualización automática
            </span>
          </div>

          <div className="space-y-3">
            {liveMatches.map((m) => {
              const meta = getStatusMeta(m.status);
              return (
                <div
                  key={m.id}
                  className="rounded-2xl bg-white/5 border border-white/10 px-3.5 py-3 space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-extrabold text-orange-300 uppercase tracking-wider">
                      <Radio className="h-3 w-3 animate-pulse" />
                      {meta.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">
                        Día {m.day_number} · {m.scheduled_time}
                      </span>
                      {isAdmin && (
                        <button
                          onClick={() => openScoreModal(m)}
                          className="px-2 py-0.5 rounded-lg bg-orange-500 text-slate-950 font-extrabold text-[10px] active:scale-95"
                        >
                          Actualizar
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                    <div className="flex items-center justify-end gap-2 min-w-0">
                      <span className="text-sm sm:text-base font-extrabold text-white text-right truncate">
                        {getTeamLabel(Number(m.home_slot))}
                      </span>
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0 ring-2 ring-white/20"
                        style={{
                          backgroundColor: getTeamColor(Number(m.home_slot)),
                        }}
                      />
                    </div>

                    <div className="px-3.5 py-1 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 font-display text-base sm:text-lg font-extrabold tabular-nums shadow-[0_0_16px_rgba(249,115,22,0.5)]">
                      {m.home_score ?? 0} - {m.away_score ?? 0}
                    </div>

                    <div className="flex items-center justify-start gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0 ring-2 ring-white/20"
                        style={{
                          backgroundColor: getTeamColor(Number(m.away_slot)),
                        }}
                      />
                      <span className="text-sm sm:text-base font-extrabold text-white text-left truncate">
                        {getTeamLabel(Number(m.away_slot))}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Day selector + Admin-only PDF buttons */}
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
                className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                  active
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 shadow-[0_4px_14px_rgba(249,115,22,0.35)]'
                    : 'bg-white text-slate-600 border border-slate-200/80 hover:border-orange-300 shadow-xs'
                }`}
              >
                {day.label}
                {day.event_date ? (
                  <span className="ml-1.5 font-semibold opacity-75">
                    {day.event_date.slice(5)}
                  </span>
                ) : null}
              </button>
            );
          })}

          {detail.days.length > 1 && (
            <button
              onClick={() => setShowAllDays(true)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                showAllDays
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 shadow-[0_4px_14px_rgba(249,115,22,0.35)]'
                  : 'bg-white text-slate-500 border border-slate-200/80 hover:border-orange-300 shadow-xs'
              }`}
            >
              Todos
            </button>
          )}
        </div>

        {isAdmin && (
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 text-[11px] font-extrabold shadow-xs active:scale-95"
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-[11px] font-bold shadow-xs active:scale-95"
            >
              <FileDown className="h-3.5 w-3.5 text-orange-500" />
              PDF{hasRealTeams ? ' Bolillos' : ''}
            </button>
          </div>
        )}
      </div>

      {/* Matches grouped by day */}
      <div className="space-y-5">
        {visibleDays.map((day, dIdx) => {
          const dayMatches = detail.matches.filter(
            (m) => Number(m.day_number) === Number(day.day_number),
          );
          return (
            <section
              key={day.day_number}
              className="space-y-2.5 animate-fade-up"
              style={{ animationDelay: `${dIdx * 60}ms` }}
            >
              <div className="flex items-baseline justify-between px-1">
                <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-slate-800">
                  {day.label}
                  {day.event_date ? ` · ${day.event_date}` : ''}
                </h2>
                <span className="text-[11px] font-bold text-orange-600">
                  {day.start_time} – {day.end_time}
                </span>
              </div>

              <div className="space-y-2.5">
                {dayMatches.map((m, idx) => {
                  const isFirst = Number(m.order_in_day) === 1;
                  const live = isLiveStatus(m.status);
                  const played = m.status === 'played';
                  const hasScore =
                    (live || played) &&
                    m.home_score !== null &&
                    m.away_score !== null;
                  const homeWon =
                    played &&
                    hasScore &&
                    Number(m.home_score) > Number(m.away_score);
                  const awayWon =
                    played &&
                    hasScore &&
                    Number(m.away_score) > Number(m.home_score);
                  const statusMeta = getStatusMeta(m.status);

                  return (
                    <div
                      key={m.id}
                      style={{ animationDelay: `${Math.min(idx * 35, 250)}ms` }}
                      className={`rounded-2xl bg-white px-3.5 sm:px-4 py-3.5 transition-all duration-200 animate-fade-up ${
                        live
                          ? 'border-2 border-orange-400 shadow-[0_6px_22px_rgba(249,115,22,0.18)]'
                          : 'border border-slate-200/80 shadow-xs hover:border-orange-200 hover:shadow-md'
                      }`}
                    >
                      {/* Top subtle status row when live or finished */}
                      {(live || played || (isAdmin && isFirst)) && (
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-1.5">
                            {live && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-xs">
                                <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
                                {statusMeta.label}
                              </span>
                            )}
                            {played && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wider">
                                Finalizado
                              </span>
                            )}
                            {isAdmin && isFirst && (
                              <span
                                title="Primer partido del día"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold"
                              >
                                <Sunrise className="h-3 w-3" />
                                Apertura
                              </span>
                            )}
                          </div>
                          {live && (
                            <span className="text-[10px] font-bold text-orange-600 uppercase">
                              En vivo
                            </span>
                          )}
                        </div>
                      )}

                      {/* Horizontal Equipo 1 vs Equipo 2 row */}
                      <div className="flex items-center gap-2.5 sm:gap-3">
                        <span className="font-display text-xs sm:text-sm font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded-lg tabular-nums shrink-0">
                          {m.scheduled_time}
                        </span>

                        <div className="flex-1 min-w-0 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                          <div className="flex items-center justify-end gap-1.5 min-w-0">
                            <span
                              className={`text-xs sm:text-sm text-right truncate ${
                                homeWon
                                  ? 'font-extrabold text-slate-950'
                                  : played
                                    ? 'font-medium text-slate-500'
                                    : 'font-bold text-slate-900'
                              }`}
                            >
                              {getTeamLabel(Number(m.home_slot))}
                            </span>
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{
                                backgroundColor: getTeamColor(
                                  Number(m.home_slot),
                                ),
                              }}
                            />
                          </div>

                          <div
                            className={`px-2.5 py-1 rounded-xl font-display text-xs sm:text-sm font-extrabold text-center tabular-nums shrink-0 ${
                              live
                                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 min-w-[54px] shadow-xs'
                                : played && hasScore
                                  ? 'bg-slate-900 text-white min-w-[54px]'
                                  : 'text-orange-600 uppercase text-[11px] px-1.5'
                            }`}
                          >
                            {hasScore
                              ? `${m.home_score} - ${m.away_score}`
                              : 'vs'}
                          </div>

                          <div className="flex items-center justify-start gap-1.5 min-w-0">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{
                                backgroundColor: getTeamColor(
                                  Number(m.away_slot),
                                ),
                              }}
                            />
                            <span
                              className={`text-xs sm:text-sm text-left truncate ${
                                awayWon
                                  ? 'font-extrabold text-slate-950'
                                  : played
                                    ? 'font-medium text-slate-500'
                                    : 'font-bold text-slate-900'
                              }`}
                            >
                              {getTeamLabel(Number(m.away_slot))}
                            </span>
                          </div>
                        </div>

                        {isAdmin && (
                          <button
                            onClick={() => openScoreModal(m)}
                            className="shrink-0 p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-orange-500 hover:text-white active:scale-95 transition-all no-print"
                            title="Control en vivo y marcador"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {m.notes && (
                        <p className="text-[11px] text-slate-400 mt-1.5 pl-14 truncate">
                          {m.notes}
                        </p>
                      )}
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
        <section className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-xs no-print">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-orange-600" />
              <span className="text-xs font-bold text-slate-800">
                Auditoría de restricciones (Admin)
              </span>
            </div>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimir
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${
                audit.firstOfDayViolations === 0
                  ? 'bg-orange-50 text-orange-700'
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
                  ? 'bg-orange-50 text-orange-700'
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

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
              Descanso ≥ 2: {audit.twoOrMoreRestPct}%
            </span>
          </div>

          <button
            onClick={() => setShowTeamAudit((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 active:text-slate-900"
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
                  <tr className="bg-slate-50 text-slate-500 border-y border-slate-200">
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
                <tbody className="divide-y divide-slate-100">
                  {audit.perTeam.map((t) => (
                    <tr key={t.slotNumber}>
                      <td className="py-2 px-2 font-semibold text-slate-800">
                        {getTeamLabel(t.slotNumber)}
                      </td>
                      <td className="py-2 px-2 text-center text-slate-600">
                        {t.firstOfDayCount === 0
                          ? '—'
                          : `Día ${t.firstOfDayDays.join(', ')}`}
                      </td>
                      <td className="py-2 px-2 text-center font-semibold">
                        <span
                          className={
                            t.consecutiveViolations === 0
                              ? 'text-orange-600'
                              : 'text-red-600'
                          }
                        >
                          {t.consecutiveViolations}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-center text-slate-600">
                        {t.minSameDayRest === null
                          ? '1/día'
                          : `${t.minSameDayRest} part.`}
                      </td>
                      {detail.days.map((d) => (
                        <td
                          key={d.day_number}
                          className="py-2 px-2 text-center text-slate-500"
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

      {/* Admin Live Status & Score Modal */}
      {editingMatch && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-modal-spring">
            <div className="px-5 py-4 bg-[#0b1117] text-white flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-base">
                  Control en Vivo y Marcador
                </h3>
                <p className="text-xs text-orange-300">
                  Día {editingMatch.day_number} · {editingMatch.scheduled_time}
                </p>
              </div>
              <button
                onClick={() => setEditingMatch(null)}
                className="p-2 rounded-xl text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleScoreSubmit} className="p-5 space-y-5">
              {/* 5-state Live Match Status selector */}
              <div className="space-y-2">
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Estado del partido
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {STATUS_OPTIONS.map((opt) => {
                    const active = matchStatus === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleStatusPick(opt.value)}
                        className={`px-3 py-2.5 rounded-xl text-xs font-extrabold transition-all active:scale-95 flex items-center justify-center gap-1.5 ${
                          active
                            ? opt.isLive
                              ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 shadow-sm'
                              : opt.value === 'played'
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-700 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                        }`}
                      >
                        {opt.isLive && active && (
                          <span className="h-2 w-2 rounded-full bg-slate-950 animate-ping" />
                        )}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Score Steppers */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 text-center truncate">
                    {getTeamLabel(Number(editingMatch.home_slot))}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => bumpScore(homeScore, setHomeScore, -1)}
                      className="h-12 w-11 rounded-xl bg-slate-100 flex items-center justify-center active:bg-slate-200 active:scale-95"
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
                      className="w-full h-12 text-center font-display text-2xl font-extrabold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                    <button
                      type="button"
                      onClick={() => bumpScore(homeScore, setHomeScore, 1)}
                      className="h-12 w-11 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center active:bg-orange-200 active:scale-95"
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
                      className="h-12 w-11 rounded-xl bg-slate-100 flex items-center justify-center active:bg-slate-200 active:scale-95"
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
                      className="w-full h-12 text-center font-display text-2xl font-extrabold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                    <button
                      type="button"
                      onClick={() => bumpScore(awayScore, setAwayScore, 1)}
                      className="h-12 w-11 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center active:bg-orange-200 active:scale-95"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Nota (opcional)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Cancha, penales, W.O..."
                  className="w-full px-3.5 py-2.5 text-base sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1 pb-2">
                <button
                  type="button"
                  onClick={() => setEditingMatch(null)}
                  className="px-4 py-2.5 text-sm font-bold text-slate-600 active:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 text-sm font-extrabold bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 rounded-xl shadow-md disabled:opacity-60 active:scale-95 transition-transform"
                >
                  {saving ? 'Guardando...' : 'Guardar estado'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
