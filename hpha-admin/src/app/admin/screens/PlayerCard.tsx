// admin/screens/PlayerCard.tsx
// Horizontal hero: avatar left, metadata right. Clipboard rows below. Recent games.
import { adminStore, useAdmin } from '../state/adminStore';
import { useRosterData } from '../../components/RosterDataContext';

export function PlayerCard() {
  const team = useAdmin(s => s.team);
  const playerId = useAdmin(s => s.selectedPlayerId);
  const { data } = useRosterData();
  const player = data.teams[team]?.players.find(p => p.id === playerId);

  if (!player) return null;

  const recent = [...(player.gameLogs ?? [])].slice(-3).reverse();

  return (
    <div style={{ padding:'16px 16px 96px' }}>
      {/* Hero — horizontal: avatar L, metadata R */}
      <div style={{ display:'grid', gridTemplateColumns:'80px 1fr', gap:14, alignItems:'center' }}>
        {player.image
          ? <img src={player.image} alt="" style={{ width:80, height:80, borderRadius:'var(--radius-sm)', border:'1px solid var(--yellow)', objectFit:'cover' }} />
          : <div className="player-avatar" style={{ width:80, height:80, fontSize:24 }}>{(player.number || '—')}</div>}
        <div>
          <div className="eyebrow">#{player.number} · {player.position}</div>
          <div style={{ fontFamily:'var(--font-display)', fontWeight:900, fontSize:32, lineHeight:1 }}>{player.name}</div>
          <div style={{ fontSize:12, color:'var(--muted)', marginTop:4 }}>
            {[player.height, player.weight, player.shoots, player.hometown].filter(Boolean).join(' · ') || '—'}
          </div>
        </div>
      </div>

      {/* Clipboard rows — player-scoped actions */}
      <div className="card-stack" style={{ marginTop:16 }}>
        <button className="game-row" style={{ gridTemplateColumns:'1fr auto' }}
          onClick={() => { adminStore.set({ selectedGameId: null, draftStats: null }); adminStore.goTo('pick-for-log'); }}>
          <div><div className="vs-line">Log stats</div><div className="meta">Pick a game to log</div></div>
          <span style={{ color:'var(--muted)' }}>›</span>
        </button>
        <button className="game-row" style={{ gridTemplateColumns:'1fr auto' }}
          onClick={() => adminStore.goTo('link-video')}>
          <div><div className="vs-line">Link tape</div><div className="meta">YouTube URL</div></div>
          <span style={{ color:'var(--muted)' }}>›</span>
        </button>
        <button className="game-row" style={{ gridTemplateColumns:'1fr auto' }}
          onClick={() => adminStore.goTo('player-edit')}>
          <div><div className="vs-line">Edit profile</div><div className="meta">Photo, combine, grad info</div></div>
          <span style={{ color:'var(--muted)' }}>›</span>
        </button>
      </div>

      {/* Recent games */}
      <div className="pos-header"><h3>Recent games</h3><span className="count">{recent.length}</span></div>
      <div className="card-stack">
        {recent.length === 0 && <div className="card" style={{ color:'var(--muted)' }}>No logs yet</div>}
        {recent.map((g, i) => (
          <div key={i} className="card">
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline' }}>
              <div style={{ fontWeight:700 }}>{g.opponent}</div>
              <div style={{ fontSize:12, color:'var(--muted)' }}>{g.playedUpLevel ?? ''}</div>
            </div>
            <div style={{ fontFamily:'var(--font-display)', fontWeight:900, fontSize:22, marginTop:6 }}>
              {g.g}G <span style={{ color:'var(--muted)' }}>·</span> {g.a}A <span style={{ color:'var(--muted)' }}>·</span> {g.s}S
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
