// admin/screens/TeamHome.tsx
import { adminStore, useAdmin } from '../state/adminStore';
import { useRosterData } from '../../components/RosterDataContext';
import { useTeamGames } from '../../components/AdminShell';
import { useTeamEvents } from '../state/useTeamEvents';
import { clearInvite, loadInvite } from '../state/invites';

export function TeamHome() {
  const team = useAdmin(s => s.team);
  const { data } = useRosterData();
  const { gamesByTeam } = useTeamGames();
  const { eventsByTeam } = useTeamEvents();

  const roster = data.teams[team]?.players ?? [];
  const games = (gamesByTeam[team] ?? []).slice().sort((a,b) => (a.date||'').localeCompare(b.date||''));
  const next = games.find(g => (g.date || '') >= new Date().toISOString().slice(0,10));
  const events = (eventsByTeam[team] ?? []).slice().sort((a,b) => a.date.localeCompare(b.date));

  const me = loadInvite();

  return (
    <div style={{ padding:'16px 16px 96px' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline' }}>
        <div className="eyebrow">{team} · {roster.length} skaters</div>
        {me && (
          <button
            style={{ background:'transparent', border:0, color:'var(--muted)', fontSize:11, letterSpacing:'0.08em', textTransform:'uppercase', cursor:'pointer' }}
            onClick={() => {
              if (!confirm('Sign out of ' + me.name + '?')) return;
              clearInvite();
              window.location.reload();
            }}
          >
            {me.name} · Sign out
          </button>
        )}
      </div>
      <h2 style={{ marginTop:4 }}>The <em>Clipboard.</em></h2>

      {next && (
        <div className="card" style={{ marginTop:12 }}>
          <div style={{ fontSize:12, color:'var(--muted)' }}>Next up</div>
          <div style={{ fontFamily:'var(--font-display)', fontWeight:900, fontSize:28, marginTop:4 }}>
            {next.homeAway === 'home' ? 'vs.' : '@'} {next.opponent}
          </div>
          <div style={{ fontSize:12, color:'var(--muted)' }}>{next.date} {next.time ? '· ' + next.time : ''} {next.location ? '· ' + next.location : ''}</div>
          <div className="btn-row">
            <button className="btn" onClick={() => { adminStore.set({ selectedGameId: next.id }); adminStore.goTo('game-detail'); }}>View</button>
            <button className="btn primary" onClick={() => { adminStore.set({ selectedGameId: next.id }); adminStore.goTo('pick-for-log'); }}>Log stats</button>
          </div>
        </div>
      )}

      <div className="qc-grid" style={{ marginTop:16 }}>
        <button className="qc-tile" onClick={() => adminStore.goTo('games-list')}>
          <div className="qc-icon">□</div>
          <div><div className="qc-label">Schedule</div><div className="qc-sub">{games.length} games · {events.length} events</div></div>
        </button>
        <button className="qc-tile" onClick={() => adminStore.goTo('pick-for-log')}>
          <div className="qc-icon">✎</div>
          <div><div className="qc-label">Log Stats</div><div className="qc-sub">Post-game box score</div></div>
        </button>
        <button className="qc-tile" onClick={() => adminStore.goTo('players-list')}>
          <div className="qc-icon">◉</div>
          <div><div className="qc-label">Roster</div><div className="qc-sub">{roster.length} players</div></div>
        </button>
        <button className="qc-tile" onClick={() => adminStore.goTo('link-video')}>
          <div className="qc-icon">▶</div>
          <div><div className="qc-label">Tape</div><div className="qc-sub">Link a YouTube URL</div></div>
        </button>
      </div>
    </div>
  );
}
