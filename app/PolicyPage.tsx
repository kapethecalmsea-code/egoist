import './policy.css';

// Shared layout for the Returns, Delivery and Privacy pages. Text: a blank line starts a new paragraph;
// a paragraph starting "Something: …" gets that label in bold.
export default function PolicyPage({ title, text }: { title: string; text: string }) {
  return (
    <main className="policy">
      <a href="/" className="back">← Back to the drop</a>
      <h1>{title}</h1>
      {text.split(/\n{2,}/).map((p, i) => {
        const m = /^([A-Z][^:\n]{2,40}):\s(.+)$/s.exec(p.trim());
        return <p key={i}>{m ? <><b>{m[1]}:</b> {m[2]}</> : p}</p>;
      })}
      <nav className="policy-links" aria-label="Policies"><a href="/delivery">Delivery</a><a href="/returns">Returns</a><a href="/privacy">Privacy</a></nav>
    </main>
  );
}
