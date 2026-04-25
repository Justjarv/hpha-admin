// admin/state/adminStore.ts
// Minimal store — no zustand, no redux. useSyncExternalStore keeps React 18 happy.
import { useSyncExternalStore } from 'react';
import type {
  Screen, SheetKind, Role, TeamName,
  DraftGame, DraftEvent, DraftStats,
} from '../types';

interface AdminState {
  role: Role;
  team: TeamName;
  screen: Screen;
  history: Screen[];
  sheet: SheetKind;
  selectedPlayerId: string | null;
  selectedGameId: string | null;
  draftGame: DraftGame | null;
  draftEvent: DraftEvent | null;
  draftStats: DraftStats | null;
}

const initial: AdminState = {
  role: 'coach',
  team: '18U',
  screen: 'team-home',
  history: [],
  sheet: null,
  selectedPlayerId: null,
  selectedGameId: null,
  draftGame: null,
  draftEvent: null,
  draftStats: null,
};

let state: AdminState = initial;
const listeners = new Set<() => void>();

function emit() { listeners.forEach(l => l()); }

export const adminStore = {
  getState: () => state,
  subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; },
  set: (patch: Partial<AdminState>) => {
    state = { ...state, ...patch };
    emit();
  },
  goTo: (screen: Screen) => {
    state = { ...state, history: [...state.history, state.screen], screen };
    emit();
  },
  goBack: () => {
    const prev = state.history[state.history.length - 1];
    if (!prev) return;
    state = { ...state, screen: prev, history: state.history.slice(0, -1) };
    emit();
  },
  openSheet: (sheet: SheetKind) => { state = { ...state, sheet }; emit(); },
  closeSheet: () => { state = { ...state, sheet: null }; emit(); },
};

export function useAdmin<T>(selector: (s: AdminState) => T): T {
  return useSyncExternalStore(adminStore.subscribe, () => selector(adminStore.getState()));
}

/** Haptic — no-op on desktop. */
export function haptic(kind: 'tap' | 'soft' | 'success' | 'warn' = 'tap') {
  if (typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  const p = { tap:[8], soft:[4], success:[10,40,10], warn:[20,50,20] }[kind];
  try { navigator.vibrate(p); } catch {}
}
