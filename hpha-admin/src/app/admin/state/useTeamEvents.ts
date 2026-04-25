// admin/state/useTeamEvents.ts
// Events CRUD mirroring the pattern of useTeamGames in AdminShell.
import { useCallback, useEffect, useState } from 'react';
import { supabaseGet, supabaseSet, supabaseSubscribe } from '../../components/SupabaseClient';
import type { TeamEvent, TeamName } from '../types';

const STORAGE_KEY = 'hpha-team-events';
const SUPABASE_KEY = 'hpha-team-events';

type EventsMap = Record<string, TeamEvent[]>;

export function useTeamEvents() {
  const [eventsByTeam, setEventsByTeam] = useState<EventsMap>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  });

  // Hydrate from Supabase on mount + subscribe to remote changes.
  useEffect(() => {
    let mounted = true;
    const extract = (remote: any): EventsMap | null => {
      if (remote?.data && typeof remote.data === 'object') return remote.data;
      if (remote && typeof remote === 'object' && !('updatedAt' in remote)) return remote;
      return null;
    };
    (async () => {
      try {
        const remote = await supabaseGet(SUPABASE_KEY);
        const parsed = extract(remote);
        if (mounted && parsed) {
          setEventsByTeam(parsed);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        }
      } catch {}
    })();
    const unsub = supabaseSubscribe(SUPABASE_KEY, (remote: any) => {
      if (!mounted) return;
      const parsed = extract(remote);
      if (!parsed) return;
      setEventsByTeam(parsed);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed)); } catch {}
    });
    return () => { mounted = false; unsub?.(); };
  }, []);

  const persist = useCallback((next: EventsMap) => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
    // Fire-and-forget sync — publishQueue handles retry / LWW for user-initiated publishes.
    supabaseSet(SUPABASE_KEY, { data: next, updatedAt: Date.now() }).catch(() => {});
  }, []);

  const addEvent = useCallback((team: TeamName, e: TeamEvent) => {
    setEventsByTeam(prev => {
      const next = { ...prev, [team]: [...(prev[team] ?? []), e] };
      persist(next);
      return next;
    });
  }, [persist]);

  const removeEvent = useCallback((team: TeamName, id: string) => {
    setEventsByTeam(prev => {
      const next = { ...prev, [team]: (prev[team] ?? []).filter(x => x.id !== id) };
      persist(next);
      return next;
    });
  }, [persist]);

  return { eventsByTeam, addEvent, removeEvent };
}
