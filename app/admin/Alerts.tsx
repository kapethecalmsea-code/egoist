'use client';
import { useEffect, useState } from 'react';

// "Turn on order alerts" for the phone the owner is holding.
type State = 'loading' | 'unsupported' | 'install-first' | 'blocked' | 'off' | 'on';

const b64ToBytes = (b64: string) => {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, c => c.charCodeAt(0));
};
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isInstalled = () => matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const deviceName = () => {
  const ua = navigator.userAgent;
  return /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android phone' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows computer' : 'Device';
};

export default function Alerts({ publicKey, devices: initialDevices }: { publicKey: string; devices: number }) {
  const [state, setState] = useState<State>('loading');
  const [devices, setDevices] = useState(initialDevices);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [env, setEnv] = useState({ ios: false, installed: false });

  useEffect(() => {
    setEnv({ ios: isIOS(), installed: isInstalled() });
    (async () => {
      const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
      if (!supported) return setState(isIOS() && !isInstalled() ? 'install-first' : 'unsupported');
      if (Notification.permission === 'denied') return setState('blocked');
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/admin' });
      const sub = await reg.pushManager.getSubscription();
      if (!sub) return setState('off');
      const r = await fetch(`/api/admin/alerts?endpoint=${encodeURIComponent(sub.endpoint)}`).then(r => r.json()).catch(() => null);
      if (r) setDevices(r.devices);
      setState(r?.registered ? 'on' : 'off');
    })().catch(() => setState('unsupported'));
  }, []);

  async function turnOn() {
    setBusy(true); setMsg('');
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { setState(perm === 'denied' ? 'blocked' : 'off'); return; }
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/admin' });
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
      const r = await fetch('/api/admin/alerts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON(), device: deviceName() }) });
      const j = await r.json().catch(() => null);
      if (!r.ok) throw new Error(j?.error || 'Could not turn on alerts.');
      setDevices(j.devices); setState('on'); setMsg('Alerts are on. Send a test to check.');
    } catch (e) {
      setMsg((e as Error).message || 'Could not turn on alerts.');
    } finally { setBusy(false); }
  }

  async function turnOff() {
    setBusy(true); setMsg('');
    const reg = await navigator.serviceWorker.getRegistration('/admin');
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      const j = await fetch('/api/admin/alerts', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).then(r => r.json()).catch(() => null);
      if (j) setDevices(j.devices);
      await sub.unsubscribe().catch(() => {});
    }
    setState('off'); setBusy(false);
  }

  async function test() {
    setBusy(true); setMsg('');
    const j = await fetch('/api/admin/alerts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ test: true }) }).then(r => r.json()).catch(() => null);
    setBusy(false);
    setMsg(!j ? 'Could not reach the server.' : j.sent ? `Test sent to ${j.sent} device${j.sent > 1 ? 's' : ''}. It should arrive in a few seconds.` : 'No device received it. Turn alerts off and on again.');
  }

  return (
    <section className="card">
      <h2>Order alerts</h2>
      <p className="muted">Your phone pings for every new order and when someone finds the giveaway. {devices > 0 ? `${devices} device${devices > 1 ? 's' : ''} signed up.` : 'No devices signed up yet.'}</p>

      {!publicKey && <p className="err">Alerts are not set up on the server yet.</p>}
      {state === 'loading' && <p className="muted">Checking this phone…</p>}
      {state === 'install-first' && (
        <ol className="steps">
          <li>In Safari, tap the Share button, then <b>Add to Home Screen</b>.</li>
          <li>Open <b>Egoist</b> from your home screen and sign in.</li>
          <li>Come back here and turn on alerts.</li>
        </ol>
      )}
      {state === 'unsupported' && <p className="muted">This browser can&apos;t show alerts. On Android use Chrome; on iPhone add this page to your home screen first (iOS 16.4 or newer).</p>}
      {state === 'blocked' && <p className="muted">Notifications are blocked for this site. Allow them in your phone&apos;s settings for this browser or app, then reload.</p>}
      {state === 'off' && publicKey && <button type="button" className="btn" onClick={turnOn} disabled={busy}>{busy ? 'Turning on…' : 'Turn on order alerts'}</button>}
      {state === 'on' && (
        <div className="row-btns">
          <button type="button" className="btn" onClick={test} disabled={busy}>Send test alert</button>
          <button type="button" className="link" onClick={turnOff} disabled={busy}>Turn off on this phone</button>
        </div>
      )}
      {(state === 'off' || state === 'on') && !env.ios && !env.installed && <p className="muted tip">Tip: add this page to your home screen so it opens like an app.</p>}
      <p className="ok" role="status">{msg}</p>
    </section>
  );
}
