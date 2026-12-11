// Egoist storefront extras: the waitlist sign-up, and the link back to the buyer's order page.
(() => {
  const ON_LIST = "You're on the list. We'll message you first.";
  let joined = false; try { joined = localStorage.getItem('egoist-waitlist') === '1'; } catch (_) {}

  document.querySelectorAll('form.waitlist').forEach(form => {
    const row = form.querySelector('.wl-row'), msg = form.querySelector('.wl-msg'), btn = form.querySelector('button');
    const say = (text, bad) => { msg.textContent = text; msg.classList.toggle('err', !!bad); };
    if (joined) { row.hidden = true; say(ON_LIST); }
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const contact = form.elements.contact.value.trim();
      if (!contact) return say('Enter your WhatsApp number or email.', true);
      btn.disabled = true; say('');
      try {
        const r = await fetch('/api/waitlist', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ contact, reason: form.dataset.reason, website: form.elements.website.value }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || 'Something went wrong. Try again.');
        try { localStorage.setItem('egoist-waitlist', '1'); } catch (_) {}
        document.querySelectorAll('form.waitlist .wl-row').forEach(x => { x.hidden = true; });
        document.querySelectorAll('form.waitlist .wl-msg').forEach(x => { x.textContent = j.already ? "You're already on the list. We'll message you first." : ON_LIST; x.classList.remove('err'); });
      } catch (err) {
        say(err.message || 'Check your connection and try again.', true);
        btn.disabled = false;
      }
    });
  });

  // a buyer who ordered on this phone gets a way back to their order page, in the bag and the footer
  let orders = []; try { orders = JSON.parse(localStorage.getItem('egoist-orders') || '[]'); } catch (_) {}
  const last = Array.isArray(orders) && orders[0];
  if (last && /^EG-[A-Z0-9]+-[A-F0-9]{4}$/.test(last.id) && /^\/order\/EG-[A-Z0-9-]+\?k=[\w-]+$/.test(last.url)) {
    const make = cls => { const a = document.createElement('a'); a.className = cls; a.href = last.url; return a; };
    const inBag = make('my-order');
    inBag.innerHTML = 'Your order <b></b>';
    inBag.querySelector('b').textContent = last.id + ' →';
    const bagBottom = document.querySelector('#bag > div');
    if (bagBottom) bagBottom.prepend(inBag);
    const links = document.querySelector('footer .links');
    if (links) { const f = make(''); f.textContent = 'Your order'; links.prepend(f); }
  }
})();
