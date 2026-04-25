// admin/state/invites.ts
// Invite-code sign-in. Coaches get a unique URL like /admin?code=DAVE-18U-4K2P.
// On first visit, the code is saved to localStorage; they stay signed in on that device.
// To revoke access: remove the code from INVITES below and redeploy.
// ------------------------------------------------------------------

import type { Role, TeamName } from '../types';

export interface Invite {
  code: string;            // URL-safe, e.g. DAVE-18U-4K2P
  name: string;            // Display name
  email: string;           // For audit / support — never shown in UI
  role: Role;              // 'coach' | 'admin'
  team?: TeamName;         // Default team (coaches pre-filter to this team)
}

// ── INVITE TABLE ────────────────────────────────────────────────
// Edit this list to add or remove coaches. Keep codes memorable + hard to guess.
// Format: <FIRST-NAME>-<TEAM>-<4-CHAR-RANDOM>
// Random part helps prevent anyone guessing e.g. "JUSTIN-18U".
export const INVITES: Invite[] = [
  { code: 'JUSTIN-ADMIN-9F4K', name: 'Justin',       email: 'justin@modven.co',      role: 'admin' },
  // Add coaches below — uncomment and edit, then redeploy.
  // { code: 'DAVE-18U-4K2P',   name: 'Dave Smith',    email: 'dave@example.com',    role: 'coach', team: '18U' },
  // { code: 'SAM-16U-7J3M',    name: 'Sam Johnson',   email: 'sam@example.com',     role: 'coach', team: '16U' },
  // { code: 'KELLY-14U-2N9R',  name: 'Kelly Brown',   email: 'kelly@example.com',   role: 'coach', team: '14U' },
  // { code: 'PAT-12U-8V6L',    name: 'Pat Rivera',    email: 'pat@example.com',     role: 'coach', team: '12U' },
];

const STORAGE_KEY = 'hpha-coach-invite';

export function findInvite(code: string): Invite | null {
  return INVITES.find(i => i.code.toUpperCase() === code.toUpperCase()) ?? null;
}

export function saveInvite(invite: Invite) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(invite)); } catch {}
}

export function loadInvite(): Invite | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Invite;
    // Re-verify against current table — handles revocation by removing from INVITES.
    return findInvite(parsed.code);
  } catch { return null; }
}

export function clearInvite() {
  try { localStorage.removeItem(STORAGE_KEY); } catch {}
}

export function readCodeFromURL(): string | null {
  try {
    const u = new URL(window.location.href);
    return u.searchParams.get('code');
  } catch { return null; }
}

export function stripCodeFromURL() {
  try {
    const u = new URL(window.location.href);
    u.searchParams.delete('code');
    window.history.replaceState({}, '', u.toString());
  } catch {}
}
