export interface AuthState {
  authenticated: boolean;
  isAdmin: boolean;
  email: string | null;
  name: string | null;
  picture: string | null;
}

export interface AdminRecord {
  id: number;
  email: string;
  display_name: string;
  created_by: string;
  created_at: string;
}

export interface TournamentSummary {
  id: number;
  name: string;
  sport: string;
  organizer_sector: string;
  organizer_delegate_one: string;
  organizer_delegate_two: string;
  team_count: number;
  days_count: number;
  win_points: number;
  draw_points: number;
  loss_points: number;
  active_fixture_id: number | null;
  status: 'draft' | 'active' | 'finished';
  created_at: string;
  updated_at: string;
}

export interface TournamentDay {
  id?: number;
  day_number: number;
  label: string;
  event_date?: string | null;
  start_time: string;
  end_time: string;
  match_count: number;
}

export interface DayConfigInput {
  dayNumber: number;
  label: string;
  eventDate?: string | null;
  startTime: string;
  endTime: string;
  matchCount: number;
}

export interface TeamSlot {
  id: number;
  tournament_id: number;
  slot_number: number;
  placeholder_name: string;
  real_name: string | null;
  delegate_one: string;
  delegate_two: string;
  delegation: string;
  color: string;
}

export type MatchStatus =
  | 'scheduled'
  | 'first_half'
  | 'halftime'
  | 'second_half'
  | 'played'
  | 'suspended';

export interface MatchRecord {
  id: number;
  tournament_id: number;
  day_number: number;
  order_in_day: number;
  global_order: number;
  scheduled_time: string;
  home_slot: number;
  away_slot: number;
  home_score: number | null;
  away_score: number | null;
  home_yellow_cards?: number;
  away_yellow_cards?: number;
  home_red_cards?: number;
  away_red_cards?: number;
  status: MatchStatus;
  notes: string;
}

export interface GeneratedMatchPreview {
  dayNumber: number;
  orderInDay: number;
  globalOrder: number;
  scheduledTime: string;
  homeSlot: number;
  awaySlot: number;
}

export interface TeamRestStat {
  slotNumber: number;
  totalMatches: number;
  firstOfDayCount: number;
  firstOfDayDays: number[];
  consecutiveViolations: number;
  minSameDayRest: number | null;
  matchesPerDay: Record<number, number>;
}

export interface FixtureAudit {
  totalMatches: number;
  firstOfDayViolations: number;
  consecutiveViolations: number;
  sameDayRepeatPairs: number;
  twoOrMoreRestPairs: number;
  oneMatchRestPairs: number;
  twoOrMoreRestPct: number;
  warnings: string[];
  perTeam: TeamRestStat[];
}

export interface FixtureOptionRecord {
  id: number;
  tournament_id: number;
  label: string;
  team_count: number;
  days_count: number;
  days_config: DayConfigInput[];
  matches_data: GeneratedMatchPreview[];
  audit_data: FixtureAudit;
  is_locked: boolean;
  is_selected: boolean;
  created_at: string;
  updated_at: string;
}

export interface StandingRow {
  slotNumber: number;
  placeholderName: string;
  realName: string | null;
  delegateOne: string;
  delegateTwo: string;
  displayName: string;
  color: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  suspended?: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  yellowCards: number;
  redCards: number;
  points: number;
}

export interface TournamentDetail {
  tournament: TournamentSummary;
  days: TournamentDay[];
  teamSlots: TeamSlot[];
  matches: MatchRecord[];
  standings: StandingRow[];
  audit: FixtureAudit;
  fixtureOptions: FixtureOptionRecord[];
}

export interface FixturePreviewResponse {
  matches: GeneratedMatchPreview[];
  audit: FixtureAudit;
}
