// admin/screens/Schedule.tsx
// Creates a TeamGame record (team-wide or single-player "played-up").
import { adminStore, useAdmin } from '../state/adminStore';
import { useTeamGames } from '../../components/AdminShell';
import { publish } from '../state/publishQueue';
import { useRosterData } from '../../components/RosterDataContext';
import type { DraftGame, TeamGame } from '../types';

function today() { return new Date().toISOString().slice(0, 10); }

export function Schedule() {
  const team = useAdmin(s => s.team);
  const draft = useAdmin(s => s.draftGame) ?? { scope:'team', date: today(), homeAway:'home' } as DraftGame;
  const { gamesByTeam, addGame, replaceGames } = useTeamGames();
  const { data } = useRosterData();

  const set = (patch: Partial<DraftGame>) => adminStore.set({ draftGame: { ...draft, ...patch } });
  const discard = () => { adminStore.set({ draftGame: null }); adminStore.goBack(); };

  const publishGame = () => {
    if (!draft.opponent) { alert('Pick an opponent first'); return; }
    const newGame: TeamGame = {
      id: `g-${Date.now()}`,
      opponent: draft.opponent,
      date: draft.date,
      time: draft.time,
      location: draft.location,
      homeAway: draft.homeAway,
      level: draft.level,
      playerStats: {},
      // NOTE: add `status?: 'scheduled' | 'logged'` to TeamGame interface in AdminShell.tsx (see INTEGRATION.md)
      status: 'scheduled',
    } as unknown as TeamGame;

    const prevGames = gamesByTeam[team] ?? [];
    const nextGames = [...prevGames, newGame];

    addGame(team, newGame);

    publish({
      key: 'hpha-team-games',
      payload: { data: nextGames, updatedAt: Date.now() },
      toastMsg: `Game vs ${draft.opponent} published${draft.scope === 'team' ? ' · roster notified' : ''}`,
      mutate: () => {},
      rollback: () => replaceGames(team, prevGames),
    });

    adminStore.set({ draftGame: null });
    adminStore.goTo('games-list');
  };

  const players = data.teams[team]?.players ?? [];

  return (
    <div style={{ padding:'16px 16px 96px' }}>
      <div className="draft-banner">Draft — nothing is final until you tap Publish</div>

      <h2 style={{ marginTop:14 }}>New <em>game.</em></h2>

      <div className="field">
        <label>Scope</label>
        <div className="seg">
          <button className={draft.scope === 'team' ? 'on' : ''} onClick={() => set({ scope: 'team' })}>Full team</button>
          <button className={draft.scope === 'player' ? 'on' : ''} onClick={() => set({ scope: 'player' })}>One player</button>
        </div>
      </div>

      {draft.scope === 'player' && (
        <div className="field">
          <label>Player</label>
          <select value={draft.playerId ?? ''} onChange={e => set({ playerId: e.target.value })}>
            <option value="">Pick a player…</option>
            {players.map(p => <option key={p.id} value={p.id}>#{p.number} {p.name}</option>)}
          </select>
        </div>
      )}

      <div className="field">
        <label>Opponent</label>
        <input
          type="text" placeholder="e.g. Chicago Mission"
          value={draft.opponent ?? ''}
          onChange={e => set({ opponent: e.target.value })}
        />
      </div>

      <div className="field">
        <label>Home / Away</label>
        <div className="seg">
          <button className={draft.homeAway === 'home' ? 'on' : ''} onClick={() => set({ homeAway: 'home' })}>Home</button>
          <button className={draft.homeAway === 'away' ? 'on' : ''} onClick={() => set({ homeAway: 'away' })}>Away</button>
        </div>
      </div>

      <div className="grid-2">
        <div className="field">
          <label>Date</label>
          <input type="date" value={draft.date} onChange={e => set({ date: e.target.value })} />
        </div>
        <div className="field">
          <label>Time</label>
          <input type="time" value={draft.time ?? ''} onChange={e => set({ time: e.target.value })} />
        </div>
      </div>

      <div className="field">
        <label>Location (optional)</label>
        <input type="text" placeholder="Rink name or city" value={draft.location ?? ''} onChange={e => set({ location: e.target.value })} />
      </div>

      {draft.scope === 'player' && (
        <div className="field">
          <label>Played-up level (optional)</label>
          <select value={draft.level ?? ''} onChange={e => set({ level: e.target.value })}>
            <option value="">None</option>
            <option>18U</option>
            <option>16U</option>
            <option>14U</option>
            <option>USHL/Junior</option>
            <option>NAHL/Junior</option>
          </select>
        </div>
      )}

      <div className="btn-row">
        <button className="btn" onClick={discard}>Discard</button>
        <button className="btn primary" onClick={publishGame}>Publish</button>
      </div>
    </div>
  );
}
