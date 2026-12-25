import { useEffect, useState } from 'react';
import {
  Ban,
  CalendarDays,
  Clock,
  Edit3,
  FileDown,
  ListPlus,
  Lock,
  Minus,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import DayBuilderModal from './DayBuilderModal';
import {
  exportFixtureOptionToPdf,
  exportOfficialFixtureToPdf,
} from '../lib/fixturePdf';
import {
  distributeMatchesAcrossDays,
  previewPunctualTimes,
} from '../lib/schedulePreview';
import type {
  FixtureOptionRecord,
  MatchRecord,
  MatchStatus,
  TeamSlot,
  TournamentDetail,
} from '../types/tournament';

export interface ScheduleDayDraft {
  dayNumber: number;
  label: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  matchCount: number;
}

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
      homeYellowCards?: number;
      awayYellowCards?: number;
      homeRedCards?: number;
      awayRedCards?: number;
      status: MatchStatus;
      notes: string;
    },
  ) => Promise<void>;
  onApplySchedule: (
    days: Array<{
      dayNumber: number;
      label: string;
      eventDate?: string | null;
      startTime?: string;
      endTime?: string;
      matchCount: number;
    }>,
  ) => Promise<void>;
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

const STATUS_OPTIONS: Array<{
  value: MatchStatus;
  label: string;
}> = [
  { value: 'scheduled', label: 'Pendiente' },
  { value: 'played', label: 'Finalizado' },
  { value: 'suspended', label: 'Suspendido' },
];

export default function FixtureView({
  detail,
  bolilloMode,
  isAdmin,
  onSaveMatch,
  onApplySchedule,
  onAddManualMatch,
  onDrawDayMatches,
  onClearDayMatches,
  onDeleteMatch,
}: FixtureViewProps) {
  const lockedOptions = detail.fixtureOptions.filter((o) => o.is_locked);
  const hasOfficialFixture = detail.matches.length > 0;
  const hasAssignedDays = detail.matches.some((m) => Number(m.day_number) > 0);

  const [selectedLockedId, setSelectedLockedId] = useState<number | null>(
    lockedOptions.length > 0 ? Number(lockedOptions[0].id) : null,
  );
  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all');

  // Admin match edit modal state (Day + Time + Direct Result + Cards + Suspended)
  const [editingMatch, setEditingMatch] = useState<MatchRecord | null>(null);
  const [matchDay, setMatchDay] = useState<number>(0);
  const [matchTime, setMatchTime] = useState<string>('');
  const [matchStatus, setMatchStatus] = useState<MatchStatus>('scheduled');
  const [homeScore, setHomeScore] = useState('');
  const [awayScore, setAwayScore] = useState('');
  const [homeYellowCards, setHomeYellowCards] = useState(0);
  const [awayYellowCards, setAwayYellowCards] = useState(0);
  const [homeRedCards, setHomeRedCards] = useState(0);
  const [awayRedCards, setAwayRedCards] = useState(0);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Admin post-selection schedule modal state (matches per day + optional punctual times)
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [scheduleDays, setScheduleDays] = useState<ScheduleDayDraft[]>([]);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [savingSchedule, setSavingSchedule] = useState(false);

  // Admin day-by-day fixture builder modal (manual match or day draw)
  const [dayBuilderOpen, setDayBuilderOpen] = useState(false);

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
    const normalizedStatus: MatchStatus =
      m.status === 'suspended'
        ? 'suspended'
        : m.status === 'scheduled'
          ? 'scheduled'
          : 'played';
    setMatchStatus(normalizedStatus);
    setHomeScore(m.home_score !== null ? String(m.home_score) : '');
    setAwayScore(m.away_score !== null ? String(m.away_score) : '');
    setHomeYellowCards(Number(m.home_yellow_cards ?? 0));
    setAwayYellowCards(Number(m.away_yellow_cards ?? 0));
    setHomeRedCards(Number(m.home_red_cards ?? 0));
    setAwayRedCards(Number(m.away_red_cards ?? 0));
    setNotes(m.notes || '');
  };

  const handleStatusPick = (nextStatus: MatchStatus) => {
    setMatchStatus(nextStatus);
    if (nextStatus === 'scheduled') {
      setHomeScore('');
      setAwayScore('');
      setHomeYellowCards(0);
      setAwayYellowCards(0);
      setHomeRedCards(0);
      setAwayRedCards(0);
    } else if (nextStatus === 'suspended') {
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
    if (matchStatus !== 'played') {
      setMatchStatus('played');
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
        matchStatus === 'played'
          ? homeScore.trim() === ''
            ? 0
            : Number(homeScore)
          : null;
      const as =
        matchStatus === 'played'
          ? awayScore.trim() === ''
            ? 0
            : Number(awayScore)
          : null;

      await onSaveMatch(editingMatch.id, {
        dayNumber: matchDay,
        scheduledTime: matchTime.trim(),
        homeScore: hs,
        awayScore: as,
        homeYellowCards: matchStatus === 'scheduled' ? 0 : homeYellowCards,
        awayYellowCards: matchStatus === 'scheduled' ? 0 : awayYellowCards,
        homeRedCards: matchStatus === 'scheduled' ? 0 : homeRedCards,
        awayRedCards: matchStatus === 'scheduled' ? 0 : awayRedCards,
        status: matchStatus,
        notes,
      });
      setEditingMatch(null);
    } finally {
      setSaving(false);
    }
  };

  const openScheduleModal = () => {
    setScheduleError(null);
    const totalMatches = detail.matches.length;
    const baseDaysCount = Math.max(
      1,
      Math.min(7, Number(detail.tournament.days_count) || detail.days.length || 3),
    );
    const existingHasValidSum =
      detail.days.length > 0 &&
      detail.days.reduce((sum, d) => sum + Number(d.match_count || 0), 0) ===
        totalMatches;

    if (existingHasValidSum) {
      setScheduleDays(
        detail.days.map((d, idx) => {
          const isPlaceholder =
            d.start_time === '00:00' && d.end_time === '23:59';
          return {
            dayNumber: idx + 1,
            label: d.label || `Día ${idx + 1}`,
            eventDate: d.event_date || '',
            startTime: isPlaceholder ? '' : d.start_time || '',
            endTime: isPlaceholder ? '' : d.end_time || '',
            matchCount: Number(d.match_count || 0),
          };
        }),
      );
    } else {
      const dist = distributeMatchesAcrossDays(totalMatches, baseDaysCount);
      setScheduleDays(
        dist.map((cnt, idx) => {
          const existing = detail.days[idx];
          const isPlaceholder =
            !existing ||
            (existing.start_time === '00:00' && existing.end_time === '23:59');
          return {
            dayNumber: idx + 1,
            label: existing?.label || `Día ${idx + 1}`,
            eventDate: existing?.event_date || '',
            startTime: isPlaceholder ? '' : existing.start_time || '',
            endTime: isPlaceholder ? '' : existing.end_time || '',
            matchCount: cnt,
          };
        }),
      );
    }
    setScheduleModalOpen(true);
  };

  const handleScheduleDaysCount = (nextCount: number) => {
    const clamped = Math.max(1, Math.min(7, nextCount));
    const dist = distributeMatchesAcrossDays(detail.matches.length, clamped);
    setScheduleDays((prev) =>
      Array.from({ length: clamped }, (_, idx) => {
        const existing = prev[idx];
        return {
          dayNumber: idx + 1,
          label: existing?.label || `Día ${idx + 1}`,
          eventDate: existing?.eventDate || '',
          startTime: existing?.startTime || '',
          endTime: existing?.endTime || '',
          matchCount: dist[idx] ?? 0,
        };
      }),
    );
    setScheduleError(null);
  };

  const handleAutoDistribute = () => {
    const dist = distributeMatchesAcrossDays(
      detail.matches.length,
      scheduleDays.length,
    );
    setScheduleDays((prev) =>
      prev.map((d, idx) => ({ ...d, matchCount: dist[idx] ?? 0 })),
    );
    setScheduleError(null);
  };

  const updateScheduleDay = (
    idx: number,
    patch: Partial<ScheduleDayDraft>,
  ) => {
    setScheduleDays((prev) =>
      prev.map((d, i) => (i === idx ? { ...d, ...patch } : d)),
    );
    setScheduleError(null);
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const totalMatches = detail.matches.length;
    const assigned = scheduleDays.reduce((s, d) => s + d.matchCount, 0);
    if (assigned !== totalMatches) {
      setScheduleError(
        `Debes asignar exactamente ${totalMatches} partidos (actualmente tienes ${assigned}).`,
      );
      return;
    }
    for (const d of scheduleDays) {
      const hasStart = d.startTime.trim().length > 0;
      const hasEnd = d.endTime.trim().length > 0;
      if (hasStart !== hasEnd) {
        setScheduleError(
          `En ${d.label || `Día ${d.dayNumber}`}, ingresa hora de inicio y fin, o deja ambas vacías para horario manual.`,
        );
        return;
      }
      if (hasStart && hasEnd && d.matchCount > 0) {
        const times = previewPunctualTimes(
          d.startTime.trim(),
          d.endTime.trim(),
          d.matchCount,
        );
        if (times.length === 0) {
          setScheduleError(
            `En ${d.label || `Día ${d.dayNumber}`}, la hora de fin debe ser posterior a la hora de inicio.`,
          );
          return;
        }
      }
    }

    setSavingSchedule(true);
    setScheduleError(null);
    try {
      await onApplySchedule(
        scheduleDays.map((d, idx) => ({
          dayNumber: idx + 1,
          label: d.label.trim() || `Día ${idx + 1}`,
          eventDate: d.eventDate.trim() || null,
          startTime: d.startTime.trim(),
          endTime: d.endTime.trim(),
          matchCount: d.matchCount,
        })),
      );
      setScheduleModalOpen(false);
    } catch (err) {
      setScheduleError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la programación',
      );
    } finally {
      setSavingSchedule(false);
    }
  };

  const hasRealTeams = detail.teamSlots.some(
    (s) => s.real_name && s.real_name.trim().length > 0,
  );
  const totalDays = Math.max(
    Number(detail.tournament.days_count) || 1,
    detail.days.length,
  );
  const dayOptions = Array.from({ length: totalDays }, (_, i) => i + 1);

  const renderMatchCard = (m: MatchRecord, idx: number) => {
    const played = m.status === 'played';
    const suspended = m.status === 'suspended';
    const hasScore =
      played && m.home_score !== null && m.away_score !== null;
    const homeWon =
      played && hasScore && Number(m.home_score) > Number(m.away_score);
    const awayWon =
      played && hasScore && Number(m.away_score) > Number(m.home_score);
    const timeLabel = m.scheduled_time?.trim() || '';
    const hy = Number(m.home_yellow_cards ?? 0);
    const hr = Number(m.home_red_cards ?? 0);
    const ay = Number(m.away_yellow_cards ?? 0);
    const ar = Number(m.away_red_cards ?? 0);
    const hasCards = hy > 0 || hr > 0 || ay > 0 || ar > 0;

    return (
      <div
        key={m.id}
        style={{ animationDelay: `${Math.min(idx * 30, 220)}ms` }}
        className={`rounded-2xl bg-white px-3.5 sm:px-4 py-3.5 transition-all duration-200 animate-fade-up ${
          suspended
            ? 'border border-red-200 bg-red-50/20 shadow-xs'
            : 'border border-slate-200/80 shadow-xs hover:border-orange-200 hover:shadow-md'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-display text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md tabular-nums">
              #{m.order_in_day || m.global_order}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-display text-xs font-extrabold tabular-nums ${
                timeLabel
                  ? 'bg-orange-50 text-orange-700 border border-orange-200/80'
                  : 'bg-slate-50 text-slate-400 border border-slate-200/70'
              }`}
            >
              <Clock className="h-3 w-3 shrink-0" />
              {timeLabel || 'Hora por definir'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {suspended ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-extrabold uppercase tracking-wider">
                <Ban className="h-2.5 w-2.5" />
                Suspendido
              </span>
            ) : played ? (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wider">
                Finalizado
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="flex-1 min-w-0 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className="flex items-center justify-end gap-1.5 min-w-0">
              <span
                className={`text-xs sm:text-sm text-right truncate ${
                  homeWon
                    ? 'font-extrabold text-slate-950'
                    : played || suspended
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
                suspended
                  ? 'bg-red-100 text-red-700 text-[11px] uppercase min-w-[54px]'
                  : played && hasScore
                    ? 'bg-slate-900 text-white min-w-[54px]'
                    : 'text-orange-600 uppercase text-[11px] px-1.5'
              }`}
            >
              {suspended
                ? 'Susp.'
                : hasScore
                  ? `${m.home_score} - ${m.away_score}`
                  : 'vs'}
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
                    : played || suspended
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
              title="Registrar resultado, tarjetas o suspender"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {hasCards && (
          <div className="mt-2 pt-1.5 border-t border-slate-100 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-[10px] font-bold">
            <div className="flex items-center justify-end gap-1.5">
              {hy > 0 && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                  <span className="h-2.5 w-1.5 rounded-[1px] bg-amber-400" />
                  {hy}
                </span>
              )}
              {hr > 0 && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-100 text-red-700">
                  <span className="h-2.5 w-1.5 rounded-[1px] bg-red-500" />
                  {hr}
                </span>
              )}
            </div>
            <span className="text-[9px] uppercase tracking-wider text-slate-400">
              Tarjetas
            </span>
            <div className="flex items-center justify-start gap-1.5">
              {ay > 0 && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                  <span className="h-2.5 w-1.5 rounded-[1px] bg-amber-400" />
                  {ay}
                </span>
              )}
              {ar > 0 && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-100 text-red-700">
                  <span className="h-2.5 w-1.5 rounded-[1px] bg-red-500" />
                  {ar}
                </span>
              )}
            </div>
          </div>
        )}

        {m.notes && (
          <p className="text-[11px] text-slate-400 mt-1.5 truncate">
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
            <div className="flex flex-wrap items-center gap-1.5 shrink-0 ml-auto">
              <button
                type="button"
                onClick={() => setDayBuilderOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 text-[11px] font-extrabold shadow-xs hover:brightness-105 active:scale-95 transition-all"
              >
                <ListPlus className="h-3.5 w-3.5" />
                Armar por día
              </button>
              <button
                type="button"
                onClick={openScheduleModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] font-extrabold shadow-xs hover:bg-slate-800 active:scale-95 transition-all"
              >
                <CalendarDays className="h-3.5 w-3.5 text-orange-400" />
                {hasAssignedDays ? 'Horarios' : 'Programar días y horarios'}
              </button>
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

      {isAdmin && !hasAssignedDays && (
        <div className="rounded-2xl bg-orange-50/90 border border-orange-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 no-print animate-fade-up">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-orange-950">
              Fixture oficial listo · Falta repartir días y horarios
            </p>
            <p className="text-[11px] text-orange-800/80">
              Define cuántos partidos se juegan por día y sus horarios (automáticos o manuales).
            </p>
          </div>
          <button
            type="button"
            onClick={openScheduleModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 text-xs font-extrabold shadow-xs active:scale-95 shrink-0"
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Programar ahora
          </button>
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

              {/* 3-state direct status selector: Pendiente / Finalizado / Suspendido */}
              <div className="space-y-2">
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Estado del partido
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {STATUS_OPTIONS.map((opt) => {
                    const active = matchStatus === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleStatusPick(opt.value)}
                        className={`px-3 py-2.5 rounded-xl text-xs font-extrabold transition-all active:scale-95 flex items-center justify-center gap-1.5 ${
                          active
                            ? opt.value === 'suspended'
                              ? 'bg-red-600 text-white shadow-sm'
                              : opt.value === 'played'
                                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 shadow-sm'
                                : 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {opt.value === 'suspended' && <Ban className="h-3.5 w-3.5" />}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {matchStatus === 'suspended' && (
                  <p className="text-[11px] font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                    El partido se contará como jugado (PJ +1), pero no sumará puntos ni goles a ningún equipo.
                  </p>
                )}
              </div>

              {/* Direct Score Steppers (hidden when suspended) */}
              {matchStatus !== 'suspended' && (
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
                        onChange={(e) => {
                          const v = e.target.value.replace(/\D/g, '').slice(0, 3);
                          setHomeScore(v);
                          if (v !== '' && matchStatus !== 'played') {
                            setMatchStatus('played');
                            if (awayScore.trim() === '') setAwayScore('0');
                          }
                        }}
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
                        onChange={(e) => {
                          const v = e.target.value.replace(/\D/g, '').slice(0, 3);
                          setAwayScore(v);
                          if (v !== '' && matchStatus !== 'played') {
                            setMatchStatus('played');
                            if (homeScore.trim() === '') setHomeScore('0');
                          }
                        }}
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
              )}

              {/* Yellow & Red Cards Steppers */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Tarjetas del partido
                </p>

                <div className="grid grid-cols-2 gap-3">
                  {/* Home cards */}
                  <div className="space-y-2 bg-white rounded-xl border border-slate-200/80 p-2.5">
                    <p className="text-[11px] font-bold text-slate-700 text-center truncate">
                      {getTeamLabel(Number(editingMatch.home_slot))}
                    </p>
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800">
                        <span className="h-3 w-2 rounded-[2px] bg-amber-400" />
                        TA
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setHomeYellowCards((c) => Math.max(0, c - 1))}
                          className="h-7 w-7 rounded-lg bg-slate-100 flex items-center justify-center active:bg-slate-200"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="font-display text-sm font-extrabold w-5 text-center tabular-nums">
                          {homeYellowCards}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setHomeYellowCards((c) => c + 1);
                            if (matchStatus === 'scheduled') handleStatusPick('played');
                          }}
                          className="h-7 w-7 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center active:bg-amber-200"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700">
                        <span className="h-3 w-2 rounded-[2px] bg-red-500" />
                        TR
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setHomeRedCards((c) => Math.max(0, c - 1))}
                          className="h-7 w-7 rounded-lg bg-slate-100 flex items-center justify-center active:bg-slate-200"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="font-display text-sm font-extrabold w-5 text-center tabular-nums">
                          {homeRedCards}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setHomeRedCards((c) => c + 1);
                            if (matchStatus === 'scheduled') handleStatusPick('played');
                          }}
                          className="h-7 w-7 rounded-lg bg-red-100 text-red-700 flex items-center justify-center active:bg-red-200"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Away cards */}
                  <div className="space-y-2 bg-white rounded-xl border border-slate-200/80 p-2.5">
                    <p className="text-[11px] font-bold text-slate-700 text-center truncate">
                      {getTeamLabel(Number(editingMatch.away_slot))}
                    </p>
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800">
                        <span className="h-3 w-2 rounded-[2px] bg-amber-400" />
                        TA
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setAwayYellowCards((c) => Math.max(0, c - 1))}
                          className="h-7 w-7 rounded-lg bg-slate-100 flex items-center justify-center active:bg-slate-200"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="font-display text-sm font-extrabold w-5 text-center tabular-nums">
                          {awayYellowCards}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAwayYellowCards((c) => c + 1);
                            if (matchStatus === 'scheduled') handleStatusPick('played');
                          }}
                          className="h-7 w-7 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center active:bg-amber-200"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700">
                        <span className="h-3 w-2 rounded-[2px] bg-red-500" />
                        TR
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setAwayRedCards((c) => Math.max(0, c - 1))}
                          className="h-7 w-7 rounded-lg bg-slate-100 flex items-center justify-center active:bg-slate-200"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="font-display text-sm font-extrabold w-5 text-center tabular-nums">
                          {awayRedCards}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAwayRedCards((c) => c + 1);
                            if (matchStatus === 'scheduled') handleStatusPick('played');
                          }}
                          className="h-7 w-7 rounded-lg bg-red-100 text-red-700 flex items-center justify-center active:bg-red-200"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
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

      {/* Admin Post-Selection Schedule Modal: Matches per day + optional punctual times */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto animate-modal-spring">
            <div className="px-5 py-4 bg-[#0b1117] text-white flex items-center justify-between sticky top-0 z-10">
              <div>
                <h3 className="font-display font-bold text-base">
                  Programar días y horarios
                </h3>
                <p className="text-xs text-orange-300">
                  {detail.matches.length} partidos del fixture oficial (sin alterar el orden)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit} className="p-5 space-y-4">
              {/* Days count & auto-distribute bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-2xl p-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">Días:</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleScheduleDaysCount(scheduleDays.length - 1)
                    }
                    disabled={scheduleDays.length <= 1}
                    className="h-8 w-8 rounded-lg bg-white border border-slate-300 flex items-center justify-center disabled:opacity-40 active:scale-95"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-display text-sm font-extrabold text-slate-900 w-5 text-center tabular-nums">
                    {scheduleDays.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleScheduleDaysCount(scheduleDays.length + 1)
                    }
                    disabled={scheduleDays.length >= 7}
                    className="h-8 w-8 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center disabled:opacity-40 active:scale-95"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAutoDistribute}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:border-orange-300 active:scale-95"
                >
                  <Sparkles className="h-3.5 w-3.5 text-orange-500" />
                  Repartir equitativo
                </button>
              </div>

              {/* Sum counter */}
              {(() => {
                const assigned = scheduleDays.reduce(
                  (s, d) => s + d.matchCount,
                  0,
                );
                const exact = assigned === detail.matches.length;
                return (
                  <div
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold flex items-center justify-between ${
                      exact
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-50 text-amber-900 border border-amber-200'
                    }`}
                  >
                    <span>Partidos asignados</span>
                    <span className="font-display tabular-nums">
                      {assigned} / {detail.matches.length}
                    </span>
                  </div>
                );
              })()}

              {/* Per-day cards */}
              <div className="space-y-3">
                {scheduleDays.map((day, idx) => {
                  const hasBothTimes =
                    day.startTime.trim().length > 0 &&
                    day.endTime.trim().length > 0;
                  const preview =
                    hasBothTimes && day.matchCount > 0
                      ? previewPunctualTimes(
                          day.startTime.trim(),
                          day.endTime.trim(),
                          day.matchCount,
                        )
                      : [];
                  return (
                    <div
                      key={day.dayNumber}
                      className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={day.label}
                          maxLength={60}
                          onChange={(e) =>
                            updateScheduleDay(idx, { label: e.target.value })
                          }
                          className="font-display text-sm font-extrabold text-slate-900 bg-transparent border-b border-transparent focus:border-orange-400 focus:outline-none w-32"
                        />

                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-slate-500">
                            Partidos:
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateScheduleDay(idx, {
                                matchCount: Math.max(0, day.matchCount - 1),
                              })
                            }
                            className="h-9 w-9 rounded-xl bg-slate-100 flex items-center justify-center active:bg-slate-200"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="font-display text-base font-extrabold text-slate-900 w-7 text-center tabular-nums">
                            {day.matchCount}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateScheduleDay(idx, {
                                matchCount: Math.min(
                                  detail.matches.length,
                                  day.matchCount + 1,
                                ),
                              })
                            }
                            className="h-9 w-9 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center active:bg-orange-200"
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
                            value={day.eventDate}
                            onChange={(e) =>
                              updateScheduleDay(idx, {
                                eventDate: e.target.value,
                              })
                            }
                            className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                            Hora inicio (opcional)
                          </label>
                          <input
                            type="time"
                            value={day.startTime}
                            onChange={(e) =>
                              updateScheduleDay(idx, {
                                startTime: e.target.value,
                              })
                            }
                            className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                            Hora fin (opcional)
                          </label>
                          <input
                            type="time"
                            value={day.endTime}
                            onChange={(e) =>
                              updateScheduleDay(idx, {
                                endTime: e.target.value,
                              })
                            }
                            className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500"
                          />
                        </div>
                      </div>

                      {preview.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1 pt-0.5">
                          <span className="text-[10px] font-bold text-slate-400 mr-1">
                            Horarios:
                          </span>
                          {preview.map((t, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 text-[10px] font-bold tabular-nums"
                            >
                              {t}
                            </span>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              updateScheduleDay(idx, {
                                startTime: '',
                                endTime: '',
                              })
                            }
                            className="ml-auto text-[10px] font-semibold text-slate-400 underline"
                          >
                            Dejar manual
                          </button>
                        </div>
                      ) : (
                        <p className="text-[10px] text-slate-400">
                          Sin horario automático: podrás ingresar la hora de cada partido manualmente.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {scheduleError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                  {scheduleError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1 pb-2">
                <button
                  type="button"
                  onClick={() => setScheduleModalOpen(false)}
                  className="px-4 py-2.5 text-sm font-bold text-slate-600 active:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={
                    savingSchedule ||
                    scheduleDays.reduce((s, d) => s + d.matchCount, 0) !==
                      detail.matches.length
                  }
                  className="px-5 py-2.5 text-sm font-extrabold bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 rounded-xl shadow-md disabled:opacity-50"
                >
                  {savingSchedule ? 'Guardando...' : 'Aplicar programación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {dayBuilderOpen && (
        <DayBuilderModal
          detail={detail}
          bolilloMode={bolilloMode}
          onClose={() => setDayBuilderOpen(false)}
          onAddManualMatch={onAddManualMatch}
          onDrawDayMatches={onDrawDayMatches}
          onClearDayMatches={onClearDayMatches}
          onDeleteMatch={onDeleteMatch}
        />
      )}
    </div>
  );
}
