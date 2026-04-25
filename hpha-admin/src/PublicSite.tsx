// PublicSite.tsx — public roster + schedule. Reads from the SAME Supabase keys
// that the admin writes to. When a coach publishes stats, this page updates live.
import { useEffect, useState } from 'react';
import { useRosterData, type Player, type GameLog } from './app/components/RosterDataContext';
import { useTeamGames } from './app/components/AdminShell';
import { useTeamEvents } from './app/admin/state/useTeamEvents';
import './app/admin/admin.css';

const TEAMS = ['18U', '16U', '14U', '12U'] as const;
type T = typeof TEAMS[number];

function totals(logs: GameLog[]) {
  return logs.reduce((acc, g) => ({
    g: acc.g + (g.g || 0),
    a: acc.a + (g.a || 0),
    s: acc.s + (g.s || 0),
    pts: acc.pts + (g.g || 0) + (g.a || 0),
  }), { g: 0, a: 0, s: 0, pts: 0 });
}

function fmt(dateISO: string) {
  if (!dateISO) return { day: '—', mon: '' };
  const d = new Date(dateISO + 'T12:00:00');
  return { day: d.getDate(), mon: d.toLocaleString('en', { month: 'short' }).toUpperCase() };
}

export function PublicSite() {
  const [team, setTeam] = useState<T>('18U');
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const { data } = useRosterData();
  const { gamesByTeam } = useTeamGames();
  const { eventsByTeam } = useTeamEvents();

  const players = data.teams[team]?.players ?? [];
  const games = (gamesByTeam[team] ?? []).slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const events = (eventsByTeam[team] ?? []).slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = [
    ...games.filter(g => (g.date || '') >= today).map(g => ({ kind: 'game' as const, ...g })),
    ...events.filter(e => (e.date || '') >= today).map(e => ({ kind: 'event' as const, ...e })),
  ].sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  return (
    <div className="admin" style={{ paddingBottom: 40 }}>
      <header style={{ padding: '20px 16px 8px', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 32, letterSpacing: '0.02em' }}>
          HPHA <span style={{ color: 'var(--yellow)', fontStyle: 'italic' }}>Hockey.</span>
        </div>
        <a href="/admin" style={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--muted)', textDecoration: 'none' }}>
          Coach sign-in →
        </a>
      </header>

      <div className="seg" style={{ margin: '12px 16px' }}>
        {TEAMS.map(t => (
          <button key={t} className={team === t ? 'on' : ''} onClick={() => setTeam(t)}>{t}</button>
        ))}
      </div>

      <section style={{ padding: '4px 16px' }}>
        <div className="pos-header"><h3>Upcoming</h3><span className="count">{upcoming.length}</span></div>
        <div className="card-stack">
          {upcoming.length === 0 && <div className="card" style={{ color: 'var(--muted)' }}>Nothing scheduled yet.</div>}
          {upcoming.map(u => {
            const d = fmt(u.date);
            const label = u.kind === 'game'
              ? `${u.homeAway === 'home' ? 'vs.' : '@'} ${u.opponent}`
              : u.title;
            const sub = u.kind === 'game'
              ? `${u.time || ''} ${u.location ? '· ' + u.location : ''}`
              : `${u.type === 'practice' ? 'Practice' : u.type === 'off-ice' ? 'Off-ice' : 'Film'}${u.time ? ' · ' + u.time : ''}${u.location ? ' · ' + u.location : ''}`;
            return (
              <div key={u.id} className="game-row">
                <div className="date-block">
                  <div className="date-day">{d.day}</div>
                  <div className="date-mon">{d.mon}</div>
                </div>
                <div>
                  <div className="vs-line">{label}</div>
                  <div className="meta">{sub}</div>
                </div>
                <div>
                  <span className={`pill ${u.kind === 'game' ? 'warn' : ''}`}>
                    {u.kind === 'game' ? 'Game' : u.type === 'practice' ? 'Practice' : u.type === 'off-ice' ? 'Off-ice' : 'Film'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section style={{ padding: '4px 16px', marginTop: 24 }}>
        <div className="pos-header"><h3>Roster — {team}</h3><span className="count">{players.length}</span></div>
        {(['Forwards', 'Defense', 'Goalies'] as const).map(group => {
          const list = players.filter(p => p.positionGroup === group);
          if (!list.length) return null;
          return (
            <div key={group} style={{ marginBottom: 18 }}>
              <div style={{ fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--muted)', margin: '8px 0' }}>
                {group}
              </div>
              <div className="card-stack">
                {list.map(p => {
                  const t = totals(p.gameLogs ?? []);
                  return (
                    <button
                      key={p.id}
                      className="game-row"
                      style={{ gridTemplateColumns: '56px 1fr auto', textAlign: 'left' }}
                      onClick={() => setSelectedPlayer(p)}
                    >
                      <div className="player-avatar">{p.number || '—'}</div>
                      <div>
                        <div className="vs-line">{p.name}</div>
                        <div className="meta">{p.position}{p.year ? ' · ' + p.year : ''}{p.height ? ' · ' + p.height : ''}</div>
                      </div>
                      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 20, color: 'var(--yellow)', textAlign: 'right' }}>
                        {t.pts}
                        <div style={{ fontSize: 9, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--muted)', fontFamily: 'var(--font-body)', fontWeight: 700 }}>PTS</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      {selectedPlayer && <PlayerModal player={selectedPlayer} onClose={() => setSelectedPlayer(null)} />}
    </div>
  );
}

function PlayerModal({ player, onClose }: { player: Player; onClose: () => void }) {
  const t = totals(player.gameLogs ?? []);
  const recent = (player.gameLogs ?? []).slice(-6).reverse();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <>
      <div className="sheet-scrim open" onClick={onClose} />
      <div className="sheet open" style={{ maxWidth: 600, left: '50%', transform: 'translate(-50%, 0)', borderRadius: 'var(--radius-lg)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
          <div>
            <div style={{ fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--muted)' }}>
              #{player.number} · {player.position}
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 32, lineHeight: 1, marginTop: 4 }}>
              {player.name}
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>
              {[player.height, player.weight, player.shoots, player.hometown].filter(Boolean).join(' · ') || '—'}
            </div>
          </div>
          <button className="btn ghost" style={{ minHeight: 40, padding: '0 12px' }} onClick={onClose}>Close</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginTop: 12 }}>
          {[
            { label: 'GP',  v: (player.gameLogs ?? []).length },
            { label: 'G',   v: t.g },
            { label: 'A',   v: t.a },
            { label: 'PTS', v: t.pts },
          ].map(s => (
            <div key={s.label} className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 28, color: 'var(--yellow)' }}>{s.v}</div>
              <div style={{ fontSize: 10, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--muted)' }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div className="pos-header"><h3>Recent games</h3><span className="count">{recent.length}</span></div>
        <div className="card-stack">
          {recent.length === 0 && <div className="card" style={{ color: 'var(--muted)' }}>No game logs yet — coach hasn't published any.</div>}
          {recent.map((g, i) => (
            <div key={i} className="card row between" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontWeight: 700 }}>{g.opponent}</div>
                {g.playedUpLevel && <div style={{ fontSize: 11, color: 'var(--yellow)' }}>played up · {g.playedUpLevel}</div>}
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 18 }}>
                {g.g}G · {g.a}A · {g.s}S
              </div>
            </div>
          ))}
        </div>

        {(player.videos ?? []).length > 0 && (
          <>
            <div className="pos-header"><h3>Tape</h3><span className="count">{(player.videos ?? []).length}</span></div>
            <div className="card-stack">
              {(player.videos ?? []).map((v, i) => (
                <a key={i} href={v.url} target="_blank" rel="noreferrer" className="card" style={{ textDecoration: 'none', color: 'var(--white)' }}>
                  <div style={{ fontWeight: 700 }}>{v.title || 'Game tape'}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>{v.url}</div>
                </a>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
