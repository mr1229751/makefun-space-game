// game.js — the controller: input, the jump animation, the side panel and
// the title / end screens. The rules live in ship.js, the chart in
// sector.js, the drawing in render.js; this file only connects them.

import { SITES, siteById } from './sector.js';
import {
  newVoyage, here, travelCost,
  travelTo, scanHere, workHere, sellSamples, buyFuel, repairHull,
  TANK, CARGO, BEACONS_TO_WIN,
} from './ship.js';
import { recentEntries, highlights } from './log.js';
import { drawMap, MAP_W, MAP_H } from './render.js';

const canvas = document.getElementById('map');
const ctx = canvas.getContext('2d');
canvas.width = MAP_W;
canvas.height = MAP_H;

let state = newVoyage(1);
let started = false;
let anim = null; // { fx, fy, tx, ty, start } while a jump animates
const view = { shipX: 92, shipY: 300, t: 0 };

const $ = (id) => document.getElementById(id);

// --- panel -----------------------------------------------------------------

function bar(el, value, max, colour) {
  el.style.width = `${Math.max(0, Math.min(100, (value / max) * 100))}%`;
  el.style.background = colour;
}

function renderPanel() {
  $('hud-day').textContent = `DAY ${state.day}`;
  $('hud-fuel').textContent = state.fuel;
  bar($('fuel-bar'), state.fuel, TANK, state.fuel <= 20 ? '#ff7b72' : '#57c7ff');
  $('hud-hull').textContent = state.hull;
  bar($('hull-bar'), state.hull, 100, state.hull <= 30 ? '#ff7b72' : '#7be495');
  $('hud-samples').textContent = `${state.samples}/${CARGO}`;
  $('hud-science').textContent = state.science;
  $('hud-credits').textContent = state.credits;
  $('hud-beacons').textContent = `${state.beacons}/${BEACONS_TO_WIN}`;
  $('objective').textContent = state.beacons < BEACONS_TO_WIN
    ? `Objective: recover the ${BEACONS_TO_WIN} lost beacon cores — follow the ? SIGNAL markers, scan, and recover.`
    : 'Objective: all cores aboard — return to Halcyon Station.';

  const site = siteById(state.selectedId);
  const rec = state.sites[site.id];
  const atSite = site.id === state.siteId;
  $('site-name').textContent = site.name;
  $('site-kind').textContent = site.kind.toUpperCase() + (atSite ? ' · IN ORBIT' : ` · ${travelCost(state, site)} FUEL AWAY`);
  $('site-blurb').textContent = site.blurb;
  $('site-scan').textContent = rec.scanned ? `Scan: ${site.secret}` : 'Not scanned yet.';

  const acts = $('site-actions');
  acts.innerHTML = '';
  const addBtn = (label, fn, enabled = true, key = '') => {
    const b = document.createElement('button');
    b.textContent = key ? `${label}  [${key}]` : label;
    b.disabled = !enabled;
    b.addEventListener('click', () => { fn(); afterAction(); });
    acts.appendChild(b);
  };
  if (!atSite) {
    const cost = travelCost(state, site);
    addBtn(`JUMP TO ${site.name.toUpperCase()} — ${cost} FUEL`, () => doTravel(site), state.fuel >= cost && !state.over, 'Enter');
  } else if (!state.over) {
    if (!rec.scanned) addBtn('SCAN', () => scanHere(state), true, 'S');
    if (site.beacon && !rec.beaconTaken) {
      addBtn('RECOVER BEACON CORE', () => workHere(state), rec.left > 0, 'G');
    } else if (site.verb && rec.left > 0) {
      addBtn(`${site.verb.toUpperCase()} (${rec.left} left)`, () => workHere(state), true, 'G');
    }
    if (site.kind === 'station') {
      addBtn(`SELL SAMPLES (${state.samples})`, () => sellSamples(state), state.samples > 0, 'B');
      addBtn('REFUEL', () => buyFuel(state), state.fuel < TANK && state.credits > 0, 'F');
      addBtn('REPAIR HULL', () => repairHull(state), state.hull < 100 && state.credits > 0, 'R');
    }
  }

  const logEl = $('log');
  logEl.innerHTML = '';
  for (const e of recentEntries(state.log, 9)) {
    const li = document.createElement('li');
    li.className = `log-${e.kind}`;
    li.textContent = `D${e.day} · ${e.text}`;
    logEl.appendChild(li);
  }
}

// --- actions ---------------------------------------------------------------

function doTravel(site) {
  const from = here(state);
  if (travelTo(state, site)) {
    anim = { fx: from.x, fy: from.y, tx: site.x, ty: site.y, start: performance.now() };
  }
}

function afterAction() {
  renderPanel();
  if (state.over) showEnd();
}

function showEnd() {
  const end = $('end-screen');
  const title = $('end-title');
  const sub = $('end-sub');
  if (state.over === 'win') {
    title.textContent = 'THE REACH LIGHTS UP';
    sub.textContent = 'Three dark colonies are beacons again. Ships will steer by your voyage for a hundred years.';
  } else if (state.over === 'stranded') {
    title.textContent = 'ADRIFT';
    sub.textContent = 'No fuel, no rescue frequency, nothing to burn but the charts. The Kestrel drifts on.';
  } else {
    title.textContent = 'THE KESTREL IS LOST';
    sub.textContent = 'Her beacon fades somewhere in the Vesper Reach. Another captain will find her log.';
  }
  $('end-stats').innerHTML =
    `<div><b>${state.day}</b><span>days out</span></div>` +
    `<div><b>${state.jumps}</b><span>jumps</span></div>` +
    `<div><b>${Object.values(state.sites).filter((s) => s.visited).length}/12</b><span>sites visited</span></div>` +
    `<div><b>${state.beacons}/3</b><span>beacons</span></div>` +
    `<div><b>${state.samplesTotal}</b><span>samples hauled</span></div>` +
    `<div><b>${state.science}</b><span>science</span></div>` +
    `<div><b>${state.credits}</b><span>credits left</span></div>` +
    `<div><b>${state.hull}</b><span>hull</span></div>`;
  const hl = $('end-highlights');
  hl.innerHTML = '';
  for (const e of highlights(state.log)) {
    const li = document.createElement('li');
    li.textContent = `D${e.day} · ${e.text}`;
    hl.appendChild(li);
  }
  end.classList.remove('hidden');
}

// --- input -----------------------------------------------------------------

function siteAt(mx, my) {
  let best = null, bestD = 30;
  for (const s of SITES) {
    const d = Math.hypot(s.x - mx, s.y - my);
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}

function canvasPos(evt) {
  const r = canvas.getBoundingClientRect();
  return { x: (evt.clientX - r.left) * (MAP_W / r.width), y: (evt.clientY - r.top) * (MAP_H / r.height) };
}

canvas.addEventListener('click', (evt) => {
  if (!started || state.over) return;
  const p = canvasPos(evt);
  const site = siteAt(p.x, p.y);
  if (site) { state.selectedId = site.id; renderPanel(); }
});
canvas.addEventListener('dblclick', (evt) => {
  if (!started || state.over) return;
  const p = canvasPos(evt);
  const site = siteAt(p.x, p.y);
  if (site && site.id !== state.siteId) { doTravel(site); afterAction(); }
});

window.addEventListener('keydown', (evt) => {
  if (!started || state.over) return;
  const idx = SITES.findIndex((s) => s.id === state.selectedId);
  if (evt.key === 'ArrowRight' || evt.key === 'ArrowDown') {
    state.selectedId = SITES[(idx + 1) % SITES.length].id;
  } else if (evt.key === 'ArrowLeft' || evt.key === 'ArrowUp') {
    state.selectedId = SITES[(idx - 1 + SITES.length) % SITES.length].id;
  } else if (evt.key === 'Enter') {
    const site = siteById(state.selectedId);
    if (site.id !== state.siteId) doTravel(site);
  } else if (evt.key === 's' || evt.key === 'S') scanHere(state);
  else if (evt.key === 'g' || evt.key === 'G') workHere(state);
  else if (evt.key === 'b' || evt.key === 'B') sellSamples(state);
  else if (evt.key === 'f' || evt.key === 'F') buyFuel(state);
  else if (evt.key === 'r' || evt.key === 'R') repairHull(state);
  else return;
  afterAction();
});

$('begin-btn').addEventListener('click', () => {
  started = true;
  $('title-screen').classList.add('hidden');
  renderPanel();
});
$('again-btn').addEventListener('click', () => {
  state = newVoyage(state.voyage + 1);
  anim = null;
  view.shipX = 92; view.shipY = 300;
  $('end-screen').classList.add('hidden');
  renderPanel();
});

// --- frame loop --------------------------------------------------------------

function frame(now) {
  view.t = now / 1000;
  if (anim) {
    const k = Math.min(1, (now - anim.start) / 650);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    view.shipX = anim.fx + (anim.tx - anim.fx) * e;
    view.shipY = anim.fy + (anim.ty - anim.fy) * e;
    if (k >= 1) anim = null;
  } else {
    const s = here(state);
    view.shipX = s.x;
    view.shipY = s.y;
  }
  drawMap(ctx, state, view);
  requestAnimationFrame(frame);
}

renderPanel();
requestAnimationFrame(frame);

// A handle for the playtest driver and screenshot scenes: the same action
// functions the buttons and keys call, nothing a player cannot do.
window.DRIFT = {
  get state() { return state; },
  start() { $('begin-btn').click(); },
  select(id) { state.selectedId = id; renderPanel(); },
  travel(id) { doTravel(siteById(id)); afterAction(); },
  scan() { scanHere(state); afterAction(); },
  work() { workHere(state); afterAction(); },
  sell() { sellSamples(state); afterAction(); },
  refuel() { buyFuel(state); afterAction(); },
  repair() { repairHull(state); afterAction(); },
};
