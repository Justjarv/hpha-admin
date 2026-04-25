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

interface Ctx { data: RosterData; setData: (n: RosterData) => void; saveData: (n?: RosterData) => Promise<boolean>; }
const RosterContext = createContext<Ctx | null>(null);

export function RosterDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<RosterData>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : defaultData;
    } catch { return defaultData; }
  });

  // Hydrate from Supabase on mount + subscribe to realtime updates.
  useEffect(() => {
    let mounted = true;
    (async () => {
      const remote = await supabaseGet(STORAGE_KEY);
      if (mounted && remote?.data) {
        setData(remote.data);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(remote.data)); } catch {}
      }
    })();
    const unsub = supabaseSubscribe(STORAGE_KEY, (remote: any) => {
      if (!mounted || !remote?.data) return;
      setData(remote.data);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(remote.data)); } catch {}
    });
    return () => { mounted = false; unsub(); };
  }, []);

  const saveData = async (next?: RosterData) => {
    const payload = next ?? data;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(payload)); } catch {}
    return supabaseSet(STORAGE_KEY, { data: payload, updatedAt: Date.now() });
  };

  return (
    <RosterContext.Provider value={{ data, setData, saveData }}>
      {children}
    </RosterContext.Provider>
  );
}

export function useRosterData() {
  const ctx = useContext(RosterContext);
  if (!ctx) throw new Error('useRosterData must be used inside RosterDataProvider');
  return ctx;
}
