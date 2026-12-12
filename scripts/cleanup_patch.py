# The "cleaner look" pass on the store page: less repetition, less yellow, fewer things fighting for attention.
# Works on the full single-file store page. Used by the demo build (the preview) and, once approved, the real store.
import re

CSS = """
/* ---------- cleaner look ---------- */
/* header: just the crest and the bag */
.topbar { justify-content: flex-end; }
/* the hero is the small line and the headline; the tee follows straight after */
.hero { padding-block: 8px 28px; }
/* yellow is kept for three things: the headline, Add to bag, and the tee itself */
.tag b { color: var(--bone); }
.flipper button[aria-pressed="true"] { background: none; border-color: var(--bone); color: var(--bone); }
.sizes input:checked + label { background: var(--bone); border-color: var(--bone); color: var(--night); }
.count { background: var(--bone); }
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
@media (hover: hover) { .entered .sound:hover .track { max-width: 240px; padding-inline: 10px; opacity: 1; } }
/* once you're in, the music button sits in the header's empty left corner, so it never covers the page */
.entered .sound { top: calc(42px + env(safe-area-inset-top, 0px)); bottom: auto; }
@media (max-width: 599px) { .entered .sound .track { display: none; } }
/* the header crest settles back to the flat yellow crest after its one turn */
.crest svg { transition: opacity .35s; }
"""

ZOOM_ICON = ('<span class="zoom-hint" aria-hidden="true"><svg viewBox="0 0 20 20" width="18" height="18">'
             '<circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.6"/>'
             '<path d="M12.6 12.6 17 17M8.5 6.3v4.4M6.3 8.5h4.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></span>')


def apply(s, one):
    # remove: the Drop 01 link in the header, the line under the headline, the yellow tape
    s = one('  <a href="#drop">Drop 01</a>\n', '', s)
    s = one("    <p>One tee. Black, printed in yellow, front and back. That's the whole drop.</p>\n", '', s)
    s, n = re.subn(r'\n  <div class="tape" aria-hidden="true">.*?</div>\n', '\n', s, count=1)
    assert n == 1, 'tape not found'
    # "Tap to zoom" words become a small zoom icon
    assert s.count('<span class="zoom-hint">Tap to zoom</span>') == 2
    s = s.replace('<span class="zoom-hint">Tap to zoom</span>', ZOOM_ICON)

    # the header crest turns once when the page opens, then settles as the flat yellow crest
    s = one("  let spin = false, ang = 0, spinTimer = 0;", "  let spin = false, ang = 0, spinTimer = 0, spun = 0;", s)
    s = one("""    } else if (spin && !won) {
      ang = (ang + dt * SPIN) % 360;
      showAngle(false);
    }""", """    } else if (spin && !won) {
      spun += dt * SPIN;
      if (spun >= 360) { spin = false; spun = 0; ang = 0; showAngle(false); document.body.classList.remove('has3d'); }
      else { ang = spun % 360; showAngle(false); }
    }""", s)

    s = one("    if (!reduce) spinTimer = setTimeout(() => { spin = true; }, 950);",
            "    if (!reduce) spinTimer = setTimeout(() => { spun = 0; spin = true; }, 950);", s)
    # if the 3D frames finish loading after that turn, the crest stays flat
    s = one("  sheet.onload = () => { sheetReady = true; if (document.body.classList.contains('entered')) document.body.classList.add('has3d');",
            "  sheet.onload = () => { sheetReady = true; if (document.body.classList.contains('entered') && spin) document.body.classList.add('has3d');", s)

    # the song's name shows for a few seconds each time the music starts
    s = one("  bgm.addEventListener('play', paintSound); bgm.addEventListener('pause', paintSound);",
            """  bgm.addEventListener('play', paintSound); bgm.addEventListener('pause', paintSound);
  let nameTimer = 0;
  bgm.addEventListener('play', () => {
    soundBtn.classList.add('show-name'); clearTimeout(nameTimer);
    nameTimer = setTimeout(() => soundBtn.classList.remove('show-name'), 4000);
  });""", s)

    # styles go last so they win
    first = s.index('</style>'); second = s.index('</style>', first + 1)
    return s[:second] + CSS + s[second:]
