// Mara Voss, the opposing skip: reads the house, picks draw / guard /
// takeout, and aims with an error budget set by the rink. She also reads
// grooves — a deep line into the house is a road she will happily ride.

import { SHEET } from "./config.js";
import { distToHouse, inHouse, shotStone } from "./physics.js";

export function planAiShot(state, rand) {
  const stones = state.stones;
  const shot = shotStone(stones);
  const mine = stones.filter((s) => s.team === 1 && !s.out && inHouse(s));
  const theirs = stones.filter((s) => s.team === 0 && !s.out && inHouse(s));
  const lastStone = state.thrown[1] === state.stonesPerEnd - 1;
  let kind = "draw", tx = SHEET.houseX - 26, ty = SHEET.houseY, power = 7.05;

  if (shot && shot.team === 0 && theirs.length >= 1 && (lastStone || rand() < 0.72)) {
    kind = "takeout"; tx = shot.x; ty = shot.y; power = 10.6;
  } else if (shot && shot.team === 1 && mine.length >= 1 && !lastStone && rand() < 0.55) {
    kind = "guard"; tx = SHEET.teeGuardX - 30; ty = shot.y + (rand() < 0.5 ? -34 : 34);
    power = 5.75;
  } else if (theirs.length && rand() < 0.4) {
    kind = "freeze"; tx = theirs[0].x - 34; ty = theirs[0].y; power = 6.85;
  }
  // Ride a groove when one points at the house.
  const road = state.grooves.find((g) => g.depth > 0.8 &&
    Math.hypot(g.x2 - SHEET.houseX, g.y2 - SHEET.houseY) < 190);
  if (road && kind === "draw") { kind = "groove-ride"; ty = road.y2; }

  const err = state.rink.aiError;
  ty += (rand() * 2 - 1) * err;
  power += (rand() * 2 - 1) * 0.32;
  const angle = Math.atan2(ty - SHEET.houseY, tx - SHEET.hackX);
  return { kind, angle, power, spin: ty > SHEET.houseY ? -1 : 1, tx, ty };
}

export function aiCallout(kind) {
  return {
    draw: "Voss calls the draw — quiet weight, eyes on the button.",
    guard: "Voss throws the guard. She is protecting her shot stone.",
    takeout: "Voss wants it gone. Takeout weight coming down the sheet!",
    freeze: "Voss freezes onto your stone. No room to move it now.",
    "groove-ride": "Voss rides YOUR groove into the house. The sheet remembers.",
  }[kind] || "Voss delivers.";
}

export function endVerdict(result, hammerTeam) {
  if (result.team < 0) return "Blank end — hammer stays where it is.";
  const who = result.team === 0 ? "Wren" : "Voss";
  const steal = result.team !== hammerTeam ? " A steal!" : "";
  return `${who} scores ${result.points}.${steal}`;
}
