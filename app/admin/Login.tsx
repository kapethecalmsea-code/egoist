'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Login() {
  const router = useRouter();
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: pw }) }).catch(() => null);
    setBusy(false);
    if (r?.ok) return router.refresh();
    setErr((await r?.json().catch(() => null))?.error || 'Could not sign in. Check your connection.');
  }

  return (
    <form onSubmit={submit} className="login">
      <h1>Owner page</h1>
      <label htmlFor="pw">Password</label>
      <input id="pw" type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} required />
      <button className="btn" disabled={busy || !pw}>{busy ? 'Signing in…' : 'Sign in'}</button>
      <p className="err" role="alert">{err}</p>
    </form>
  );
}
