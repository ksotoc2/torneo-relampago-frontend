import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Dices,
  Loader2,
  Lock,
  Minus,
  Plus,
  Save,
  Sparkles,
  Sunrise,
} from 'lucide-react';
import { api } from '../lib/api';
import {
  distributeMatchesAcrossDays,
  previewPunctualTimes,
} from '../lib/schedulePreview';
import type {
  DayConfigInput,
  FixturePreviewResponse,
  TournamentDetail,
} from '../types/tournament';

interface FixtureBuilderProps {
  isAdmin: boolean;
  activeTournament: TournamentDetail | null;
  onRequestSignIn: () => void;
  onTournamentSaved: (detail: TournamentDetail) => void;
}

const TEAM_PRESETS = [4, 5, 6, 7, 8, 10, 12];
const DAY_PRESETS = [1, 2, 3, 4];

function buildInitialDays(teamCount: number, daysCount: number): DayConfigInput[] {
  const totalMatches = (teamCount * (teamCount - 1)) / 2;
  const dist = distributeMatchesAcrossDays(totalMatches, daysCount);
  return dist.map((mc, idx) => ({
    dayNumber: idx + 1,
    label: `Día ${idx + 1}`,
    eventDate: '',
    startTime: '09:00',
    endTime: '17:30',
    matchCount: mc,
  }));
}

export default function FixtureBuilder({
  isAdmin,
  activeTournament,
  onRequestSignIn,
  onTournamentSaved,
}: FixtureBuilderProps) {
  const [mode, setMode] = useState<'create' | 'regenerate'>('create');
  const [name, setName] = useState('Campeonato Relámpago 2026');
  const [sport, setSport] = useState('Fútbol');

  // Keep both numeric value and editable text draft so clearing the field never jumps to 24
  const [teamCount, setTeamCount] = useState(6);
  const [teamCountInput, setTeamCountInput] = useState('6');
  const [daysCount, setDaysCount] = useState(3);
  const [daysCountInput, setDaysCountInput] = useState('3');

  const [winPoints, setWinPoints] = useState('3');
  const [drawPoints, setDrawPoints] = useState('1');
  const [lossPoints, setLossPoints] = useState('0');
  const [days, setDays] = useState<DayConfigInput[]>(() =>
    buildInitialDays(6, 3),
  );

  const [preview, setPreview] = useState<FixturePreviewResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalExpectedMatches = (teamCount * (teamCount - 1)) / 2;
  const currentSum = useMemo(
    () => days.reduce((acc, d) => acc + (Number(d.matchCount) || 0), 0),
    [days],
  );
  const isSumValid = currentSum === totalExpectedMatches;

  const applyTeamAndDays = (newTeams: number, newDays: number) => {
    const clampedTeams = Math.max(2, Math.min(24, Math.round(newTeams)));
    const clampedDays = Math.max(1, Math.min(14, Math.round(newDays)));
    setTeamCount(clampedTeams);
    setTeamCountInput(String(clampedTeams));
    setDaysCount(clampedDays);
    setDaysCountInput(String(clampedDays));

    const total = (clampedTeams * (clampedTeams - 1)) / 2;
    const dist = distributeMatchesAcrossDays(total, clampedDays);
    setDays((prev) =>
      dist.map((mc, idx) => ({
        dayNumber: idx + 1,
        label: prev[idx]?.label || `Día ${idx + 1}`,
        eventDate: prev[idx]?.eventDate || '',
        startTime: prev[idx]?.startTime || '09:00',
        endTime: prev[idx]?.endTime || '17:30',
        matchCount: mc,
      })),
    );
    setPreview(null);
  };

  const handleTeamTextChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 2);
    setTeamCountInput(digits);
    if (digits !== '') {
      const parsed = Number(digits);
      if (parsed >= 2 && parsed <= 24) {
        setTeamCount(parsed);
        const total = (parsed * (parsed - 1)) / 2;
        const dist = distributeMatchesAcrossDays(total, daysCount);
        setDays((prev) =>
          dist.map((mc, idx) => ({
            dayNumber: idx + 1,
            label: prev[idx]?.label || `Día ${idx + 1}`,
            eventDate: prev[idx]?.eventDate || '',
            startTime: prev[idx]?.startTime || '09:00',
            endTime: prev[idx]?.endTime || '17:30',
            matchCount: mc,
          })),
        );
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
        const total = (teamCount * (teamCount - 1)) / 2;
        const dist = distributeMatchesAcrossDays(total, parsed);
        setDays((prev) =>
          dist.map((mc, idx) => ({
            dayNumber: idx + 1,
            label: prev[idx]?.label || `Día ${idx + 1}`,
            eventDate: prev[idx]?.eventDate || '',
            startTime: prev[idx]?.startTime || '09:00',
            endTime: prev[idx]?.endTime || '17:30',
            matchCount: mc,
          })),
        );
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

  const handleAutoDistribute = () => {
    const dist = distributeMatchesAcrossDays(totalExpectedMatches, days.length);
    setDays((prev) =>
      prev.map((d, idx) => ({ ...d, matchCount: dist[idx] ?? 0 })),
    );
    setPreview(null);
  };

  const updateDayField = (
    idx: number,
    field: keyof DayConfigInput,
    value: string | number,
  ) => {
    setDays((prev) =>
      prev.map((d, i) => (i === idx ? { ...d, [field]: value } : d)),
    );
    setPreview(null);
  };

  const loadFromActive = () => {
    if (!activeTournament) return;
    setMode('regenerate');
    const tc = Number(activeTournament.tournament.team_count);
    const dc = activeTournament.days.length;
    setTeamCount(tc);
    setTeamCountInput(String(tc));
    setDaysCount(dc);
    setDaysCountInput(String(dc));
    setDays(
      activeTournament.days.map((d) => ({
        dayNumber: Number(d.day_number),
        label: d.label,
        eventDate: d.event_date || '',
        startTime: d.start_time,
        endTime: d.end_time,
        matchCount: Number(d.match_count),
      })),
    );
    setPreview(null);
  };

  const handlePreview = async () => {
    setError(null);
    if (!isSumValid) {
      setError(
        `La suma de partidos por día (${currentSum}) debe ser exactamente ${totalExpectedMatches}.`,
      );
      return;
    }
    setBusy(true);
    try {
      const res = await api.previewFixture({ teamCount, days });
      setPreview(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al generar el fixture',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async () => {
    setError(null);
    if (!isSumValid) {
      setError(
        `La suma de partidos por día (${currentSum}) debe ser exactamente ${totalExpectedMatches}.`,
      );
      return;
    }
    setSaving(true);
    try {
      let saved: TournamentDetail;
      if (mode === 'regenerate' && activeTournament) {
        saved = await api.regenerateFixture(activeTournament.tournament.id, {
          teamCount,
          days,
        });
      } else {
        saved = await api.createTournament({
          name: name.trim() || 'Campeonato Relámpago',
          sport: sport.trim() || 'Fútbol',
          teamCount,
          winPoints: Math.max(0, Number(winPoints) || 0),
          drawPoints: Math.max(0, Number(drawPoints) || 0),
          lossPoints: Math.max(0, Number(lossPoints) || 0),
          days,
        });
      }
      onTournamentSaved(saved);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo guardar el campeonato',
      );
    } finally {
      setSaving(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 text-center max-w-xl mx-auto shadow-sm space-y-4">
        <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          Configuración exclusiva para administradores
        </h2>
        <p className="text-sm text-slate-600">
          Solo los administradores autorizados pueden crear campeonatos, definir
          jornadas y generar el fixture por bolillos.
        </p>
        <button
          onClick={onRequestSignIn}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 active:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
        >
          Iniciar sesión con Google
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Generador de Fixture por Bolillos
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Crea el rol con &quot;Equipo 1&quot;, &quot;Equipo 2&quot;, etc.
              listo para el sorteo.
            </p>
          </div>

          {activeTournament && (
            <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setMode('create')}
                className={`px-3 py-2 rounded-lg transition-colors ${
                  mode === 'create'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Nuevo torneo
              </button>
              <button
                type="button"
                onClick={loadFromActive}
                className={`px-3 py-2 rounded-lg transition-colors ${
                  mode === 'regenerate'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Regenerar actual
              </button>
            </div>
          )}
        </div>

        {/* Name & Sport */}
        {mode === 'create' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nombre del campeonato
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-base sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Disciplina
              </label>
              <input
                type="text"
                value={sport}
                onChange={(e) => setSport(e.target.value)}
                placeholder="Fútbol, Futsal, Básquet..."
                className="w-full px-3.5 py-2.5 text-base sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        )}

        {/* Touch-friendly Team Count & Days Count Steppers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Teams stepper */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Cantidad de equipos (bolillos)
              </label>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                {totalExpectedMatches} partidos
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => applyTeamAndDays(teamCount - 1, daysCount)}
                disabled={teamCount <= 2}
                aria-label="Disminuir equipos"
                className="h-12 w-12 rounded-xl bg-white border border-slate-300 flex items-center justify-center text-slate-800 active:bg-slate-100 disabled:opacity-40 shrink-0"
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
                className="flex-1 h-12 text-center text-xl font-extrabold bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />

              <button
                type="button"
                onClick={() => applyTeamAndDays(teamCount + 1, daysCount)}
                disabled={teamCount >= 24}
                aria-label="Aumentar equipos"
                className="h-12 w-12 rounded-xl bg-white border border-slate-300 flex items-center justify-center text-slate-800 active:bg-slate-100 disabled:opacity-40 shrink-0"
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
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 active:bg-slate-100'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* Days stepper */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Días de campeonato
              </label>
              <span className="text-xs text-slate-500">1 a 14 días</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => applyTeamAndDays(teamCount, daysCount - 1)}
                disabled={daysCount <= 1}
                aria-label="Disminuir días"
                className="h-12 w-12 rounded-xl bg-white border border-slate-300 flex items-center justify-center text-slate-800 active:bg-slate-100 disabled:opacity-40 shrink-0"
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
                className="flex-1 h-12 text-center text-xl font-extrabold bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />

              <button
                type="button"
                onClick={() => applyTeamAndDays(teamCount, daysCount + 1)}
                disabled={daysCount >= 14}
                aria-label="Aumentar días"
                className="h-12 w-12 rounded-xl bg-white border border-slate-300 flex items-center justify-center text-slate-800 active:bg-slate-100 disabled:opacity-40 shrink-0"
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
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 active:bg-slate-100'
                  }`}
                >
                  {d} {d === 1 ? 'día' : 'días'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Points config (compact 3-col row) */}
        {mode === 'create' && (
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
                className="w-full px-3 py-2 text-base sm:text-sm text-center font-semibold border border-slate-300 rounded-xl"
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
                className="w-full px-3 py-2 text-base sm:text-sm text-center font-semibold border border-slate-300 rounded-xl"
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
                className="w-full px-3 py-2 text-base sm:text-sm text-center font-semibold border border-slate-300 rounded-xl"
              />
            </div>
          </div>
        )}

        {/* Days distribution & punctual schedule */}
        <div className="space-y-3 pt-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Partidos por día y horarios puntuales
              </h3>
              <p className="text-xs text-slate-500">
                Total requerido:{' '}
                <strong className="text-slate-900">
                  {totalExpectedMatches}
                </strong>{' '}
                · Configurados:{' '}
                <strong
                  className={isSumValid ? 'text-emerald-600' : 'text-red-600'}
                >
                  {currentSum}
                </strong>
                {!isSumValid && (
                  <span className="text-red-600">
                    {' '}
                    ({currentSum < totalExpectedMatches
                      ? `faltan ${totalExpectedMatches - currentSum}`
                      : `sobran ${currentSum - totalExpectedMatches}`}
                    )
                  </span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={handleAutoDistribute}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 active:bg-slate-200 text-slate-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Distribuir automáticamente
            </button>
          </div>

          <div className="space-y-3">
            {days.map((day, idx) => {
              const liveTimes = previewPunctualTimes(
                day.startTime,
                day.endTime,
                day.matchCount,
              );
              return (
                <div
                  key={day.dayNumber}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Jornada
                      </label>
                      <input
                        type="text"
                        value={day.label}
                        onChange={(e) =>
                          updateDayField(idx, 'label', e.target.value)
                        }
                        className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Fecha (opcional)
                      </label>
                      <input
                        type="date"
                        value={day.eventDate || ''}
                        onChange={(e) =>
                          updateDayField(idx, 'eventDate', e.target.value)
                        }
                        className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-xl"
                      />
                    </div>

                    {/* Touch stepper for matches in this day */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Partidos del día
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateDayField(
                              idx,
                              'matchCount',
                              Math.max(0, day.matchCount - 1),
                            )
                          }
                          disabled={day.matchCount <= 0}
                          className="h-10 w-10 rounded-xl bg-white border border-slate-300 flex items-center justify-center text-slate-700 active:bg-slate-100 disabled:opacity-40 shrink-0"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <div className="flex-1 h-10 rounded-xl bg-white border border-slate-300 flex items-center justify-center font-extrabold text-base text-slate-900 tabular-nums">
                          {day.matchCount}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateDayField(
                              idx,
                              'matchCount',
                              Math.min(totalExpectedMatches, day.matchCount + 1),
                            )
                          }
                          disabled={day.matchCount >= totalExpectedMatches}
                          className="h-10 w-10 rounded-xl bg-white border border-slate-300 flex items-center justify-center text-slate-700 active:bg-slate-100 disabled:opacity-40 shrink-0"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:col-span-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Hora de inicio
                        </label>
                        <input
                          type="time"
                          value={day.startTime}
                          onChange={(e) =>
                            updateDayField(idx, 'startTime', e.target.value)
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Fin último partido
                        </label>
                        <input
                          type="time"
                          value={day.endTime}
                          onChange={(e) =>
                            updateDayField(idx, 'endTime', e.target.value)
                          }
                          className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-slate-300 rounded-xl"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Live punctual times preview */}
                  <div className="flex items-center gap-1.5 flex-wrap text-xs pt-1">
                    <span className="inline-flex items-center gap-1 text-slate-500 font-medium mr-1">
                      <Clock className="h-3.5 w-3.5" />
                      Horarios:
                    </span>
                    {liveTimes.length === 0 ? (
                      <span className="text-amber-600">
                        Sin partidos o rango horario inválido
                      </span>
                    ) : (
                      liveTimes.map((t, i) => (
                        <span
                          key={i}
                          className="px-2 py-1 rounded-lg bg-white border border-slate-200 font-mono font-bold text-slate-800"
                        >
                          {t}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-2 text-sm"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:flex sm:items-center sm:justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handlePreview}
            disabled={busy || !isSumValid}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 active:bg-slate-800 text-white text-sm font-semibold disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Dices className="h-4 w-4" />
            )}
            {preview ? 'Sortear otro orden' : 'Previsualizar bolillos'}
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !isSumValid}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 active:bg-emerald-700 text-white text-sm font-semibold shadow-sm disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {mode === 'regenerate'
              ? 'Guardar nuevo fixture'
              : 'Crear y guardar campeonato'}
          </button>
        </div>
      </section>

      {/* Preview output */}
      {preview && (
        <section className="bg-white rounded-2xl border border-emerald-200 p-4 sm:p-6 shadow-sm space-y-4">
          <div className="space-y-2">
            <h3 className="text-base font-bold text-slate-900">
              Vista previa en Modo Bolillos
            </h3>
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Aperturas repetidas: {preview.audit.firstOfDayViolations}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Seguidos: {preview.audit.consecutiveViolations}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 text-sky-700">
                Descanso ≥ 2: {preview.audit.twoOrMoreRestPct}%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {days.map((day) => {
              const dayMatches = preview.matches.filter(
                (m) => m.dayNumber === day.dayNumber,
              );
              return (
                <div
                  key={day.dayNumber}
                  className="rounded-xl border border-slate-200 overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-slate-900 text-white text-xs font-bold flex items-center justify-between">
                    <span>{day.label}</span>
                    <span className="text-emerald-300">
                      {day.startTime} – {day.endTime}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100 text-xs">
                    {dayMatches.map((m) => (
                      <div
                        key={m.globalOrder}
                        className="px-3.5 py-3 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded-md">
                            {m.scheduledTime}
                          </span>
                          {m.orderInDay === 1 && (
                            <span title="Primer partido del día">
                              <Sunrise className="h-4 w-4 text-amber-500" />
                            </span>
                          )}
                        </div>
                        <span className="font-semibold text-slate-900 text-sm">
                          Equipo {m.homeSlot}{' '}
                          <span className="text-slate-400 font-normal">vs</span>{' '}
                          Equipo {m.awaySlot}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
