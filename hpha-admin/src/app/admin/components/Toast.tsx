// admin/components/Toast.tsx
import { useSyncExternalStore } from 'react';
import { toastStore } from '../state/publishQueue';

export function Toast() {
  const state = useSyncExternalStore(toastStore.subscribe, toastStore.get, toastStore.get);
  return (
    <div className={`toast ${state.open ? 'show' : ''}`} role="status" aria-live="polite">
      <div style={{ flex:1, fontWeight:700 }}>{state.msg}</div>
      <div style={{ fontSize:11, color:'var(--muted-dark)', minWidth:24, textAlign:'right' }}>
        {state.countdown}s
      </div>
      {state.onUndo && (
        <button className="undo" onClick={state.onUndo}>Undo</button>
      )}
    </div>
  );
}
