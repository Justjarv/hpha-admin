// admin/screens/AddPlayer.tsx — adds a Player to the current team's roster.
// Writes to the shared Supabase key 'hpha-roster-data' so the public site sees it.
import { useState } from 'react';
import { adminStore, useAdmin, haptic } from '../state/adminStore';
import { useRosterData, type Player } from '../../components/RosterDataContext';
import { publish } from '../state/publishQueue';

const POSITIONS = ['C', 'LW', 'RW', 'D', 'G'] as const;

function groupFor(pos: string): Player['positionGroup'] {
  if (pos === 'G') return 'Goalies';
  if (pos === 'D') return 'Defense';
  return 'Forwards';
}

export function AddPlayer() {
  const team = useAdmin(s => s.team);
  const { data, setData, saveData, loaded } = useRosterData();
  const [draft, setDraft] = useState({
    name: '',
    number: '',
    position: 'C' as typeof POSITIONS[number],
    year: '',
    height: '',
    weight: '',
    shoots: '',
    hometown: '',
  });
  const set = (patch: Partial<typeof draft>) => setDraft(d => ({ ...d, ...patch }));

  const submit = () => {
    if (!loaded) { alert('Roster still loading from Supabase. Please wait a moment and try again.'); return; }
    if (!draft.name.trim()) { alert('Player name required'); return; }
    if (!draft.number.trim()) { alert('Jersey number required'); return; }

    const newPlayer: Player = {
      id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: draft.name.trim(),
      number: draft.number.trim(),
      position: draft.position,
      positionGroup: groupFor(draft.position),
      year: draft.year.trim() || undefined,
      height: draft.height.trim() || undefined,
      weight: draft.weight.trim() || undefined,
      shoots: draft.shoots.trim() || undefined,
      hometown: draft.hometown.trim() || undefined,
      coachNotes: {},
      gameLogs: [],
      videos: [],
    };

    const prevRoster = data;
    const nextRoster = {
      ...data,
      teams: {
        ...data.teams,
        [team]: {
          coaches: data.teams[team]?.coaches ?? [],
          players: [...(data.teams[team]?.players ?? []), newPlayer],
        },
      },
    };
    setData(nextRoster);
    saveData(nextRoster);

    publish({
      key: 'hpha-roster-data',
      payload: { data: nextRoster, updatedAt: Date.now() },
      mutate: () => {},
      rollback: () => { setData(prevRoster); saveData(prevRoster); },
      toastMsg: `${newPlayer.name} added to ${team}`,
    });

    haptic('success');
    adminStore.set({ selectedPlayerId: newPlayer.id });
    adminStore.goTo('player-card');
  };

  return (
    <div style={{ padding: '16px 16px 96px' }}>
      <div className="draft-banner">Draft — nothing is final until you tap Publish</div>
      <h2 style={{ marginTop: 14 }}>Add <em>player.</em></h2>

      <div className="grid-2">
        <div className="field">
          <label>Number</label>
          <input
            type="text" inputMode="numeric" maxLength={3}
            value={draft.number} onChange={e => set({ number: e.target.value })}
            placeholder="9"
          />
        </div>
        <div className="field">
          <label>Position</label>
          <select value={draft.position} onChange={e => set({ position: e.target.value as any })}>
            {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>

      <div className="field">
        <label>Full name</label>
        <input type="text" value={draft.name} onChange={e => set({ name: e.target.value })}
               placeholder="Jake Hudson" autoComplete="off" />
      </div>

      <div className="grid-2">
        <div className="field">
          <label>Birth year</label>
          <input type="text" inputMode="numeric" maxLength={4}
                 value={draft.year} onChange={e => set({ year: e.target.value })}
                 placeholder="2008" />
        </div>
        <div className="field">
          <label>Shoots</label>
          <div className="seg">
            <button className={draft.shoots === 'L' ? 'on' : ''} onClick={() => set({ shoots: 'L' })}>L</button>
            <button className={draft.shoots === 'R' ? 'on' : ''} onClick={() => set({ shoots: 'R' })}>R</button>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="field">
          <label>Height</label>
          <input type="text" value={draft.height} onChange={e => set({ height: e.target.value })}
                 placeholder={`5'10"`} />
        </div>
        <div className="field">
          <label>Weight</label>
          <input type="text" value={draft.weight} onChange={e => set({ weight: e.target.value })}
                 placeholder="165 lb" />
        </div>
      </div>

      <div className="field">
        <label>Hometown</label>
        <input type="text" value={draft.hometown} onChange={e => set({ hometown: e.target.value })}
               placeholder="Bloomfield Hills, MI" />
      </div>

      <div className="btn-row">
        <button className="btn" onClick={() => adminStore.goBack()}>Cancel</button>
        <button className="btn primary" onClick={submit}>Publish</button>
      </div>
    </div>
  );
}
