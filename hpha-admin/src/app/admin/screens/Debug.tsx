// admin/screens/Debug.tsx — admin-only diagnostics + jump-to-any-screen.
import { adminStore, useAdmin } from '../state/adminStore';
import { loadInvite } from '../state/invites';
import { useRosterData } from '../../components/RosterDataContext';
import { useTeamGames } from '../../components/AdminShell';
import { useTeamEvents } from '../state/useTeamEvents';
import type { Screen, TeamName } from '../types';
import { TEAM_NAMES } from '../types';

const ALL_SCREENS: Array<{ id: Screen; label: string; group: 'Coach' | 'Admin' | 'Stub' }> = [
  { id: 'team-home',         label: 'Team Home',          group: 'Coach' },
  { id: 'players-list',      label: 'Players List',       group: 'Coach' },
  { id: 'player-card',       label: 'Player Card',        group: 'Coach' },
  { id: 'schedule',          label: 'Schedule (Game)',    group: 'Coach' },
  { id: 'schedule-practice', label: 'Schedule Practice',  group: 'Coach' },
  { id: 'games-list',        label: 'Games List',         group: 'Coach' },
  { id: 'game-detail',       label: 'Game Detail',        group: 'Coach' },
  { id: 'pick-for-log',      label: 'Pick For Log',       group: 'Coach' },
  { id: 'log-stats',         label: 'Log Stats',          group: 'Coach' },
  { id: 'link-video',        label: 'Link Video',         group: 'Coach' },
  { id: 'add-player',        label: 'Add Player',         group: 'Coach' },
  { id: 'all-teams',         label: 'All Teams',          group: 'Admin' },
  { id: 'invite-coach',      label: 'Invite Coach',       group: 'Admin' },
  { id: 'add-team',          label: 'Add Team',           group: 'Admin' },
  { id: 'instat-upload',     label: 'InStat Upload',      group: 'Stub' },
  { id: 'player-edit',       label: 'Edit Player',        group: 'Stub' },
  { id: 'import-roster',     label: 'Import Roster',      group: 'Stub' },
];

export function Debug() {
  const role = useAdmin(s => s.role);
  const team = useAdmin(s => s.team);
  const me = loadInvite();
  const { data } = useRosterData();
  const { gamesByTeam } = useTeamGames();
  const { eventsByTeam } = useTeamEvents();

  const teamCounts = (t: TeamName) => ({
    players: data.teams[t]?.players?.length ?? 0,
    games:   gamesByTeam[t]?.length ?? 0,
    events:  eventsByTeam[t]?.length ?? 0,
  });

  return (
    <div style={{ padding: '16px 16px 96px' }}>
      <div className="eyebrow">Admin · Debug</div>
      <h2>The <em>Debug.</em></h2>

      <div className="card" style={{ marginTop: 14 }}>
        <div style={{ fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--muted)' }}>
          Signed in as
        </div>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 24, marginTop: 4 }}>
          {me?.name ?? 'Unknown'}
          <span className="pill live" style={{ marginLeft: 8, verticalAlign: 'middle' }}>{role.toUpperCase()}</span>
        </div>
        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
          Code: {me?.code ?? '—'} · Email: {me?.email ?? '—'}
        </div>
      </div>

      <div className="pos-header"><h3>Team switcher</h3></div>
      <div className="seg">
        {TEAM_NAMES.map(t => (
          <button key={t} className={team === t ? 'on' : ''} onClick={() => adminStore.set({ team: t })}>
            {t}
          </button>
        ))}
      </div>

      <div className="pos-header"><h3>Live data counts (current Supabase)</h3></div>
      <div className="card-stack">
        {TEAM_NAMES.map(t => {
          const c = teamCounts(t);
          return (
            <div key={t} className="card" style={{ display: 'grid', gridTemplateColumns: '1fr repeat(3, auto)', gap: 14, alignItems: 'baseline' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 22 }}>{t}</div>
              <Stat label="players" v={c.players} />
              <Stat label="games"   v={c.games} />
              <Stat label="events"  v={c.events} />
            </div>
          );
        })}
      </div>

      {(['Coach', 'Admin', 'Stub'] as const).map(group => (
        <div key={group}>
          <div className="pos-header"><h3>{group} screens</h3></div>
          <div className="card-stack">
            {ALL_SCREENS.filter(s => s.group === group).map(s => (
              <button
                key={s.id}
                className="game-row"
                style={{ gridTemplateColumns: '1fr auto', textAlign: 'left' }}
                onClick={() => adminStore.goTo(s.id)}
              >
                <div>
                  <div className="vs-line">{s.label}</div>
                  <div className="meta">{s.id}</div>
                </div>
                <span style={{ color: 'var(--muted)' }}>›</span>
              </button>
            ))}
          </div>
        </div>
      ))}

      <div className="pos-header"><h3>Diagnostics</h3></div>
      <div className="card-stack">
        <a
          className="card row between"
          href="https://supabase.com/dashboard/project/fgzwdxqdyluyywknxeyo/editor"
          target="_blank" rel="noreferrer"
          style={{ textDecoration: 'none', color: 'var(--white)', display: 'flex', justifyContent: 'space-between' }}
        >
          <div><div className="vs-line">Open Supabase tables</div><div className="meta">Inspect raw app_data rows</div></div>
          <span style={{ color: 'var(--muted)' }}>↗</span>
        </a>
        <button
          className="card row between"
          style={{ display: 'flex', justifyContent: 'space-between', textAlign: 'left' }}
          onClick={() => {
            if (confirm('Clear localStorage cache (forces re-fetch from Supabase)?')) {
              localStorage.clear();
              window.location.reload();
            }
          }}
        >
          <div><div className="vs-line">Clear local cache</div><div className="meta">Re-pull everything from Supabase</div></div>
          <span style={{ color: 'var(--muted)' }}>›</span>
        </button>
      </div>
    </div>
  );
}

function Stat({ label, v }: { label: string; v: number }) {
  return (
    <div style={{ textAlign: 'center', minWidth: 48 }}>
      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: 20, color: 'var(--yellow)' }}>{v}</div>
      <div style={{ fontSize: 9, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--muted)' }}>{label}</div>
    </div>
  );
}
