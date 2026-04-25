// admin/screens/SchedulePractice.tsx
// Creates a TeamEvent (practice / off-ice / film). Uses useTeamEvents hook.
import { adminStore, useAdmin } from '../state/adminStore';
import { useTeamEvents } from '../state/useTeamEvents';
import { publish } from '../state/publishQueue';
import type { DraftEvent, TeamEvent } from '../types';

function today() { return new Date().toISOString().slice(0, 10); }

export function SchedulePractice() {
  const team = useAdmin(s => s.team);
  const draft = useAdmin(s => s.draftEvent) ?? { type:'practice', date: today() } as DraftEvent;
  const { eventsByTeam, addEvent, removeEvent } = useTeamEvents();

  const set = (patch: Partial<DraftEvent>) => adminStore.set({ draftEvent: { ...draft, ...patch } });
  const discard = () => { adminStore.set({ draftEvent: null }); adminStore.goBack(); };

  const publishEvent = () => {
    if (!draft.title) { alert('Give the session a title'); return; }
    if (!draft.date)  { alert('Pick a date'); return; }

    const event: TeamEvent = {
      id: `e-${Date.now()}`,
      type: draft.type,
      title: draft.title,
      date: draft.date,
      time: draft.time,
      location: draft.location,
      notes: draft.notes,
    };
    addEvent(team, event);

    const prev = eventsByTeam[team] ?? [];
    const next = [...prev, event];
    const label = draft.type === 'practice' ? 'Practice' : draft.type === 'off-ice' ? 'Off-ice' : 'Film';

    publish({
      key: 'hpha-team-events',
      payload: { data: { ...eventsByTeam, [team]: next }, updatedAt: Date.now() },
      toastMsg: `${label} · ${draft.title} published`,
      mutate: () => {},
      rollback: () => removeEvent(team, event.id),
    });

    adminStore.set({ draftEvent: null });
    adminStore.goTo('games-list');
  };

  const typeLabel = draft.type === 'practice' ? 'practice' : draft.type === 'off-ice' ? 'off-ice' : 'film session';

  return (
    <div style={{ padding:'16px 16px 96px' }}>
      <div className="draft-banner">Draft — nothing is final until you tap Publish</div>

      <h2 style={{ marginTop:14 }}>New <em>{typeLabel}.</em></h2>

      <div className="field">
        <label>Type</label>
        <div className="seg">
          <button className={draft.type === 'practice' ? 'on' : ''} onClick={() => set({ type: 'practice' })}>Practice</button>
          <button className={draft.type === 'off-ice' ? 'on' : ''} onClick={() => set({ type: 'off-ice' })}>Off-ice</button>
          <button className={draft.type === 'film' ? 'on' : ''}    onClick={() => set({ type: 'film' })}>Film</button>
        </div>
      </div>

      <div className="field">
        <label>Title</label>
        <input
          type="text"
          placeholder={draft.type === 'practice' ? 'Skills skate, power play, etc.' : 'What is the focus?'}
          value={draft.title ?? ''}
          onChange={e => set({ title: e.target.value })}
        />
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
        <input type="text" placeholder="Rink, room, or address" value={draft.location ?? ''} onChange={e => set({ location: e.target.value })} />
      </div>

      <div className="field">
        <label>Notes (optional)</label>
        <textarea rows={3} placeholder="Focus areas, equipment, etc." value={draft.notes ?? ''} onChange={e => set({ notes: e.target.value })} />
      </div>

      <div className="btn-row">
        <button className="btn" onClick={discard}>Discard</button>
        <button className="btn primary" onClick={publishEvent}>Publish</button>
      </div>
    </div>
  );
}
