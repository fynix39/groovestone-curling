// Stone physics: friction, curl, collisions and the groove system.
// A stopped stone's path becomes a groove; sweeping deepens a groove.
// A stone crossing a groove is pulled along it and loses less speed —
// the sheet remembers, so early stones rewrite later shots.

import { SHEET } from "./config.js";

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 1, moving: false,
           path: [], grooveBent: false, touched: 0, id: Math.random() };
}

export function distToHouse(s) {
  return Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY);
}

export function inHouse(s) {
  return distToHouse(s) <= SHEET.rings[0] + SHEET.stoneR;
}

function segmentPull(s, g) {
  const dx = g.x2 - g.x1, dy = g.y2 - g.y1;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1) return null;
  let t = ((s.x - g.x1) * dx + (s.y - g.y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const px = g.x1 + dx * t, py = g.y1 + dy * t;
  const d = Math.hypot(s.x - px, s.y - py);
  if (d > 15) return null;
  const len = Math.sqrt(len2);
  return { ux: dx / len, uy: dy / len, depth: g.depth, d };
}

export function stepStone(s, ice, grooves, sweep) {
  if (!s.moving) return;
  const speed = Math.hypot(s.vx, s.vy);
  if (speed < 0.055) { s.vx = 0; s.vy = 0; s.moving = false; return; }
  // Curl: lateral bend grows as the stone slows, like a real runner.
  const curlAmt = 0.00010 * ice.curl * s.spin * Math.min(2.2, 90 / (speed * 60 + 18));
  const px = -s.vy / speed, py = s.vx / speed;
  s.vx += px * curlAmt * speed * 10;
  s.vy += py * curlAmt * speed * 10;
  // Sweeping: less friction and a visible bend toward the brush side.
  let friction = ice.friction;
  if (sweep && sweep.active) {
    friction = 1 - (1 - friction) * (1 - 0.55 * sweep.power);
    s.vx += px * sweep.side * 0.012 * sweep.power;
    s.vy += py * sweep.side * 0.012 * sweep.power;
  }
  // Grooves: the carved line guides and preserves the stone.
  let best = null;
  for (const g of grooves) {
    const pull = segmentPull(s, g);
    if (pull && (!best || pull.d < best.d)) best = pull;
  }
  if (best) {
    const k = 0.015 * best.depth * ice.groove;
    const dot = s.vx * best.ux + s.vy * best.uy;
    if (dot > 0) {
      s.vx += (best.ux * speed - s.vx) * k;
      s.vy += (best.uy * speed - s.vy) * k;
      friction = 1 - (1 - friction) * 0.45;
      if (k > 0.012) s.grooveBent = true;
    }
  }
  s.vx *= friction; s.vy *= friction;
  s.x += s.vx; s.y += s.vy;
  if (s.path.length === 0 ||
      Math.hypot(s.x - s.path[s.path.length - 1].x, s.y - s.path[s.path.length - 1].y) > 26) {
    s.path.push({ x: s.x, y: s.y });
  }
  // Boards: stones that leave the sheet are out of play.
  if (s.x > SHEET.right - 6 || s.y < SHEET.top + 8 || s.y > SHEET.bottom - 8) {
    s.out = true; s.moving = false; s.vx = 0; s.vy = 0;
  }
}

export function collideStones(stones, onHit) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy), min = SHEET.stoneR * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny;
      if (va - vb <= 0) continue;
      const rest = 0.94;
      const impulse = (va - vb) * rest;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = Math.hypot(a.vx, a.vy) > 0.055;
      b.moving = Math.hypot(b.vx, b.vy) > 0.055;
      a.touched++; b.touched++;
      if (onHit) onHit(a, b, Math.abs(va - vb));
    }
  }
}

export function carveGroove(grooves, stone, depth) {
  const pts = stone.path;
  for (let i = 1; i < pts.length; i++) {
    grooves.push({ x1: pts[i - 1].x, y1: pts[i - 1].y,
                   x2: pts[i].x, y2: pts[i].y, depth, team: stone.team });
  }
  if (grooves.length > 420) grooves.splice(0, grooves.length - 420);
}

export function scoreEnd(stones) {
  const live = stones.filter((s) => !s.out && inHouse(s));
  if (!live.length) return { team: -1, points: 0, shot: null };
  live.sort((a, b) => distToHouse(a) - distToHouse(b));
  const best = live[0], oppBest = live.find((s) => s.team !== best.team);
  const limit = oppBest ? distToHouse(oppBest) : Infinity;
  const points = live.filter((s) => s.team === best.team && distToHouse(s) < limit).length;
  return { team: best.team, points, shot: best };
}

export function shotStone(stones) {
  const live = stones.filter((s) => !s.out && inHouse(s));
  if (!live.length) return null;
  return live.sort((a, b) => distToHouse(a) - distToHouse(b))[0];
}
