import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Dices,
  Loader2,
  Lock,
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
  const [mode, setMode] = useState<'create' | 'regenerate'>(
    activeTournament ? 'create' : 'create',
  );
  const [name, setName] = useState('Campeonato Relámpago 2026');
  const [sport, setSport] = useState('Fútbol');
  const [teamCount, setTeamCount] = useState(6);
  const [daysCount, setDaysCount] = useState(3);
  const [winPoints, setWinPoints] = useState(3);
  const [drawPoints, setDrawPoints] = useState(1);
  const [lossPoints, setLossPoints] = useState(0);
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

  const handleTeamOrDaysChange = (newTeams: number, newDays: number) => {
    const clampedTeams = Math.max(2, Math.min(24, newTeams));
    const clampedDays = Math.max(1, Math.min(14, newDays));
    setTeamCount(clampedTeams);
    setDaysCount(clampedDays);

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
    setTeamCount(Number(activeTournament.tournament.team_count));
    setDaysCount(activeTournament.days.length);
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
          winPoints,
          drawPoints,
          lossPoints,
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
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-xl mx-auto shadow-sm space-y-4">
        <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          Configuración exclusiva para administradores
        </h2>
        <p className="text-sm text-slate-600">
          Solo los administradores autorizados pueden crear campeonatos, definir
          jornadas y generar el fixture por bolillos. Los visitantes pueden ver
          libremente el rol de partidos, equipos y tabla de posiciones.
        </p>
        <button
          onClick={onRequestSignIn}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm"
        >
          Iniciar sesión con Google
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Generador de Fixture por Bolillos (Sin Equipos Inscritos)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Genera el rol con &quot;Equipo 1&quot;, &quot;Equipo 2&quot;, etc.
              para realizar el sorteo con bolillos y respetar descansos y
              aperturas.
            </p>
          </div>

          {activeTournament && (
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setMode('create')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  mode === 'create'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Nuevo campeonato
              </button>
              <button
                type="button"
                onClick={loadFromActive}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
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

        {/* Basic config */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {mode === 'create' && (
            <>
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nombre del campeonato
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Disciplina
                </label>
                <input
                  type="text"
                  value={sport}
                  onChange={(e) => setSport(e.target.value)}
                  placeholder="Fútbol, Futsal, Básquet..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Cantidad de equipos (bolillos)
            </label>
            <input
              type="number"
              min={2}
              max={24}
              value={teamCount}
              onChange={(e) =>
                handleTeamOrDaysChange(Number(e.target.value), daysCount)
              }
              className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Días de campeonato
            </label>
            <input
              type="number"
              min={1}
              max={14}
              value={daysCount}
              onChange={(e) =>
                handleTeamOrDaysChange(teamCount, Number(e.target.value))
              }
              className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {mode === 'create' && (
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Pts Ganar
                </label>
                <input
                  type="number"
                  min={0}
                  value={winPoints}
                  onChange={(e) => setWinPoints(Number(e.target.value))}
                  className="w-full px-2 py-2 text-sm text-center border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Pts Empate
                </label>
                <input
                  type="number"
                  min={0}
                  value={drawPoints}
                  onChange={(e) => setDrawPoints(Number(e.target.value))}
                  className="w-full px-2 py-2 text-sm text-center border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Pts Perder
                </label>
                <input
                  type="number"
                  min={0}
                  value={lossPoints}
                  onChange={(e) => setLossPoints(Number(e.target.value))}
                  className="w-full px-2 py-2 text-sm text-center border border-slate-300 rounded-xl"
                />
              </div>
            </div>
          )}
        </div>

        {/* Days distribution & punctual schedule */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Jornadas, partidos por día y división de horarios puntuales
              </h3>
              <p className="text-xs text-slate-500">
                Total todos contra todos para {teamCount} equipos:{' '}
                <strong className="text-slate-900">
                  {totalExpectedMatches} partidos
                </strong>
                . Suma configurada:{' '}
                <strong
                  className={isSumValid ? 'text-emerald-600' : 'text-red-600'}
                >
                  {currentSum}
                </strong>
              </p>
            </div>
            <button
              type="button"
              onClick={handleAutoDistribute}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700"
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
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                >
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Nombre de jornada
                      </label>
                      <input
                        type="text"
                        value={day.label}
                        onChange={(e) =>
                          updateDayField(idx, 'label', e.target.value)
                        }
                        className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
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
                        className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Partidos del día
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={totalExpectedMatches}
                        value={day.matchCount}
                        onChange={(e) =>
                          updateDayField(
                            idx,
                            'matchCount',
                            Math.max(0, Number(e.target.value)),
                          )
                        }
                        className="w-full px-3 py-1.5 text-sm font-bold bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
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
                        className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Fin último encuentro
                      </label>
                      <input
                        type="time"
                        value={day.endTime}
                        onChange={(e) =>
                          updateDayField(idx, 'endTime', e.target.value)
                        }
                        className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Live punctual times preview */}
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
                      <Clock className="h-3.5 w-3.5" />
                      Horarios puntuales:
                    </span>
                    {liveTimes.length === 0 ? (
                      <span className="text-amber-600">
                        Sin partidos o rango horario inválido
                      </span>
                    ) : (
                      liveTimes.map((t, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-mono font-semibold text-slate-800"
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

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handlePreview}
            disabled={busy || !isSumValid}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Dices className="h-4 w-4" />
            )}
            {preview
              ? 'Sortear otro orden (Bolillos)'
              : 'Generar vista previa (Bolillos)'}
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !isSumValid}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {mode === 'regenerate'
              ? 'Guardar nuevo fixture en campeonato actual'
              : 'Crear y guardar campeonato'}
          </button>
        </div>
      </section>

      {/* Preview output */}
      {preview && (
        <section className="bg-white rounded-2xl border border-indigo-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Vista previa del rol en Modo Bolillos
              </h3>
              <p className="text-xs text-slate-500">
                Verifica las restricciones antes de guardar el campeonato.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Aperturas repetidas: {preview.audit.firstOfDayViolations}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Partidos seguidos: {preview.audit.consecutiveViolations}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 text-sky-700">
                Descanso ≥ 2 partidos: {preview.audit.twoOrMoreRestPct}%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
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
                        className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                            {m.scheduledTime}
                          </span>
                          {m.orderInDay === 1 && (
                            <span title="Primer partido del día">
                              <Sunrise className="h-3.5 w-3.5 text-amber-500" />
                            </span>
                          )}
                        </div>
                        <span className="font-semibold text-slate-900">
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
