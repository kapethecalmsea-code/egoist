// Storefront styles, inlined into the page by app/route.ts.
export const STORE_CSS = `/* Layout: one dark stage; the crest assembles around the boy while you hold, then docks into the site header. Single deliberate dark look. */
:root {
  --night: #000000;
  --bone: #efe9e1;
  --ash: #8d8580;
  --gold: #fbce0e;
  --line: #1f1e1b;
  --panel: #0c0c0b;
  --floor: #1f1e1a;   /* the lit patch the tees lie on, so their shadow has something to fall on */
  --display: "Archivo", "Arial Black", "Helvetica Neue", sans-serif;
  --mono: "IBM Plex Mono", ui-monospace, "SFMono-Regular", Menlo, monospace;
  color-scheme: dark;
}
html, body { height: 100%; }
body {
  background: var(--night); color: var(--bone);
  font-family: var(--mono); overflow: hidden;
  -webkit-user-select: none; user-select: none;
  -webkit-touch-callout: none;
}
body.entered { overflow-x: hidden; overflow-y: auto; }

/* ---------- intro stage ---------- */
.stage {
  position: fixed; inset: 0; display: grid; place-items: center;
  padding: 16px; z-index: 3;
  transition: transform .9s cubic-bezier(.7,0,.2,1), opacity .5s;
}
.crest {
  position: relative; width: min(92vw, 70vh, 640px); aspect-ratio: 1880 / 1460;
  max-width: 100%; margin-top: -8vh;
}
.crest svg {
  position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible;
  will-change: transform, opacity;
}
.crest .ink { fill: var(--gold); }
.crest .rim { fill: var(--gold); }
#l-grass  { transform-origin: 50% 88%; }
#l-hl     { transform-origin: 30% 80%; }
#l-hr     { transform-origin: 70% 80%; }
#l-fig    { transform-origin: 50% 70%; }
/* pre-rendered 3D chrome spin: 48 frames (a half turn, -90..90deg) in a 6x8 sprite sheet */
.spin3d {
  position: absolute; inset: 0; pointer-events: none; opacity: 0;
  background: url(/crest-spin-sheet.webp) 0 0 / 600% 800% no-repeat;
}
.has3d .spin3d { opacity: 1; transition: opacity .35s; }
.crest-hero { position: absolute; inset: 0; width: 100%; height: 100%; max-width: 100%; opacity: 0; pointer-events: none; transition: opacity .3s; }
.landed.hero-ready .crest-hero { opacity: 1; }
.landed.hero-ready .spin3d { opacity: 0; }
.has3d .crest svg { opacity: 0 !important; transition: opacity .35s; }
.spot {
  position: absolute; inset: -20%; pointer-events: none;
  background: radial-gradient(circle at 50% 62%, transparent 0 16%, var(--night) 42%);
  transition: opacity .3s;
}

.controls {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 4;
  display: grid; justify-items: center; gap: 14px;
  padding: 16px 16px calc(28px + env(safe-area-inset-bottom, 0px));
  transition: opacity .4s;
}
.hold {
  position: relative; width: 84px; height: 84px; border-radius: 50%;
  border: 0; background: transparent; color: var(--bone); cursor: pointer;
  touch-action: none; -webkit-tap-highlight-color: transparent;
}
.hold svg { position: absolute; inset: 0; transform: rotate(-90deg); }
.hold .track { fill: none; stroke: var(--line); stroke-width: 3; }
.hold .fill  { fill: none; stroke: var(--gold); stroke-width: 3; stroke-linecap: round;
  stroke-dasharray: 251.3; stroke-dashoffset: 251.3; }
.hold .dot {
  position: absolute; inset: 22px; border-radius: 50%; background: var(--bone);
  transition: transform .2s;
}
.hold.on .dot { transform: scale(.82); background: var(--gold); }
.hold:focus-visible { outline: 2px solid var(--bone); outline-offset: 6px; }
.hint {
  font-size: 12px; letter-spacing: .22em; text-transform: uppercase; color: var(--ash);
  min-height: 1.2em; text-align: center;
}
.hint b { color: var(--bone); font-weight: 500; }
.skip {
  position: fixed; top: calc(16px + env(safe-area-inset-top, 0px)); right: 16px; z-index: 4;
  font: 500 11px/1 var(--mono); letter-spacing: .18em; text-transform: uppercase;
  color: var(--ash); background: none; border: 0; padding: 10px 4px; cursor: pointer;
}
.skip:hover, .skip:focus-visible { color: var(--bone); }

/* lock moment */
.locked .crest .rim { animation: flare .7s ease-out; }
@keyframes flare { 0%{ filter: none } 30% { filter: drop-shadow(0 0 14px var(--gold)) } 100% { filter: none } }
.flash { position: fixed; inset: 0; background: var(--gold); opacity: 0; pointer-events: none; z-index: 8; }
.locked .flash { animation: flash .5s ease-out; }
@keyframes flash { 0%{opacity:0} 15%{opacity:.35} 100%{opacity:0} }

/* ---------- docked: the site ---------- */
.entered .stage { transform: translateY(calc(-50vh + 70px)) scale(.2); }
.entered .controls, .entered .skip { opacity: 0; pointer-events: none; }
.entered { -webkit-user-select: auto; user-select: auto; }

/* fixed black header band the docked crest sits in */
.topbar {
  position: fixed; top: 0; left: 0; right: 0; z-index: 2; height: calc(128px + env(safe-area-inset-top, 0px));
  padding: env(safe-area-inset-top, 0px) 16px 0;
  display: flex; align-items: center; justify-content: space-between;
  background: linear-gradient(var(--night) 78%, transparent);
  opacity: 0; pointer-events: none; transition: opacity .5s .6s;
}
.entered .topbar { opacity: 1; pointer-events: auto; }
.topbar a, .topbar button {
  font: 500 11px/1 var(--mono); letter-spacing: .2em; text-transform: uppercase;
  color: var(--bone); background: none; border: 0; padding: 12px 0; cursor: pointer; text-decoration: none;
}
.topbar a:hover, .topbar button:hover { color: var(--gold); }
.count {
  display: inline-grid; place-items: center; min-width: 20px; height: 20px; margin-left: 6px; padding: 0 5px;
  background: var(--gold); color: var(--night); border-radius: 10px; font-size: 10px; letter-spacing: 0;
}
.count[data-n="0"] { background: var(--line); color: var(--ash); }

.site {
  position: relative; z-index: 1; min-height: 100%;
  padding-top: calc(150px + env(safe-area-inset-top, 0px));
  opacity: 0; transform: translateY(24px); transition: opacity .6s .5s, transform .6s .5s;
  pointer-events: none;
  overflow-x: clip;   /* nothing (tape, slanted tees) may widen the page */
}
.entered .site { opacity: 1; transform: none; pointer-events: auto; }
.wrap { max-width: 1120px; margin: 0 auto; padding-inline: 16px; }

.hero { display: grid; gap: 18px; padding-block: 8px 40px; }
.tag { font: 500 11px/1.4 var(--mono); letter-spacing: .24em; text-transform: uppercase; color: var(--ash); }
.tag b { color: var(--gold); font-weight: 500; }
.hero h1 {
  font: 900 clamp(44px, 11vw, 132px)/.9 var(--display); font-stretch: 125%;
  margin: 0; letter-spacing: -.01em; text-wrap: balance; color: var(--gold);
}
.hero p { margin: 0; max-width: 52ch; color: var(--ash); font-size: 13px; line-height: 1.75; }

/* yellow tape across the page, like the shirt print */
.tape {
  overflow: hidden; background: var(--gold); color: var(--night);
  font: 900 15px/1 var(--display); font-stretch: 125%; letter-spacing: .02em;
  padding-block: 12px; white-space: nowrap; transform: rotate(-1.2deg) scaleX(1.04); margin: 8px 0 56px;
}
.tape span { display: inline-block; padding-right: 2em; animation: tape 26s linear infinite; }
@keyframes tape { to { transform: translateX(-100%); } }

.grid { display: grid; gap: 40px 24px; grid-template-columns: 1fr; padding-bottom: 72px; }
.card { display: grid; gap: 14px; min-width: 0; }
.shot {
  position: relative; aspect-ratio: 1; max-width: 100%;
  background: var(--night);
}
/* the tee hovers, slanted left, with a shadow that follows the shirt's own outline.
   On pure black a dark shadow can't show, so the outline is a faint light rim plus a soft halo. */
.shot { overflow: visible; cursor: zoom-in; -webkit-tap-highlight-color: transparent; }
.shot.zoomed { overflow: hidden; cursor: zoom-out; touch-action: none; }
.shot img {
  position: relative; z-index: 1;
  width: 100%; height: 100%; object-fit: contain; display: block; padding: 5% 6%; box-sizing: border-box;  /* padding sits inside the box, so the tee stays centred */
  transform: translateY(-2%) rotate(-8deg);
  animation: hover-tee 5.5s ease-in-out infinite;
  transition: transform .45s cubic-bezier(.2,.7,.2,1);
}
.shot.back img { animation-delay: -2.7s; }
/* phone: front and back share one spot and flip like the crest; wide screens show both side by side */
.views { display: grid; perspective: 1600px; touch-action: pan-y; }
.views .shot {
  grid-area: 1 / 1; backface-visibility: hidden; -webkit-backface-visibility: hidden;
  transition: transform .8s cubic-bezier(.3,.7,.2,1);
}
.views .shot.back { transform: rotateY(180deg); pointer-events: none; }
.views.show-back .shot.front { transform: rotateY(-180deg); pointer-events: none; }
.views.show-back .shot.back { transform: rotateY(0deg); pointer-events: auto; }
.flipper { display: flex; justify-content: center; gap: 8px; }
.flipper button {
  font: 500 11px/1 var(--mono); letter-spacing: .2em; text-transform: uppercase; cursor: pointer;
  padding: 11px 18px; border: 1px solid var(--line); background: none; color: var(--bone);
  transition: background .15s, color .15s, border-color .15s;
}
.flipper button[aria-pressed="true"] { background: var(--gold); border-color: var(--gold); color: var(--night); }
.flipper button:focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }
@media (min-width: 900px) {
  .views { grid-template-columns: 1fr 1fr; gap: 24px; }
  .views .shot.front, .views .shot.back,
  .views.show-back .shot.front, .views.show-back .shot.back { grid-area: auto; transform: none; pointer-events: auto; }
  .flipper { display: none; }
}
@keyframes hover-tee {
  0%, 100% { transform: translateY(-2%) rotate(-8deg); }
  50%      { transform: translateY(-5.5%) rotate(-7deg); }
}
.zoom-hint {
  position: absolute; right: 12px; bottom: 12px; z-index: 2; pointer-events: none;
  font: 500 10px/1 var(--mono); letter-spacing: .2em; text-transform: uppercase; color: var(--ash);
  transition: opacity .3s;
}
.shot.zoomed .zoom-hint, .shot.zoomed .side { opacity: 0; }
.shot .side { z-index: 2;
  position: absolute; left: 12px; top: 12px; font: 500 10px/1 var(--mono); letter-spacing: .2em; text-transform: uppercase;
  background: var(--night); color: var(--gold); padding: 7px 9px;
}
.meta { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
.meta h2 { margin: 0; font: 800 clamp(17px, 2.2vw, 21px)/1.15 var(--display); font-stretch: 125%; text-transform: uppercase; }
.price { font-size: 13px; color: var(--ash); white-space: nowrap; font-variant-numeric: tabular-nums; }
.desc { margin: 0; color: var(--ash); font-size: 12.5px; line-height: 1.7; max-width: 48ch; }

.sizes { display: flex; flex-wrap: wrap; gap: 8px; border: 0; padding: 0; margin: 0; }
.sizes legend { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
.sizes input { position: absolute; opacity: 0; pointer-events: none; }
.sizes label {
  min-width: 46px; padding: 11px 10px; text-align: center; cursor: pointer;
  border: 1px solid var(--line); color: var(--bone); font-size: 12px; letter-spacing: .08em;
  transition: border-color .15s, background .15s, color .15s;
}
.sizes label:hover { border-color: var(--ash); }
.sizes input:checked + label { background: var(--gold); border-color: var(--gold); color: var(--night); }
.sizes input:focus-visible + label { outline: 2px solid var(--gold); outline-offset: 2px; }

.btn {
  font: 500 12px/1 var(--mono); letter-spacing: .2em; text-transform: uppercase;
  padding: 17px 22px; border: 1px solid var(--gold); color: var(--night); background: var(--gold); cursor: pointer;
  transition: background .15s, color .15s;
}
.btn:hover { background: var(--night); color: var(--gold); }
.btn.ghost { background: none; color: var(--bone); border-color: var(--line); }
.btn.ghost:hover { border-color: var(--bone); }
.btn:focus-visible { outline: 2px solid var(--bone); outline-offset: 3px; }
.btn:disabled { opacity: .45; cursor: not-allowed; }
.note { font-size: 11px; color: var(--ash); min-height: 1.4em; }
.note.warn { color: var(--gold); }

footer.wrap {
  border-top: 1px solid var(--line); padding-block: 28px 48px;
  display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px;
  font-size: 11px; letter-spacing: .18em; text-transform: uppercase; color: var(--ash);
}
footer button { font: inherit; letter-spacing: inherit; text-transform: inherit; color: var(--ash); background: none; border: 0; padding: 0; cursor: pointer; }
footer button:hover { color: var(--gold); }

/* bag drawer */
.bag {
  position: fixed; top: 0; right: 0; bottom: 0; z-index: 7; width: min(380px, 100%);
  background: var(--panel); border-left: 1px solid var(--line);
  padding: calc(20px + env(safe-area-inset-top, 0px)) 20px calc(20px + env(safe-area-inset-bottom, 0px));
  display: grid; grid-template-rows: auto 1fr auto; gap: 18px;
  transform: translateX(100%); transition: transform .35s cubic-bezier(.2,.7,.2,1);
}
.bag.open { transform: none; }
.bag header { display: flex; justify-content: space-between; align-items: center; }
.bag h3 { margin: 0; font: 900 18px/1 var(--display); font-stretch: 125%; color: var(--gold); text-transform: uppercase; }
.bag ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; align-content: start; overflow: auto; }
.bag li { display: grid; grid-template-columns: 56px 1fr auto; gap: 12px; align-items: center; font-size: 12px; }
.bag li img { width: 56px; height: 56px; object-fit: cover; border: 1px solid var(--line); }
.bag li button { background: none; border: 0; color: var(--ash); cursor: pointer; font: inherit; padding: 6px; }
.bag li button:hover { color: var(--gold); }
.bag .total { display: flex; justify-content: space-between; font-size: 13px; font-variant-numeric: tabular-nums; padding-top: 12px; border-top: 1px solid var(--line); }
.bag .total span:last-child { color: var(--gold); }
.bag .empty { color: var(--ash); font-size: 12px; line-height: 1.7; }
.x { background: none; border: 0; color: var(--bone); font: 500 11px/1 var(--mono); letter-spacing: .2em; text-transform: uppercase; cursor: pointer; padding: 10px 0; }
.scrim { position: fixed; inset: 0; z-index: 6; background: rgba(0,0,0,.6); opacity: 0; pointer-events: none; transition: opacity .3s; }
.scrim.open { opacity: 1; pointer-events: auto; }

/* ---------- sound toggle ---------- */
.sound {
  position: fixed; left: 16px; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); z-index: 12;
  display: flex; align-items: center; gap: 10px; max-width: calc(100% - 32px);
  background: none; border: 0; padding: 0; cursor: pointer; text-align: left;
}
.sound .disc {
  flex: none; width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--line); background: var(--night);
  display: grid; place-items: center;
}
.sound .track {
  display: grid; gap: 3px; padding: 6px 10px; background: rgba(0,0,0,.72); min-width: 0;
  font: 500 10px/1.1 var(--mono); letter-spacing: .18em; text-transform: uppercase; white-space: nowrap;
}
.sound .track b { color: var(--bone); font-weight: 500; overflow: hidden; text-overflow: ellipsis; }
.sound .track span { color: var(--ash); overflow: hidden; text-overflow: ellipsis; }
.sound.on .track b { color: var(--gold); }
.sound:focus-visible .disc { outline: 2px solid var(--gold); outline-offset: 3px; }
.sound .bars { display: flex; align-items: flex-end; gap: 3px; height: 16px; }
.sound .bars i { width: 3px; height: 4px; background: var(--ash); border-radius: 1px; }
.sound.on .bars i { background: var(--gold); animation: eq .9s ease-in-out infinite; }
.sound.on .bars i:nth-child(2) { animation-delay: -.3s; }
.sound.on .bars i:nth-child(3) { animation-delay: -.6s; }
.sound.on .bars i:nth-child(4) { animation-delay: -.15s; }
@keyframes eq { 0%, 100% { height: 4px; } 50% { height: 16px; } }

/* ---------- hidden giveaway: double-tap the header crest ---------- */
.entered .crest { touch-action: manipulation; cursor: pointer; }
.entered.won .stage {
  transform: none; z-index: 9; place-items: start center;
  padding-top: calc(4vh + env(safe-area-inset-top, 0px));
  transition: transform 1.6s cubic-bezier(.2,.8,.2,1);
}
.entered.won .crest { cursor: default; margin-top: 0; width: min(84vw, 36vh, 460px); transition: width 1.6s cubic-bezier(.2,.8,.2,1); }
.win {
  position: fixed; inset: 0; z-index: 8; background: var(--night);
  opacity: 0; pointer-events: none; transition: opacity .5s;
}
.won .win { opacity: 1; pointer-events: auto; }
.confetti { position: fixed; inset: 0; z-index: 10; pointer-events: none; width: 100%; height: 100%; }
.prize {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 11;
  padding: 0 16px calc(28px + env(safe-area-inset-bottom, 0px));
  display: grid; justify-items: center; gap: 14px; text-align: center;
  opacity: 0; transform: translateY(30px); pointer-events: none;
  transition: opacity .5s, transform .5s;
}
.won.landed .prize { opacity: 1; transform: none; pointer-events: auto; }
.prize h2 { margin: 0; font: 900 clamp(30px, 8vw, 56px)/.95 var(--display); font-stretch: 125%; color: var(--gold); text-wrap: balance; }
.prize p { margin: 0; max-width: 40ch; color: var(--bone); font-size: 12.5px; line-height: 1.7; }
.prize .code {
  font: 500 14px/1 var(--mono); letter-spacing: .24em; color: var(--night); background: var(--gold);
  padding: 10px 14px;
}
.prize .stamp { font-size: 10px; letter-spacing: .2em; text-transform: uppercase; color: var(--ash); }
.picks { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; max-width: 420px; }
.picks label { cursor: pointer; }
.picks input { position: absolute; opacity: 0; pointer-events: none; }
.picks span {
  display: inline-block; padding: 10px 12px; border: 1px solid var(--line); color: var(--bone);
  font-size: 11px; letter-spacing: .1em; text-transform: uppercase;
}
.picks input:checked + span { background: var(--gold); border-color: var(--gold); color: var(--night); }
.picks input:focus-visible + span { outline: 2px solid var(--gold); outline-offset: 2px; }
.prize .btn.ghost { padding: 13px 18px; }

/* ---------- add to bag: the tee is tossed into a black Egoist bag that closes, gets the crest sticker, then flies into the header Bag.
   The bag is two layers (back under the tee, front over it) so the tee stays behind the handle the whole way. ---------- */
#bagBtn { display: inline-flex; align-items: center; gap: 8px; }
#bagBtn .count { margin-left: 0; }
.bico { width: 16px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linejoin: round; }
.pbag, .added { --bw: max(150px, min(64vw, 300px, 40vh)); }
.fxscrim { position: fixed; inset: 0; z-index: 13; background: var(--night); opacity: 0; pointer-events: none; }
.pbag { position: fixed; z-index: 14; width: var(--bw); height: calc(var(--bw) * 1.25); left: calc(50% - var(--bw) / 2);
  top: calc(53% - var(--bw) * .625); visibility: hidden; pointer-events: none; transform-origin: 46% 97%; }
.pbag.on { visibility: visible; }
.pbag.front { z-index: 16; }
.pbag > * { position: absolute; inset: 0; width: 100%; height: 100%; }
.pbag .pglow { left: -50%; width: 200%; top: 35%; height: 100%; background: radial-gradient(closest-side, rgba(239,233,225,.14), rgba(239,233,225,.04) 60%, transparent); }
.gtop { clip-path: polygon(85% 28.2%, 93% 23.2%, 93% 28.2%); background: linear-gradient(90deg, #0b0b0a, #151513); transform-origin: 50% 28.2%; }
.seal { inset: auto; left: 46%; top: 27.6%; width: 25%; height: auto; aspect-ratio: 1; translate: -50% -50%; opacity: 0;
  border-radius: 50%; background: #000; border: 2px solid var(--gold); display: grid; place-items: center; box-shadow: 0 3px 8px rgba(0,0,0,.7); }
.seal img { width: 80%; }
.added { position: fixed; z-index: 14; left: 0; right: 0; display: grid; justify-items: center; gap: 8px; text-align: center; padding-inline: 16px;
  top: calc(53% - var(--bw) * .625 - 10px); translate: 0 -100%; opacity: 0; pointer-events: none; }
.added b { font: 900 clamp(24px, 6.4vw, 34px)/1 var(--display); font-stretch: 125%; color: var(--gold); }
.added span { font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: var(--bone); }
.flytee { position: fixed; z-index: 15; pointer-events: none; }
.flytee > div { position: absolute; }
.g-in { inset: 0; }
.g-glow { border-radius: 50%; background: radial-gradient(closest-side, rgba(239,233,225,.16), transparent); }
.g-img img { width: 100%; height: 100%; display: block; }
.thumb { position: fixed; z-index: 15; width: 76px; height: 76px; pointer-events: none; border-radius: 50%;
  background: radial-gradient(closest-side, rgba(239,233,225,.16), transparent); }
.thumb img { width: 100%; height: 100%; object-fit: contain; }

@media (prefers-reduced-motion: reduce) {
  .entered.won .stage, .entered.won .crest { transition: none; }
  .stage, .site, .topbar, .bag { transition: none; }
  .locked .flash, .locked .crest .rim { animation: none; }
  .tape span { animation: none; }
  .sound.on .bars i { animation: none; height: 12px; }
  .shot img { animation: none; transition: none; }
  .views .shot { transition: none; }
}

/* ---------- cleaner look ---------- */
/* header: EGOIST on the left, the crest, the bag */
.topmark { font: 500 11px/1 var(--mono); letter-spacing: .2em; text-transform: uppercase; color: var(--bone); padding: 12px 0; white-space: nowrap; }
/* the top: "Egoist · Drop 01", then the yellow tape in place of the big headline; the tee follows straight after */
.hero { padding-block: 4px 14px; }
.vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.tape { margin: 6px 0 32px; }
/* Description, Size guide, Delivery, Returns: separate rows under Add to bag, divided by thin lines */
.info { margin-top: 18px; border-top: 1px solid var(--line); }
.info details { border-bottom: 1px solid var(--line); }
.info summary { cursor: pointer; list-style: none; display: flex; justify-content: space-between; align-items: center; gap: 16px;
  min-height: 66px; padding: 22px 0; box-sizing: border-box; font: 500 12px/1.3 var(--mono); letter-spacing: .18em; text-transform: uppercase; color: var(--bone); }
.info summary::-webkit-details-marker { display: none; }
.info summary::after { content: ""; flex: none; width: 16px; height: 16px;
  background: linear-gradient(var(--bone), var(--bone)) center / 16px 1.5px no-repeat, linear-gradient(var(--bone), var(--bone)) center / 1.5px 16px no-repeat; }
.info details[open] summary::after { background: linear-gradient(var(--bone), var(--bone)) center / 16px 1.5px no-repeat; }
@media (hover: hover) { .info summary:hover { color: var(--gold); } }
.info summary:focus-visible { outline: 2px solid var(--gold); outline-offset: 4px; }
.info-body { padding: 0 0 26px; display: grid; gap: 12px; color: var(--ash); font-size: 13px; line-height: 1.75; }
.info-body p { margin: 0; }
.info-body ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 8px; color: var(--bone); font-size: 13px; letter-spacing: .06em; text-transform: uppercase; }
.info-body li::before { content: "- "; }
.info .guide { border: 0; margin: 0; }
.info .guide th, .info .guide td { padding-inline: 0; }
.info .guide p { padding: 10px 0 0; }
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

/* ---------- stock per size, size guide, contact footer, giveaway code ---------- */
.sizes input:disabled + label { color: var(--ash); border-style: dashed; cursor: not-allowed; text-decoration: line-through; text-decoration-thickness: 1px; }
.sizes input:disabled + label:hover { border-color: var(--line); }
.stock-note { margin: -4px 0 0; font-size: 11px; letter-spacing: .06em; color: var(--gold); }
.guide { border: 1px solid var(--line); }
.guide summary { cursor: pointer; padding: 12px 14px; font-size: 11px; letter-spacing: .18em; text-transform: uppercase; color: var(--bone); list-style: none; display: flex; justify-content: space-between; }
.guide summary::-webkit-details-marker { display: none; }
.guide summary::after { content: "+"; color: var(--gold); }
.guide[open] summary::after { content: "–"; }
.guide table { width: 100%; border-collapse: collapse; font-size: 12px; font-variant-numeric: tabular-nums; }
.guide th, .guide td { padding: 9px 14px; text-align: right; border-top: 1px solid var(--line); }
.guide th:first-child, .guide td:first-child { text-align: left; }
.guide th { font-weight: 500; color: var(--ash); font-size: 10px; letter-spacing: .16em; text-transform: uppercase; }
.guide p { margin: 0; padding: 10px 14px 12px; color: var(--ash); font-size: 11px; border-top: 1px solid var(--line); }
footer .links { display: flex; flex-wrap: wrap; gap: 8px 18px; }
footer .links a { color: var(--bone); text-decoration: none; }
footer .links a:hover, footer .links a:focus-visible { color: var(--gold); }
.bag-code { margin: 0; font-size: 12px; line-height: 1.6; color: var(--ash); }
.bag-code b { color: var(--gold); font-weight: 500; letter-spacing: .1em; }
.prize .how { margin: 0; max-width: 40ch; color: var(--ash); font-size: 11px; line-height: 1.6; }
.prize [hidden] { display: none !important; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.btn.add:disabled { background: none; color: var(--ash); border-color: var(--line); }
/* the music button sits bottom-left; keep it out of the way while the prize screen or the bag is open */
.sound { transition: opacity .3s; }
body.won .sound, body:has(.bag.open) .sound { opacity: 0; pointer-events: none; }

/* checkout link in the bag (when orders are open) */
.bag a.btn.checkout { display: block; text-align: center; text-decoration: none; }

/* waitlist: in the bag before checkout opens, and on the tee once every size is sold out */
.waitlist { display: grid; gap: 8px; padding: 14px; border: 1px solid var(--line); background: var(--panel); }
.bag .waitlist { padding: 12px; }
.wl-title { margin: 0; font: 900 16px/1.1 var(--display); font-stretch: 125%; color: var(--gold); text-transform: uppercase; }
.wl-sub, .wl-fine { margin: 0; font-size: 11px; line-height: 1.6; color: var(--ash); }
.wl-fine a { color: var(--ash); }
.wl-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; }
.wl-row[hidden] { display: none; }
.waitlist input { min-width: 0; min-height: 46px; padding: 0 12px; background: #000; color: var(--bone); border: 1px solid var(--line); border-radius: 0;
  font: 16px/1.2 var(--mono); -webkit-user-select: text; user-select: text; }
.waitlist input::placeholder { color: #5e5954; }
.waitlist input:focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }
.waitlist .btn { padding: 0 16px; min-height: 46px; }
.waitlist .btn:disabled { opacity: .55; }
.wl-msg { margin: 0; font-size: 12px; line-height: 1.5; color: var(--gold); }
.wl-msg:empty { display: none; }
.wl-msg.err { color: #ff8a7a; }
.wl-hp { position: absolute; left: -9999px; width: 1px; height: 1px; opacity: 0; }
/* back to the buyer's order page */
.my-order { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 12px; border: 1px solid var(--gold); color: var(--bone);
  text-decoration: none; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; }
.my-order b { color: var(--gold); font-weight: 500; letter-spacing: .06em; }
.my-order:hover, .my-order:focus-visible { background: #15130a; }
/* room under the footer so the music button never covers "Replay intro" or the links */
footer.wrap { padding-bottom: calc(88px + env(safe-area-inset-bottom, 0px)); }
/* keep the sign-up inside the bag drawer on narrow phones */
.bag > div { grid-template-columns: minmax(0, 1fr); }
.waitlist, .waitlist > * { min-width: 0; }
.waitlist input { width: 100%; }
/* the bag drawer's padding was added on top of its width, pushing its left edge off narrow phones */
.bag { box-sizing: border-box; }
`;
