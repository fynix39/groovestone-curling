// GROOVESTONE main loop: turns, deliveries, sweeping, contracts, shots.
// Hook: a stopped stone carves a groove into the sheet; later stones that
// cross a groove bend along it. Sweeping carves deeper. Plan the sheet,
// not just the shot — Mara Voss will ride your grooves if you let her.

import { SHEET, RINKS, ICE_SHEETS, CONTRACTS, BROOMS, FEATS } from "./config.js";
import { makeStone, stepStone, collideStones, carveGroove, scoreEnd,
         shotStone, inHouse, distToHouse } from "./physics.js";
import { planAiShot, aiCallout, endVerdict } from "./ai.js";
import { render } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 1);
let rngState = seed * 2654435761 >>> 0;
function rand() {
  rngState ^= rngState << 13; rngState ^= rngState >> 17; rngState ^= rngState << 5;
  return (rngState >>> 0) / 4294967296;
}

const state = {
  phase: "title", paused: false, showContracts: false,
  rink: RINKS[0], ice: ICE_SHEETS[0], broom: BROOMS[0],
  end: 1, score: [0, 0], endScores: [], hammer: 1,
  stones: [], grooves: [], thrown: [0, 0], stonesPerEnd: 6,
  turn: 1, clock: 480, bank: 0, feats: [],
  contracts: CONTRACTS.map((c) => ({ ...c, done: false })),
  contract: null, banner: "", bannerT: 0,
  aim: { angle: -0.04, power: 7.1, spin: 1 },
  brush: { active: false, x: 0, y: 0, a: 0, trail: [] },
  sweepHeld: false, mouse: { x: 900, y: 360 }, aiTimer: 0,
  liveStone: null, hitLog: [], matchOver: false, muted: false,
};
state.contract = state.contracts[1]; // Ride Your Own Line

let audio = null;
function blip(freq, dur = 0.09, type = "sine", gain = 0.05) {
  if (state.muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* sound is optional */ }
}

function banner(text, secs = 3.4) { state.banner = text; state.bannerT = secs; }

function completeContract(id) {
  const c = state.contracts.find((k) => k.id === id);
  if (c && !c.done) {
    c.done = true; state.bank += c.pay;
    banner(`CONTRACT DONE: ${c.name} +${c.pay} pts`);
    blip(880, 0.16, "triangle", 0.07);
    const next = state.contracts.find((k) => !k.done);
    if (next) state.contract = next;
    for (const b of BROOMS) if (state.bank >= b.unlock) state.broom = b;
  }
}

function awardFeat(name) {
  if (!state.feats.includes(name)) state.feats.push(name);
}

function startEnd() {
  state.stones = []; state.grooves = []; state.thrown = [0, 0];
  state.turn = state.hammer === 0 ? 1 : 0; // non-hammer throws first
  state.phase = "aim"; state.aiTimer = 0.9;
  banner(state.turn === 0
    ? `End ${state.end}: you throw first. ${state.hammer === 0 ? "You hold the hammer." : "Voss holds the hammer."}`
    : `End ${state.end}: Voss throws first. ${state.hammer === 0 ? "You hold the hammer — last stone is yours." : ""}`);
}

function newMatch() {
  state.end = 1; state.score = [0, 0]; state.endScores = [];
  state.hammer = 1; state.clock = 480; state.matchOver = false;
  startEnd();
}

function deliver(team, angle, power, spin) {
  const s = makeStone(team, SHEET.hackX, SHEET.houseY);
  s.vx = Math.cos(angle) * power; s.vy = Math.sin(angle) * power;
  s.spin = spin; s.moving = true;
  s.path.push({ x: s.x, y: s.y });
  state.stones.push(s); state.liveStone = s;
  state.thrown[team]++; state.phase = "sliding"; state.hitLog = [];
  state.brush.trail = [];
  blip(team === 0 ? 330 : 262, 0.12, "triangle", 0.05);
}

function finishStone() {
  const s = state.liveStone;
  if (s && !s.out) {
    carveGroove(state.grooves, s, s.sweptDeep ? 1.5 : 1.0);
    if (s.team === 0 && inHouse(s)) completeContract("first-groove");
    if (s.team === 0 && s.grooveBent) { completeContract("ride-it"); awardFeat("Groove Reader"); }
    if (s.team === 0 && inHouse(s)) {
      const frozen = state.stones.some((o) => o !== s && o.team === 1 && !o.out &&
        inHouse(o) && Math.hypot(o.x - s.x, o.y - s.y) < SHEET.stoneR * 2 + 7);
      if (frozen) completeContract("freeze");
    }
  }
  const movedOpp = state.hitLog.filter((h) => h.by === 0).length;
  if (movedOpp >= 2) completeContract("double");
  state.liveStone = null; state.brush.active = false;
  const done = state.thrown[0] >= state.stonesPerEnd && state.thrown[1] >= state.stonesPerEnd;
  if (done) return finishEnd();
  state.turn = state.turn === 0 ? 1 : 0;
  state.phase = "aim"; state.aiTimer = 1.0;
  const shot = shotStone(state.stones);
  if (shot) banner(shot.team === 0
    ? "You hold shot stone. Protect it — or build on the groove."
    : "Voss holds shot. Take it out, freeze, or ride a groove in.");
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  const wasHammer = state.hammer;
  if (result.team >= 0) {
    state.score[result.team] += result.points;
    state.endScores.push(`${result.team === 0 ? "W" : "V"}${result.points}`);
    state.hammer = result.team === 0 ? 1 : 0; // scored team gives up hammer
    if (result.team === 0) {
      if (wasHammer === 1) completeContract("steal");
      if (result.points >= 2) completeContract("deuce");
      if (state.score[0] - result.points < state.score[1]) completeContract("comeback");
      awardFeat("End Planner");
    }
  } else {
    state.endScores.push("0");
    if (wasHammer === 0) completeContract("blank");
  }
  const guard = state.stones.some((s) => s.team === 0 && !s.out && !inHouse(s) &&
    s.x > SHEET.teeGuardX - 90 && s.x < SHEET.houseX - SHEET.rings[0]);
  if (guard) completeContract("guard");
  banner(endVerdict(result, wasHammer), 6);
  state.end++;
  if (state.end > 8) {
    state.matchOver = true;
    if (state.score[0] > state.score[1]) completeContract("champion");
  }
  state.phase = "endCard";
}

function update(dt) {
  if (state.paused || state.showContracts) return;
  if (state.bannerT > 0) { state.bannerT -= dt; if (state.bannerT <= 0 && state.phase !== "endCard") state.banner = ""; }
  if (state.phase === "aim" || state.phase === "sliding") state.clock = Math.max(0, state.clock - dt);

  if (state.phase === "aim" && state.turn === 1) {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      const plan = planAiShot(state, rand);
      banner(aiCallout(plan.kind));
      deliver(1, plan.angle, plan.power, plan.spin);
    }
  }
  if (state.phase === "sliding") {
    const live = state.liveStone;
    const sweeping = live && live.team === 0 && state.sweepHeld;
    if (live && sweeping) {
      live.sweptDeep = true;
      state.brush.active = true;
      state.brush.x = live.x + 44; state.brush.y = live.y;
      state.brush.a = Math.atan2(live.vy, live.vx);
      state.brush.trail.push({ x: live.x + 30, y: live.y, a: state.brush.a });
      if (state.brush.trail.length > 26) state.brush.trail.shift();
      awardFeat("Sweep Captain");
    } else state.brush.active = false;
    const sweep = sweeping
      ? { active: true, power: state.broom.sweep, side: state.mouse.y >= live.y ? 1 : -1 }
      : null;
    for (let sub = 0; sub < 3; sub++) {
      for (const s of state.stones) stepStone(s, state.ice, state.grooves, s === live ? sweep : null);
      collideStones(state.stones, (a, b, force) => {
        blip(140 + force * 60, 0.07, "square", 0.035);
        const mover = Math.hypot(a.vx, a.vy) < Math.hypot(b.vx, b.vy) ? a : b;
        const other = mover === a ? b : a;
        if (live && live.team === 0 && other.team === 1) {
          state.hitLog.push({ by: 0, stone: other });
          if (!inHouse(other) || other.out) completeContract("takeout");
          awardFeat("Takeout Artist");
        }
      });
    }
    if (!state.stones.some((s) => s.moving)) finishStone();
  }
}

// --- Deterministic screenshot setups (?shot=cover|aim|sweep|contracts) ---
function place(team, x, y) {
  const s = makeStone(team, x, y); s.path = [{ x: x - 300, y: y + 40 }, { x, y }];
  state.stones.push(s); return s;
}
function setupShot(kind) {
  state.rink = RINKS[0]; state.ice = ICE_SHEETS[3];
  state.end = 6; state.score = [5, 4]; state.endScores = ["V2", "W2", "0", "W2", "V2"];
  state.hammer = 0; state.clock = 214; state.bank = 64; state.broom = BROOMS[1];
  state.feats = FEATS.slice(0, 4);
  state.contracts[0].done = true; state.contracts[2].done = true;
  state.contract = state.contracts[1];
  state.thrown = [4, 4]; state.turn = 0;
  // Grooves carved by earlier stones, converging on the house.
  const groovePaths = [
    [{ x: 420, y: 452 }, { x: 540, y: 444 }, { x: 660, y: 432 }, { x: 780, y: 416 },
     { x: 890, y: 400 }, { x: 980, y: 388 }, { x: 1040, y: 380 }, { x: 1072, y: 372 }],
    [{ x: 430, y: 268 }, { x: 560, y: 280 }, { x: 690, y: 296 }, { x: 810, y: 314 },
     { x: 920, y: 330 }, { x: 1010, y: 342 }, { x: 1088, y: 352 }],
    [{ x: 470, y: 520 }, { x: 590, y: 500 }, { x: 710, y: 476 }, { x: 830, y: 452 },
     { x: 940, y: 426 }, { x: 1030, y: 402 }],
    [{ x: 440, y: 356 }, { x: 580, y: 352 }, { x: 720, y: 354 }, { x: 850, y: 362 }, { x: 960, y: 374 }],
  ];
  groovePaths.forEach((pts, gi) => {
    for (let i = 1; i < pts.length; i++) {
      state.grooves.push({ x1: pts[i - 1].x, y1: pts[i - 1].y, x2: pts[i].x, y2: pts[i].y,
                           depth: gi === 0 ? 1.5 : 1.0, team: gi % 2 });
    }
  });
  place(1, 1096, 352);            // Voss shot stone near button
  place(0, 1064, 384);            // Wren second
  place(0, 1128, 398); place(1, 1040, 318);
  place(0, 952, 402);             // guard
  place(1, 966, 300);             // Voss guard
  place(0, 1180, 322); place(1, 1146, 442);
  if (kind === "cover" || kind === "sweep") {
    const live = place(0, 806, 414);
    live.moving = true; live.vx = 4.4; live.vy = -0.5; live.spin = 1;
    state.liveStone = live; state.phase = "sliding"; state.sweepHeld = true;
    state.mouse = { x: 900, y: 470 };
    state.brush = { active: true, x: live.x + 44, y: live.y, a: -0.1,
      trail: Array.from({ length: 16 }, (_, i) => ({ x: 560 + i * 17, y: 442 - i * 2, a: -0.08 })) };
    banner("TAKEOUT INCOMING — your groove bends Wren's stone toward Voss shot!");
  } else if (kind === "aim") {
    state.phase = "aim"; state.aim = { angle: 0.02, power: 7.15, spin: -1 };
    banner("End 6: ride the orange groove, freeze on Voss, keep the hammer.");
  } else if (kind === "contracts") {
    state.phase = "aim"; state.showContracts = true;
  } else if (kind === "end") {
    state.phase = "endCard"; state.end = 7;
    banner("Wren scores 2. A steal — and the groove did the steering.", 99);
  }
}

const shot = params.get("shot");
if (shot) setupShot(shot);

// --- Input ---
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 720 / r.height };
}
canvas.addEventListener("mousemove", (e) => {
  state.mouse = canvasPos(e);
  if (state.phase === "aim" && state.turn === 0) {
    state.aim.angle = Math.atan2(state.mouse.y - SHEET.houseY, Math.max(120, state.mouse.x - SHEET.hackX));
    state.aim.angle = Math.max(-0.24, Math.min(0.24, state.aim.angle));
  }
});
canvas.addEventListener("mousedown", () => {
  if (state.phase === "title") { newMatch(); return; }
  if (state.phase === "endCard") { state.matchOver ? newMatch() : startEnd(); return; }
  if (state.phase === "aim" && state.turn === 0) {
    deliver(0, state.aim.angle, state.aim.power, state.aim.spin);
    state.sweepHeld = true;
  } else if (state.phase === "sliding") state.sweepHeld = true;
});
window.addEventListener("mouseup", () => { state.sweepHeld = false; });
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  state.aim.power = Math.max(4.6, Math.min(11.6, state.aim.power - Math.sign(e.deltaY) * 0.18));
}, { passive: false });

window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === " ") {
    e.preventDefault();
    if (state.phase === "title") newMatch();
    else if (state.phase === "endCard") state.matchOver ? newMatch() : startEnd();
    else if (state.phase === "aim" && state.turn === 0) deliver(0, state.aim.angle, state.aim.power, state.aim.spin);
  }
  if (k === "s") state.sweepHeld = true;
  if (k === "q") state.aim.spin = -1;
  if (k === "e") state.aim.spin = 1;
  if (k === "arrowup") state.aim.power = Math.min(11.6, state.aim.power + 0.15);
  if (k === "arrowdown") state.aim.power = Math.max(4.6, state.aim.power - 0.15);
  if (k === "arrowleft") state.aim.angle -= 0.006;
  if (k === "arrowright") state.aim.angle += 0.006;
  if (k >= "1" && k <= "4") { state.rink = RINKS[Number(k) - 1]; banner(`${state.rink.name} — ${state.rink.note}`); }
  if (k === "i") {
    const i = (ICE_SHEETS.indexOf(state.ice) + 1) % ICE_SHEETS.length;
    state.ice = ICE_SHEETS[i]; banner(`${state.ice.name}: ${state.ice.note}`);
  }
  if (k === "c") state.showContracts = !state.showContracts;
  if (k === "m") state.muted = !state.muted;
  if (k === "p") state.paused = !state.paused;
  if (k === "r") newMatch();
});
window.addEventListener("keyup", (e) => { if (e.key.toLowerCase() === "s") state.sweepHeld = false; });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) update(dt);
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
