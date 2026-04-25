// Minimal AdminShell for the standalone admin project.
// Provides StatLine, TeamGame, and useTeamGames hook (localStorage-backed).
import { useCallback, useEffect, useState } from 'react';
import { supabaseGet, supabaseSet, supabaseSubscribe } from './SupabaseClient';

export interface StatLine {
  g: number; a: number; s: number; h: number; pim: number; dnp: boolean;
}

export interface TeamGame {
  id: string;
  opponent: string;
  date: string;
  time?: string;
  location?: string;
  level?: string;
  homeAway?: 'home' | 'away' | '';
  playerStats: Record<string, StatLine>;
  status?: 'scheduled' | 'logged';
}

const STORAGE_KEY = 'hpha-team-games';

export function useTeamGames() {
  const [gamesByTeam, setGamesByTeam] = useState<Record<string, TeamGame[]>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  });

  useEffect(() => {
    let mounted = true;
    // Accept both wrapped {data:{...},updatedAt:...} and unwrapped {team:[...]} shapes.
    const extract = (remote: any): Record<string, TeamGame[]> | null => {
      if (remote?.data && typeof remote.data === 'object') return remote.data;
      if (remote && typeof remote === 'object' && !('updatedAt' in remote)) return remote;
      return null;
    };
    (async () => {
      const remote = await supabaseGet(STORAGE_KEY);
      const parsed = extract(remote);
      if (mounted && parsed) {
        setGamesByTeam(parsed);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed)); } catch {}
      }
    })();
    const unsub = supabaseSubscribe(STORAGE_KEY, (remote: any) => {
      if (!mounted) return;
      const parsed = extract(remote);
      if (!parsed) return;
      setGamesByTeam(parsed);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed)); } catch {}
    });
    return () => { mounted = false; unsub(); };
  }, []);

  const persist = useCallback((next: Record<string, TeamGame[]>) => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
    supabaseSet(STORAGE_KEY, { data: next, updatedAt: Date.now() }).catch(() => {});
  }, []);

  const addGame = useCallback((team: string, game: TeamGame) => {
    setGamesByTeam(prev => {
      const next = { ...prev, [team]: [...(prev[team] ?? []), game] };
      persist(next);
      return next;
    });
  }, [persist]);

  const removeGame = useCallback((team: string, id: string) => {
    setGamesByTeam(prev => {
      const next = { ...prev, [team]: (prev[team] ?? []).filter(g => g.id !== id) };
      persist(next);
      return next;
    });
  }, [persist]);

  const replaceGames = useCallback((team: string, games: TeamGame[]) => {
    setGamesByTeam(prev => {
      const next = { ...prev, [team]: games };
      persist(next);
      return next;
    });
  }, [persist]);

  return { gamesByTeam, addGame, removeGame, replaceGames };
}
