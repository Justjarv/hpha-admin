// admin/screens/LogStats.tsx
// CRITICAL FRONT-END LINKAGE:
//   - Writes TeamGame.playerStats[playerId] so admin game-detail reflects stats.
//   - Appends a GameLog to Player.gameLogs so the public profile (Roster.tsx /
//     GameStatsTable) shows the new game.
//   Both writes go through publishQueue → 8s undo, offline queue, LWW merge.
// ------------------------------------------------------------------
import { useEffect, useMemo, useState } from 'react';
import { adminStore, useAdmin, haptic } from '../state/adminStore';
import { useRosterData } from '../../components/RosterDataContext';
import { publish } from '../state/publishQueue';
import { Stepper } from '../components/Stepper';
import type { DraftStats, Player, TeamGame } from '../types';

// Read existing useTeamGames from AdminShell OR use this hook:
// (If AdminShell's useTeamGames isn't exported, re-export it from AdminShell.tsx.)
import { useTeamGames } from '../../components/AdminShell';

const emptyDraft: DraftStats = { g:0, a:0, s:0, h:0, pim:0, dnp:false };

export function LogStats() {
  const team = useAdmin(s => s.team);
  const playerId = useAdmin(s => s.selectedPlayerId);
  const gameId = useAdmin(s => s.selectedGameId);
  const draftStats = useAdmin(s => s.draftStats);

  const { data, setData, saveData } = useRosterData();
  const { gamesByTeam, replaceGames } = useTeamGames();

  const games = gamesByTeam[team] ?? [];
  const game = useMemo<TeamGame | undefined>(
    () => games.find(g => g.id === gameId),
    [games, gameId]
  );
  const roster = data.teams[team]?.players ?? [];
  const player: Player | undefined = roster.find(p => p.id === playerId);

  // Seed the draft on mount (or when player/game change).
  useEffect(() => {
    if (!player || !game) return;
    const existing = game.playerStats?.[player.id];
    adminStore.set({
      draftStats: existing ? { ...existing, dnp: existing.dnp ?? false } : { ...emptyDraft },
    });
  }, [player?.id, game?.id]);

  if (!player) {
    return <EmptyState msg="Pick a player first" onBack={() => adminStore.goBack()} />;
  }
  if (!game) {
    return <EmptyState msg="Pick a game first" onBack={() => adminStore.goTo('pick-for-log')} />;
  }

  const d = draftStats ?? emptyDraft;

  const set = (patch: Partial<DraftStats>) => {
    adminStore.set({ draftStats: { ...d, ...patch } });
  };

  const discard = () => {
    adminStore.set({ draftStats: null });
    adminStore.goBack();
  };

  const publishStats = () => {
    // 1. Local mutation (both front-end AND admin state)
    const nextGames: TeamGame[] = games.map(g => g.id === game.id ? {
      ...g,
      status: 'logged',
      playerStats: { ...(g.playerStats ?? {}), [player.id]: { g:d.g, a:d.a, s:d.s, h:d.h, pim:d.pim, dnp:d.dnp } },
    } : g);
    replaceGames(team, nextGames);

    // Append to Player.gameLogs so the public profile picks it up.
    const updatedPlayers = roster.map(p => p.id === player.id ? {
      ...p,
      gameLogs: [
        ...(p.gameLogs ?? []),
        { opponent: game.opponent, g:d.g, a:d.a, s:d.s, h:d.h, pim:d.pim, ...(game.level ? { playedUpLevel: game.level } : {}) },
      ],
    } : p);
    const nextRoster = {
      ...data,
      teams: { ...data.teams, [team]: { ...data.teams[team], players: updatedPlayers } },
    };
    setData(nextRoster);
    saveData(nextRoster); // existing hook already throttles + syncs

    // 2. Snapshots for rollback
    const prevGames = games;
    const prevRoster = data;

    // 3. Publish-with-undo
    publish({
      key: 'hpha-team-games',
      payload: { data: nextGames, updatedAt: Date.now() },
      toastMsg: d.dnp ? `${player.name} marked DNP` : `${player.name} · ${d.g}G ${d.a}A · ${d.s}S published`,
      mutate: () => {}, // already mutated above
      rollback: () => {
        replaceGames(team, prevGames);
        setData(prevRoster);
        saveData(prevRoster);
        haptic('warn');
      },
    });

    adminStore.set({ draftStats: null });
    adminStore.goBack();
  };

  return (
    <div style={{ padding:'16px 16px 96px' }}>
      <div className="draft-banner">Draft — nothing is final until you tap Publish</div>

      <div style={{ display:'grid', gridTemplateColumns:'56px 1fr', gap:12, alignItems:'center', marginTop:16 }}>
        <div className="player-avatar">{initials(player.name)}</div>
        <div>
          <div style={{ fontFamily:'var(--font-display)', fontWeight:900, fontSize:22 }}>{player.name}</div>
          <div style={{ fontSize:13, color:'var(--muted)' }}>
            #{player.number} · {player.position} · vs {game.opponent}
          </div>
        </div>
      </div>

      <div style={{ marginTop:16 }}>
        <button
          className="btn full"
          style={{ borderColor: d.dnp ? 'var(--yellow)' : undefined, background: d.dnp ? 'rgba(250,235,0,0.1)' : undefined }}
          onClick={() => { haptic('tap'); set({ dnp: !d.dnp }); }}
          aria-pressed={d.dnp}
        >
          {d.dnp ? 'Did not play ✓' : 'Mark DNP'}
        </button>
      </div>

      {!d.dnp && (
        <>
          <Stepper label="Goals"   value={d.g}   yellow onChange={v => set({ g: v })} />
          <Stepper label="Assists" value={d.a}   onChange={v => set({ a: v })} />
          <Stepper label="Shots"   value={d.s}   onChange={v => set({ s: v })} />
          <Stepper label="Hits"    value={d.h}   onChange={v => set({ h: v })} />
          <Stepper label="PIM"     value={d.pim} onChange={v => set({ pim: v })} />
        </>
      )}

      <div className="btn-row">
        <button className="btn" onClick={discard}>Discard</button>
        <button className="btn primary" onClick={publishStats}>Publish</button>
      </div>
    </div>
  );
}

function initials(name: string) {
  return name.split(' ').filter(Boolean).slice(0,2).map(s => s[0]?.toUpperCase() ?? '').join('');
}
function EmptyState({ msg, onBack }: { msg: string; onBack: () => void }) {
  return (
    <div style={{ padding:24, textAlign:'center', color:'var(--muted)' }}>
      <div style={{ marginBottom:16 }}>{msg}</div>
      <button className="btn" onClick={onBack}>Back</button>
    </div>
  );
}
