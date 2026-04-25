// admin/screens/LinkVideo.tsx
// Paste a YouTube URL; scoped to selectedPlayer if present, else team-wide footage.
import { useState } from 'react';
import { adminStore, useAdmin } from '../state/adminStore';
import { useRosterData } from '../../components/RosterDataContext';
import { publish } from '../state/publishQueue';

function youtubeId(url: string) {
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) return u.pathname.slice(1);
    return u.searchParams.get('v') ?? '';
  } catch { return ''; }
}

export function LinkVideo() {
  const team = useAdmin(s => s.team);
  const playerId = useAdmin(s => s.selectedPlayerId);
  const { data, setData, saveData } = useRosterData();
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');

  const player = data.teams[team]?.players.find(p => p.id === playerId);
  const thumb = youtubeId(url) ? `https://img.youtube.com/vi/${youtubeId(url)}/hqdefault.jpg` : '';

  const go = () => {
    if (!youtubeId(url)) { alert('Paste a valid YouTube URL'); return; }
    if (player) {
      // Append to player.videos
      const prevRoster = data;
      const nextRoster = {
        ...data,
        teams: {
          ...data.teams,
          [team]: {
            ...data.teams[team],
            players: data.teams[team].players.map(p => p.id === player.id
              ? { ...p, videos: [...(p.videos ?? []), { title: title || 'Game tape', url }] }
              : p),
          },
        },
      };
      setData(nextRoster); saveData(nextRoster);

      publish({
        key: 'hpha-roster-data',
        payload: { data: nextRoster, updatedAt: Date.now() },
        mutate: () => {},
        rollback: () => { setData(prevRoster); saveData(prevRoster); },
        toastMsg: `Tape linked to ${player.name}`,
      });
    } else {
      // Team-wide — store in a separate collection in sprint 2
      publish({
        key: 'hpha-team-videos',
        payload: { data: { [team]: [{ title: title || 'Game tape', url, linkedAt: Date.now() }] }, updatedAt: Date.now() },
        mutate: () => {},
        rollback: () => {},
        toastMsg: 'Tape linked',
      });
    }
    adminStore.goBack();
  };

  return (
    <div style={{ padding:'16px 16px 96px' }}>
      <div className="eyebrow">{player ? `For ${player.name}` : team}</div>
      <h2>Link <em>tape.</em></h2>

      <div className="field">
        <label>YouTube URL</label>
        <input type="url" placeholder="https://youtube.com/watch?v=…" value={url}
               onChange={e => setUrl(e.target.value)} />
      </div>
      {thumb && <div style={{ marginTop:12, borderRadius:'var(--radius)', overflow:'hidden', border:'1px solid var(--line-strong)' }}>
        <img src={thumb} alt="" style={{ width:'100%', display:'block' }} />
      </div>}

      <div className="field">
        <label>Title (optional)</label>
        <input type="text" placeholder="Shift 3 · PP goal" value={title} onChange={e => setTitle(e.target.value)} />
      </div>

      <div className="btn-row">
        <button className="btn" onClick={() => adminStore.goBack()}>Cancel</button>
        <button className="btn primary" onClick={go}>Publish</button>
      </div>
    </div>
  );
}
