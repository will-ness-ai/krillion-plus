// ==UserScript==
// @name         Krillion+
// @namespace    krillion-plus
// @version      0.2.1
// @description  Sharper HUD, pinned prompt, round tracker and tidy results for krillion.io, plus a clearer Puffer Party. Desktop and mobile.
// @homepageURL  https://github.com/will-ness-ai/krillion-plus
// @updateURL    https://raw.githubusercontent.com/will-ness-ai/krillion-plus/main/krillion-plus.user.js
// @downloadURL  https://raw.githubusercontent.com/will-ness-ai/krillion-plus/main/krillion-plus.user.js
// @match        https://krillion.io/*
// @run-at       document-start
// @grant        none
// @noframes
// ==/UserScript==

(() => {
  'use strict';

  const VERSION = '0.2.1';
  const STORE_KEY = 'kplus:settings:v1';
  const TIERS = ['plankton', 'tooclever', 'schooler', 'rare', 'deepcut', 'krillion', 'miss'];
  const TIER_LABEL = {
    plankton: 'Plankton', tooclever: 'Too clever', schooler: 'Schooler', rare: 'Rare',
    deepcut: 'Deep cut', krillion: 'One in a krillion', miss: 'Nothing landed',
  };

  const OPTIONS = [
    { key: 'pinPrompt', label: 'Pin the prompt to the answer box', hint: 'On a phone, the question stays next to where you type.', on: true },
    { key: 'tracker', label: 'Round tracker', hint: 'Each round shows its tier and points in the HUD.', on: true },
    { key: 'bigUi', label: 'Large-screen layout', hint: 'Bigger HUD, prompt and answer box on a desktop.', on: true },
    { key: 'tidyResults', label: 'Tidy results', hint: 'Your answers first. Promotions go last.', on: true },
    { key: 'party', label: 'Puffer Party upgrades', hint: 'Play buttons first, a clear turn banner, readable names.', on: true },
    { key: 'scanlines', label: 'CRT scanlines', hint: 'The retro line overlay.', on: true },
    { key: 'calm', label: 'Calm mode', hint: 'No screen shake, flash or red throb.', on: false },
    { key: 'haptics', label: 'Buzz at 5 seconds', hint: 'A short vibration on phones that support it.', on: true },
  ];

  if (window.__kplus && window.__kplus.destroy) window.__kplus.destroy();

  const doc = document;
  const html = doc.documentElement;
  const cleanup = [];

  const settings = (() => {
    const base = Object.fromEntries(OPTIONS.map((o) => [o.key, o.on]));
    try { Object.assign(base, JSON.parse(localStorage.getItem(STORE_KEY) || '{}')); } catch (e) { /* use defaults */ }
    return base;
  })();
  const saveSettings = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(settings)); } catch (e) { /* private mode */ } };

  const isParty = () => !!doc.querySelector('.pf-root') || (!doc.querySelector('.ds-root') && location.pathname.startsWith('/party'));

  function applySettings() {
    const party = isParty();
    html.classList.toggle('kp', !party);
    html.classList.toggle('kpp', party);
    for (const o of OPTIONS) html.classList.toggle(`kp-${o.key}`, !!settings[o.key]);
  }

  const el = (tag, attrs = {}, ...kids) => {
    const n = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    }
    for (const kid of kids) if (kid != null) n.append(kid);
    return n;
  };

  /* ───────────────────────── styles ───────────────────────── */

  const CSS = String.raw`
html:is(.kp,.kpp){
  --kp-abyss:#050a14; --kp-deep:#0b1526; --kp-shallow:#101d33; --kp-line:#1b3050;
  --kp-foam:#e8f1ff; --kp-drift:#7d93b8; --kp-mist:#a9bbd8;
  --kp-pink:#ff5d8f; --kp-cyan:#4de3ff; --kp-gold:#ffd166;
  --kp-snap:cubic-bezier(.34,1.56,.64,1); --kp-out:cubic-bezier(.22,1,.36,1);
}

/* ── legibility ── */
html.kp .ds-root[data-phase=intro][data-world=ocean] .ds-tagline{color:#0d3b5e;text-shadow:2px 2px 0 #7deaff,0 0 18px #ffffff99}
html.kp .ds-root[data-phase=intro][data-world=ocean] .ds-subline{color:#1d4468;text-shadow:0 1px 0 #ffffff8c}
html.kp .ds-root[data-phase=done] .ds-surface{visibility:hidden}
html.kp .kr-ad-layout > .ds-root[data-phase=done]::before{background:#050a14fd}
html.kp .ds-root[data-phase=done] .ds-mascot{display:none}
html.kp .ds-landed::before{
  content:"";position:absolute;inset:-26px -8px -22px;z-index:-1;pointer-events:none;
  background:radial-gradient(closest-side,#050a14b8,#050a1466 55%,#050a1400);
}
html.kp .ds-landed .tans,html.kp .ds-landed .tpts{text-shadow:0 2px 0 #050a14cc,0 0 10px #050a14}
html.kp .ds-landed.miss .tname,html.kp .ds-landed.miss .tpts b{color:#a3b6d6}
html.kp .ds-landed .tsub{color:var(--kp-mist);text-shadow:0 1px 0 #050a14,0 0 8px #050a14}
html.kp .ds-card .hint{color:var(--kp-mist)}
html.kp .ds-pod .label{color:#93a8cb}
html.kp .ds-prompt-count{color:#93a8cb}
html.kp .ds-amb{text-shadow:0 2px #000000b3,0 0 6px #050a14}

/* ── answer dock ── */
html.kp .ds-fuse{height:6px;bottom:-11px}
html.kp .ds-fuse::after{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:repeating-linear-gradient(90deg,#0000 0 calc(20% - 2px),#060d1a calc(20% - 2px) 20%);
}
html.kp .ds-dock.hot .ds-time-digits{animation:kp-tick 1s steps(2,jump-none) infinite}
@keyframes kp-tick{0%{transform:scale(1.18)}100%{transform:scale(1)}}
html.kp .ds-input::placeholder{opacity:.7}

html.kp .kp-prompt{display:none}
html.kp.kp-pinPrompt .kp-prompt{
  display:flex;align-items:baseline;gap:10px;
  max-width:600px;margin:0 auto 8px;padding:0 2px 0 68px;
  font-size:19px;line-height:1.1;letter-spacing:.03em;color:var(--kp-foam);
  text-shadow:0 2px 0 #050a14,0 0 12px #050a14;
}
html.kp .kp-prompt b{
  flex:none;font-weight:400;font-size:12px;letter-spacing:.24em;color:var(--kp-pink);
  transform:translateY(-2px);
}
html.kp .kp-prompt span{min-width:0;overflow-wrap:anywhere}
html.kp.kp-pinPrompt .ds-correction{bottom:calc(126px + env(safe-area-inset-bottom,0px) + var(--kr-ad-dock-lift,0px))}
html.kp.kp-pinPrompt .ds-reject{bottom:calc(120px + env(safe-area-inset-bottom,0px) + var(--kr-ad-dock-lift,0px))}

/* ── round tracker ── */
html.kp.kp-tracker .ds-hud-mid{
  align-self:flex-start;padding:7px 9px 5px;gap:5px;
  background:linear-gradient(#101d33d9,#0b1526d9);
  clip-path:polygon(0 6px,3px 6px,3px 3px,6px 3px,6px 0,calc(100% - 6px) 0,calc(100% - 6px) 3px,calc(100% - 3px) 3px,calc(100% - 3px) 6px,100% 6px,100% calc(100% - 6px),calc(100% - 3px) calc(100% - 6px),calc(100% - 3px) calc(100% - 3px),calc(100% - 6px) calc(100% - 3px),calc(100% - 6px) 100%,6px 100%,6px calc(100% - 3px),3px calc(100% - 3px),3px calc(100% - 6px),0 calc(100% - 6px));
}
html.kp .kp-track{display:none}
html.kp.kp-tracker .ds-hud-mid .ds-dots{display:none}
html.kp.kp-tracker .kp-track{display:flex;gap:6px;align-items:flex-start}
html.kp .kp-slot{
  --tc:#12233d;position:relative;width:18px;display:flex;flex-direction:column;align-items:center;gap:3px;
}
html.kp .kp-slot i{
  display:block;width:18px;height:18px;background:#0b152680;box-shadow:inset 0 0 0 2px #1f3556,0 0 0 2px #060d1a;
  background-position:center;background-size:14px 14px;background-repeat:no-repeat;image-rendering:pixelated;
  transition:background-color .4s,box-shadow .4s,transform .4s var(--kp-snap);
}
html.kp .kp-slot em{
  font-style:normal;font-size:11px;line-height:1;letter-spacing:.02em;color:var(--tc);
  font-variant-numeric:tabular-nums;min-height:11px;display:none;
}
html.kp .kp-slot.done i{background-color:color-mix(in srgb,var(--tc) 24%,#0b1526);box-shadow:inset 0 0 0 2px var(--tc),0 0 0 2px #060d1a,0 0 10px color-mix(in srgb,var(--tc) 55%,transparent)}
html.kp .kp-slot.miss i{background-color:#0b1526;box-shadow:inset 0 0 0 2px #56698c,0 0 0 2px #060d1a}
html.kp .kp-slot.miss i::after{content:"";position:absolute;left:5px;top:8px;width:8px;height:2px;background:#93a8cb}
html.kp .kp-slot.cur i{background-color:var(--kp-pink);box-shadow:0 0 0 2px #060d1a,0 0 10px #ff5d8fd9;animation:kp-cur 1.4s cubic-bezier(.65,0,.35,1) infinite}
html.kp .kp-slot.pop i{animation:kp-pop .55s var(--kp-snap) 1}
@keyframes kp-cur{0%,to{transform:scale(1)}50%{transform:scale(1.22)}}
@keyframes kp-pop{0%{transform:scale(.4)}60%{transform:scale(1.35)}to{transform:scale(1)}}

/* ── small touch targets ── */
html.kp .ds-mute::after,html.kp [class*="SettingsControl-module"][class*="trigger"]::after,html.kp [class*="CharacterControl-module"][class*="trigger"]::after{
  content:"";position:absolute;inset:-4px -6px;
}
html.kp .ds-mute,html.kp [class*="SettingsControl-module"][class*="trigger"],html.kp [class*="CharacterControl-module"][class*="trigger"]{opacity:1}

/* ── intro ── */
html.kp .ds-intro-inner > *{order:5}
html.kp .ds-intro-inner > .ds-howto{order:1}
html.kp .ds-intro-inner > [class*="GameHistoryModal-module"][class*="launcher"]{order:1}
html.kp .ds-intro-inner > [class*="DailyIntro-module"][class*="actions"],html.kp .ds-intro-inner > .ds-begin-btn{order:2}
html.kp .ds-intro-inner > .ds-intro-meta{order:3;margin-top:4px}
html.kp .ds-intro-inner > [data-ad-privacy-location]{order:9}
html.kp .ds-intro .kr-ad-privacy{font-size:11px;line-height:14px;gap:2px 12px;color:#7d93b8;opacity:.75;justify-content:center}
html.kp .ds-intro .kr-ad-privacy .consumer-privacy-btn{font-size:11px !important;color:inherit !important}
html.kp .ds-howto summary,html.kp .ds-intro-inner > [class*="GameHistoryModal-module"][class*="launcher"]{
  display:inline-block;width:fit-content;color:#c9d8ef;background:#0b1526d9;border:1px solid #1b3050;padding:6px 12px 4px;
  font-size:14px;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;cursor:pointer;
}
html.kp .ds-howto summary:hover,html.kp .ds-intro-inner > [class*="GameHistoryModal-module"][class*="launcher"]:hover{color:var(--kp-foam);border-color:#4de3ffa6}
html.kp .ds-howto{position:relative}
html.kp .ds-howto[open] summary{color:var(--kp-cyan);border-color:#4de3ffa6}
html.kp .ds-howto summary{display:block;margin-left:auto}
html.kp .ds-intro-inner > [class*="GameHistoryModal-module"][class*="launcher"]{align-self:flex-end}
html.kp .ds-howto ul{
  position:absolute;left:0;right:0;bottom:calc(100% + 12px);z-index:5;margin:0;padding:14px 16px 13px;
  color:#c9d8ef;gap:7px;font-size:16px;line-height:1.15;
  background:#0b1526f7;box-shadow:0 0 0 2px #060d1a,0 0 0 4px #1b3050,0 14px 40px #050a14b3;
  animation:kp-rise .28s var(--kp-out) backwards;
}
@keyframes kp-rise{0%{opacity:0;transform:translateY(8px)}}
html.kp .ds-howto li{padding-left:16px;position:relative}
html.kp .ds-howto li::before{content:"";position:absolute;left:0;top:.42em;width:6px;height:6px;background:var(--kp-pink)}
html.kp .ds-intro-meta a{color:#c9d8ef}
html.kp [class*="DailyIntro-module"][class*="actions"]{grid-auto-rows:auto;gap:32px}
html.kp .ds-intro [class*="GameDiscovery-module"][class*="home"]{width:100%;padding:8px 12px 6px;box-shadow:0 0 0 2px #050a14,0 0 0 4px #1b3050}
html.kp .ds-intro [class*="GameDiscovery-module"][class*="home"]:hover,html.kp .ds-intro [class*="GameDiscovery-module"][class*="home"]:focus-visible{box-shadow:0 0 0 2px #050a14,0 0 0 4px #4de3ffa6}
html.kp .ds-intro [class*="GameDiscovery-module"][class*="home"] [class*="title"]{font-size:20px;letter-spacing:.12em}
html.kp .ds-intro [class*="GameDiscovery-module"][class*="newMode"]{top:-10px;left:10px;color:var(--kp-cyan);background:#101d33;box-shadow:0 0 0 2px #050a14,0 0 0 3px #1b3050}
html.kp [class*="DailyIntro-module"][class*="actions"] .ds-begin-btn{order:-1}

/* ── K+ button and panel ── */
html:is(.kp,.kpp) .kp-fab{
  position:absolute;z-index:30;top:166px;right:10px;width:34px;height:26px;padding:0;border:0;cursor:pointer;
  display:flex;align-items:center;justify-content:center;color:var(--kp-gold);background:#0b1526bf;
  box-shadow:0 0 0 2px #060d1ae6;font-family:inherit;font-size:17px;letter-spacing:.02em;line-height:1;
}
html:is(.kp,.kpp) .kp-fab::after{content:"";position:absolute;inset:-4px -6px}
html:is(.kp,.kpp) .kp-fab:hover,html:is(.kp,.kpp) .kp-fab:focus-visible{color:var(--kp-foam);outline:2px solid var(--kp-gold);outline-offset:2px}
html.kp .ds-root:not([data-phase=intro]):not([data-phase=done]) .kp-fab{display:none}

dialog.kp-panel{
  margin:auto;padding:0;border:0;max-width:min(440px,calc(100vw - 24px));width:100%;max-height:calc(100dvh - 24px);
  color:#e8f1ff;background:#0b1526;font-family:var(--font-mono-ui),ui-monospace,monospace;
  box-shadow:0 0 0 2px #060d1a,0 0 0 4px #1b3050,0 24px 80px #000c;overflow:auto;
}
dialog.kp-panel::backdrop{background:#03070fcc}
.kp-panel header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:16px 18px 10px}
.kp-panel header p{margin:0;font-size:13px;letter-spacing:.24em;color:#ffd166}
.kp-panel header h2{margin:2px 0 0;font-size:30px;line-height:1;font-weight:400;letter-spacing:.06em;color:#e8f1ff;text-shadow:-2px 2px #ff5d8f,2px -2px #4de3ffd9}
.kp-panel .kp-x{width:36px;height:36px;border:0;background:#101d33;color:#a9bbd8;font:inherit;font-size:24px;line-height:1;cursor:pointer;box-shadow:0 0 0 2px #060d1a,0 0 0 4px #1b3050}
.kp-panel .kp-x:hover,.kp-panel .kp-x:focus-visible{color:#4de3ff;outline:none;box-shadow:0 0 0 2px #060d1a,0 0 0 4px #4de3ffa6}
.kp-panel ul{list-style:none;margin:0;padding:0 18px 6px}
.kp-panel li{border-top:1px dashed #7d93b838}
.kp-panel label{display:flex;align-items:center;gap:14px;padding:11px 0 10px;cursor:pointer}
.kp-panel label > span{flex:1;min-width:0}
.kp-panel label strong{display:block;font-weight:400;font-size:19px;line-height:1.1;letter-spacing:.03em;color:#e8f1ff}
.kp-panel label small{display:block;margin-top:2px;font-size:14px;line-height:1.15;letter-spacing:.03em;color:#93a8cb}
.kp-panel input{position:absolute;opacity:0;width:1px;height:1px}
.kp-panel .kp-sw{flex:none;position:relative;width:46px;height:24px;background:#12233d;box-shadow:0 0 0 2px #060d1a,0 0 0 4px #1b3050;transition:background .2s}
.kp-panel .kp-sw::after{content:"";position:absolute;top:4px;left:4px;width:16px;height:16px;background:#7d93b8;transition:transform .2s cubic-bezier(.34,1.56,.64,1),background .2s}
.kp-panel input:checked + .kp-sw{background:#123048;box-shadow:0 0 0 2px #060d1a,0 0 0 4px #4de3ff,0 0 14px #4de3ff59}
.kp-panel input:checked + .kp-sw::after{transform:translateX(22px);background:#4de3ff}
.kp-panel input:focus-visible + .kp-sw{outline:2px solid #ffd166;outline-offset:5px}
.kp-panel footer{display:flex;justify-content:space-between;gap:10px;padding:10px 18px 14px;border-top:1px dashed #7d93b838;font-size:13px;letter-spacing:.12em;color:#7d93b8;text-transform:uppercase}
.kp-panel footer kbd{font:inherit;color:#c9d8ef;background:#101d33;padding:1px 5px 0;box-shadow:0 0 0 1px #1b3050}

/* ── options ── */
html:is(.kp,.kpp):not(.kp-scanlines) .ds-crt,html:is(.kp,.kpp):not(.kp-scanlines) .ds-card::after,html:is(.kp,.kpp):not(.kp-scanlines) .ds-boot::after{display:none}
html:is(.kp,.kpp).kp-calm .ds-stage.ds-shake{animation:none}
html:is(.kp,.kpp).kp-calm .ds-flash{display:none}
html:is(.kp,.kpp).kp-calm .ds-edge.danger{animation:none;opacity:.3}
html:is(.kp,.kpp).kp-calm .ds-title{animation:none}
html:is(.kp,.kpp).kp-calm .ds-crt.zap{animation:none}
html:is(.kp,.kpp).kp-calm .ds-dock.hot .ds-time-digits{animation:none}

/* ── tidy results ── */
html.kp.kp-tidyResults .ds-done [data-kp-sec]{order:10}
html.kp.kp-tidyResults .ds-done [data-kp-sec=score]{order:1}
html.kp.kp-tidyResults .ds-done [data-kp-sec=catch]{order:2}
html.kp.kp-tidyResults .ds-done [data-kp-sec=share]{order:3}
html.kp.kp-tidyResults .ds-done [data-kp-sec=next]{order:4}
html.kp.kp-tidyResults .ds-done [data-kp-sec=countdown]{order:5}
html.kp.kp-tidyResults .ds-done [data-kp-sec=logbook]{order:6}
html.kp.kp-tidyResults .ds-done [data-kp-sec=log]{order:7}
html.kp.kp-tidyResults .ds-done [data-kp-sec=bearing]{order:8}
html.kp.kp-tidyResults .ds-done [data-kp-sec=other]{order:11}
html.kp.kp-tidyResults .ds-done [data-kp-sec=ad]{order:12}
html.kp.kp-tidyResults .ds-done [data-kp-sec=privacy]{order:13}

/* results on a phone: the controls get their own row above the score */
html.kp[data-kp-size=narrow] .ds-root[data-phase=done] .ds-done{top:60px;padding-top:14px}
html.kp[data-kp-size=narrow] .ds-root[data-phase=done] .ds-mute,
html.kp[data-kp-size=narrow] .ds-root[data-phase=done] [class*="SettingsControl-module"][class*="trigger"],
html.kp[data-kp-size=narrow] .ds-root[data-phase=done] [class*="CharacterControl-module"][class*="trigger"],
html.kp[data-kp-size=narrow] .ds-root[data-phase=done] .kp-fab{top:17px}
html.kp[data-kp-size=narrow] .ds-root[data-phase=done] .ds-mute{right:12px}
html.kp[data-kp-size=narrow] .ds-root[data-phase=done] [class*="SettingsControl-module"][class*="trigger"]{right:58px}
html.kp[data-kp-size=narrow] .ds-root[data-phase=done] [class*="CharacterControl-module"][class*="trigger"]{right:104px}
html.kp[data-kp-size=narrow] .ds-root[data-phase=done] .kp-fab{right:150px}

/* ══════════ large screens ══════════ */
html.kp.kp-bigUi[data-kp-size=wide] .ds-hud{max-width:min(980px,calc(100% - 132px));padding-top:14px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-pod{min-width:164px;padding:9px 18px 10px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-pod .label{font-size:14px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-depth-num,html.kp.kp-bigUi[data-kp-size=wide] .ds-score-num{font-size:44px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-prompt-count{font-size:14px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-hud-mid{gap:6px;padding:11px 16px 8px}
html.kp.kp-bigUi[data-kp-size=wide] .kp-track{gap:10px}
@media (max-width:380px){html.kp .kp-track{gap:5px}html.kp .kp-slot,html.kp .kp-slot i{width:16px}html.kp .kp-slot i{height:16px;background-size:12px 12px}html.kp .kp-slot.miss i::after{left:4px;top:7px}}
html.kp.kp-bigUi[data-kp-size=wide] .kp-slot{width:30px;gap:5px}
html.kp.kp-bigUi[data-kp-size=wide] .kp-slot i{width:30px;height:30px;background-size:24px 24px}
html.kp.kp-bigUi[data-kp-size=wide] .kp-slot.miss i::after{left:9px;top:14px;width:12px;height:3px}
html.kp.kp-bigUi[data-kp-size=wide] .kp-slot em{display:block;font-size:14px;min-height:14px}

html.kp.kp-bigUi[data-kp-size=wide] .ds-card{width:640px;left:calc(50% - 344px);padding:26px 32px 24px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-card .rnd{font-size:18px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-card .prompt{font-size:52px;margin:8px 0 12px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-card .hint{font-size:17px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-landed{width:640px;left:calc(50% - 344px)}
html.kp.kp-bigUi[data-kp-size=wide] .ds-landed .tname{font-size:58px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-landed .tans{font-size:30px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-landed .tpts{font-size:32px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-landed .tsub{font-size:20px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-amb{font-size:19px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-amb.major{font-size:22px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-tierline .tag{font-size:17px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-preview-pill:not(.ds-correction-panel){font-size:20px;padding:11px 24px 9px;bottom:44px}

html.kp.kp-bigUi[data-kp-size=wide] .ds-dock{padding:14px 16px 30px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-dock-inner{max-width:780px;gap:16px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-sonar-wrap{width:76px;height:76px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-time-digits{font-size:36px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-input{font-size:32px;padding:12px 16px 9px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-dive-btn{font-size:26px;padding:15px 26px 12px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-fuse{height:8px;bottom:-14px}
html.kp.kp-bigUi[data-kp-size=wide].kp-pinPrompt .kp-prompt{max-width:780px;padding-left:92px;font-size:24px;margin-bottom:10px}
html.kp.kp-bigUi[data-kp-size=wide] .kp-prompt b{font-size:14px}
html.kp.kp-bigUi[data-kp-size=wide].kp-pinPrompt .ds-correction{bottom:176px;max-width:780px}
html.kp.kp-bigUi[data-kp-size=wide].kp-pinPrompt .ds-reject{bottom:170px;font-size:20px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-preview-pill.ds-correction-panel{font-size:24px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-correction-hint{font-size:16px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-next-wrap{padding-bottom:34px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-next-btn{font-size:28px;padding:15px 44px 12px}

html.kp.kp-bigUi[data-kp-size=wide] .ds-intro{padding-bottom:28px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-intro-inner{max-width:640px;gap:14px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-begin-btn{font-size:32px;padding:17px 34px 14px}

/* key hints */
html.kp.kp-bigUi[data-kp-size=wide] .ds-root button.ds-begin-btn,html.kp.kp-bigUi[data-kp-size=wide] .ds-root button.ds-next-btn{position:relative}
html.kp.kp-bigUi[data-kp-size=wide] .ds-root button.ds-next-btn{padding-right:104px;padding-left:44px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-root button.ds-begin-btn::after,html.kp.kp-bigUi[data-kp-size=wide] .ds-root button.ds-next-btn::after{
  content:"ENTER";position:absolute;right:16px;top:50%;transform:translateY(-50%);padding:3px 7px 1px;
  font-size:13px;letter-spacing:.16em;line-height:1.2;color:#93a8cb;background:#0b1526;box-shadow:0 0 0 1px #2a4468,0 2px 0 1px #060d1a;
}

/* controls: one row in each top corner */
html.kp.kp-bigUi[data-kp-size=wide] [class*="SiteMenu-module"][class*="trigger"][data-diving=true]{top:calc(var(--kr-ad-top,0px) + 27px)}
html.kp.kp-bigUi[data-kp-size=wide] [class*="SiteMenu-module"][class*="trigger"]{top:calc(var(--kr-ad-top,0px) + 27px);left:calc(var(--kr-ad-left,0px) + 10px)}
html.kp.kp-bigUi[data-kp-size=wide] .ds-mute,
html.kp.kp-bigUi[data-kp-size=wide] [class*="SettingsControl-module"][class*="trigger"],
html.kp.kp-bigUi[data-kp-size=wide] [class*="CharacterControl-module"][class*="trigger"],
html.kp.kp-bigUi[data-kp-size=wide] .kp-fab{top:34px;width:40px;height:30px}
html.kp.kp-bigUi[data-kp-size=wide] .ds-mute{right:16px}
html.kp.kp-bigUi[data-kp-size=wide] [class*="SettingsControl-module"][class*="trigger"]{right:66px}
html.kp.kp-bigUi[data-kp-size=wide] [class*="CharacterControl-module"][class*="trigger"]{right:116px}
html.kp.kp-bigUi[data-kp-size=wide] .kp-fab{right:166px}

/* results: two columns. Column 1 is you, column 2 is the dive. Rows have no gap, so empty rows take no space. */
html.kp.kp-bigUi[data-kp-size=wide] .ds-root[data-phase=done] .ds-done{top:84px;padding-top:12px}
html.kp.kp-bigUi.kp-tidyResults[data-kp-size=wide] .ds-done-inner{max-width:1000px}
html.kp.kp-bigUi.kp-tidyResults[data-kp-size=wide] .ds-done [data-kp-grid]{
  display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-auto-flow:dense;column-gap:64px;row-gap:0;align-items:start;
}
html.kp.kp-bigUi.kp-tidyResults[data-kp-size=wide] .ds-done [data-kp-sec]{grid-column:1 / -1;margin-bottom:36px}
html.kp.kp-bigUi.kp-tidyResults[data-kp-size=wide] .ds-done [data-kp-sec=ad]:empty{margin:0}
html.kp.kp-bigUi.kp-tidyResults[data-kp-size=wide] .ds-done :is([data-kp-sec=score],[data-kp-sec=bearing],[data-kp-sec=share],[data-kp-sec=next],[data-kp-sec=countdown],[data-kp-sec=logbook]){grid-column:1}
html.kp.kp-bigUi.kp-tidyResults[data-kp-size=wide] .ds-done :is([data-kp-sec=log],[data-kp-sec=catch]){grid-column:2}
html.kp.kp-bigUi.kp-tidyResults[data-kp-size=wide] .ds-done [data-kp-sec=score]{order:1}
html.kp.kp-bigUi.kp-tidyResults[data-kp-size=wide] .ds-done [data-kp-sec=log]{order:1}
html.kp.kp-bigUi.kp-tidyResults[data-kp-size=wide] .ds-done [data-kp-sec=bearing]{order:2}
html.kp.kp-bigUi.kp-tidyResults[data-kp-size=wide] .ds-done [data-kp-sec=catch]{order:2;grid-row:span 3}
html.kp.kp-bigUi.kp-tidyResults[data-kp-size=wide] .ds-done [data-kp-sec=promo]{grid-column:auto}

@media (max-width:400px){
  html.kp .ds-intro-meta{flex-wrap:wrap;row-gap:8px}
  html.kp .ds-intro-meta :is(a,span){white-space:nowrap}
  html.kp .ds-intro-meta a{letter-spacing:.08em;padding-inline:8px}
  html.kp .ds-root[data-phase=intro] .ds-subline{padding-inline:48px}
}

/* ── Puffer Party ── */
html.kpp .kp-fab{top:17px;left:calc(var(--kr-ad-left,0px) + 56px);right:auto}
html.kpp .pf-root:not([data-mode=door]):not([data-mode=lobby]) .kp-fab{display:none}
html.kpp .pf-root[data-mode=lobby] .kp-fab{left:calc(var(--kr-ad-left,0px) + 100px)}
@media (max-width:1099px){html.kpp .pf-root[data-mode=lobby] .kp-fab{display:none}}

html.kpp.kp-party .pf-door{-webkit-mask-image:linear-gradient(#0000 0,#0000 44px,#000 62px);mask-image:linear-gradient(#0000 0,#0000 44px,#000 62px)}
html.kpp.kp-party .pf-rooms .pf-room:disabled{order:1;opacity:.4}
html.kpp.kp-party .pf-room{padding:8px 4px 6px}
html.kpp.kp-party .pf-root .pf-round-end{gap:14px}
@media (max-width:1099px){
  html.kpp.kp-party .pf-door-cols:has(.pf-door-col + .pf-door-col){margin-top:0}
  html.kpp.kp-party .pf-door:has(.pf-door-col + .pf-door-col) .pf-door-description{display:none}
  html.kpp.kp-party .pf-door:has(.pf-door-col + .pf-door-col) .pf-door-gap{height:158px}
}
@media (max-width:1099px) and (max-height:700px){
  html.kpp.kp-party .pf-door:has(.pf-door-col + .pf-door-col) .pf-door-gap{height:84px}
  html.kpp.kp-party .pf-door .pf-field .label{display:none}
  html.kpp.kp-party .pf-door-cols,html.kpp.kp-party .pf-door-col{gap:12px}
  html.kpp.kp-party .pf-quick .pf-size-hint{display:none}
  html.kpp.kp-party .pf-door .pf-field input{padding:5px 10px 3px}
  html.kpp.kp-party .pf-root .pf-round-end{gap:8px}
  html.kpp.kp-party .pf-round-end .pf-end-buttons button{padding-block:9px 7px}
}
@media (max-width:1099px) and (min-height:701px){
  html.kpp.kp-party .pf-door:has(.pf-door-description) .pf-door-title .pf-lobby-sub{display:block}
}
@media (min-width:1100px){
  html.kpp.kp-party .pf-door{display:grid;grid-template-columns:360px clamp(280px,calc(100% - 760px),480px) 360px;grid-template-rows:auto auto 1fr;justify-content:center;column-gap:20px;container-type:inline-size;--kp-c:clamp(280px,calc(100cqw - 760px),480px);--kp-l:calc((100cqw - 760px - var(--kp-c)) / 2 + 14px)}
  html.kpp.kp-party .pf-door .pf-door-cols{display:contents}
  html.kpp.kp-party .pf-door .pf-door-gap{display:none}
  html.kpp.kp-party .pf-door .pf-door-title{grid-column:2;grid-row:1}
  html.kpp.kp-party .pf-door .pf-door-description{grid-column:2;grid-row:2;margin-top:14px}
  html.kpp.kp-party .pf-door-col + .pf-door-col,html.kpp.kp-party .pf-door-col:has(+ .pf-door-col){grid-row:1 / span 3;width:auto}
  html.kpp.kp-party .pf-door-col:has(+ .pf-door-col){grid-column:1}
  html.kpp.kp-party .pf-door-col + .pf-door-col{grid-column:3}
  html.kpp.kp-party .pf-door-col + .pf-door-col > .pf-panel{display:flex;flex-direction:column;max-height:calc(100dvh - var(--kr-ad-bottom,0px) - 118px)}
  html.kpp.kp-party .pf-door-col + .pf-door-col .pf-rooms{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-right:6px;scrollbar-width:thin;scrollbar-color:#1b3050 transparent}
  html.kpp.kp-party .pf-door-col + .pf-door-col .pf-room{flex:none}
  html.kpp.kp-party .pf-door-col.solo{grid-column:1;grid-row:1 / span 3;width:auto;margin:0}
}

html.kpp.kp-party .pf-status{width:fit-content;max-width:calc(100% - 24px);margin-inline:auto;padding:5px 12px 3px;font-size:17px;line-height:1.1;letter-spacing:.12em;text-transform:uppercase;color:#c9d8ef;background:#050a14e0;box-shadow:0 0 0 2px #1b3050;text-shadow:none}
html.kpp.kp-party .pf-status:empty{display:none}
html.kpp.kp-party .pf-status b{text-shadow:none}
html.kpp.kp-party .pf-root:has(.pf-seat.me.hold) .pf-status{color:#050a14;background:#ff5d8f;box-shadow:0 0 0 2px #050a14,0 0 0 4px #ff5d8f,0 0 22px #ff5d8f99;animation:kpp-turn .9s var(--kp-out) both}
html.kpp.kp-party .pf-root:has(.pf-seat.me.hold) .pf-status b{color:#050a14}
@keyframes kpp-turn{0%{transform:scale(.8)}45%{transform:scale(1.08)}100%{transform:scale(1)}}
html.kpp.kp-party .pf-root .ds-input:disabled{opacity:1;color:#5d739c;background:#070e1b;box-shadow:none}
html.kpp.kp-party .pf-root:has(.pf-seat.me.hold) .ds-input:not(:disabled){animation:kpp-glow 1.1s ease-in-out infinite}
@keyframes kpp-glow{0%,100%{box-shadow:0 0 0 2px #ff5d8f,0 0 10px #ff5d8f40}50%{box-shadow:0 0 0 2px #ff5d8f,0 0 26px #ff5d8fb3}}
html.kpp.kp-party .pf-root .ds-fuse{height:8px}

html.kpp.kp-party .pf-name{padding:3px 6px 1px;background:#050a14c7;box-shadow:0 0 0 1px #1b3050;text-shadow:none}
html.kpp.kp-party .pf-name:empty{display:none}
html.kpp.kp-party .pf-root[data-crowded] .pf-name{padding:2px 3px 1px}
html.kpp.kp-party .pf-seat.me .pf-name{color:#4de3ff;box-shadow:0 0 0 1px #4de3ff}
html.kpp.kp-party .pf-seat.hold .pf-name{color:#050a14;background:#ff5d8f;box-shadow:0 0 0 2px #050a14,0 0 12px #ff5d8f;text-shadow:none}
html.kpp.kp-party .pf-seat.win .pf-name{color:#050a14;background:#ffd166;box-shadow:0 0 0 2px #050a14,0 0 12px #ffd166;text-shadow:none}
html.kpp.kp-party .pf-seat.out .pf-plate{opacity:1}
html.kpp.kp-party .pf-seat.out .pf-hearts{opacity:.6}

html.kpp.kp-party .pf-round-end .pf-end-buttons{order:-2}
html.kpp.kp-party .pf-round-end > .pf-auto-join{order:-1}
html.kpp.kp-party .pf-round-end .pf-feedback{opacity:.82}
html.kpp.kp-party .pf-feedback > div{gap:6px}
html.kpp.kp-party .pf-feedback > div > p:first-child{font-size:14px;color:var(--pf-drift)}
html.kpp.kp-party .pf-feedback .feedback-scale{width:auto;display:flex;align-items:center;justify-content:center;gap:10px}
html.kpp.kp-party .pf-feedback .feedback-scale > [role=radiogroup]{grid-template-columns:repeat(5,40px);gap:6px}
html.kpp.kp-party .pf-feedback [role=radio]{height:34px;min-width:0}
html.kpp.kp-party .pf-feedback .feedback-scale-labels{display:contents;font-size:12px}
html.kpp.kp-party .pf-feedback .feedback-scale-labels span:first-child{order:-1}
html.kpp.kp-party .pf-feedback .feedback-scale-labels span{white-space:nowrap}
html.kpp.kp-party .pf-round-end .pf-feedback:hover,html.kpp.kp-party .pf-round-end .pf-feedback:focus-within{opacity:1}

html.kpp.kp-party .pf-lobby .ds-intro-meta .pf-invite,html.kpp.kp-party .pf-auto-join,html.kpp.kp-party .pf-set .val button{position:relative}
html.kpp.kp-party .pf-lobby .ds-intro-meta .pf-invite::after,html.kpp.kp-party .pf-auto-join::after{content:"";position:absolute;inset:-9px -4px}
html.kpp.kp-party .pf-set .val button::after{content:"";position:absolute;inset:-12px -8px}
/* ── second pass ── */
html.kp.kp-pinPrompt[data-kp-size=wide] .kp-prompt{display:none}
html.kp .ds-root[data-phase=intro][data-world=ocean] .ds-title{filter:drop-shadow(0 3px 0 #0d3b5e8c)}
html.kp .ds-root[data-phase=intro] .ds-subline{text-wrap:balance}
html.kp .ds-root[data-phase=done] .ds-done{-webkit-mask-image:linear-gradient(#0000 0,#000 16px);mask-image:linear-gradient(#0000 0,#000 16px)}
html.kp.kp-tidyResults .ds-done .flex.flex-col:has(> .btn-quiet){flex-direction:row;flex-wrap:wrap;gap:8px}
html.kp.kp-tidyResults .ds-done .flex.flex-col:has(> .btn-quiet) > .btn-quiet{flex:1 1 auto;align-self:stretch;text-align:center;white-space:nowrap;padding-inline:10px}
html.kp.kp-tidyResults .ds-done li:has(> span.text-foam){background:#4de3ff14;box-shadow:inset 3px 0 0 #4de3ff}

html.kpp.kp-party .pf-keys{display:flex;gap:6px;margin:10px -4px 0;padding:4px;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x proximity;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 30px),#0000);mask-image:linear-gradient(90deg,#000 calc(100% - 30px),#0000)}
html.kpp.kp-party .pf-keys::-webkit-scrollbar{display:none}
html.kpp.kp-party .pf-key{flex:0 0 60px;padding:5px 2px 4px;scroll-snap-align:start}
html.kpp.kp-party .pf-key img{width:36px;height:36px}
html.kpp.kp-party .pf-key span{font-size:11px}
html.kpp.kp-party .pf-back{padding:12px 0 10px;font-size:15px;color:#a9bbd8}
html.kpp.kp-party .pf-lobby-sub{text-wrap:balance;color:#dbe7f8;text-shadow:0 1px #050a14,0 0 6px #050a14cc}
@media (min-width:1100px){
  html.kpp.kp-party .pf-seat.me .pf-plate{flex-direction:row;justify-content:center;gap:7px}
  html.kpp.kp-party .pf-keys{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));overflow:visible;margin:10px 0 0;padding:0;-webkit-mask-image:none;mask-image:none}
  html.kpp.kp-party .pf-door:has(.pf-door-description) .pf-lobby-sub{display:none}
  html.kpp.kp-party .pf-door-col:has(+ .pf-door-col) > .pf-panel:last-child{position:absolute;left:calc(var(--kp-l) + 380px);width:var(--kp-c);top:calc(50% + 150px)}
  html.kpp.kp-party .pf-door-col:has(+ .pf-door-col) > .pf-host-panel{position:absolute;top:76px;left:calc(var(--kp-l) + 400px + var(--kp-c));width:360px}
  html.kpp.kp-party .pf-door-col + .pf-door-col{margin-top:172px}
  html.kpp.kp-party .pf-door-col + .pf-door-col > .pf-panel{max-height:calc(100dvh - var(--kr-ad-bottom,0px) - 290px)}
  html.kpp.kp-party .pf-door-col + .pf-door-col .pf-rooms{-webkit-mask-image:linear-gradient(#000 calc(100% - 26px),#0000);mask-image:linear-gradient(#000 calc(100% - 26px),#0000)}
}

html.kpp.kp-party .pf-status,html.kpp.kp-party .pf-root .ds-reject{padding:4px 10px 2px;font-size:15px;line-height:1;translate:0 5px}
html.kpp.kp-party .pf-root .ds-reject{width:fit-content;max-width:calc(100% - 24px);margin-inline:auto;text-transform:uppercase;letter-spacing:.1em;background:#050a14e6;box-shadow:0 0 0 2px #ff9f43;text-shadow:none}
html.kpp.kp-party .pf-root .ds-reject:empty{display:none}
html.kpp.kp-party .pf-root:has(.pf-seat.me.hold) .ds-input:not(:disabled){border-color:#ff5d8f}
html.kpp.kp-party .pf-root:has(.pf-seat.me.hold) .ds-fuse-fill{background:#ff5d8f}
html.kpp.kp-party .pf-root .ds-dive-btn:disabled,html.kpp.kp-party .pf-door .ds-dive-btn:disabled{filter:none;opacity:1;color:#ff5d8f8c;background:#0b1526;box-shadow:0 0 0 2px #060d1a,0 0 0 4px #ff5d8f4d;text-shadow:none}
html.kpp.kp-party .pf-seat.me .pf-name{color:#050a14;background:#4de3ff;box-shadow:0 0 0 2px #050a14}
html.kpp.kp-party .pf-seat.me.hold .pf-name{background:#ff5d8f;box-shadow:0 0 0 2px #050a14,0 0 12px #ff5d8f}
html.kpp.kp-party .pf-seat.me.win .pf-name{background:#ffd166;box-shadow:0 0 0 2px #050a14,0 0 12px #ffd166}
html.kpp.kp-party .pf-seat.win{z-index:20000 !important}
html.kpp.kp-party .pf-seat.out .pf-name{text-decoration:none;color:#b3c3dd;background:#050a1499;box-shadow:none;text-shadow:none}

html.kpp.kp-party .pf-root[data-phase=feedback] .pf-puffer.kp-parked{translate:var(--kp-px) var(--kp-py);transition:translate .7s var(--kp-out)}
html.kpp.kp-party .pf-root[data-phase=feedback] .pf-puffer.kp-nospace{opacity:0;transition:opacity .3s}

@media (prefers-reduced-motion:reduce){
  html.kpp.kp-party .pf-root .pf-puffer{transition:none !important}
  html.kpp.kp-party .pf-status,html.kpp.kp-party .pf-root .ds-input{animation:none !important}
}
html.kpp.kp-party.kp-calm .pf-root .ds-input,html.kpp.kp-party.kp-calm .pf-status{animation:none !important}

@media (prefers-reduced-motion:reduce){
  html.kp .kp-slot i,html.kp .ds-dock.hot .ds-time-digits{animation:none !important}
}
`;

  /* ───────────────────────── game state ───────────────────────── */

  let lastStateKey = null;
  const isGameState = (v) => v && typeof v === 'object' && Array.isArray(v.results) && typeof v.roundIndex === 'number';

  const rawSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    if (this === window.localStorage && typeof key === 'string' && key.startsWith('krillion') && typeof value === 'string' && value.includes('"roundIndex"')) {
      lastStateKey = key;
      schedule();
    }
    return rawSetItem.apply(this, arguments);
  };
  cleanup.push(() => { Storage.prototype.setItem = rawSetItem; });

  function readState(key) {
    try { const v = JSON.parse(localStorage.getItem(key)); return isGameState(v) ? v : null; } catch (e) { return null; }
  }

  function routeStateKey() {
    const p = location.pathname;
    if (p === '/') return 'krillion:game:v1';
    if (p.startsWith('/unlimited')) {
      const n = new URLSearchParams(location.search).get('game');
      return n ? `krillion-unlimited-${n}` : null;
    }
    return null;
  }

  function findState(doneCount) {
    const tried = new Set();
    for (const key of [lastStateKey, routeStateKey()]) {
      if (!key || tried.has(key)) continue;
      tried.add(key);
      const s = readState(key);
      if (s && s.results.length >= doneCount) return s;
    }
    return null;
  }

  /* results seen in the DOM, used when storage does not have them */
  const domResults = new Map();

  function tierOfLanded(node) {
    const m = /--tier-([a-z]+)/.exec(node.getAttribute('style') || '');
    if (m && TIERS.includes(m[1])) return m[1];
    return node.classList.contains('miss') ? 'miss' : null;
  }

  /* ───────────────────────── sync ───────────────────────── */

  let raf = 0;
  function schedule() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; sync(); }); }

  let lastHapticRound = -1;
  let lastPhase = null;
  let lastTrackSig = '';

  function sync() {
    const root = doc.querySelector('.ds-root');
    if (!root) return;
    const phase = root.dataset.phase || '';

    const party = root.classList.contains('pf-root');
    if (party !== html.classList.contains('kpp')) applySettings();
    measure(root);
    ensureFab(root);
    if (party) {
      root.querySelectorAll('.kp-track, .kp-prompt').forEach((n) => n.remove());
      lastTrackSig = '';
      parkPuffer(root, phase);
      return;
    }
    syncTracker(root, phase);
    syncPrompt(root, phase);
    if (phase === 'done') tagResults(root);
    if (phase === 'answering') haptic(root);
    lastPhase = phase;
  }

  const translateOf = (el) => (el.style.transform.match(/-?[\d.]+(?=px)/g) || []).map(Number);

  let parkTimer = 0;
  let parkPhase = '';

  // The site rests the puffer on the winner's seat. Move it to the free spot nearest the ring centre.
  function parkPuffer(root, phase) {
    const puffer = root.querySelector('.pf-puffer');
    if (!puffer) return;
    if (phase !== 'feedback' || !settings.party) {
      puffer.classList.remove('kp-parked', 'kp-nospace');
      parkPhase = phase;
      return;
    }
    if (parkPhase !== phase) {
      parkPhase = phase;
      clearTimeout(parkTimer);
      parkTimer = setTimeout(schedule, 900);
    }
    const seats = [...root.querySelectorAll('.pf-seat')].map(translateOf).filter((s) => s.length === 2);
    const [px, py] = translateOf(puffer);
    if (!seats.length || py === undefined) return;

    const xs = seats.map((s) => s[0]);
    const ys = seats.map((s) => s[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const HALF_W = 38, HALF_H = 26, SEAT_W = 46, SEAT_UP = 62, SEAT_DOWN = 60;
    let best = null;
    for (let x = x0; x <= x1; x += 6) {
      for (let y = y0; y <= y1; y += 6) {
        const free = seats.every(([sx, sy]) => Math.abs(x - sx) >= SEAT_W + HALF_W || y + HALF_H <= sy - SEAT_UP || y - HALF_H >= sy + SEAT_DOWN);
        const d = Math.hypot(x - cx, y - cy);
        if (free && (!best || d < best.d)) best = { x, y, d };
      }
    }
    puffer.classList.toggle('kp-parked', !!best);
    puffer.classList.toggle('kp-nospace', !best);
    if (best) {
      puffer.style.setProperty('--kp-px', `${Math.round(best.x - px)}px`);
      puffer.style.setProperty('--kp-py', `${Math.round(best.y - py)}px`);
    }
  }

  function measure(root) {
    const r = root.getBoundingClientRect();
    const wide = r.width >= 900 && r.height >= 600 && window.matchMedia('(hover:hover) and (pointer:fine)').matches;
    const size = wide ? 'wide' : 'narrow';
    if (html.dataset.kpSize !== size) html.dataset.kpSize = size;
  }

  function roundInfo(root) {
    const dots = [...root.querySelectorAll('.ds-dots i')];
    const total = dots.length || 7;
    const cur = dots.findIndex((d) => d.classList.contains('cur'));
    const done = dots.filter((d) => d.classList.contains('done')).length;
    return { total, cur, done };
  }

  function syncTracker(root, phase) {
    const mid = root.querySelector('.ds-hud-mid');
    if (!mid) return;
    const { total, cur, done } = roundInfo(root);

    const landed = [...root.querySelectorAll('.ds-landed')].pop();
    const shown = done - 1;
    if (phase === 'feedback' && landed && shown >= 0) {
      const tier = tierOfLanded(landed);
      const pts = /\+?(\d+)\s*PTS/i.exec(landed.querySelector('.tpts')?.textContent || '');
      const ans = (landed.querySelector('.tans')?.textContent || '').replace(/[“”"]/g, '');
      if (tier) domResults.set(shown, { tier, score: pts ? +pts[1] : 0, answer: ans });
    }
    if (phase === 'intro') domResults.clear();

    const state = findState(done);
    const slots = [];
    for (let i = 0; i < total; i++) {
      const fromState = state && state.results[i];
      const res = fromState
        ? { tier: TIERS.includes(fromState.tier) ? fromState.tier : 'miss', score: fromState.score || 0, answer: fromState.answer || fromState.rawAnswer || '' }
        : domResults.get(i);
      const finished = res && i < done;
      slots.push(finished ? { kind: res.tier === 'miss' ? 'miss' : 'done', ...res } : { kind: i === cur ? 'cur' : 'todo' });
    }

    const sig = JSON.stringify(slots);
    let track = mid.querySelector('.kp-track');
    if (track && sig === lastTrackSig && track.children.length === total) return;
    const prev = track ? [...track.children].map((n) => n.dataset.kind) : [];
    if (!track) {
      track = el('div', { class: 'kp-track', role: 'list', 'aria-label': 'Rounds' });
      const dots = mid.querySelector('.ds-dots');
      if (dots) dots.after(track); else mid.prepend(track);
    }
    lastTrackSig = sig;

    while (track.children.length > total) track.lastChild.remove();
    slots.forEach((s, i) => {
      let slot = track.children[i];
      if (!slot) { slot = el('div', { class: 'kp-slot', role: 'listitem' }, el('i'), el('em')); track.append(slot); }
      const landedNow = (s.kind === 'done' || s.kind === 'miss') && prev[i] && prev[i] !== s.kind;
      slot.className = `kp-slot ${s.kind}${landedNow ? ' pop' : ''}`;
      slot.dataset.kind = s.kind;
      const icon = slot.firstChild;
      const pts = slot.lastChild;
      if (s.kind === 'done') {
        slot.style.setProperty('--tc', `var(--tier-${s.tier})`);
        icon.style.backgroundImage = `url(/tiers/${s.tier}.png)`;
        pts.textContent = `+${s.score}`;
        slot.title = `Round ${i + 1}: ${s.answer || ''} · ${TIER_LABEL[s.tier] || s.tier} · +${s.score}`;
      } else {
        slot.style.removeProperty('--tc');
        icon.style.backgroundImage = '';
        pts.textContent = s.kind === 'miss' ? '0' : '';
        slot.title = s.kind === 'miss' ? `Round ${i + 1}: nothing landed` : `Round ${i + 1}`;
        if (s.kind === 'miss') slot.style.setProperty('--tc', '#7d93b8');
      }
    });
  }

  function syncPrompt(root, phase) {
    const dock = root.querySelector('.ds-dock');
    if (!dock) return;
    const card = [...root.querySelectorAll('.ds-card:not(.gone)')].pop();
    const text = card?.querySelector('.prompt')?.textContent || '';
    const { total, cur } = roundInfo(root);
    let bar = dock.querySelector(':scope > .kp-prompt');
    if (!bar) {
      bar = el('div', { class: 'kp-prompt', 'aria-hidden': 'true' }, el('b'), el('span'));
      dock.prepend(bar);
    }
    const label = cur >= 0 ? `${cur + 1}/${total}` : '';
    if (bar.firstChild.textContent !== label) bar.firstChild.textContent = label;
    if (bar.lastChild.textContent !== text) bar.lastChild.textContent = text;
  }

  function haptic(root) {
    if (!settings.haptics || !navigator.vibrate) return;
    const t = parseInt(root.querySelector('.ds-time-digits')?.textContent || '', 10);
    const { cur } = roundInfo(root);
    if (t === 5 && lastHapticRound !== cur) { lastHapticRound = cur; try { navigator.vibrate(35); } catch (e) { /* not allowed */ } }
    if (t > 5 && lastHapticRound === cur) lastHapticRound = -1;
  }

  function tagResults(root) {
    const grid = root.querySelector('.ds-done-inner > div');
    if (!grid) return;
    if (!grid.hasAttribute('data-kp-grid')) grid.setAttribute('data-kp-grid', '');
    for (const sec of grid.children) {
      if (sec.hasAttribute('data-kp-sec')) continue;
      const cls = typeof sec.className === 'string' ? sec.className : '';
      const head = (sec.querySelector('.fathom span')?.textContent || '').trim().toLowerCase();
      const text = sec.textContent || '';
      let kind = 'other';
      if (sec.querySelector('.ds-done-krill')) kind = 'score';
      else if (sec.classList.contains('kr-ad-results')) kind = 'ad';
      else if (sec.querySelector('.kr-ad-privacy')) kind = 'privacy';
      else if (head === 'the catch') kind = 'catch';
      else if (head === 'dive log') kind = 'log';
      else if (head === 'the bearing') kind = 'bearing';
      else if (head === 'logbook') kind = 'logbook';
      else if (/copy result/i.test(text)) kind = 'share';
      else if (/Promo-module|ChainleLink-module|MerchLink-module|GameDiscovery-module/.test(cls)
        || sec.querySelector('[class*="MerchLink-module"], [class*="ChainleLink-module"]')) kind = 'promo';
      else if (/play this one again|unlock unlimited/i.test(text)) kind = 'next';
      else if (/next dive in/i.test(text)) kind = 'countdown';
      sec.setAttribute('data-kp-sec', kind);
    }
  }

  /* ───────────────────────── K+ panel ───────────────────────── */

  let panel = null;

  function buildPanel() {
    const list = el('ul');
    for (const o of OPTIONS) {
      const input = el('input', { type: 'checkbox', 'data-key': o.key });
      input.checked = !!settings[o.key];
      input.addEventListener('change', () => {
        settings[o.key] = input.checked;
        saveSettings();
        applySettings();
        lastTrackSig = '';
        schedule();
      });
      list.append(el('li', {}, el('label', {}, el('span', {}, el('strong', { text: o.label }), el('small', { text: o.hint })), input, el('span', { class: 'kp-sw', 'aria-hidden': 'true' }))));
    }
    const close = el('button', { class: 'kp-x', type: 'button', 'aria-label': 'Close Krillion+ settings', text: '×', onclick: () => panel.close() });
    panel = el('dialog', { class: 'kp-panel', 'aria-labelledby': 'kp-panel-title' },
      el('header', {}, el('div', {}, el('p', { text: 'MOD SETTINGS' }), el('h2', { id: 'kp-panel-title', text: 'KRILLION+' })), close),
      list,
      el('footer', {}, el('span', { text: `v${VERSION}` }), el('span', {}, el('kbd', { text: 'ENTER' }), ' starts and continues')));
    panel.addEventListener('click', (e) => { if (e.target === panel) panel.close(); });
    doc.body.append(panel);
    cleanup.push(() => panel && panel.remove());
  }

  function openPanel() {
    if (!panel || !panel.isConnected) buildPanel();
    if (!panel.open) panel.showModal();
  }

  function ensureFab(root) {
    if (root.querySelector(':scope > .kp-fab')) return;
    root.append(el('button', { class: 'kp-fab', type: 'button', 'aria-label': 'Open Krillion+ settings', 'aria-haspopup': 'dialog', text: 'K+', onclick: openPanel }));
  }

  /* ───────────────────────── keyboard ───────────────────────── */

  function onKey(e) {
    if (e.key !== 'Enter' || e.repeat || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A|SUMMARY)$/.test(t.tagName))) return;
    if (doc.querySelector('dialog[open], [role="dialog"]')) return;
    const root = doc.querySelector('.ds-root');
    if (!root || root.dataset.phase !== 'intro') return;
    const btn = root.querySelector('button.ds-begin-btn');
    if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
  }

  /* ───────────────────────── boot ───────────────────────── */

  applySettings();
  const style = el('style', { id: 'kp-style' });
  style.textContent = CSS;
  (doc.head || html).append(style);
  cleanup.push(() => style.remove());

  function boot() {
    if (style.parentNode !== doc.head && doc.head) doc.head.append(style);

    const mo = new MutationObserver(schedule);
    mo.observe(html, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-phase', 'class'] });
    cleanup.push(() => mo.disconnect());

    const onResize = () => { schedule(); clearTimeout(parkTimer); parkTimer = setTimeout(schedule, 900); };
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey);
    cleanup.push(() => { window.removeEventListener('resize', onResize); clearTimeout(parkTimer); window.removeEventListener('keydown', onKey); });
    schedule();
  }

  window.__kplus = {
    version: VERSION,
    settings,
    open: openPanel,
    destroy() {
      cleanup.splice(0).forEach((fn) => { try { fn(); } catch (e) { /* keep going */ } });
      doc.querySelectorAll('.kp-fab, .kp-track, .kp-prompt, dialog.kp-panel').forEach((n) => n.remove());
      doc.querySelectorAll('[data-kp-sec]').forEach((n) => n.removeAttribute('data-kp-sec'));
      doc.querySelectorAll('.pf-puffer').forEach((n) => n.classList.remove('kp-parked', 'kp-nospace'));
      doc.querySelectorAll('[data-kp-grid]').forEach((n) => n.removeAttribute('data-kp-grid'));
      [...html.classList].filter((c) => c === 'kp' || c === 'kpp' || c.startsWith('kp-')).forEach((c) => html.classList.remove(c));
      delete html.dataset.kpSize;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    },
  };

  if (doc.body) boot(); else doc.addEventListener('DOMContentLoaded', boot, { once: true });
})();
