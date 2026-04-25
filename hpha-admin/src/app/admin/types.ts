// admin/types.ts
// ------------------------------------------------------------------
// Single source of truth for admin types. Re-exports existing
// front-end types (DO NOT fork these) and adds TeamEvent.
// ------------------------------------------------------------------

export type {
  Player,
  Coach,
  GameLog,
  VideoItem,
  CombineData,
  GameGrade,
  RosterData,
  TeamRecord,
} from '../components/RosterDataContext';

// Existing TeamGame/StatLine live in AdminShell — re-export to avoid drift.
export type { TeamGame, StatLine } from '../components/AdminShell';

export type TeamName = '18U' | '16U' | '14U' | '12U';
export const TEAM_NAMES: TeamName[] = ['18U', '16U', '14U', '12U'];

/** NEW: practice / off-ice / film — separate from TeamGame (no stats, no opponent). */
export interface TeamEvent {
  id: string;
  type: 'practice' | 'off-ice' | 'film';
  title: string;
  date: string;      // YYYY-MM-DD
  time?: string;     // HH:MM
  location?: string;
  notes?: string;
}

export type Role = 'coach' | 'admin';

export type Screen =
  | 'team-home'
  | 'players-list'
  | 'player-card'
  | 'schedule'
  | 'schedule-practice'
  | 'games-list'
  | 'game-detail'
  | 'pick-for-log'
  | 'log-stats'
  | 'link-video'
  | 'instat-upload'
  | 'player-edit'
  | 'add-player'
  | 'import-roster'
  | 'all-teams'
  | 'invite-coach'
  | 'add-team'
  | 'debug';

export type SheetKind =
  | null
  | 'team-picker'
  | 'player-picker'
  | 'opponent'
  | 'date'
  | 'game-picker'
  | 'quick-create';

export interface DraftGame {
  scope: 'team' | 'player';
  playerId?: string;
  opponent?: string;
  date: string;
  time?: string;
  location?: string;
  homeAway: 'home' | 'away';
  level?: string;
}

export interface DraftEvent {
  type: TeamEvent['type'];
  title?: string;
  date: string;
  time?: string;
  location?: string;
  notes?: string;
}

export interface DraftStats {
  g: number;
  a: number;
  s: number;
  h: number;
  pim: number;
  dnp: boolean;
}
