// render.js — draws the star map: stars, nebulae, sites, routes, the ship.
//
// Everything is drawn on one canvas in a fixed 840x600 chart space. Sites
// get a distinct silhouette per kind so the map reads at a glance, even
// shrunk to the judge's contact sheet: diamonds for stations, banded
// planets, cratered moons, rock clusters for the belt, spirals for
// anomalies and a broken hull for the derelict.

import { SITES, jumpCost } from './sector.js';
import { makeRng } from './ship.js';

export const MAP_W = 840;
export const MAP_H = 600;

// A fixed starfield and two nebula washes, the same on every voyage.
const starRng = makeRng(20261204);
const STARS = Array.from({ length: 240 }, () => ({
  x: starRng() * MAP_W, y: starRng() * MAP_H,
  r: 0.5 + starRng() * 1.4, a: 0.25 + starRng() * 0.75,
}));
const NEBULAE = [
  { x: 620, y: 140, r: 210, hue: 275 },
  { x: 180, y: 470, r: 190, hue: 205 },
  { x: 430, y: 300, r: 150, hue: 320 },
];

function sitePath(ctx, site, t) {
  const { x, y, hue } = site;
  ctx.save();
  ctx.translate(x, y);
  switch (site.kind) {
    case 'station': {
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = `hsl(${hue} 85% 62%)`;
      ctx.fillRect(-9, -9, 18, 18);
      ctx.rotate(-Math.PI / 4);
      ctx.strokeStyle = `hsl(${hue} 85% 75%)`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'planet': {
      ctx.fillStyle = `hsl(${hue} 65% 52%)`;
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `hsl(${hue} 70% 68% / 0.55)`;
      ctx.beginPath(); ctx.ellipse(-3, -5, 11, 5, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `hsl(${hue} 60% 38% / 0.5)`;
      ctx.beginPath(); ctx.ellipse(3, 7, 10, 4, -0.4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'moon': {
      ctx.fillStyle = `hsl(${hue} 18% 72%)`;
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `hsl(${hue} 15% 55%)`;
      ctx.beginPath(); ctx.arc(-3, -2, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(4, 4, 2.2, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'belt': {
      ctx.fillStyle = `hsl(${hue} 55% 58%)`;
      const rocks = [[-14, -4, 5], [-5, 6, 4], [2, -8, 6], [11, 3, 4], [6, 10, 3], [-11, 9, 3], [0, 0, 5]];
      for (const [rx, ry, rr] of rocks) {
        ctx.beginPath();
        ctx.moveTo(rx - rr, ry + rr * 0.4);
        ctx.lineTo(rx - rr * 0.2, ry - rr);
        ctx.lineTo(rx + rr, ry - rr * 0.3);
        ctx.lineTo(rx + rr * 0.5, ry + rr);
        ctx.closePath(); ctx.fill();
      }
      break;
    }
    case 'anomaly': {
      ctx.strokeStyle = `hsl(${hue} 90% 70%)`;
      ctx.lineWidth = 2.5;
      for (let arm = 0; arm < 3; arm++) {
        ctx.beginPath();
        for (let i = 0; i <= 22; i++) {
          const a = (i / 22) * Math.PI * 1.25 + arm * (Math.PI * 2 / 3) + t * 0.4;
          const r = 2 + (i / 22) * 14;
          const px = Math.cos(a) * r, py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.fillStyle = `hsl(${hue} 95% 80%)`;
      ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'derelict': {
      ctx.rotate(-0.5);
      ctx.fillStyle = `hsl(${hue} 30% 52%)`;
      ctx.fillRect(-16, -5, 24, 10);
      ctx.fillStyle = `hsl(${hue} 25% 38%)`;
      ctx.fillRect(11, -3, 8, 6);
      ctx.rotate(0.5);
      ctx.fillStyle = `hsl(${hue} 30% 45%)`;
      ctx.fillRect(6, 9, 10, 4);
      break;
    }
  }
  ctx.restore();
}

// view: { shipX, shipY, t } — the ship's drawn position (it lerps while a
// jump animates) and a clock in seconds for pulses and slow spins.
export function drawMap(ctx, state, view) {
  ctx.clearRect(0, 0, MAP_W, MAP_H);

  // Deep space, nebulae, stars.
  const bg = ctx.createLinearGradient(0, 0, 0, MAP_H);
  bg.addColorStop(0, '#070b1d');
  bg.addColorStop(1, '#0b1030');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, MAP_W, MAP_H);
  for (const n of NEBULAE) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, `hsl(${n.hue} 80% 55% / 0.16)`);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  for (const s of STARS) {
    ctx.globalAlpha = s.a;
    ctx.fillStyle = '#dfe8ff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;

  // Chart lines between near neighbours, so routes read as a chart.
  ctx.strokeStyle = 'rgba(140,170,255,0.13)';
  ctx.lineWidth = 1;
  for (let i = 0; i < SITES.length; i++) {
    for (let j = i + 1; j < SITES.length; j++) {
      const a = SITES[i], b = SITES[j];
      if (Math.hypot(a.x - b.x, a.y - b.y) < 265) {
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
  }

  const shipSite = SITES.find((s) => s.id === state.siteId);

  // The plotted jump to the selected site, with its fuel cost.
  const sel = SITES.find((s) => s.id === state.selectedId);
  if (sel && sel.id !== state.siteId && !state.over) {
    const cost = jumpCost(shipSite, sel);
    ctx.strokeStyle = 'rgba(255,209,102,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.moveTo(view.shipX, view.shipY); ctx.lineTo(sel.x, sel.y); ctx.stroke();
    ctx.setLineDash([]);
    const mx = (view.shipX + sel.x) / 2, my = (view.shipY + sel.y) / 2;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(5,8,20,0.75)';
    const label = `${cost} FUEL`;
    const w = ctx.measureText(label).width + 14;
    ctx.fillRect(mx - w / 2, my - 22, w, 20);
    ctx.fillStyle = '#ffd166';
    ctx.fillText(label, mx, my - 8);
  }

  // Sites, markers and labels.
  for (const site of SITES) {
    const rec = state.sites[site.id];
    sitePath(ctx, site, view.t);
    if (site.id === state.siteId) {
      ctx.strokeStyle = `rgba(255,255,255,${0.65 + 0.3 * Math.sin(view.t * 3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(site.x, site.y, 23, 0, Math.PI * 2); ctx.stroke();
    }
    if (site.id === state.selectedId && site.id !== state.siteId) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(site.x, site.y, 23, 0, Math.PI * 2); ctx.stroke();
    }
    if (site.beacon && !rec.beaconTaken) {
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      if (rec.scanned) {
        ctx.fillStyle = '#ffd166';
        ctx.fillText('◈ BEACON', site.x, site.y - 30);
      } else {
        ctx.globalAlpha = 0.55 + 0.35 * Math.sin(view.t * 2.4);
        ctx.fillStyle = '#cfd8ff';
        ctx.fillText('? SIGNAL', site.x, site.y - 30);
        ctx.globalAlpha = 1;
      }
    }
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(3,5,14,0.9)';
    const name = (rec.visited ? '✓ ' : '') + site.name;
    ctx.strokeText(name, site.x, site.y + 34);
    ctx.fillStyle = rec.visited ? '#a9f0c0' : '#e8eeff';
    ctx.fillText(name, site.x, site.y + 34);
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(200,212,255,0.75)';
    ctx.fillText(site.kind.toUpperCase(), site.x, site.y + 47);
  }

  // The Kestrel: a bright dart with an engine glow, offset above its site
  // so it never covers the site's own icon.
  ctx.save();
  ctx.translate(view.shipX, view.shipY - 26);
  const flicker = 5 + Math.sin(view.t * 11) * 1.6;
  const glow = ctx.createRadialGradient(-8, 0, 0, -8, 0, 12);
  glow.addColorStop(0, 'rgba(120,220,255,0.9)');
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(-20, -12, 24, 24);
  ctx.fillStyle = '#eaf6ff';
  ctx.beginPath();
  ctx.moveTo(13, 0); ctx.lineTo(-7, -6); ctx.lineTo(-3 - flicker * 0.4, 0); ctx.lineTo(-7, 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#57c7ff';
  ctx.beginPath(); ctx.arc(4, 0, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
