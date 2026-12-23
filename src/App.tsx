import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Dices,
  ExternalLink,
  Loader2,
  LogOut,
  Radio,
  Shield,
  SlidersHorizontal,
  Trophy,
  Users,
} from 'lucide-react';
import AdminsView from './components/AdminsView';
import FixtureBuilder from './components/FixtureBuilder';
import FixtureView from './components/FixtureView';
import StandingsView from './components/StandingsView';
import TeamsDrawView from './components/TeamsDrawView';
import { api } from './lib/api';
import {
  auth,
  getStandaloneUrl,
  signInWithGooglePopup,
  signOutAdmin,
} from './lib/firebase';
import type {
  AuthState,
  MatchStatus,
  TournamentDetail,
  TournamentSummary,
} from './types/tournament';

type ActiveTab = 'fixture' | 'standings' | 'builder' | 'teams' | 'admins';

export default function App() {
  const [authState, setAuthState] = useState<AuthState>({
    authenticated: false,
    isAdmin: false,
    email: null,
    name: null,
    picture: null,
  });
  const [signInWarning, setSignInWarning] = useState<{
    message: string;
    standaloneUrl?: string;
  } | null>(null);

  const [tournaments, setTournaments] = useState<TournamentSummary[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [detail, setDetail] = useState<TournamentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('fixture');
  const [bolilloMode, setBolilloMode] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setAuthState({
          authenticated: false,
          isAdmin: false,
          email: null,
          name: null,
          picture: null,
        });
        setActiveTab((curr) =>
          curr === 'builder' || curr === 'teams' || curr === 'admins'
            ? 'fixture'
            : curr,
        );
        return;
      }
      try {
        const me = await api.getMe();
        setAuthState(me);
        if (!me.isAdmin) {
          setActiveTab((curr) =>
            curr === 'builder' || curr === 'teams' || curr === 'admins'
              ? 'fixture'
              : curr,
          );
        }
      } catch {
        setAuthState({
          authenticated: true,
          isAdmin: false,
          email: user.email,
          name: user.displayName,
          picture: user.photoURL,
        });
      }
    });
    return () => unsub();
  }, []);

  const loadTournaments = useCallback(async (selectId?: number) => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.listTournaments();
      setTournaments(list);
      const targetId =
        selectId ?? (list.length > 0 ? Number(list[0].id) : null);
      setActiveId(targetId);
      if (targetId !== null) {
        const d = await api.getTournament(targetId);
        setDetail(d);
      } else {
        setDetail(null);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar los campeonatos',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTournaments();
  }, [loadTournaments]);

  // Silent real-time polling every 15s ONLY on live viewing tabs (never disrupt admin edit forms)
  useEffect(() => {
    if (activeId === null) return;
    if (activeTab !== 'fixture' && activeTab !== 'standings') return;
    const interval = setInterval(async () => {
      if (document.hidden) return;
      try {
        const fresh = await api.getTournament(activeId);
        setDetail(fresh);
      } catch {
        // ignore transient background refresh errors
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [activeId, activeTab]);

  const handleSelectTournament = async (id: number) => {
    setActiveId(id);
    setLoading(true);
    try {
      const d = await api.getTournament(id);
      setDetail(d);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al cargar el campeonato',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async () => {
    setSignInWarning(null);
    const res = await signInWithGooglePopup();
    if (!res.ok) {
      if (res.needsExternalBrowser) {
        setSignInWarning({
          message:
            res.error ||
            'Tu navegador bloqueó la ventana de inicio de sesión.',
          standaloneUrl: res.standaloneUrl || getStandaloneUrl(),
        });
      } else if (res.error) {
        setSignInWarning({ message: res.error });
      }
    }
  };

  const handleSignOut = async () => {
    await signOutAdmin();
    setBolilloMode(false);
    setActiveTab('fixture');
    showToast('Sesión cerrada.');
  };

  const handleTournamentUpdated = async (
    updated: TournamentDetail,
    toastMsg?: string,
  ) => {
    const id = Number(updated.tournament.id);
    const list = await api.listTournaments();
    setTournaments(list);
    setActiveId(id);
    setDetail(updated);
    if (toastMsg) showToast(toastMsg);
  };

  const handleSaveTeams = async (
    teams: Array<{
      slotNumber: number;
      realName: string | null;
      delegateOne: string;
      delegateTwo: string;
      color: string;
    }>,
  ) => {
    if (!detail) return;
    const updated = await api.updateTeams(detail.tournament.id, teams);
    setDetail(updated);
    showToast('Equipos guardados.');
  };

  const handleSaveMatch = async (
    matchId: number,
    payload: {
      dayNumber?: number;
      scheduledTime?: string;
      homeScore: number | null;
      awayScore: number | null;
      status: MatchStatus;
      notes: string;
    },
  ) => {
    if (!detail) return;
    const updated = await api.updateMatchScore(
      detail.tournament.id,
      matchId,
      payload,
    );
    setDetail(updated);
    showToast('Partido actualizado.');
  };

  const handleApplySchedule = async (
    days: Array<{
      dayNumber: number;
      label: string;
      eventDate?: string | null;
      startTime?: string;
      endTime?: string;
      matchCount: number;
    }>,
  ) => {
    if (!detail) return;
    const updated = await api.applySchedule(detail.tournament.id, days);
    setDetail(updated);
    showToast('Días y horarios programados.');
  };

  const handleAddManualMatch = async (
    dayNumber: number,
    payload: {
      homeSlot: number;
      awaySlot: number;
      scheduledTime?: string;
      eventDate?: string | null;
      label?: string;
      notes?: string;
    },
  ) => {
    if (!detail) return;
    const updated = await api.addManualMatch(
      detail.tournament.id,
      dayNumber,
      payload,
    );
    setDetail(updated);
    showToast(`Partido agregado al Día ${dayNumber}.`);
  };

  const handleDrawDayMatches = async (
    dayNumber: number,
    payload: {
      matchCount: number;
      startTime?: string;
      endTime?: string;
      eventDate?: string | null;
      label?: string;
    },
  ) => {
    if (!detail) return;
    const updated = await api.drawDayMatches(
      detail.tournament.id,
      dayNumber,
      payload,
    );
    setDetail(updated);
    showToast(`Fixture del Día ${dayNumber} sorteado.`);
  };

  const handleClearDayMatches = async (dayNumber: number) => {
    if (!detail) return;
    const updated = await api.clearDayMatches(detail.tournament.id, dayNumber);
    setDetail(updated);
    showToast(`Partidos del Día ${dayNumber} eliminados.`);
  };

  const handleDeleteMatch = async (matchId: number) => {
    if (!detail) return;
    const updated = await api.deleteMatch(detail.tournament.id, matchId);
    setDetail(updated);
    showToast('Partido eliminado.');
  };

  const handleDeleteTournament = async () => {
    if (!detail) return;
    if (
      !window.confirm(
        `¿Eliminar el campeonato "${detail.tournament.name}" y todos sus fixtures y partidos?`,
      )
    ) {
      return;
    }
    await api.deleteTournament(detail.tournament.id);
    showToast('Campeonato eliminado.');
    await loadTournaments();
  };

  const liveMatchesCount =
    detail?.matches.filter(
      (m) =>
        m.status === 'first_half' ||
        m.status === 'halftime' ||
        m.status === 'second_half',
    ).length ?? 0;

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: typeof CalendarDays;
    adminOnly?: boolean;
  }> = [
    { id: 'fixture', label: 'Partidos', icon: CalendarDays },
    { id: 'standings', label: 'Posiciones', icon: Trophy },
    { id: 'builder', label: 'Fixture', icon: SlidersHorizontal, adminOnly: true },
    { id: 'teams', label: 'Sorteo', icon: Users, adminOnly: true },
    { id: 'admins', label: 'Admins', icon: Shield, adminOnly: true },
  ];

  const visibleNav = navItems.filter(
    (item) => !item.adminOnly || authState.isAdmin,
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f5f3f0] via-[#f4f5f7] to-[#eef0f3] text-slate-900 flex flex-col">
      {/* Bold Animated Stadium Hero Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#070b12] via-[#111623] to-[#281308] text-white sticky top-0 z-30 shadow-[0_8px_30px_rgba(0,0,0,0.28)] no-print">
        {/* Animated orange stadium spotlight glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-12 h-56 w-56 rounded-full bg-orange-500/30 blur-3xl animate-stadium-glow"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-16 h-44 w-44 rounded-full bg-amber-500/20 blur-3xl animate-stadium-glow"
        />

        <div className="relative max-w-3xl mx-auto px-4 pt-4 pb-3 space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="relative shrink-0">
                <img
                  src="/logo.jpg"
                  alt="Emblema del campeonato"
                  className="h-12 w-12 sm:h-13 sm:w-13 rounded-2xl object-cover ring-2 ring-orange-500/70 shadow-[0_0_20px_rgba(249,115,22,0.45)] transition-transform duration-300 hover:scale-105"
                />
                {liveMatchesCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-85" />
                    <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-orange-500 border-2 border-[#0b1117]" />
                  </span>
                )}
              </div>

              <div className="min-w-0">
                {liveMatchesCount > 0 && (
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500/20 border border-orange-400/40 text-orange-300 text-[10px] font-extrabold uppercase tracking-wider">
                      <Radio className="h-2.5 w-2.5 animate-pulse" />
                      {liveMatchesCount} en vivo
                    </span>
                  </div>
                )}
                <h1 className="font-display text-lg sm:text-xl font-bold leading-tight tracking-tight truncate">
                  {detail?.tournament.name || 'Campeonato Relámpago'}
                </h1>
                {detail?.tournament.organizer_sector && (
                  <p className="text-[11px] text-slate-300/80 truncate">
                    Organiza {detail.tournament.organizer_sector}
                  </p>
                )}
              </div>
            </div>

            {authState.isAdmin && (
              <div className="flex items-center gap-1.5 shrink-0">
                {detail && detail.matches.length > 0 && (
                  <button
                    onClick={() => setBolilloMode((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all active:scale-95 ${
                      bolilloMode
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 shadow-sm'
                        : 'bg-white/10 text-slate-200 hover:bg-white/15'
                    }`}
                  >
                    <Dices className="h-3.5 w-3.5" />
                    Bolillos
                  </button>
                )}
                <button
                  onClick={handleSignOut}
                  className="p-2 rounded-xl bg-orange-500/20 text-orange-300 hover:bg-orange-500/30 transition-colors active:scale-95"
                  title="Cerrar sesión"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {tournaments.length > 1 && (
            <select
              value={activeId ?? ''}
              onChange={(e) => handleSelectTournament(Number(e.target.value))}
              className="w-full px-3.5 py-2 text-xs font-bold bg-white/10 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-orange-400"
            >
              {tournaments.map((t) => (
                <option key={t.id} value={t.id} className="text-slate-900">
                  {t.name}
                </option>
              ))}
            </select>
          )}

          {/* Vibrant glowing pill tab bar */}
          <nav
            className="grid gap-1.5 bg-white/10 backdrop-blur-md p-1 rounded-2xl border border-white/10"
            style={{
              gridTemplateColumns: `repeat(${visibleNav.length}, minmax(0, 1fr))`,
            }}
          >
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-extrabold transition-all duration-200 active:scale-95 ${
                    active
                      ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 shadow-[0_4px_16px_rgba(249,115,22,0.45)]'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl w-full mx-auto px-4 py-5 flex-1 space-y-5">
        {signInWarning && (
          <div
            role="alert"
            className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs shadow-sm animate-fade-up no-print"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>{signInWarning.message}</span>
            </div>
            {signInWarning.standaloneUrl && (
              <a
                href={signInWarning.standaloneUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold shrink-0"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Abrir en navegador
              </a>
            )}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl flex items-center justify-between text-xs shadow-sm"
          >
            <span>{error}</span>
            <button
              onClick={() => loadTournaments(activeId ?? undefined)}
              className="font-bold underline shrink-0"
            >
              Reintentar
            </button>
          </div>
        )}

        {authState.isAdmin && activeTab === 'builder' ? (
          <div className="animate-fade-up">
            <FixtureBuilder
              isAdmin={authState.isAdmin}
              activeTournament={detail}
              onRequestSignIn={handleSignIn}
              onTournamentUpdated={handleTournamentUpdated}
              onDeleteTournament={handleDeleteTournament}
            />
          </div>
        ) : authState.isAdmin && activeTab === 'admins' ? (
          <div className="animate-fade-up">
            <AdminsView
              currentUserEmail={authState.email}
              onNotify={showToast}
            />
          </div>
        ) : loading ? (
          <div className="py-24 flex flex-col items-center justify-center text-slate-400 gap-3">
            <Loader2 className="h-7 w-7 animate-spin text-orange-500" />
            <p className="text-xs font-semibold">Cargando campeonato...</p>
          </div>
        ) : !detail ? (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center space-y-4 shadow-md animate-fade-up">
            <img
              src="/logo.jpg"
              alt="Logo del campeonato"
              className="h-20 w-20 rounded-2xl object-cover mx-auto ring-2 ring-orange-500/50 shadow-[0_8px_24px_rgba(249,115,22,0.25)]"
            />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Próximamente
            </h2>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              El rol de partidos y el seguimiento en vivo aparecerán aquí en
              cuanto la organización publique el fixture.
            </p>
            {authState.isAdmin && (
              <button
                onClick={() => setActiveTab('builder')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 text-xs font-extrabold shadow-md active:scale-95 transition-transform"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Crear campeonato y fixtures
              </button>
            )}
          </div>
        ) : activeTab === 'fixture' ? (
          <FixtureView
            detail={detail}
            bolilloMode={authState.isAdmin ? bolilloMode : false}
            isAdmin={authState.isAdmin}
            onSaveMatch={handleSaveMatch}
            onApplySchedule={handleApplySchedule}
            onAddManualMatch={handleAddManualMatch}
            onDrawDayMatches={handleDrawDayMatches}
            onClearDayMatches={handleClearDayMatches}
            onDeleteMatch={handleDeleteMatch}
          />
        ) : authState.isAdmin && activeTab === 'teams' ? (
          <div className="animate-fade-up">
            <TeamsDrawView
              detail={detail}
              isAdmin={authState.isAdmin}
              onSaveTeams={handleSaveTeams}
            />
          </div>
        ) : (
          <StandingsView
            detail={detail}
            bolilloMode={authState.isAdmin ? bolilloMode : false}
          />
        )}
      </main>

      {/* Discreet Footer with low-profile Admin login */}
      <footer className="max-w-3xl w-full mx-auto px-4 pt-6 pb-8 text-center no-print">
        <div className="border-t border-slate-200/80 pt-5 flex flex-col items-center gap-1">
          <p className="text-[11px] font-medium text-slate-500">
            {detail?.tournament.name || 'Campeonato Relámpago'} ·{' '}
            {new Date().getFullYear()}
          </p>

          {(detail?.tournament.organizer_sector ||
            detail?.tournament.organizer_delegate_one ||
            detail?.tournament.organizer_delegate_two) && (
            <div className="text-[11px] text-slate-400 space-y-0.5">
              {detail.tournament.organizer_sector && (
                <p>Organiza: {detail.tournament.organizer_sector}</p>
              )}
              {(detail.tournament.organizer_delegate_one ||
                detail.tournament.organizer_delegate_two) && (
                <p>
                  {[
                    detail.tournament.organizer_delegate_one,
                    detail.tournament.organizer_delegate_two,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </div>
          )}

          {authState.authenticated ? (
            <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-1">
              <span>{authState.email}</span>
              <span>·</span>
              <button
                onClick={handleSignOut}
                className="underline hover:text-slate-600"
              >
                Salir
              </button>
            </div>
          ) : (
            <button
              onClick={handleSignIn}
              className="text-[11px] text-slate-400/70 hover:text-slate-600 transition-colors pt-1"
            >
              Acceso organización
            </button>
          )}
        </div>
      </footer>

      {toast && (
        <div className="fixed bottom-5 left-4 right-4 sm:left-auto sm:right-5 z-50 bg-[#0b1117] text-white px-4 py-3 rounded-2xl shadow-xl border border-orange-500/30 flex items-center gap-2 text-xs font-bold animate-modal-spring no-print">
          <CheckCircle2 className="h-4 w-4 text-orange-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
