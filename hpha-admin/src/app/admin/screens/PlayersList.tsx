// admin/screens/PlayersList.tsx
import { adminStore, useAdmin } from '../state/adminStore';
import { useRosterData } from '../../components/RosterDataContext';
import type { Player } from '../types';

const groups: Array<Player['positionGroup']> = ['Forwards', 'Defense', 'Goalies'];

export function PlayersList() {
  const team = useAdmin(s => s.team);
  const { data } = useRosterData();
  const roster = data.teams[team]?.players ?? [];

  return (
    <div style={{ padding:'16px 16px 96px' }}>
      <div className="eyebrow">{team} · {roster.length}</div>
      <h2>The <em>Roster.</em></h2>

      {groups.map(g => {
        const players = roster.filter(p => p.positionGroup === g);
        if (!players.length) return null;
        return (
          <section key={g}>
            <div className="pos-header"><h3>{g}</h3><span className="count">{players.length}</span></div>
            <div className="card-stack">
              {players.map(p => (
                <button
                  key={p.id}
                  className="game-row"
                  style={{ gridTemplateColumns:'56px 1fr auto', textAlign:'left' }}
                  onClick={() => { adminStore.set({ selectedPlayerId: p.id }); adminStore.goTo('player-card'); }}
                >
                  <div className="player-avatar">{(p.number || '—')}</div>
                  <div>
                    <div className="vs-line">{p.name}</div>
                    <div className="meta">{p.position}{p.year ? ' · ' + p.year : ''}</div>
                  </div>
                  <div style={{ fontSize:18, color:'var(--muted)' }}>›</div>
                </button>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
