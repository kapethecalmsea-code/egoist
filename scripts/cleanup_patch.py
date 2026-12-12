# The "cleaner look" pass on the store page: less repetition, less yellow, fewer things fighting for attention.
# Works on the full single-file store page. Used by the demo build (the preview) and, once approved, the real store.
import re

CSS = """
/* ---------- cleaner look ---------- */
/* header: an obscure mark on the left (Lagos's coordinates), the crest, the bag */
.topmark { font: 500 11px/1 var(--mono); letter-spacing: .2em; color: var(--ash); padding: 12px 0; white-space: nowrap; }
/* the top: "Egoist · Drop 01", then the yellow tape in place of the big headline; the tee follows straight after */
.hero { padding-block: 4px 14px; }
.vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.tape { margin: 6px 0 32px; }
/* Details & size guide: the description and measurements, folded away under Add to bag */
.more { border: 1px solid var(--line); }
.more summary { cursor: pointer; min-height: 46px; box-sizing: border-box; padding: 14px; list-style: none; display: flex; justify-content: space-between; align-items: center;
  font-size: 11px; letter-spacing: .18em; text-transform: uppercase; color: var(--bone); }
.more summary::-webkit-details-marker { display: none; }
.more summary::after { content: "+"; color: var(--gold); font-size: 15px; letter-spacing: 0; }
.more[open] summary::after { content: "–"; }
.more summary:focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }
.more-body { border-top: 1px solid var(--line); padding: 14px; display: grid; gap: 12px; }
.more-body .desc { margin: 0; }
.more .guide { border: 0; margin: 0 -14px -14px; }
.guide-soon { margin: 0; color: var(--ash); font-size: 11px; line-height: 1.6; }
/* less yellow on the small stuff; the buttons, the headline, Add to bag, the tee and the tape keep it */
.bag .total span:last-child { color: var(--bone); }
.note.warn { color: var(--bone); }
.sound.on .track b { color: var(--bone); }
.sound.on .bars i { background: var(--bone); }
/* photos: no labels on phones (the Front/Back buttons already say it), grey on wide screens; a small zoom icon instead of words */
.shot .side { color: var(--ash); }
@media (max-width: 899px) { .shot .side { display: none; } }
.zoom-hint { color: var(--ash); line-height: 0; opacity: .85; }
.zoom-hint svg { display: block; }
/* all five sizes on one line */
.sizes { flex-wrap: nowrap; }
.sizes label { flex: 1 1 0; min-width: 0; padding-inline: 4px; }
.sizes label small { display: block; margin: 3px 0 0; font-size: 9px; letter-spacing: .06em; }
.card .sizes { max-width: 440px; }
/* on big screens, Add to bag is no wider than the text above it */
.card .add { max-width: 440px; }
/* music: just the round button; the song's name shows for a few seconds when it starts (never during the intro) */
.sound .track { max-width: 0; padding-inline: 0; opacity: 0; transition: max-width .4s, padding .4s, opacity .3s; }
.entered .sound.show-name .track { max-width: 240px; padding-inline: 10px; opacity: 1; }
.sound { transition: opacity .25s, transform .25s; }
.sound.dodge { opacity: 0; transform: translateY(14px); pointer-events: none; }
@media (hover: hover) { .entered .sound:hover .track { max-width: 240px; padding-inline: 10px; opacity: 1; } }
"""

ZOOM_ICON = ('<span class="zoom-hint" aria-hidden="true"><svg viewBox="0 0 20 20" width="18" height="18">'
             '<circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.6"/>'
             '<path d="M12.6 12.6 17 17M8.5 6.3v4.4M6.3 8.5h4.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></span>')


def apply(s, one):
    # header: the Drop 01 link becomes an obscure mark; the line under the headline goes
    s = one('  <a href="#drop">Drop 01</a>\n', '  <span class="topmark" aria-hidden="true">6.52°N 3.38°E</span>\n', s)
    # the top: just "Egoist · Drop 01", then the yellow tape. The big headline goes (it stays for screen readers
    # and search engines, just not on screen), and the tape only says PROTECT THE EGO.
    s, n = re.subn(r'\n  <section class="wrap hero">.*?</section>\n',
                   '\n  <section class="wrap hero">\n    <span class="tag">Egoist · <b>Drop 01</b></span>\n'
                   '    <h1 class="vh">Egoist: Protect the Ego. Drop 01.</h1>\n  </section>\n', s, count=1, flags=re.S)
    assert n == 1, 'hero not found'
    assert s.count('<span>PROTECT THE EGO. · DROP 01 · LAGOS · PROTECT THE EGO. · DROP 01 · LAGOS ·</span>') == 2
    s = s.replace('<span>PROTECT THE EGO. · DROP 01 · LAGOS · PROTECT THE EGO. · DROP 01 · LAGOS ·</span>',
                  '<span>PROTECT THE EGO. · PROTECT THE EGO. · PROTECT THE EGO. · PROTECT THE EGO. ·</span>')
    # the description moves into a "Details & size guide" panel under Add to bag; <!--GUIDE--> is where the measurements go
    s = one('      <p class="desc">Black tee. PROTECT THE EGO. across the chest in heavy yellow letters, and the full crest across the back.</p>\n', '', s)
    s = one('<div class="note" aria-live="polite"></div>', '''<div class="note" aria-live="polite"></div>
      <details class="more">
        <summary>Details &amp; size guide</summary>
        <div class="more-body">
          <p class="desc">Black tee. PROTECT THE EGO. across the chest in heavy yellow letters, and the full crest across the back.</p>
          <!--GUIDE-->
        </div>
      </details>''', s)
    # "Tap to zoom" words become a small zoom icon
    assert s.count('<span class="zoom-hint">Tap to zoom</span>') == 2
    s = s.replace('<span class="zoom-hint">Tap to zoom</span>', ZOOM_ICON)

    # the song's name shows for a few seconds each time the music starts
    s = one("  bgm.addEventListener('play', paintSound); bgm.addEventListener('pause', paintSound);",
            """  bgm.addEventListener('play', paintSound); bgm.addEventListener('pause', paintSound);
  let nameTimer = 0;
  bgm.addEventListener('play', () => {
    soundBtn.classList.add('show-name'); clearTimeout(nameTimer);
    nameTimer = setTimeout(() => soundBtn.classList.remove('show-name'), 4000);
  });""", s)

    # the music button steps aside while a button or the size picker scrolls under it, so a tap never hits the wrong thing
    s = one("  bgm.addEventListener('play', paintSound); bgm.addEventListener('pause', paintSound);\n",
            """  bgm.addEventListener('play', paintSound); bgm.addEventListener('pause', paintSound);
  let dodgeRaf = 0;
  function dodge() {
    dodgeRaf = 0;
    const m = soundBtn.getBoundingClientRect();
    if (!m.width) return;
    const under = [...document.querySelectorAll('.card .add, .card .sizes, .flipper, .more summary, .waitlist, footer.wrap')].some(el => {
      const r = el.getBoundingClientRect();
      return r.bottom > m.top - 8 && r.top < m.bottom + 8 && r.right > m.left - 8 && r.left < m.right + 8;
    });
    soundBtn.classList.toggle('dodge', under);
  }
  function queueDodge() { if (!dodgeRaf) dodgeRaf = requestAnimationFrame(dodge); }
  addEventListener('scroll', queueDodge, { passive: true });
  addEventListener('resize', queueDodge);
""", s)
    s = one("  function enter() {\n", "  function enter() {\n    setTimeout(queueDodge, 1300);\n", s)

    # styles go last so they win
    first = s.index('</style>'); second = s.index('</style>', first + 1)
    return s[:second] + CSS + s[second:]
