'use client';
import { useEffect, useState } from 'react';

/** "Post it": the Ego protected story picture, shared straight from the phone's share sheet (or saved). */
export default function ShareStory({ instagram }: { instagram: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    // fetched ahead of time: iPhones only open the share sheet if it happens straight after the tap
    fetch('/story.jpg').then(r => r.blob()).then(b => {
      const f = new File([b], 'egoist-ego-protected.jpg', { type: 'image/jpeg' });
      if (navigator.canShare?.({ files: [f] })) setFile(f);
    }).catch(() => {});
  }, []);
  async function share() {
    if (!file) return;
    setMsg('');
    try { await navigator.share({ files: [file] }); }
    catch (e) { if ((e as Error).name !== 'AbortError') setMsg('Sharing didn’t open. Save the picture instead.'); }
  }
  return (
    <section className="co-card co-story" aria-labelledby="story-h">
      <h2 id="story-h">Post it</h2>
      <p className="co-hint">A story-sized picture for Instagram.{instagram ? <> Tag <b className="co-gold">@{instagram}</b> so we can repost you.</> : null}</p>
      <img src="/story.jpg" alt="Story picture: the Egoist crest, the tee, and EGO PROTECTED. in yellow" width={1080} height={1920} />
      {file && <button type="button" className="co-btn" onClick={share}>Share to your story</button>}
      <a className={file ? 'co-link co-save' : 'co-btn'} href="/story.jpg" download="egoist-ego-protected.jpg">Save the picture</a>
      <p className="co-hint" role="status">{msg}</p>
    </section>
  );
}
