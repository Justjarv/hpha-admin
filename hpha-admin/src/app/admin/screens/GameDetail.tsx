// admin/screens/GameDetail.tsx
import { adminStore, useAdmin } from '../state/adminStore';
import { useTeamGames } from '../../components/AdminShell';
import { useRosterData } from '../../components/RosterDataContext';

export function GameDetail() {
  const team = useAdmin(s => s.team);
  const gameId = useAdmin(s => s.selectedGameId);
  const { gamesByTeam } = useTeamGames();
  const { data } = useRosterData();

  const game = (gamesByTeam[team] ?? []).find(g => g.id === gameId);
  const roster = data.teams[team]?.players ?? [];
  if (!game) return null;
  const loggedIds = Object.keys(game.playerStats ?? {});
  const status = loggedIds.length ? 'logged' : 'scheduled';

  return (
    <div style={{ padding:'16px 16px 96px' }}>
      <span className={`pill ${status === 'logged' ? 'live' : 'warn'}`}>{status === 'logged' ? 'Logged' : 'Scheduled'}</span>
      <h2 style={{ marginTop:8 }}>{game.homeAway === 'home' ? 'vs.' : '@'}<br/><em>{game.opponent}</em></h2>
      <div style={{ fontSize:13, color:'var(--muted)' }}>{game.date} · {game.time ?? '—'} · {game.location ?? ''}</div>

      <div className="card-stack" style={{ marginTop:14 }}>
        <button className="game-row" style={{ gridTemplateColumns:'1fr auto' }}
          onClick={() => adminStore.goTo('pick-for-log')}>
          <div>
            <div className="vs-line">Log stats</div>
            <div className="meta">{loggedIds.length} of {roster.length} players logged</div>
          </div>
          <span style={{ color:'var(--muted)' }}>›</span>
        </button>
        <button className="game-row" style={{ gridTemplateColumns:'1fr auto' }}
          onClick={() => adminStore.goTo('link-video')}>
          <div><div className="vs-line">Link video</div><div className="meta">YouTube game footage</div></div>
          <span style={{ color:'var(--muted)' }}>›</span>
        </button>
      </div>

      <div className="pos-header"><h3>Logged players</h3><span className="count">{loggedIds.length}</span></div>
      <div className="card-stack">
        {loggedIds.length === 0 && <div className="card" style={{ color:'var(--muted)' }}>No stats logged yet</div>}
        {loggedIds.map(pid => {
          const p = roster.find(x => x.id === pid);
          const st = game.playerStats![pid];
          if (!p) return null;
          return (
            <button key={pid} className="game-row" style={{ gridTemplateColumns:'40px 1fr auto' }}
              onClick={() => { adminStore.set({ selectedPlayerId: p.id }); adminStore.goTo('player-card'); }}>
              <div className="player-avatar" style={{ width:40, height:40, fontSize:14 }}>{p.number || '—'}</div>
              <div><div className="vs-line" style={{ fontSize:16 }}>{p.name}</div>
                <div className="meta">{st.dnp ? 'DNP' : `${st.g}G ${st.a}A · ${st.s}S`}</div></div>
              <span style={{ color:'var(--muted)' }}>›</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
