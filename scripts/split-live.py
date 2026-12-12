# One-off: split the live single-file page into the Next.js pieces (styles, markup, script) and apply the store changes.
import re, sys
src = open(sys.argv[1]).read()
def _one(a, b, s):
    assert s.count(a) == 1, (s.count(a), a[:90]); return s.replace(a, b)
# the cleaner look: less repetition, less yellow (scripts/cleanup_patch.py)
sys.path.insert(0, __import__('os').path.dirname(__file__))
import cleanup_patch
src = cleanup_patch.apply(src, _one)
def one(a, b, s):
    assert s.count(a) == 1, (s.count(a), a[:90]); return s.replace(a, b)

css_start = src.index('<style>\n/* Layout: one dark stage')
css_end = src.index('</style>', css_start)
css = src[css_start + len('<style>\n'):css_end]
script_start = src.index('<script>\n(() => {\n  const $ = id')
markup = src[css_end + len('</style>'):script_start]
script = src[script_start + len('<script>\n'):src.index('</script>', script_start)]

# ---------- styles ----------
css = one('url(crest-spin-sheet.webp)', 'url(/crest-spin-sheet.webp)', css)
css += open('scripts/store-additions.css').read()

# ---------- markup ----------
markup = re.sub(r'href="data:image/webp;base64,[^"]+"', 'href="/crest-flat.webp"', markup)
for f in ['tee-text.webp', 'tee-crest.webp', 'idanski.mp3']:
    markup = markup.replace(f'src="{f}"', f'src="/{f}"').replace(f'data-img="{f}"', f'data-img="/{f}"')
markup = re.sub(r'<fieldset class="sizes">.*?</fieldset>', '{{SIZES}}', markup, flags=re.S)
markup = re.sub(r'<footer class="wrap">.*?</footer>', '{{FOOTER}}', markup, flags=re.S)
markup = re.sub(r'\s*<div class="picks" role="group" aria-label="Size">.*?</div>', '', markup, flags=re.S)
markup = one('<h2>YOU FOUND IT.</h2>\n  <p>You\'ve won a free Protect the Ego Tee. Pick your size.</p>',
             '<h2 id="winTitle">YOU FOUND IT.</h2>\n  <p id="winText">Checking if a free tee is still left…</p>', markup)
markup = one('<span class="code" id="winCode">EGO-0000</span>\n  <span class="stamp" id="winStamp"></span>',
             '<span class="code" id="winCode">CHECKING…</span>\n  <span class="stamp" id="winStamp"></span>\n  <p class="how" id="winHow" hidden>Use this code at checkout. It works once, so screenshot it.</p>', markup)
markup = one('<span class="note">Checkout isn\'t connected yet.</span>', '<span class="note">Checkout opens soon.</span>', markup)
markup = one('<div class="total"><span>Total</span>', '<p class="bag-code" id="bagCode" hidden></p>\n    <div class="total"><span>Total</span>', markup)
for ph in ['{{SIZES}}', '{{FOOTER}}']: assert markup.count(ph) == 1, ph
assert '`' not in markup and '${' not in markup

# ---------- script ----------
for f in ['crest-spin-sheet.webp', 'crest-hero.webp']:
    script = script.replace(f"'{f}'", f"'/{f}'")
# the bag remembers what's in it across refreshes
script = one("""  const items = [];
""", """  const items = [];
  const BAG_KEY = 'egoist-bag';
  try {   // restore the bag from last time; prices and names always come from the page, never from storage
    for (const s of JSON.parse(localStorage.getItem(BAG_KEY) || '[]').slice(0, 20)) {
      const card = document.querySelector(`.card[data-id="${CSS.escape(String(s.id))}"]`);
      const radio = card && [...card.querySelectorAll('.sizes input')].find(r => r.value === s.size && !r.disabled);
      if (radio) items.push({ id: card.dataset.id, name: card.dataset.name, img: card.dataset.img, size: radio.value, price: +card.dataset.price || 0 });
    }
  } catch (_) {}
""", script)
script = one("""  function drawBag() {
""", """  function drawBag() {
    try { localStorage.setItem(BAG_KEY, JSON.stringify(items.map(({ id, size }) => ({ id, size })))); } catch (_) {}
    let myCode = null; try { myCode = localStorage.getItem('egoist-code'); } catch (_) {}
    const bc = $('bagCode'); bc.hidden = !myCode;
    if (myCode) bc.innerHTML = `Your free-tee code: <b>${esc(myCode)}</b>. Use it at checkout.`;
""", script)
# giveaway codes now come from the server: limited, one use each
script = one(script[script.index('  function stampIt() {'):script.index('  function win() {')], """  // the free-tee code comes from the server (limited number, each works once); this device remembers its own
  let claim = null, landedOnce = false;
  function prizeShow(r) {
    claim = r;
    const t = $('winTitle'), p = $('winText'), c = $('winCode'), s = $('winStamp'), how = $('winHow');
    const ok = r.status === 'won';
    c.hidden = s.hidden = !ok && r.status !== 'claiming'; how.hidden = !ok;
    if (r.status === 'claiming') { c.textContent = 'CHECKING…'; s.textContent = ''; p.textContent = 'Checking if a free tee is still left…'; return; }
    if (ok) {
      t.textContent = r.again ? 'STILL YOURS.' : 'YOU FOUND IT.';
      p.textContent = r.again ? 'You already found it. Here is your code again.' : 'A free Protect the Ego Tee is yours. You only pay delivery.';
      c.textContent = r.code;
      s.textContent = new Date(r.claimedAt || Date.now()).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' });
      if (landedOnce) burst();
      drawBag();
      return;
    }
    const all = r.limit === 2 ? 'Both free tees' : `All ${r.limit || ''} free tees`.replace('  ', ' ');
    t.textContent = { gone: 'TOO LATE.', already: 'ALREADY CLAIMED.' }[r.status] || 'SO CLOSE.';
    p.textContent = {
      gone: `${all} have been claimed. Watch for the next drop.`,
      already: 'A free tee was already claimed from this connection. One per person.'
    }[r.status] || 'We could not reach the server. Close this and double-tap the crest again.';
  }
  async function claimCode() {
    let mine = null; try { mine = JSON.parse(localStorage.getItem('egoist-claim') || 'null'); } catch (_) {}
    if (mine && mine.code) return { status: 'won', code: mine.code, claimedAt: mine.claimedAt, again: true };
    try {
      const res = await fetch('/api/giveaway/claim', { method: 'POST' });
      const r = await res.json();
      if (r.status === 'won') try {
        localStorage.setItem('egoist-claim', JSON.stringify({ code: r.code, claimedAt: r.claimedAt }));
        localStorage.setItem('egoist-code', r.code);
      } catch (_) {}
      return r;
    } catch (_) { return { status: 'error' }; }
  }
""", script)
script = one("won = true; openBag(false); stampIt();", "won = true; openBag(false); landedOnce = false;\n    prizeShow({ status: 'claiming' }); claimCode().then(prizeShow);", script)
script = one("document.body.classList.add('landed'); burst(); }", "document.body.classList.add('landed'); landedOnce = true; if (claim && claim.status === 'won') burst(); }", script)
script = one("hero.src = 'crest-hero.webp'; }\n    document.body.classList.add('won');", "hero.src = '/crest-hero.webp'; }\n    document.body.classList.add('won');", script) if "hero.src = 'crest-hero.webp'; }\n    document.body.classList.add('won');" in script else script
assert "'crest-hero.webp'" not in script and 'stampIt' not in script
# add-to-bag feel: buzz + paper-bag sounds (scripts/feel.js)
sys.path.insert(0, __import__('os').path.dirname(__file__))
import feel_patch
script = feel_patch.apply(script, one)

# returning visitors go straight to the store (the intro is for first visits); "Replay intro" in the footer still plays it
script = one("""  render(performance.now());
  raf = requestAnimationFrame(tick);
})();""", """  let seen = false; try { seen = localStorage.getItem('egoist-seen') === '1'; } catch (_) {}
  if (seen && !new URLSearchParams(location.search).has('intro')) { soundBtn.hidden = false; paintSound(); enter(); }

  render(performance.now());
  raf = requestAnimationFrame(tick);
})();""", script)

open('lib/markup.ts', 'w').write('// The storefront markup, moved over from the original single-page site. {{SIZES}} and {{FOOTER}} are filled in by app/page.tsx.\nexport const MARKUP = `' + markup + '`;\n')
open('lib/store-css.ts', 'w').write('// Storefront styles, inlined into the page by app/route.ts.\nexport const STORE_CSS = `' + css.replace('\\', '\\\\').replace('`', '\\`').replace('${', '\\${') + '`;\n')
open('public/egoist.js', 'w').write('// Egoist storefront: intro, 3D crest, front/back flip, zoom, bag, add-to-bag animation, hidden giveaway.\n' + script)
print('css', len(css)//1024, 'KB  markup', len(markup)//1024, 'KB  script', len(script)//1024, 'KB')
