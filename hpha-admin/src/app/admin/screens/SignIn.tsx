// admin/screens/SignIn.tsx
// First-time sign-in: auto-applies ?code= from URL, else shows a field to paste.
import { useEffect, useState } from 'react';
import { findInvite, saveInvite, readCodeFromURL, stripCodeFromURL } from '../state/invites';
import { adminStore } from '../state/adminStore';

export function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [input, setInput] = useState('');
  const [err, setErr] = useState('');

  // Auto-sign in on first mount if URL has ?code=
  useEffect(() => {
    const code = readCodeFromURL();
    if (!code) return;
    const invite = findInvite(code);
    if (!invite) { setErr('That link is not valid. Check your email or contact Justin.'); return; }
    saveInvite(invite);
    stripCodeFromURL();
    adminStore.set({ role: invite.role, team: invite.team ?? '18U' });
    onSignedIn();
  }, [onSignedIn]);

  const submit = () => {
    const code = input.trim().toUpperCase();
    const invite = findInvite(code);
    if (!invite) { setErr('Code not recognized.'); return; }
    saveInvite(invite);
    adminStore.set({ role: invite.role, team: invite.team ?? '18U' });
    onSignedIn();
  };

  return (
    <div style={{ minHeight:'100dvh', display:'flex', flexDirection:'column', justifyContent:'center',
                  padding:'24px', background:'var(--black)' }}>
      <div style={{ fontFamily:'var(--font-display)', fontWeight:900, fontSize:48, lineHeight:0.95 }}>
        HPHA <span style={{ color:'var(--yellow)', fontStyle:'italic' }}>Admin.</span>
      </div>
      <div style={{ marginTop:8, color:'var(--muted)', fontSize:14 }}>
        Paste the code from your invite email.
      </div>

      <div className="field" style={{ marginTop:24 }}>
        <label>Invite code</label>
        <input
          type="text" autoCapitalize="characters" autoComplete="off" spellCheck={false}
          placeholder="e.g. DAVE-18U-4K2P"
          value={input}
          onChange={e => { setInput(e.target.value); setErr(''); }}
          onKeyDown={e => { if (e.key === 'Enter') submit(); }}
        />
      </div>

      {err && <div style={{ marginTop:10, color:'#FF5A5A', fontSize:13 }}>{err}</div>}

      <button className="btn primary full" style={{ marginTop:18 }} onClick={submit}>Sign in</button>

      <div style={{ marginTop:32, color:'var(--muted-dark)', fontSize:12, textAlign:'center' }}>
        Lost your invite? Text Justin.
      </div>
    </div>
  );
}
