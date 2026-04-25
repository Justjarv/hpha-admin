// admin/components/QuickCreateSheet.tsx
// Universal + FAB menu. Team-scoped by default; player-scoped when on player-card.
import { adminStore, useAdmin } from '../state/adminStore';
import { useRosterData } from '../../components/RosterDataContext';
import type { Player } from '../types';

interface QCContext {
  playerId?: string;
  playerName?: string;
  gameId?: string;
}

function detectContext(screen: string, team: string, selectedPlayerId: string | null,
                       selectedGameId: string | null, roster: Player[]): QCContext {
  const ctx: QCContext = {};
  if (screen === 'player-card' && selectedPlayerId) {
    const p = roster.find(x => x.id === selectedPlayerId);
    if (p) { ctx.playerId = p.id; ctx.playerName = p.name; }
  }
  if (screen === 'game-detail' && selectedGameId) {
    ctx.gameId = selectedGameId;
  }
  return ctx;
}

export function QuickCreateSheet() {
  const open = useAdmin(s => s.sheet === 'quick-create');
  const screen = useAdmin(s => s.screen);
  const team = useAdmin(s => s.team);
  const role = useAdmin(s => s.role);
  const selectedPlayerId = useAdmin(s => s.selectedPlayerId);
  const selectedGameId = useAdmin(s => s.selectedGameId);

  const { data } = useRosterData();
  const roster = data.teams[team]?.players ?? [];
  const ctx = detectContext(screen, team, selectedPlayerId, selectedGameId, roster);

  const close = () => adminStore.openSheet(null);
  const today = () => new Date().toISOString().slice(0, 10);

  // ── PLAYER-SCOPED MENU ──────────────────────────────────
  if (ctx.playerId && ctx.playerName && screen === 'player-card') {
    return (
      <SheetShell open={open} title={`For ${ctx.playerName}`} onClose={close}>
        <div className="qc-grid">
          <Tile
            label="Log Stats" sub="Pick a game" pill={ctx.playerName}
            onClick={() => {
              close();
              adminStore.set({ selectedPlayerId: ctx.playerId!, selectedGameId: null, draftStats: null });
              adminStore.goTo('pick-for-log');
            }}
          />
          <Tile
            label="Link Tape" sub="YouTube to this player" pill={ctx.playerName}
            onClick={() => {
              close();
              adminStore.set({ selectedPlayerId: ctx.playerId! });
              adminStore.goTo('link-video');
            }}
          />
          <Tile
            label="Played-up Game" sub="Solo game, different level" pill={ctx.playerName}
            onClick={() => {
              close();
              adminStore.set({
                draftGame: { scope: 'player', playerId: ctx.playerId!, date: today(), homeAway: 'home' },
              });
              adminStore.goTo('schedule');
            }}
          />
          <Tile
            label="Coach Note" sub="Private player note" pill={ctx.playerName}
            onClick={() => {
              close();
              // TODO: open coach-note modal (sprint 2)
              adminStore.set({ selectedPlayerId: ctx.playerId! });
              adminStore.goTo('player-edit');
            }}
          />
        </div>
      </SheetShell>
    );
  }

  // ── TEAM-SCOPED DEFAULT MENU ─────────────────────────────
  const roleTile = role === 'admin'
    ? <Tile label="Invite Coach" sub="Assign to a team" onClick={() => { close(); adminStore.goTo('invite-coach'); }} />
    : <Tile label="Import Roster" sub="CSV upload"        onClick={() => { close(); adminStore.goTo('import-roster'); }} />;

  return (
    <SheetShell open={open} title="Quick create" onClose={close}>
      <div className="qc-grid">
        <Tile
          label="New Game" sub="Full team or player"
          onClick={() => {
            close();
            adminStore.set({ draftGame: { scope: 'team', date: today(), homeAway: 'home' } });
            adminStore.goTo('schedule');
          }}
        />
        <Tile
          label="Practice" sub="Skate / off-ice / film"
          onClick={() => {
            close();
            adminStore.set({ draftEvent: { type: 'practice', date: today() } });
            adminStore.goTo('schedule-practice');
          }}
        />
        <Tile
          label="Log Stats" sub="Post-game box score"
          pill={ctx.gameId ? 'THIS GAME' : undefined}
          onClick={() => {
            close();
            adminStore.set({
              selectedGameId: ctx.gameId ?? null,
              draftStats: null,
            });
            adminStore.goTo('pick-for-log');
          }}
        />
        <Tile
          label="Link Tape" sub="YouTube URL"
          onClick={() => { close(); adminStore.goTo('link-video'); }}
        />
        <Tile
          label="Add Player" sub={`To ${team} roster`}
          onClick={() => { close(); adminStore.goTo('add-player'); }}
        />
        {roleTile}
      </div>
    </SheetShell>
  );
}

function Tile({ label, sub, pill, onClick }: {
  label: string; sub: string; pill?: string; onClick: () => void;
}) {
  return (
    <button className="qc-tile" onClick={onClick}>
      {pill && <span className="qc-context">{pill}</span>}
      <div className="qc-icon" aria-hidden>+</div>
      <div>
        <div className="qc-label">{label}</div>
        <div className="qc-sub">{sub}</div>
      </div>
    </button>
  );
}

function SheetShell({ open, title, onClose, children }: {
  open: boolean; title: string; onClose: () => void; children: React.ReactNode;
}) {
  return (
    <>
      <div className={`sheet-scrim ${open ? 'open' : ''}`} onClick={onClose} />
      <div className={`sheet ${open ? 'open' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', margin:'4px 0 10px' }}>
          <div style={{ fontFamily:'var(--font-display)', fontWeight:900, fontSize:22 }}>{title}</div>
          <button className="btn ghost" style={{ minHeight:40, padding:'0 12px' }} onClick={onClose}>Close</button>
        </div>
        {children}
      </div>
    </>
  );
}
