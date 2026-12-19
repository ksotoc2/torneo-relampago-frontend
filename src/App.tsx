import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Dices,
  ExternalLink,
  Loader2,
  LogOut,
  SlidersHorizontal,
  Trash2,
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
    showToast('Equipos y delegados guardados.');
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
        `¿Eliminar el campeonato "${detail.tournament.name}" y todos sus fixtures y partidos?`,
      )
    ) {
      return;
    }
    await api.deleteTournament(detail.tournament.id);
    showToast('Campeonato eliminado.');
    await loadTournaments();
  };

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    adminOnly?: boolean;
  }> = [
    { id: 'fixture', label: 'Partidos' },
    { id: 'standings', label: 'Posiciones' },
    { id: 'builder', label: 'Fixture', adminOnly: true },
    { id: 'teams', label: 'Sorteo', adminOnly: true },
    { id: 'admins', label: 'Admins', adminOnly: true },
  ];

  const visibleNav = navItems.filter(
    (item) => !item.adminOnly || authState.isAdmin,
  );

  return (
    <div className="min-h-screen bg-[#fafafa] text-stone-900 flex flex-col">
      {/* Minimalist White Header */}
      <header className="bg-white/95 backdrop-blur border-b border-stone-200/80 sticky top-0 z-30 no-print">
        <div className="max-w-2xl mx-auto px-4 pt-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/logo.jpg"
                alt="Logo del campeonato"
                className="h-11 w-11 rounded-xl object-cover border border-stone-200/80 shrink-0"
              />
              <div className="min-w-0">
                <h1 className="font-display text-base sm:text-lg font-bold text-stone-900 leading-tight truncate">
                  {detail?.tournament.name || 'Campeonato Relámpago'}
                </h1>
                {detail?.tournament.organizer_sector && (
                  <p className="text-[11px] text-stone-400 truncate">
                    Organiza {detail.tournament.organizer_sector}
                  </p>
                )}
              </div>
            </div>

            {authState.isAdmin && (
              <div className="flex items-center gap-1 shrink-0">
                {detail && detail.matches.length > 0 && (
                  <button
                    onClick={() => setBolilloMode((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                      bolilloMode
                        ? 'bg-orange-50 text-orange-700 border border-orange-200'
                        : 'text-stone-500 hover:bg-stone-100'
                    }`}
                    title="Alternar vista de bolillos"
                  >
                    <Dices className="h-3.5 w-3.5" />
                    Bolillos
                  </button>
                )}
                {detail && (
                  <button
                    onClick={handleDeleteTournament}
                    className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-stone-100"
                    title="Eliminar torneo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  onClick={handleSignOut}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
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
              className="w-full px-3 py-1.5 text-xs font-medium bg-stone-50 border border-stone-200 rounded-lg text-stone-700 focus:outline-none focus:ring-1 focus:ring-orange-500"
            >
              {tournaments.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}

          {/* Clean underline tabs */}
          <nav className="flex items-center gap-5 overflow-x-auto no-scrollbar">
            {visibleNav.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`pb-2.5 pt-1 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
                    active
                      ? 'border-orange-600 text-stone-950'
                      : 'border-transparent text-stone-400 hover:text-stone-700'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl w-full mx-auto px-4 py-5 flex-1 space-y-4">
        {signInWarning && (
          <div
            role="alert"
            className="bg-amber-50 border border-amber-200 text-amber-900 px-3.5 py-2.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs no-print"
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
            className="bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 rounded-xl flex items-center justify-between text-xs"
          >
            <span>{error}</span>
            <button
              onClick={() => loadTournaments(activeId ?? undefined)}
              className="font-semibold underline shrink-0"
            >
              Reintentar
            </button>
          </div>
        )}

        {authState.isAdmin && activeTab === 'builder' ? (
          <FixtureBuilder
            isAdmin={authState.isAdmin}
            activeTournament={detail}
            onRequestSignIn={handleSignIn}
            onTournamentUpdated={handleTournamentUpdated}
          />
        ) : authState.isAdmin && activeTab === 'admins' ? (
          <AdminsView
            currentUserEmail={authState.email}
            onNotify={showToast}
          />
        ) : loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-stone-400 gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-orange-600" />
            <p className="text-xs">Cargando...</p>
          </div>
        ) : !detail ? (
          <div className="bg-white rounded-2xl border border-stone-200/70 p-10 text-center space-y-3">
            <img
              src="/logo.jpg"
              alt="Logo del campeonato"
              className="h-16 w-16 rounded-2xl object-cover mx-auto border border-stone-200"
            />
            <h2 className="font-display text-base font-bold text-stone-900">
              Próximamente
            </h2>
            <p className="text-xs text-stone-500 max-w-xs mx-auto">
              El rol de partidos aparecerá aquí en cuanto la organización
              publique el fixture.
            </p>
            {authState.isAdmin && (
              <button
                onClick={() => setActiveTab('builder')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold mt-1"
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
            onSaveScore={handleSaveScore}
          />
        ) : authState.isAdmin && activeTab === 'teams' ? (
          <TeamsDrawView
            detail={detail}
            isAdmin={authState.isAdmin}
            onSaveTeams={handleSaveTeams}
          />
        ) : (
          <StandingsView
            detail={detail}
            bolilloMode={authState.isAdmin ? bolilloMode : false}
          />
        )}
      </main>

      {/* Discreet Minimalist Footer */}
      <footer className="max-w-2xl w-full mx-auto px-4 pt-6 pb-8 text-center no-print">
        <div className="border-t border-stone-200/70 pt-5 flex flex-col items-center gap-1">
          <p className="text-[11px] text-stone-400">
            {detail?.tournament.name || 'Campeonato Relámpago'} ·{' '}
            {new Date().getFullYear()}
          </p>

          {(detail?.tournament.organizer_sector ||
            detail?.tournament.organizer_delegate_one ||
            detail?.tournament.organizer_delegate_two) && (
            <div className="text-[11px] text-stone-400 space-y-0.5">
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
            <div className="flex items-center gap-2 text-[11px] text-stone-400 pt-1">
              <span>{authState.email}</span>
              <span>·</span>
              <button
                onClick={handleSignOut}
                className="underline hover:text-stone-600"
              >
                Salir
              </button>
            </div>
          ) : (
            <button
              onClick={handleSignIn}
              className="text-[11px] text-stone-400/70 hover:text-stone-600 transition-colors pt-1"
            >
              Acceso organización
            </button>
          )}
        </div>
      </footer>

      {toast && (
        <div className="fixed bottom-5 left-4 right-4 sm:left-auto sm:right-5 z-50 bg-stone-900 text-white px-4 py-2.5 rounded-xl shadow-md flex items-center gap-2 text-xs font-medium no-print">
          <CheckCircle2 className="h-4 w-4 text-orange-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
