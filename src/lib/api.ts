import { getIdTokenOrNull } from './firebase';
import type {
  AdminRecord,
  AuthState,
  DayConfigInput,
  FixtureAudit,
  FixturePreviewResponse,
  GeneratedMatchPreview,
  TournamentDetail,
  TournamentSummary,
} from '../types/tournament';

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  attachAuth = false,
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  if (attachAuth) {
    const token = await getIdTokenOrNull();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
    cache: 'no-store',
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const msg = Array.isArray(data?.message)
      ? data.message.join('. ')
      : data?.message || `Error ${res.status}`;
    throw new Error(msg);
  }

  return data as T;
}

export const api = {
  getMe: () => apiFetch<AuthState>('/auth/me', {}, true),

  listTournaments: () => apiFetch<TournamentSummary[]>('/tournaments'),

  getTournament: (id: number) =>
    apiFetch<TournamentDetail>(`/tournaments/${id}`),

  createTournament: (payload: {
    name: string;
    sport?: string;
    organizerSector?: string;
    organizerDelegateOne?: string;
    organizerDelegateTwo?: string;
    winPoints: number;
    drawPoints: number;
    lossPoints: number;
  }) =>
    apiFetch<TournamentDetail>(
      '/tournaments',
      { method: 'POST', body: JSON.stringify(payload) },
      true,
    ),

  updateTournament: (
    id: number,
    payload: {
      name?: string;
      sport?: string;
      organizerSector?: string;
      organizerDelegateOne?: string;
      organizerDelegateTwo?: string;
    },
  ) =>
    apiFetch<TournamentDetail>(
      `/tournaments/${id}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      true,
    ),

  previewFixture: (payload: {
    teamCount: number;
    daysCount: number;
    days?: DayConfigInput[];
  }) =>
    apiFetch<FixturePreviewResponse>(
      '/tournaments/preview-fixture',
      { method: 'POST', body: JSON.stringify(payload) },
      true,
    ),

  saveFixtureOption: (
    tournamentId: number,
    payload: {
      label?: string;
      teamCount: number;
      daysCount: number;
      days?: DayConfigInput[];
      matches?: GeneratedMatchPreview[];
      audit?: FixtureAudit;
    },
  ) =>
    apiFetch<TournamentDetail>(
      `/tournaments/${tournamentId}/fixtures`,
      { method: 'POST', body: JSON.stringify(payload) },
      true,
    ),

  updateFixtureOption: (
    tournamentId: number,
    fixtureId: number,
    payload: {
      label?: string;
      teamCount: number;
      daysCount: number;
      days?: DayConfigInput[];
      matches?: GeneratedMatchPreview[];
      audit?: FixtureAudit;
    },
  ) =>
    apiFetch<TournamentDetail>(
      `/tournaments/${tournamentId}/fixtures/${fixtureId}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      true,
    ),

  lockFixtureOption: (tournamentId: number, fixtureId: number) =>
    apiFetch<TournamentDetail>(
      `/tournaments/${tournamentId}/fixtures/${fixtureId}/lock`,
      { method: 'POST' },
      true,
    ),

  selectFixtureOption: (tournamentId: number, fixtureId: number) =>
    apiFetch<TournamentDetail>(
      `/tournaments/${tournamentId}/fixtures/${fixtureId}/select`,
      { method: 'POST' },
      true,
    ),

  deleteFixtureOption: (tournamentId: number, fixtureId: number) =>
    apiFetch<TournamentDetail>(
      `/tournaments/${tournamentId}/fixtures/${fixtureId}`,
      { method: 'DELETE' },
      true,
    ),

  applySchedule: (
    tournamentId: number,
    days: Array<{
      dayNumber: number;
      label: string;
      eventDate?: string | null;
      startTime?: string;
      endTime?: string;
      matchCount: number;
    }>,
  ) =>
    apiFetch<TournamentDetail>(
      `/tournaments/${tournamentId}/schedule`,
      { method: 'POST', body: JSON.stringify({ days }) },
      true,
    ),

  addManualMatch: (
    tournamentId: number,
    dayNumber: number,
    payload: {
      homeSlot: number;
      awaySlot: number;
      scheduledTime?: string;
      eventDate?: string | null;
      label?: string;
      notes?: string;
    },
  ) =>
    apiFetch<TournamentDetail>(
      `/tournaments/${tournamentId}/days/${dayNumber}/matches`,
      { method: 'POST', body: JSON.stringify(payload) },
      true,
    ),

  drawDayMatches: (
    tournamentId: number,
    dayNumber: number,
    payload: {
      matchCount: number;
      startTime?: string;
      endTime?: string;
      eventDate?: string | null;
      label?: string;
    },
  ) =>
    apiFetch<TournamentDetail>(
      `/tournaments/${tournamentId}/days/${dayNumber}/draw`,
      { method: 'POST', body: JSON.stringify(payload) },
      true,
    ),

  clearDayMatches: (tournamentId: number, dayNumber: number) =>
    apiFetch<TournamentDetail>(
      `/tournaments/${tournamentId}/days/${dayNumber}/matches`,
      { method: 'DELETE' },
      true,
    ),

  deleteMatch: (tournamentId: number, matchId: number) =>
    apiFetch<TournamentDetail>(
      `/tournaments/${tournamentId}/matches/${matchId}`,
      { method: 'DELETE' },
      true,
    ),

  updateTeams: (
    id: number,
    teams: Array<{
      slotNumber: number;
      realName?: string | null;
      delegateOne?: string;
      delegateTwo?: string;
      color?: string;
    }>,
  ) =>
    apiFetch<TournamentDetail>(
      `/tournaments/${id}/teams`,
      { method: 'PATCH', body: JSON.stringify({ teams }) },
      true,
    ),

  updateMatchScore: (
    tournamentId: number,
    matchId: number,
    payload: {
      dayNumber?: number;
      scheduledTime?: string;
      homeScore?: number | null;
      awayScore?: number | null;
      homeYellowCards?: number;
      awayYellowCards?: number;
      homeRedCards?: number;
      awayRedCards?: number;
      status?:
        | 'scheduled'
        | 'first_half'
        | 'halftime'
        | 'second_half'
        | 'played'
        | 'suspended';
      notes?: string;
    },
  ) =>
    apiFetch<TournamentDetail>(
      `/tournaments/${tournamentId}/matches/${matchId}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      true,
    ),

  deleteTournament: (id: number) =>
    apiFetch<{ deleted: boolean; id: number }>(
      `/tournaments/${id}`,
      { method: 'DELETE' },
      true,
    ),

  listAdmins: () => apiFetch<AdminRecord[]>('/admins', {}, true),

  addAdmin: (payload: { email: string; displayName?: string }) =>
    apiFetch<AdminRecord>(
      '/admins',
      { method: 'POST', body: JSON.stringify(payload) },
      true,
    ),

  removeAdmin: (id: number) =>
    apiFetch<{ deleted: boolean; id: number }>(
      `/admins/${id}`,
      { method: 'DELETE' },
      true,
    ),
};
