// sector.js — the Vesper Reach: every site the Kestrel can visit.
//
// The sector is hand-charted, not generated: twelve sites with fixed
// positions on the star map, each with its own look, yield and secret.
// Three of them hide a lost colony beacon core; recovering all three and
// returning to Halcyon Station wins the voyage.

export const SECTOR_NAME = 'THE VESPER REACH';

// Travel cost of a jump, in fuel: a little over one unit per 42 px of map.
export function jumpCost(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.max(2, Math.round(Math.hypot(dx, dy) / 42));
}

// Site kinds: station, planet, moon, belt, anomaly, derelict.
//   verb    — the primary action offered in orbit
//   yields  — how many times the primary action can be used
//   beacon  — a lost colony beacon core is hidden here
//   hazard  — jumps to or from this site risk hull damage
export const SITES = [
  {
    id: 'halcyon', name: 'Halcyon Station', kind: 'station', x: 92, y: 300,
    hue: 190, blurb: 'Home berth of the survey fleet. Fuel, repairs and a buyer for everything you haul back.',
    secret: 'The harbourmaster keeps a berth lamp lit for every ship still out in the Reach.',
  },
  {
    id: 'pell', name: "Pell's Garden", kind: 'planet', x: 238, y: 148,
    hue: 130, verb: 'Harvest', yields: 2,
    blurb: 'A green world of reed seas and slow rivers. The survey wants biomass samples.',
    secret: 'The reeds hum at night in a chord of three notes. Nobody has explained it.',
  },
  {
    id: 'vrax', name: 'Vrax Belt', kind: 'belt', x: 298, y: 432,
    hue: 38, verb: 'Salvage', yields: 3, hazard: true,
    blurb: 'A shattered planet, mined for a century. Loose ore and old wreckage drift here.',
    secret: 'One rock in ten thousand is a hollowed-out smuggler cache. The rest are just rocks.',
  },
  {
    id: 'ostara', name: 'Ostara', kind: 'planet', x: 428, y: 108,
    hue: 205, verb: 'Harvest', yields: 2,
    blurb: 'An ocean world under permanent dawn. Warm shallows, bright plankton, easy samples.',
    secret: 'A distress buoy bobs in the shallows, still repeating a landing request from 40 years ago.',
    discovery: {
      title: 'The Ostara Buoy',
      text: 'You haul the old distress buoy aboard. Its crew was picked up decades ago — but its memory core holds charts of the whole Reach. +6 science.',
      science: 6,
    },
  },
  {
    id: 'merrit', name: "Merrit's Rest", kind: 'moon', x: 468, y: 298,
    hue: 220, verb: 'Harvest', yields: 2,
    blurb: 'A quiet grey moon around a gas giant. Craters, ice, and one very strange cavern.',
    secret: 'The cavern walls are lined with resonant crystal. A sample sings when you strike it.',
    discovery: {
      title: 'The Crystal Cavern',
      text: 'Crystal as tall as the ship, ringing in the dark. You cut three perfect samples and back out slowly. +3 samples.',
      samples: 3,
    },
  },
  {
    id: 'solenne', name: 'Solenne', kind: 'planet', x: 636, y: 148,
    hue: 18, verb: 'Harvest', yields: 2, beacon: true,
    blurb: 'An ember world of black glass plains. One of the lost colonies stood here.',
    secret: 'Under the glass, a colony beacon still pulses — weak, patient, alive.',
  },
  {
    id: 'sorrow', name: 'Derelict Sorrow', kind: 'derelict', x: 428, y: 545,
    hue: 24, verb: 'Salvage', yields: 2, beacon: true,
    blurb: 'The hulk of the colony ship Sorrow, dark since the Crossing. Rich salvage, cold halls.',
    secret: 'The Sorrow\'s manifest lists three beacon cores. Two were never delivered. One is still aboard.',
    discovery: {
      title: 'The Sorrow\'s Manifest',
      text: 'In a sealed locker: spare beacon parts and the captain\'s last chart. +10 credits of salvage, +4 science.',
      credits: 10, science: 4,
    },
  },
  {
    id: 'keswick', name: 'Keswick Outpost', kind: 'station', x: 566, y: 452,
    hue: 160, blurb: 'A frontier dock run by one family. Fuel, repairs, fair prices, strong tea.',
    secret: 'The Keswicks extend credit to any captain who has ever brought them news of the Reach.',
  },
  {
    id: 'choir', name: 'The Choir', kind: 'anomaly', x: 700, y: 318,
    hue: 275, verb: 'Study', yields: 2, beacon: true,
    blurb: 'A knot of singing gravity in empty space. Instruments weep here. So do navigators.',
    secret: 'The song has a heartbeat: a colony beacon, folded into the anomaly\'s heart.',
  },
  {
    id: 'ion', name: 'Ion Shepherd', kind: 'anomaly', x: 178, y: 522,
    hue: 250, verb: 'Study', yields: 2, hazard: true,
    blurb: 'A shepherd moon dragging a comet tail of charged dust. Beautiful. Unkind to hulls.',
    secret: 'The dust sorts itself into rings as it passes the moon — a natural spectrometer.',
  },
  {
    id: 'tallow', name: 'Tallow Rock', kind: 'moon', x: 684, y: 528,
    hue: 45, verb: 'Harvest', yields: 2,
    blurb: 'A waxy yellow rock at the Reach\'s edge. Volatile ices under a thin crust.',
    secret: 'The ice is full of frozen spores, older than the colonies. Handle with care.',
  },
  {
    id: 'gate', name: 'The Signal Gate', kind: 'anomaly', x: 762, y: 88,
    hue: 300, verb: 'Study', yields: 2,
    blurb: 'A perfect ring of light at the sector\'s edge, broadcasting the same nine tones.',
    secret: 'Nine tones, endlessly: the Reach\'s lost colonies, still calling home in order.',
  },
];

export function siteById(id) {
  return SITES.find((s) => s.id === id);
}
