import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabaseGet, supabaseSet, supabaseSubscribe } from './SupabaseClient';

export interface GameLog {
  opponent: string; g: number; a: number; s: number; h: number; pim: number; playedUpLevel?: string;
}
export interface VideoItem { title: string; url: string; }
export interface CombineData { testedOn?: string; offIce?: Record<string, string>; onIce?: Record<string, string>; }
export interface GameGrade { opponent: string; date: string; grade: number; }

export interface Player {
  id: string; name: string; number: string; position: string;
  positionGroup: 'Forwards' | 'Defense' | 'Goalies';
  image?: string; headerImage?: string; bottomLine?: string; hometown?: string;
  year?: string; shoots?: string; catches?: string; height?: string; weight?: string;
  school?: string; gradYear?: string; gpa?: string; actScore?: string;
  additionalSports?: string; usaHockeyNumber?: string;
  coachNotes: Record<string, string>;
  gameLogs: GameLog[];
  videos: VideoItem[];
  combine?: CombineData;
  instat?: Record<string, number | string>;
  instatHistory?: Record<string, number[]>;
  gameGrades?: GameGrade[];
}

export interface Coach { id: string; name: string; role: string; phone: string; image?: string; }
export interface TeamRecord { coaches: Coach[]; players: Player[]; }
export interface RosterData { teams: Record<string, TeamRecord>; }

const STORAGE_KEY = 'hpha-roster-data';

const defaultData: RosterData = {
  teams: {
    '18U': { coaches: [], players: [] },
    '16U': { coaches: [], players: [] },
    '14U': { coaches: [], players: [] },
    '12U': { coaches: [], players: [] },
  },
};

interface Ctx {
  data: RosterData;
  setData: (n: RosterData) => void;
  /** Saves to Supabase. WARNING: refuses to write if data hasn't been hydrated yet —
   *  prevents the race where empty defaultData overwrites real data. Returns false on refusal. */
  saveData: (n?: RosterData) => Promise<boolean>;
  /** True after the first Supabase fetch resolves. Writes are blocked until this flips. */
  loaded: boolean;
}
const RosterContext = createContext<Ctx | null>(null);

export function RosterDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<RosterData>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : defaultData;
    } catch { return defaultData; }
  });
  const [loaded, setLoaded] = useState(false);

  // Hydrate from Supabase on mount + subscribe to realtime updates.
  // Accepts BOTH the wrapped shape {data:{teams:...},updatedAt:...} and the
  // unwrapped legacy shape {teams:...} that the original hutsonaaa.com used.
  useEffect(() => {
    let mounted = true;
    const extract = (remote: any): RosterData | null => {
      if (remote?.data?.teams) return remote.data;       // wrapped format (new admin writes)
      if (remote?.teams)        return remote;            // legacy unwrapped format
      return null;
    };
    (async () => {
      try {
        const remote = await supabaseGet(STORAGE_KEY);
        const parsed = extract(remote);
        if (mounted && parsed) {
          setData(parsed);
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed)); } catch {}
        }
      } finally {
        if (mounted) setLoaded(true);
      }
    })();
    const unsub = supabaseSubscribe(STORAGE_KEY, (remote: any) => {
      if (!mounted) return;
      const parsed = extract(remote);
      if (!parsed) return;
      setData(parsed);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed)); } catch {}
    });
    return () => { mounted = false; unsub(); };
  }, []);

  const saveData = async (next?: RosterData): Promise<boolean> => {
    if (!loaded) {
      console.warn('[saveData] BLOCKED — data not yet hydrated from Supabase. Refusing to write to prevent overwriting real data with empty defaults.');
      return false;
    }
    const payload = next ?? data;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(payload)); } catch {}
    return supabaseSet(STORAGE_KEY, { data: payload, updatedAt: Date.now() });
  };

  return (
    <RosterContext.Provider value={{ data, setData, saveData, loaded }}>
      {children}
    </RosterContext.Provider>
  );
}

export function useRosterData() {
  const ctx = useContext(RosterContext);
  if (!ctx) throw new Error('useRosterData must be used inside RosterDataProvider');
  return ctx;
}
