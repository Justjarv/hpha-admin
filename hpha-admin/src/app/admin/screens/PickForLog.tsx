// admin/screens/PickForLog.tsx
// Pick a game (if not selected), then a player, then route to log-stats.
import { adminStore, useAdmin } from '../state/adminStore';
import { useRosterData } from '../../components/RosterDataContext';
import { useTeamGames } from '../../components/AdminShell';

export function PickForLog() {
  const team = useAdmin(s => s.team);
  const gameId = useAdmin(s => s.selectedGameId);
  const { data } = useRosterData();
  const { gamesByTeam } = useTeamGames();
  const games = gamesByTeam[team] ?? [];
  const roster = data.teams[team]?.players ?? [];
  const selectedGame = games.find(g => g.id === gameId);

  // Step 1: if no game selected, show game picker
  if (!selectedGame) {
    const sorted = [...games].sort((a,b) => (a.date || '').localeCompare(b.date || ''));
    return (
      <div style={{ padding:'16px 16px 96px' }}>
        <h2>Pick a <em>game.</em></h2>
        <div className="card-stack" style={{ marginTop:12 }}>
          {sorted.map(g => (
            <button key={g.id} className="game-row"
              onClick={() => adminStore.set({ selectedGameId: g.id })}>
              <div className="date-block">
                <div className="date-day">{new Date(g.date + 'T12:00:00').getDate()}</div>
                <div className="date-mon">{new Date(g.date + 'T12:00:00').toLocaleString('en',{month:'short'}).toUpperCase()}</div>
              </div>
              <div><div className="vs-line">{g.homeAway==='home'?'vs.':'@'} {g.opponent}</div>
                <div className="meta">{g.time ?? ''} · {g.location ?? ''}</div></div>
              <span style={{ color:'var(--muted)' }}>›</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Step 2: game selected — pick a player
  return (
    <div style={{ padding:'16px 16px 96px' }}>
      <div className="eyebrow">vs {selectedGame.opponent}</div>
      <h2>Pick a <em>player.</em></h2>

      <div className="card-stack" style={{ marginTop:12 }}>
        {roster.map(p => {
          const logged = Boolean(selectedGame.playerStats?.[p.id]);
          return (
            <button key={p.id} className="game-row"
              onClick={() => { adminStore.set({ selectedPlayerId: p.id }); adminStore.goTo('log-stats'); }}>
              <div className="player-avatar">{p.number || '—'}</div>
              <div><div className="vs-line">{p.name}</div><div className="meta">{p.position}</div></div>
              <span className={`pill ${logged ? 'live' : ''}`}>{logged ? 'Logged' : 'Log'}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
