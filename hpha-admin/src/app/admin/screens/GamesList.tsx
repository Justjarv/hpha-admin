// admin/screens/GamesList.tsx
// Shows upcoming events in their own section above the Games section.
import { adminStore, useAdmin } from '../state/adminStore';
import { useTeamGames } from '../../components/AdminShell';
import { useTeamEvents } from '../state/useTeamEvents';

function fmt(dateISO: string) {
  const d = new Date(dateISO + 'T12:00:00');
  return { day: d.getDate(), mon: d.toLocaleString('en', { month: 'short' }).toUpperCase() };
}

export function GamesList() {
  const team = useAdmin(s => s.team);
  const { gamesByTeam } = useTeamGames();
  const { eventsByTeam } = useTeamEvents();

  const games = [...(gamesByTeam[team] ?? [])].sort((a,b) => (b.date || '').localeCompare(a.date || ''));
  const today = new Date().toISOString().slice(0,10);
  const upcomingEvents = (eventsByTeam[team] ?? []).filter(e => e.date >= today).sort((a,b) => a.date.localeCompare(b.date));

  return (
    <div style={{ padding:'16px 16px 96px' }}>
      <div className="eyebrow">{team} · {games.length} games · {upcomingEvents.length} events</div>
      <h2>The <em>Schedule.</em></h2>

      {upcomingEvents.length > 0 && (
        <>
          <div className="pos-header"><h3>Practices &amp; events</h3><span className="count">{upcomingEvents.length}</span></div>
          <div className="card-stack">
            {upcomingEvents.map(e => {
              const d = fmt(e.date);
              const label = e.type === 'practice' ? 'Practice' : e.type === 'off-ice' ? 'Off-ice' : 'Film';
              return (
                <div key={e.id} className="game-row">
                  <div className="date-block"><div className="date-day">{d.day}</div><div className="date-mon">{d.mon}</div></div>
                  <div><div className="vs-line">{e.title}</div><div className="meta">{e.time ?? ''} · {e.location ?? ''}</div></div>
                  <div><span className="pill">{label}</span></div>
                </div>
              );
            })}
          </div>
          <div className="pos-header"><h3>Games</h3><span className="count">{games.length}</span></div>
        </>
      )}

      <div className="card-stack">
        {games.length === 0 && <div className="card" style={{ color:'var(--muted)', textAlign:'center' }}>No games yet — tap + to add</div>}
        {games.map(g => {
          const d = fmt(g.date);
          // @ts-ignore — status is injected at publish time; see Schedule.tsx note
          const status = (g as any).status ?? (Object.keys(g.playerStats ?? {}).length > 0 ? 'logged' : 'scheduled');
          return (
            <button
              key={g.id} className="game-row"
              onClick={() => { adminStore.set({ selectedGameId: g.id }); adminStore.goTo('game-detail'); }}
            >
              <div className="date-block"><div className="date-day">{d.day}</div><div className="date-mon">{d.mon}</div></div>
              <div><div className="vs-line">{g.homeAway === 'home' ? 'vs.' : '@'} {g.opponent}</div><div className="meta">{g.time ?? ''} · {g.location ?? ''}</div></div>
              <div><span className={`pill ${status === 'logged' ? 'live' : 'warn'}`}>{status === 'logged' ? 'Logged' : 'Scheduled'}</span></div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
