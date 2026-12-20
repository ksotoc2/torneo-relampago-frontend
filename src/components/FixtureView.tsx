import { useEffect, useState } from 'react';
import {
  Clock,
  Edit3,
  FileDown,
  Lock,
  Minus,
  Plus,
  Radio,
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
      dayNumber?: number;
      scheduledTime?: string;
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
  isLive: boolean;
}> = [
  { value: 'scheduled', label: 'Programado', isLive: false },
  { value: 'first_half', label: '1.er Tiempo', isLive: true },
  { value: 'halftime', label: 'Entretiempo', isLive: true },
  { value: 'second_half', label: '2.do Tiempo', isLive: true },
  { value: 'played', label: 'Finalizado', isLive: false },
];

function isLiveStatus(status: MatchStatus): boolean {
  return (
    status === 'first_half' ||
    status === 'halftime' ||
    status === 'second_half'
  );
}

function getStatusLabel(status: MatchStatus): string {
  return STATUS_OPTIONS.find((s) => s.value === status)?.label || 'Programado';
}

export default function FixtureView({
  detail,
  bolilloMode,
  isAdmin,
  onSaveMatch,
}: FixtureViewProps) {
  const lockedOptions = detail.fixtureOptions.filter((o) => o.is_locked);
  const hasOfficialFixture = detail.matches.length > 0;
  const hasAssignedDays = detail.matches.some((m) => Number(m.day_number) > 0);

  const [selectedLockedId, setSelectedLockedId] = useState<number | null>(
    lockedOptions.length > 0 ? Number(lockedOptions[0].id) : null,
  );
  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all');

  // Admin match edit modal state (Day + Manual Time + Live Status + Score)
  const [editingMatch, setEditingMatch] = useState<MatchRecord | null>(null);
  const [matchDay, setMatchDay] = useState<number>(0);
  const [matchTime, setMatchTime] = useState<string>('');
  const [matchStatus, setMatchStatus] = useState<MatchStatus>('scheduled');
  const [homeScore, setHomeScore] = useState('');
  const [awayScore, setAwayScore] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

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

  // Pre-draw view of locked fixture options (single flat list)
  if (!hasOfficialFixture) {
    if (lockedOptions.length === 0) {
      return (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center space-y-2 shadow-sm animate-fade-up">
          <p className="font-display text-base font-bold text-slate-900">
            Fixture en preparación
          </p>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">
            La organización está definiendo las opciones de fixture. Pronto
            podrás ver el rol de partidos aquí.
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 text-[11px] font-extrabold shrink-0 shadow-xs"
              >
                <FileDown className="h-3.5 w-3.5" />
                PDF
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500">
            Elige la cantidad de equipos para ver la lista de cruces prevista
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
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden shadow-sm">
          {activeOption.matches_data.map((m, idx) => (
            <div
              key={m.globalOrder}
              className="px-4 py-3.5 flex items-center gap-3 hover:bg-orange-50/30 transition-colors"
            >
              <span className="font-display text-xs font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded-lg tabular-nums w-10 text-center shrink-0">
                #{idx + 1}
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
    setMatchDay(Number(m.day_number) || 0);
    setMatchTime(m.scheduled_time || '');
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
        dayNumber: matchDay,
        scheduledTime: matchTime.trim(),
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
  const hasRealTeams = detail.teamSlots.some(
    (s) => s.real_name && s.real_name.trim().length > 0,
  );
  const totalDays = Math.max(
    Number(detail.tournament.days_count) || 1,
    detail.days.length,
  );
  const dayOptions = Array.from({ length: totalDays }, (_, i) => i + 1);

  const renderMatchCard = (m: MatchRecord, idx: number) => {
    const live = isLiveStatus(m.status);
    const played = m.status === 'played';
    const hasScore =
      (live || played) && m.home_score !== null && m.away_score !== null;
    const homeWon =
      played && hasScore && Number(m.home_score) > Number(m.away_score);
    const awayWon =
      played && hasScore && Number(m.away_score) > Number(m.home_score);
    const leftBadge = m.scheduled_time?.trim()
      ? m.scheduled_time.trim()
      : `#${m.global_order}`;

    return (
      <div
        key={m.id}
        style={{ animationDelay: `${Math.min(idx * 30, 220)}ms` }}
        className={`rounded-2xl bg-white px-3.5 sm:px-4 py-3.5 transition-all duration-200 animate-fade-up ${
          live
            ? 'border-2 border-orange-400 shadow-[0_6px_22px_rgba(249,115,22,0.18)]'
            : 'border border-slate-200/80 shadow-xs hover:border-orange-200 hover:shadow-md'
        }`}
      >
        {(live || played) && (
          <div className="flex items-center justify-between mb-2">
            {live ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
                {getStatusLabel(m.status)}
              </span>
            ) : (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wider">
                Finalizado
              </span>
            )}
            {live && (
              <span className="text-[10px] font-bold text-orange-600 uppercase">
                En vivo
              </span>
            )}
          </div>
        )}

        <div className="flex items-center gap-2.5 sm:gap-3">
          <span className="font-display text-xs sm:text-sm font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded-lg tabular-nums min-w-[46px] text-center shrink-0">
            {leftBadge}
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
                style={{ backgroundColor: getTeamColor(Number(m.home_slot)) }}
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
              {hasScore ? `${m.home_score} - ${m.away_score}` : 'vs'}
            </div>

            <div className="flex items-center justify-start gap-1.5 min-w-0">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: getTeamColor(Number(m.away_slot)) }}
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
              title="Editar hora, día, estado en vivo y marcador"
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
  };

  // Build grouped sections when days are assigned, or a single flat section when none are assigned yet
  const sections: Array<{ key: string; title: string; matches: MatchRecord[] }> =
    [];

  if (!hasAssignedDays) {
    sections.push({
      key: 'all',
      title: `Rol de Partidos (${detail.matches.length})`,
      matches: detail.matches,
    });
  } else {
    for (const d of dayOptions) {
      if (selectedDay !== 'all' && selectedDay !== d) continue;
      const dayMatches = detail.matches.filter(
        (m) => Number(m.day_number) === d,
      );
      if (dayMatches.length > 0) {
        const dayObj = detail.days.find((x) => Number(x.day_number) === d);
        sections.push({
          key: `day-${d}`,
          title: dayObj?.label || `Día ${d}`,
          matches: dayMatches,
        });
      }
    }
    if (selectedDay === 'all' || selectedDay === 0) {
      const unassigned = detail.matches.filter(
        (m) => Number(m.day_number) === 0,
      );
      if (unassigned.length > 0) {
        sections.push({
          key: 'day-0',
          title: 'Por programar',
          matches: unassigned,
        });
      }
    }
  }

  return (
    <div className="space-y-5">
      {/* Live Broadcast Spotlight Banner */}
      {liveMatches.length > 0 && (
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0a0f18] via-[#171923] to-[#2b1407] text-white p-4 sm:p-5 shadow-[0_12px_32px_rgba(249,115,22,0.22)] border border-orange-500/30 animate-fade-up">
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
            {liveMatches.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl bg-white/5 border border-white/10 px-3.5 py-3 space-y-2"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-orange-300 uppercase tracking-wider">
                    <Radio className="h-3 w-3 animate-pulse" />
                    {getStatusLabel(m.status)}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">
                      {Number(m.day_number) > 0 ? `Día ${m.day_number}` : `#${m.global_order}`}
                      {m.scheduled_time ? ` · ${m.scheduled_time}` : ''}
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
            ))}
          </div>
        </section>
      )}

      {/* Top toolbar: Day filter pills (only if days assigned) + Admin PDF buttons */}
      {(hasAssignedDays || isAdmin) && (
        <div className="flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {hasAssignedDays && (
              <>
                <button
                  onClick={() => setSelectedDay('all')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-all ${
                    selectedDay === 'all'
                      ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 shadow-sm'
                      : 'bg-white text-slate-600 border border-slate-200/80'
                  }`}
                >
                  Todos
                </button>
                {dayOptions.map((d) => {
                  const count = detail.matches.filter(
                    (m) => Number(m.day_number) === d,
                  ).length;
                  if (count === 0) return null;
                  return (
                    <button
                      key={d}
                      onClick={() => setSelectedDay(d)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-all ${
                        selectedDay === d
                          ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 shadow-sm'
                          : 'bg-white text-slate-600 border border-slate-200/80'
                      }`}
                    >
                      Día {d} ({count})
                    </button>
                  );
                })}
              </>
            )}
          </div>

          {isAdmin && (
            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 text-[11px] font-extrabold shadow-xs"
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-[11px] font-bold shadow-xs"
              >
                <FileDown className="h-3.5 w-3.5 text-orange-500" />
                PDF{hasRealTeams ? ' Bolillos' : ''}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Match list sections */}
      <div className="space-y-5">
        {sections.map((sec) => (
          <section key={sec.key} className="space-y-2.5">
            <div className="flex items-baseline justify-between px-1">
              <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-slate-800">
                {sec.title}
              </h2>
              {isAdmin && !hasAssignedDays && (
                <span className="text-[11px] text-slate-500">
                  Toca el lápiz para asignar día y hora
                </span>
              )}
            </div>
            <div className="space-y-2.5">
              {sec.matches.map((m, idx) => renderMatchCard(m, idx))}
            </div>
          </section>
        ))}
      </div>

      {/* Admin Match Modal: Manual Day + Manual Time + Live Status + Score */}
      {editingMatch && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md max-h-[92vh] overflow-y-auto animate-modal-spring">
            <div className="px-5 py-4 bg-[#0b1117] text-white flex items-center justify-between sticky top-0 z-10">
              <div>
                <h3 className="font-display font-bold text-base">
                  Partido #{editingMatch.global_order}
                </h3>
                <p className="text-xs text-orange-300">
                  {getTeamLabel(Number(editingMatch.home_slot))} vs{' '}
                  {getTeamLabel(Number(editingMatch.away_slot))}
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
              {/* Manual Day & Time assignment */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  <Clock className="h-3.5 w-3.5 text-orange-500" />
                  Programación manual
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Día asignado
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setMatchDay(0)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        matchDay === 0
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                    >
                      Sin día
                    </button>
                    {dayOptions.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setMatchDay(d)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          matchDay === d
                            ? 'bg-orange-500 text-slate-950'
                            : 'bg-white border border-slate-200 text-slate-600'
                        }`}
                      >
                        Día {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Hora del partido (manual)
                    </label>
                    <input
                      type="time"
                      value={matchTime}
                      onChange={(e) => setMatchTime(e.target.value)}
                      className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                  {matchTime && (
                    <button
                      type="button"
                      onClick={() => setMatchTime('')}
                      className="px-3 py-2 text-xs font-semibold text-slate-500 bg-white border border-slate-200 rounded-xl"
                    >
                      Quitar
                    </button>
                  )}
                </div>
              </div>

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
                              : 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600'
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
                      className="h-12 w-11 rounded-xl bg-slate-100 flex items-center justify-center active:bg-slate-200"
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
                      className="h-12 w-11 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center active:bg-orange-200"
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
                      className="h-12 w-11 rounded-xl bg-slate-100 flex items-center justify-center active:bg-slate-200"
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
                      className="h-12 w-11 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center active:bg-orange-200"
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
                  className="px-5 py-2.5 text-sm font-extrabold bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 rounded-xl shadow-md disabled:opacity-60"
                >
                  {saving ? 'Guardando...' : 'Guardar partido'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
