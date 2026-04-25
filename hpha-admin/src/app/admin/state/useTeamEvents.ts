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
    (async () => {
      try {
        const remote = await supabaseGet(SUPABASE_KEY);
        if (mounted && remote?.data) {
          setEventsByTeam(remote.data);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(remote.data));
        }
      } catch {}
    })();
    const unsub = supabaseSubscribe(SUPABASE_KEY, (remote: any) => {
      if (!mounted || !remote?.data) return;
      setEventsByTeam(remote.data);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(remote.data)); } catch {}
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
