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
    setTimeout(() => setToast(null), 3400);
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
    <div className="min-h-screen bg-[#f4f5f2] flex flex-col">
      {/* Dark Stadium Header */}
      <header className="bg-[#0b1117] text-white sticky top-0 z-30 no-print">
        <div className="max-w-3xl mx-auto px-4 pt-4 pb-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-9 w-9 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center shrink-0">
                <Trophy className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-400">
                  {detail?.tournament.sport || 'Torneo Deportivo'}
                </p>
                <h1 className="font-display text-base sm:text-lg font-bold leading-tight truncate">
                  {detail?.tournament.name || 'Campeonato Relámpago'}
                </h1>
              </div>
            </div>

            {authState.isAdmin && (
              <div className="flex items-center gap-1.5 shrink-0">
                {detail && detail.matches.length > 0 && (
                  <button
                    onClick={() => setBolilloMode((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                      bolilloMode
                        ? 'bg-amber-400 text-[#0b1117]'
                        : 'bg-white/10 text-stone-200'
                    }`}
                  >
                    <Dices className="h-3.5 w-3.5" />
                    Bolillos
                  </button>
                )}
                {detail && (
                  <button
                    onClick={handleDeleteTournament}
                    className="p-1.5 rounded-lg bg-white/10 text-stone-300 active:text-red-400"
                    title="Eliminar torneo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  onClick={handleSignOut}
                  className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 active:bg-white/20"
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
              className="w-full px-3 py-2 text-xs font-semibold bg-white/10 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
            >
              {tournaments.map((t) => (
                <option key={t.id} value={t.id} className="text-slate-900">
                  {t.name}
                </option>
              ))}
            </select>
          )}

          <nav
            className="grid gap-1 bg-white/8 p-1 rounded-xl"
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
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all ${
                    active
                      ? 'bg-emerald-500 text-[#0b1117] shadow-xs'
                      : 'text-stone-300 hover:text-white'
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
      <main className="max-w-3xl w-full mx-auto px-4 py-5 flex-1 space-y-4">
        {signInWarning && (
          <div
            role="alert"
            className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs no-print"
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
            className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center justify-between text-xs"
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
          <div className="py-20 flex flex-col items-center justify-center text-stone-400 gap-2.5">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
            <p className="text-xs font-medium">Cargando campeonato...</p>
          </div>
        ) : !detail ? (
          <div className="bg-white rounded-2xl border border-stone-200/80 p-10 text-center space-y-3">
            <Trophy className="h-10 w-10 text-stone-300 mx-auto" />
            <h2 className="font-display text-base font-bold text-[#0b1117]">
              Próximamente
            </h2>
            <p className="text-xs text-stone-500 max-w-xs mx-auto">
              El rol de partidos aparecerá aquí en cuanto la organización
              publique el fixture.
            </p>
            {authState.isAdmin && (
              <button
                onClick={() => setActiveTab('builder')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0b1117] text-white text-xs font-bold mt-2"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-400" />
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

      {/* Discreet Footer with organizer credit and low-profile Admin login */}
      <footer className="max-w-3xl w-full mx-auto px-4 pt-6 pb-8 text-center no-print">
        <div className="border-t border-stone-200/70 pt-5 flex flex-col items-center gap-1.5">
          <p className="text-[11px] font-medium text-stone-500">
            {detail?.tournament.name || 'Campeonato Relámpago'} ·{' '}
            {new Date().getFullYear()}
          </p>

          {(detail?.tournament.organizer_sector ||
            detail?.tournament.organizer_delegate_one ||
            detail?.tournament.organizer_delegate_two) && (
            <p className="text-[11px] text-stone-400">
              {detail.tournament.organizer_sector && (
                <span>
                  Organiza:{' '}
                  <strong className="font-semibold text-stone-500">
                    {detail.tournament.organizer_sector}
                  </strong>
                </span>
              )}
              {detail.tournament.organizer_sector &&
                (detail.tournament.organizer_delegate_one ||
                  detail.tournament.organizer_delegate_two) && <span> · </span>}
              {(detail.tournament.organizer_delegate_one ||
                detail.tournament.organizer_delegate_two) && (
                <span>
                  Delegados:{' '}
                  {[
                    detail.tournament.organizer_delegate_one,
                    detail.tournament.organizer_delegate_two,
                  ]
                    .filter(Boolean)
                    .join(' / ')}
                </span>
              )}
            </p>
          )}

          {authState.authenticated ? (
            <div className="flex items-center gap-2 text-[11px] text-stone-400 pt-1">
              <span>
                {authState.isAdmin ? 'Admin:' : 'Sesión:'} {authState.email}
              </span>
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
              className="text-[11px] text-stone-400/70 hover:text-stone-600 transition-colors py-1"
            >
              Acceso organización
            </button>
          )}
        </div>
      </footer>

      {toast && (
        <div className="fixed bottom-5 left-4 right-4 sm:left-auto sm:right-5 z-50 bg-[#0b1117] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-xs font-semibold no-print">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
