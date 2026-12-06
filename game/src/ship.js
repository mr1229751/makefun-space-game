// ship.js — the Kestrel and everything that can happen to it.
//
// One state object holds the whole voyage: where the ship is, what it
// carries, which sites are scanned, harvested or visited, and the log.
// Every player action is a function here that mutates the state and writes
// to the log; the renderer and the controller only read.

import { SITES, siteById, jumpCost } from './sector.js';
import { createLog, logSay } from './log.js';

// mulberry32: a small seeded random source, so a voyage is reproducible.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const TANK = 120;      // fuel capacity
export const CARGO = 12;      // sample hold capacity
export const BEACONS_TO_WIN = 3;

export function newVoyage(voyageNo) {
  const state = {
    voyage: voyageNo,
    rng: makeRng(1234567 + voyageNo * 99991),
    day: 1,
    siteId: 'halcyon',
    selectedId: 'pell',
    fuel: TANK,
    hull: 100,
    samples: 0,
    science: 0,
    credits: 20,
    beacons: 0,
    jumps: 0,
    samplesTotal: 0,
    creditsEarned: 0,
    over: null, // null | 'win' | 'stranded' | 'lost'
    sites: {},
    log: createLog(),
  };
  for (const s of SITES) {
    state.sites[s.id] = { visited: false, scanned: false, left: s.yields ?? 0, foundDiscovery: false, beaconTaken: false };
  }
  state.sites.halcyon.visited = true;
  logSay(state.log, 1, 'note', 'The Kestrel leaves Halcyon Station. Three colony beacons are dark in the Reach. Light them again.');
  return state;
}

export function here(state) { return siteById(state.siteId); }
export function selected(state) { return siteById(state.selectedId); }
export function travelCost(state, site) { return jumpCost(here(state), site); }

// --- actions ---------------------------------------------------------------

// Fly to a site. Costs fuel by distance and one day; hazard sites and
// random weather can bite the hull on the way.
export function travelTo(state, site) {
  if (state.over || site.id === state.siteId) return false;
  const cost = travelCost(state, site);
  if (cost > state.fuel) return false;
  const from = here(state);
  state.fuel -= cost;
  state.day += 1;
  state.jumps += 1;
  state.siteId = site.id;
  state.selectedId = site.id;
  const first = !state.sites[site.id].visited;
  state.sites[site.id].visited = true;
  logSay(state.log, state.day, 'jump', `${from.name} → ${site.name}, ${cost} fuel burned.${first ? ' First arrival.' : ''}`);

  // Hazards: a named hazard at either end, or plain bad luck in the black.
  const roll = state.rng();
  if ((from.hazard || site.hazard) && roll < 0.55) {
    const dmg = 5 + Math.floor(state.rng() * 8);
    state.hull -= dmg;
    logSay(state.log, state.day, 'danger', site.hazard && site.id !== from.id
      ? `The approach to ${site.name} claws at the hull (−${dmg}).`
      : `Debris on the way out of ${from.name} scores the hull (−${dmg}).`);
  } else if (roll > 0.93) {
    const dmg = 3 + Math.floor(state.rng() * 4);
    state.hull -= dmg;
    logSay(state.log, state.day, 'danger', `Micrometeorites pepper the Kestrel (−${dmg} hull).`);
  }
  checkEnd(state);
  return true;
}

// Scan the site the ship is orbiting: reveals its secret and any beacon.
export function scanHere(state) {
  if (state.over) return false;
  const site = here(state);
  const rec = state.sites[site.id];
  if (rec.scanned) return false;
  rec.scanned = true;
  state.science += 1;
  logSay(state.log, state.day, 'find', `Scan of ${site.name}: ${site.secret}`);
  if (site.beacon && !rec.beaconTaken) {
    logSay(state.log, state.day, 'find', `A colony beacon core sleeps at ${site.name}. It can be recovered.`);
  }
  return true;
}

// The site's primary verb: Harvest, Salvage or Study. At a beacon site the
// first use recovers the core instead of the usual yield.
export function workHere(state) {
  if (state.over) return false;
  const site = here(state);
  const rec = state.sites[site.id];
  if (!site.verb || rec.left <= 0) return false;

  if (site.beacon && !rec.beaconTaken) {
    rec.beaconTaken = true;
    rec.left -= 1;
    state.beacons += 1;
    logSay(state.log, state.day, 'beacon',
      `BEACON CORE RECOVERED at ${site.name} (${state.beacons} of ${BEACONS_TO_WIN}). Its light joins the Kestrel's chart.`);
    if (state.beacons >= BEACONS_TO_WIN) {
      logSay(state.log, state.day, 'note', 'All three cores are aboard. Bring them home to Halcyon Station.');
    }
    return true;
  }

  rec.left -= 1;
  const rng = state.rng;
  if (site.kind === 'planet' || site.kind === 'moon') {
    const got = Math.min(CARGO - state.samples, 2 + Math.floor(rng() * 3));
    state.samples += got;
    state.samplesTotal += got;
    logSay(state.log, state.day, 'find', got > 0
      ? `Harvested ${got} samples from ${site.name} (${state.samples}/${CARGO} in the hold).`
      : `The hold is full; the harvest at ${site.name} is left behind.`);
  } else if (site.kind === 'belt' || site.kind === 'derelict') {
    const got = 8 + Math.floor(rng() * 9);
    state.credits += got;
    state.creditsEarned += got;
    logSay(state.log, state.day, 'find', `Salvaged ${got} credits of ore and parts from ${site.name}.`);
    if (site.kind === 'belt' && rng() < 0.3) {
      const dmg = 4 + Math.floor(rng() * 5);
      state.hull -= dmg;
      logSay(state.log, state.day, 'danger', `A tumbling rock clips the scoop arm (−${dmg} hull).`);
    }
  } else if (site.kind === 'anomaly') {
    const got = 5 + Math.floor(rng() * 6);
    state.science += got;
    logSay(state.log, state.day, 'find', `Studied ${site.name}: +${got} science. The data is strange and valuable.`);
  }

  // A site's scripted discovery fires the first time it is worked.
  if (site.discovery && !rec.foundDiscovery) {
    rec.foundDiscovery = true;
    const d = site.discovery;
    if (d.samples) { const g = Math.min(CARGO - state.samples, d.samples); state.samples += g; state.samplesTotal += g; }
    if (d.credits) { state.credits += d.credits; state.creditsEarned += d.credits; }
    if (d.science) { state.science += d.science; }
    logSay(state.log, state.day, 'find', `${d.title} — ${d.text}`);
  }
  checkEnd(state);
  return true;
}

// Station services: sell samples, buy fuel, patch the hull.
export function sellSamples(state) {
  if (state.over || here(state).kind !== 'station' || state.samples <= 0) return false;
  const gain = state.samples * 3;
  state.credits += gain;
  state.creditsEarned += gain;
  logSay(state.log, state.day, 'trade', `Sold ${state.samples} samples at ${here(state).name} for ${gain} credits.`);
  state.samples = 0;
  return true;
}

export function buyFuel(state) {
  if (state.over || here(state).kind !== 'station') return false;
  const missing = TANK - state.fuel;
  if (missing <= 0) return false;
  const affordable = state.credits * 5; // 1 credit buys 5 fuel
  const got = Math.min(missing, affordable);
  if (got <= 0) return false;
  const cost = Math.ceil(got / 5);
  state.fuel += got;
  state.credits -= cost;
  logSay(state.log, state.day, 'trade', `Took on ${got} fuel at ${here(state).name} for ${cost} credits.`);
  return true;
}

export function repairHull(state) {
  if (state.over || here(state).kind !== 'station') return false;
  const missing = 100 - state.hull;
  if (missing <= 0) return false;
  const got = Math.min(missing, state.credits * 4); // 1 credit patches 4 hull
  if (got <= 0) return false;
  const cost = Math.ceil(got / 4);
  state.hull += got;
  state.credits -= cost;
  logSay(state.log, state.day, 'trade', `Patched ${got} hull at ${here(state).name} for ${cost} credits.`);
  return true;
}

// Win, stranded and lost are decided after every change.
export function checkEnd(state) {
  if (state.over) return;
  if (state.hull <= 0) {
    state.hull = 0;
    state.over = 'lost';
    logSay(state.log, state.day, 'danger', 'The Kestrel breaks up in the black. Her log is recovered years later.');
    return;
  }
  if (state.beacons >= BEACONS_TO_WIN && state.siteId === 'halcyon') {
    state.over = 'win';
    logSay(state.log, state.day, 'beacon', 'The three cores are fitted at Halcyon. One by one, the Reach lights up again.');
    return;
  }
  if (state.fuel <= 0) {
    const atStation = here(state).kind === 'station';
    const canTrade = atStation && (state.samples > 0 || state.credits > 0);
    if (!canTrade) {
      state.over = 'stranded';
      logSay(state.log, state.day, 'danger', `Out of fuel at ${here(state).name}. The Kestrel drifts, beacon dark, waiting for a ship that may never come.`);
    }
    return;
  }
  // Not empty, but too dry to reach anywhere: the same drift, slower.
  const pos = here(state);
  const cheapest = Math.min(...SITES.filter((s) => s.id !== pos.id).map((s) => jumpCost(pos, s)));
  if (state.fuel < cheapest) {
    const canTrade = pos.kind === 'station' && (state.samples > 0 || state.credits > 0);
    if (!canTrade) {
      state.over = 'stranded';
      logSay(state.log, state.day, 'danger', `Not enough fuel left to reach any other site from ${pos.name}. The Kestrel drifts, beacon dark, waiting for a ship that may never come.`);
    }
  }
}
