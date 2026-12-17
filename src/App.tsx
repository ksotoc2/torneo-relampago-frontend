import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Dices,
  ExternalLink,
  Loader2,
  LogIn,
  LogOut,
  Shield,
  SlidersHorizontal,
  Trash2,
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
  TournamentDetail,
  TournamentSummary,
} from './types/tournament';

type ActiveTab = 'fixture' | 'builder' | 'teams' | 'standings' | 'admins';

export default function App() {
  const [authState, setAuthState] = useState<AuthState>({
    authenticated: false,
    isAdmin: false,
    email: null,
    name: null,
    picture: null,
  });
  const [authLoading, setAuthLoading] = useState(true);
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
    setTimeout(() => setToast(null), 3500);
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
        setAuthLoading(false);
        return;
      }
      try {
        const me = await api.getMe();
        setAuthState(me);
      } catch {
        setAuthState({
          authenticated: true,
          isAdmin: false,
          email: user.email,
          name: user.displayName,
          picture: user.photoURL,
        });
      } finally {
        setAuthLoading(false);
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
            'Tu navegador bloqueó la ventana emergente de inicio de sesión.',
          standaloneUrl: res.standaloneUrl || getStandaloneUrl(),
        });
      } else if (res.error) {
        setSignInWarning({ message: res.error });
      }
    }
  };

  const handleSignOut = async () => {
    await signOutAdmin();
    if (activeTab === 'admins') setActiveTab('fixture');
    showToast('Sesión cerrada.');
  };

  const handleTournamentSaved = async (saved: TournamentDetail) => {
    await loadTournaments(Number(saved.tournament.id));
    setDetail(saved);
    setActiveTab('fixture');
    showToast(`Campeonato "${saved.tournament.name}" guardado.`);
  };

  const handleSaveTeams = async (
    teams: Array<{
      slotNumber: number;
      realName: string | null;
      delegation: string;
      color: string;
    }>,
  ) => {
    if (!detail) return;
    const updated = await api.updateTeams(detail.tournament.id, teams);
    setDetail(updated);
    showToast('Asignación de bolillos guardada.');
  };

  const handleSaveScore = async (
    matchId: number,
    homeScore: number | null,
    awayScore: number | null,
    notes: string,
  ) => {
    if (!detail) return;
    const updated = await api.updateMatchScore(detail.tournament.id, matchId, {
      homeScore,
      awayScore,
      notes,
    });
    setDetail(updated);
    showToast('Marcador actualizado.');
  };

  const handleDeleteTournament = async () => {
    if (!detail) return;
    if (
      !window.confirm(
        `¿Eliminar el campeonato "${detail.tournament.name}" y todos sus partidos?`,
      )
    ) {
      return;
    }
    await api.deleteTournament(detail.tournament.id);
    showToast('Campeonato eliminado.');
    await loadTournaments();
  };

  const hasAnyRealTeam =
    detail?.teamSlots.some((s) => s.real_name && s.real_name.trim().length > 0) ??
    false;

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    shortLabel: string;
    icon: typeof CalendarDays;
    adminOnly?: boolean;
  }> = [
    {
      id: 'fixture',
      label: 'Rol de Partidos',
      shortLabel: 'Fixture',
      icon: CalendarDays,
    },
    {
      id: 'builder',
      label: 'Generador',
      shortLabel: 'Generar',
      icon: SlidersHorizontal,
    },
    {
      id: 'teams',
      label: 'Sorteo y Equipos',
      shortLabel: 'Bolillos',
      icon: Users,
    },
    {
      id: 'standings',
      label: 'Posiciones',
      shortLabel: 'Tabla',
      icon: Trophy,
    },
    {
      id: 'admins',
      label: 'Administradores',
      shortLabel: 'Admins',
      icon: Shield,
      adminOnly: true,
    },
  ];

  const visibleNav = navItems.filter((item) => !item.adminOnly || authState.isAdmin);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-24 md:pb-6">
      {/* Compact Mobile/Tablet-first Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 no-print">
        <div className="max-w-5xl mx-auto px-4 py-3 space-y-2.5">
          {/* Row 1: Brand + Auth */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
                <Trophy className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight truncate">
                  Campeonato Relámpago
                </h1>
                <p className="text-[11px] text-slate-500 truncate">
                  Fixture por bolillos y tabla en vivo
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {authLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
              ) : authState.authenticated ? (
                <div className="flex items-center gap-1.5 bg-slate-100 pl-2.5 pr-1 py-1 rounded-xl">
                  <div className="text-right hidden sm:block">
                    <p className="text-[11px] font-bold text-slate-800 leading-tight">
                      {authState.isAdmin ? 'Admin' : 'Solo lectura'}
                    </p>
                    <p className="text-[10px] text-slate-500 max-w-[120px] truncate">
                      {authState.email}
                    </p>
                  </div>
                  <span className="sm:hidden text-[11px] font-bold text-indigo-700">
                    {authState.isAdmin ? 'Admin' : 'Lectura'}
                  </span>
                  <button
                    onClick={handleSignOut}
                    className="p-1.5 rounded-lg text-slate-600 active:bg-white active:text-red-600"
                    title="Cerrar sesión"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleSignIn}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 active:bg-slate-800 text-white text-xs font-bold shadow-xs"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Admin
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Tournament switcher + Bolillos toggle */}
          {(tournaments.length > 0 || detail) && (
            <div className="flex items-center gap-2">
              {tournaments.length > 0 && (
                <select
                  value={activeId ?? ''}
                  onChange={(e) => handleSelectTournament(Number(e.target.value))}
                  className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {tournaments.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.team_count} eq · {t.days_count}d)
                    </option>
                  ))}
                </select>
              )}

              {detail && (
                <button
                  onClick={() => setBolilloMode((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border shrink-0 transition-colors ${
                    bolilloMode
                      ? 'bg-amber-50 border-amber-200 text-amber-800'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <Dices className="h-3.5 w-3.5" />
                  {bolilloMode
                    ? 'Bolillos'
                    : hasAnyRealTeam
                      ? 'Equipos'
                      : 'Bolillos'}
                </button>
              )}

              {authState.isAdmin && detail && (
                <button
                  onClick={handleDeleteTournament}
                  className="p-2 rounded-xl border border-slate-200 text-slate-400 active:text-red-600 active:bg-red-50 shrink-0"
                  title="Eliminar campeonato actual"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Tablet/Desktop top tabs */}
        <div className="hidden md:block border-t border-slate-100">
          <nav className="max-w-5xl mx-auto px-4 flex items-center gap-1 py-2">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                    activeTab === item.id
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl w-full mx-auto px-3.5 sm:px-6 py-4 sm:py-6 flex-1 space-y-4">
        {signInWarning && (
          <div
            role="alert"
            className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm no-print"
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
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold shrink-0"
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
            className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center justify-between text-xs sm:text-sm"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={() => loadTournaments(activeId ?? undefined)}
              className="text-xs font-bold underline shrink-0"
            >
              Reintentar
            </button>
          </div>
        )}

        {activeTab === 'builder' ? (
          <FixtureBuilder
            isAdmin={authState.isAdmin}
            activeTournament={detail}
            onRequestSignIn={handleSignIn}
            onTournamentSaved={handleTournamentSaved}
          />
        ) : activeTab === 'admins' && authState.isAdmin ? (
          <AdminsView
            currentUserEmail={authState.email}
            onNotify={showToast}
          />
        ) : loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-3">
            <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
            <p className="text-sm">Cargando campeonato...</p>
          </div>
        ) : !detail ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center max-w-lg mx-auto shadow-sm space-y-4">
            <div className="h-14 w-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <Trophy className="h-7 w-7" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              Aún no hay un campeonato publicado
            </h2>
            <p className="text-sm text-slate-600">
              {authState.isAdmin
                ? 'Crea tu primer campeonato relámpago generando el rol de partidos por bolillos.'
                : 'Cuando un administrador publique el fixture del campeonato, aparecerá aquí automáticamente.'}
            </p>
            {authState.isAdmin ? (
              <button
                onClick={() => setActiveTab('builder')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 active:bg-indigo-700 text-white text-sm font-semibold shadow-sm"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Crear primer fixture
              </button>
            ) : (
              <button
                onClick={handleSignIn}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-900 active:bg-slate-800 text-white text-sm font-semibold"
              >
                <LogIn className="h-4 w-4" />
                Ingresar como Administrador
              </button>
            )}
          </div>
        ) : activeTab === 'fixture' ? (
          <FixtureView
            detail={detail}
            bolilloMode={bolilloMode}
            isAdmin={authState.isAdmin}
            onSaveScore={handleSaveScore}
          />
        ) : activeTab === 'teams' ? (
          <TeamsDrawView
            detail={detail}
            isAdmin={authState.isAdmin}
            onSaveTeams={handleSaveTeams}
          />
        ) : (
          <StandingsView detail={detail} bolilloMode={bolilloMode} />
        )}
      </main>

      {/* Fixed Bottom Navigation Bar for Mobile & Small Tablets */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] no-print">
        <div
          className="grid gap-1"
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
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors ${
                  active ? 'text-indigo-600 bg-indigo-50/70' : 'text-slate-500'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-bold mt-0.5 truncate">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {toast && (
        <div className="fixed bottom-20 md:bottom-5 left-4 right-4 sm:left-auto sm:right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-sm no-print">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
