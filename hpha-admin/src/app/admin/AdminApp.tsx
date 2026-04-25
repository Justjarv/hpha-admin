// admin/AdminApp.tsx
// Mount point for the coach-first admin. Drop into the existing React tree.
// Route guard: only show when pathname starts with '/admin' (or whatever you prefer).
//
// Usage (in App.tsx):
//   <RosterDataProvider>
//     <Routes>
//       <Route path="/admin/*" element={<AdminApp />} />
//     </Routes>
//   </RosterDataProvider>
// ------------------------------------------------------------------
import { useEffect, useState } from 'react';
import './admin.css';
import { useAdmin, adminStore } from './state/adminStore';
import { loadInvite, clearInvite, type Invite } from './state/invites';
import { useRosterData } from '../components/RosterDataContext';

import { Fab } from './components/Fab';
import { QuickCreateSheet } from './components/QuickCreateSheet';
import { Toast } from './components/Toast';

import { SignIn } from './screens/SignIn';
import { LogStats } from './screens/LogStats';
import { Schedule } from './screens/Schedule';
import { SchedulePractice } from './screens/SchedulePractice';
// Remaining screens follow the same pattern — stub'd here until implemented:
import { TeamHome } from './screens/TeamHome';
import { PlayersList } from './screens/PlayersList';
import { PlayerCard } from './screens/PlayerCard';
import { GamesList } from './screens/GamesList';
import { GameDetail } from './screens/GameDetail';
import { PickForLog } from './screens/PickForLog';
import { LinkVideo } from './screens/LinkVideo';
import { AddPlayer } from './screens/AddPlayer';
import { Debug } from './screens/Debug';

import type { Screen } from './types';

const screens: Record<Screen, () => JSX.Element> = {
  'team-home':         () => <TeamHome />,
  'players-list':      () => <PlayersList />,
  'player-card':       () => <PlayerCard />,
  'schedule':          () => <Schedule />,
  'schedule-practice': () => <SchedulePractice />,
  'games-list':        () => <GamesList />,
  'game-detail':       () => <GameDetail />,
  'pick-for-log':      () => <PickForLog />,
  'log-stats':         () => <LogStats />,
  'link-video':        () => <LinkVideo />,
  // Sprint 2 screens — stub until built:
  'instat-upload':     () => <Stub label="InStat upload" />,
  'player-edit':       () => <Stub label="Edit player" />,
  'add-player':        () => <AddPlayer />,
  'import-roster':     () => <Stub label="Import roster" />,
  'all-teams':         () => <Stub label="All teams" />,
  'invite-coach':      () => <Stub label="Invite coach" />,
  'add-team':          () => <Stub label="Add team" />,
  'debug':             () => <Debug />,
};

export function AdminApp() {
  const [invite, setInvite] = useState<Invite | null>(() => loadInvite());
  const screen = useAdmin(s => s.screen);
  const Screen = screens[screen] ?? screens['team-home'];
  const { loaded } = useRosterData();

  // ALL HOOKS MUST BE CALLED BEFORE ANY EARLY RETURNS — Rules of Hooks.

  // Seed role/team from invite on first mount.
  useEffect(() => {
    if (invite) {
      adminStore.set({ role: invite.role, team: invite.team ?? '18U' });
    }
  }, []);

  // Edge-swipe-back gesture.
  useEffect(() => {
    let startX: number | null = null;
    const onStart = (e: TouchEvent) => { startX = e.touches[0].clientX < 24 ? e.touches[0].clientX : null; };
    const onEnd   = (e: TouchEvent) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (dx > 80) adminStore.goBack();
      startX = null;
    };
    document.addEventListener('touchstart', onStart, { passive: true });
    document.addEventListener('touchend',   onEnd,   { passive: true });
    return () => {
      document.removeEventListener('touchstart', onStart);
      document.removeEventListener('touchend',   onEnd);
    };
  }, []);

  if (!invite) {
    return (
      <div className="admin">
        <SignIn onSignedIn={() => setInvite(loadInvite())} />
      </div>
    );
  }

  // Block all admin screens (and therefore all write operations) until Supabase
  // data has hydrated. Prevents the catastrophic race where empty defaultData
  // gets written over real roster data.
  if (!loaded) {
    return (
      <div className="admin" style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', minHeight:'100dvh', padding:24 }}>
        <div style={{ fontFamily:'var(--font-display)', fontWeight:900, fontSize:36, color:'var(--yellow)' }}>
          HPHA
        </div>
        <div style={{ marginTop:16, color:'var(--muted)', fontSize:13, letterSpacing:'0.08em', textTransform:'uppercase' }}>
          Loading roster…
        </div>
      </div>
    );
  }

  return (
    <div className="admin">
      <Screen />
      <Fab />
      <QuickCreateSheet />
      <Toast />
      <TabBar />
    </div>
  );
}

function TabBar() {
  const role = useAdmin(s => s.role);
  const screen = useAdmin(s => s.screen);

  const tabs = role === 'admin'
    ? ['teams','games','players','debug']
    : ['team','games','players'];

  const current = screen === 'debug' ? 'debug'
                : screen.startsWith('game') ? 'games'
                : screen === 'players-list' || screen === 'player-card' || screen === 'player-edit' ? 'players'
                : screen === 'all-teams' ? 'teams'
                : 'team';

  const map = (n: string): Screen =>
    n === 'team' ? 'team-home' :
    n === 'games' ? 'games-list' :
    n === 'players' ? 'players-list' :
    n === 'teams' ? 'all-teams' :
    n === 'debug' ? 'debug' as any :
    'team-home';

  return (
    <nav className="tabbar" aria-label="Primary">
      {tabs.map(t => (
        <button
          key={t}
          className={current === t ? 'on' : ''}
          onClick={() => adminStore.goTo(map(t))}
        >
          {t.toUpperCase()}
        </button>
      ))}
    </nav>
  );
}

function Stub({ label }: { label: string }) {
  return (
    <div style={{ padding:24, color:'var(--muted)', textAlign:'center' }}>
      <div style={{ fontFamily:'var(--font-display)', fontWeight:900, fontSize:28, color:'var(--white)' }}>{label}</div>
      <div style={{ marginTop:8 }}>Screen scaffolded — wire to the prototype equivalent in sprint 2.</div>
      <button className="btn" style={{ marginTop:16 }} onClick={() => adminStore.goBack()}>Back</button>
    </div>
  );
}
