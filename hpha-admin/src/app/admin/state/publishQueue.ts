// admin/state/publishQueue.ts
// Publish-with-undo + offline write queue. All draft commits go through here.
// ------------------------------------------------------------------
// Contract:
//   publish({ key, mutate, rollback, toastMsg }) opens an 8s undo toast.
//   If the user hits Undo within 8s, `rollback()` runs locally; nothing syncs.
//   If not, `mutate()` writes to Supabase (or queues offline, retries on online).
// ------------------------------------------------------------------
import { supabaseGet, supabaseSet } from '../../components/SupabaseClient';

const QUEUE_KEY = 'hpha-admin-publish-queue';
const UNDO_MS = 8000;

type QueuedWrite = { id: string; key: string; payload: unknown; at: number };
type Listener = (state: ToastState) => void;

export interface ToastState {
  open: boolean;
  msg: string;
  countdown: number;
  onUndo?: () => void;
}

let toast: ToastState = { open: false, msg: '', countdown: 0 };
const toastListeners = new Set<Listener>();
let undoTimer: ReturnType<typeof setInterval> | null = null;
let syncTimer: ReturnType<typeof setTimeout> | null = null;

function setToast(next: Partial<ToastState>) {
  toast = { ...toast, ...next };
  toastListeners.forEach(l => l(toast));
}

export const toastStore = {
  subscribe: (l: Listener) => { toastListeners.add(l); return () => { toastListeners.delete(l); }; },
  get: () => toast,
};

// ------------------------------------------------------------------
// Queue management
// ------------------------------------------------------------------
function loadQueue(): QueuedWrite[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}
function saveQueue(q: QueuedWrite[]) {
  try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); } catch {}
}

async function flushQueue() {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;
  const q = loadQueue();
  if (!q.length) return;
  const remaining: QueuedWrite[] = [];
  for (const w of q) {
    // LWW merge: fetch remote, take the record with later `updatedAt`.
    try {
      const remote = await supabaseGet(w.key);
      const merged = mergeLWW(remote, w.payload);
      const ok = await supabaseSet(w.key, merged);
      if (!ok) remaining.push(w);
    } catch { remaining.push(w); }
  }
  saveQueue(remaining);
}

function mergeLWW(remote: any, local: any): any {
  // Records are `{ updatedAt: number, data: ... }`.
  if (!remote?.updatedAt) return local;
  if (!local?.updatedAt) return remote;
  return local.updatedAt >= remote.updatedAt ? local : remote;
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', flushQueue);
  // Opportunistic flush on boot.
  setTimeout(flushQueue, 500);
}

// ------------------------------------------------------------------
// Publish API
// ------------------------------------------------------------------
export interface PublishArgs {
  key: string;                    // Supabase key (e.g. 'hpha-team-games')
  payload: unknown;               // new value to persist (with updatedAt)
  mutate: () => void;             // local state mutation (usually happens before publish())
  rollback: () => void;           // undo handler if user taps Undo
  toastMsg: string;
}

export function publish({ key, payload, mutate, rollback, toastMsg }: PublishArgs) {
  // 1. Local state already mutated by caller — open the toast.
  setToast({ open: true, msg: toastMsg, countdown: UNDO_MS / 1000, onUndo: () => {
    if (undoTimer) clearInterval(undoTimer);
    if (syncTimer) clearTimeout(syncTimer);
    rollback();
    setToast({ open: false, msg: '', countdown: 0, onUndo: undefined });
    haptic('warn');
  }});
  haptic('success');

  // 2. Start the countdown.
  if (undoTimer) clearInterval(undoTimer);
  undoTimer = setInterval(() => {
    const next = toast.countdown - 1;
    if (next <= 0) {
      if (undoTimer) clearInterval(undoTimer);
      setToast({ open: false, countdown: 0 });
    } else {
      setToast({ countdown: next });
    }
  }, 1000);

  // 3. Schedule the actual Supabase write AFTER the undo window.
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    const stamped = {
      ...(payload as any),
      updatedAt: Date.now(),
    };
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const q = loadQueue();
      q.push({ id: String(Date.now()), key, payload: stamped, at: Date.now() });
      saveQueue(q);
      return;
    }
    try {
      const remote = await supabaseGet(key);
      const merged = mergeLWW(remote, stamped);
      const ok = await supabaseSet(key, merged);
      if (!ok) {
        const q = loadQueue();
        q.push({ id: String(Date.now()), key, payload: stamped, at: Date.now() });
        saveQueue(q);
      }
    } catch {
      const q = loadQueue();
      q.push({ id: String(Date.now()), key, payload: stamped, at: Date.now() });
      saveQueue(q);
    }
  }, UNDO_MS);
}

function haptic(kind: 'success' | 'warn') {
  if (typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  try {
    navigator.vibrate(kind === 'success' ? [10, 40, 10] : [20, 50, 20]);
  } catch {}
}
