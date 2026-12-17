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

  // Track Firebase Auth state (non-forced: visitors browse freely)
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
    showToast(`Campeonato "${saved.tournament.name}" guardado correctamente.`);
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
    showToast('Marcador actualizado y tabla recalculada.');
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

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-500 to-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-slate-900 leading-tight">
                Campeonato Relámpago
              </h1>
              <p className="text-xs text-slate-500">
                Fixture por bolillos, sorteo de equipos y tabla en vivo
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {tournaments.length > 0 && (
              <select
                value={activeId ?? ''}
                onChange={(e) => handleSelectTournament(Number(e.target.value))}
                className="px-3 py-2 text-xs sm:text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  bolilloMode
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
                title="Alternar entre nombres de bolillos (Equipo 1..N) y equipos reales"
              >
                <Dices className="h-3.5 w-3.5" />
                {bolilloMode
                  ? 'Mostrando: Bolillos'
                  : hasAnyRealTeam
                    ? 'Mostrando: Equipos Reales'
                    : 'Modo Bolillos'}
              </button>
            )}

            {authLoading ? (
              <span className="px-3 py-2 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin inline" />
              </span>
            ) : authState.authenticated ? (
              <div className="flex items-center gap-2 bg-slate-100 pl-3 pr-1.5 py-1 rounded-xl">
                <div className="text-right">
                  <p className="text-xs font-bold text-slate-800 leading-tight">
                    {authState.isAdmin ? 'Admin' : 'Solo lectura'}
                  </p>
                  <p className="text-[11px] text-slate-500 max-w-[140px] truncate">
                    {authState.email}
                  </p>
                </div>
                <button
                  onClick={handleSignOut}
                  className="p-2 rounded-lg text-slate-600 hover:bg-white hover:text-red-600 transition-colors"
                  title="Cerrar sesión"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={handleSignIn}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors"
              >
                <LogIn className="h-4 w-4" />
                Acceso Admin
              </button>
            )}
          </div>
        </div>

        {/* SPA Tabs */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-2 overflow-x-auto border-t border-slate-100">
          <nav className="flex items-center gap-1 py-2">
            <button
              onClick={() => setActiveTab('fixture')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'fixture'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <CalendarDays className="h-4 w-4" />
              Rol de Partidos
            </button>

            <button
              onClick={() => setActiveTab('builder')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'builder'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Generador de Fixture
            </button>

            <button
              onClick={() => setActiveTab('teams')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'teams'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Users className="h-4 w-4" />
              Sorteo y Equipos
            </button>

            <button
              onClick={() => setActiveTab('standings')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'standings'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Trophy className="h-4 w-4" />
              Tabla de Posiciones
            </button>

            {authState.isAdmin && (
              <button
                onClick={() => setActiveTab('admins')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                  activeTab === 'admins'
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Shield className="h-4 w-4" />
                Administradores
              </button>
            )}
          </nav>

          {authState.isAdmin && detail && (
            <button
              onClick={handleDeleteTournament}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
              title="Eliminar campeonato actual"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Eliminar torneo
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 flex-1 space-y-5">
        {signInWarning && (
          <div
            role="alert"
            className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm no-print"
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold shrink-0"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Abrir en navegador para iniciar sesión
              </a>
            )}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center justify-between text-sm"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={() => loadTournaments(activeId ?? undefined)}
              className="text-xs font-semibold underline"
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
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-xl mx-auto shadow-sm space-y-4">
            <div className="h-14 w-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <Trophy className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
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
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Crear primer fixture
              </button>
            ) : (
              <button
                onClick={handleSignIn}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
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

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-sm no-print">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
