// Rendering: top-down sheet, house, grooves, brush trails, scoreboard.
// The cover frame must read in one second: sheet + house + both teams'
// stones + brush trail + end, hammer, score, mission and a live event.

import { SHEET, SKIPS, scopeLine } from "./config.js";
import { distToHouse, inHouse, shotStone } from "./physics.js";

const FONT = "'Segoe UI', system-ui, sans-serif";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSheet(ctx, state) {
  const rink = state.rink;
  ctx.fillStyle = rink.boards; ctx.fillRect(0, 0, 1280, 720);
  // Crowd band with lantern dots — kept clear of the title text.
  for (let i = 0; i < 70; i++) {
    const x = 900 + ((i * 137) % 360), y = 10 + ((i * 53) % 62);
    ctx.fillStyle = i % 3 ? rink.crowd : "#ffffff";
    ctx.globalAlpha = 0.45 + (i % 5) * 0.1;
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#ffffff"; ctx.font = `800 25px ${FONT}`; ctx.textAlign = "left";
  ctx.fillText(`GROOVESTONE · ${rink.name} · ${rink.town}`, 258, 42);
  ctx.font = `600 15px ${FONT}`; ctx.fillStyle = "#cfe3f2";
  ctx.fillText("Every stone you stop carves the line the next one must follow", 258, 64);

  const grad = ctx.createLinearGradient(SHEET.left, 0, SHEET.right, 0);
  grad.addColorStop(0, rink.ice2); grad.addColorStop(0.55, rink.ice); grad.addColorStop(1, "#f4fafd");
  ctx.fillStyle = grad;
  rr(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 18); ctx.fill();
  ctx.strokeStyle = "rgba(23,58,82,.55)"; ctx.lineWidth = 3; ctx.stroke();
  // Pebble speckle, deterministic so screenshots are stable.
  ctx.fillStyle = "rgba(255,255,255,.75)";
  for (let i = 0; i < 260; i++) {
    const x = SHEET.left + ((i * 389) % 990), y = SHEET.top + ((i * 211) % 530);
    ctx.fillRect(x, y, 2.4, 2.4);
  }
  // Free-guard zone tint and distance boards fill the sheet honestly.
  ctx.fillStyle = "rgba(242,193,78,.13)";
  ctx.fillRect(SHEET.hogX, SHEET.top + 6, SHEET.houseX - SHEET.rings[0] - SHEET.hogX, SHEET.bottom - SHEET.top - 12);
  ctx.fillStyle = "rgba(23,58,82,.55)"; ctx.font = `800 13px ${FONT}`; ctx.textAlign = "center";
  ctx.fillText("FREE GUARD ZONE", (SHEET.hogX + SHEET.houseX - SHEET.rings[0]) / 2, SHEET.top + 26);
  ctx.textAlign = "left";
  for (let i = 0; i < 6; i++) {
    const x = 560 + i * 118;
    ctx.strokeStyle = "rgba(23,58,82,.18)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, SHEET.top + 10); ctx.lineTo(x, SHEET.top + 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, SHEET.bottom - 34); ctx.lineTo(x, SHEET.bottom - 10); ctx.stroke();
  }
  ctx.fillStyle = "rgba(23,58,82,.4)"; ctx.font = `900 15px ${FONT}`;
  ctx.fillText(`${rink.town.toUpperCase()} LEAGUE`, 286, SHEET.bottom - 16);
  // Hog line, tee line, centre line.
  ctx.strokeStyle = "rgba(228,87,46,.85)"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(SHEET.hogX, SHEET.top + 8); ctx.lineTo(SHEET.hogX, SHEET.bottom - 8); ctx.stroke();
  ctx.strokeStyle = "rgba(31,111,178,.5)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(SHEET.houseX, SHEET.top + 8); ctx.lineTo(SHEET.houseX, SHEET.bottom - 8); ctx.stroke();
  ctx.setLineDash([9, 9]); ctx.strokeStyle = "rgba(23,58,82,.35)";
  ctx.beginPath(); ctx.moveTo(SHEET.left + 10, SHEET.houseY); ctx.lineTo(SHEET.right - 10, SHEET.houseY); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(23,58,82,.75)"; ctx.font = `700 14px ${FONT}`;
  ctx.fillText("HOG LINE", SHEET.hogX - 34, SHEET.top + 26);
  ctx.fillText("HACK", SHEET.hackX - 20, SHEET.houseY + 74);
  // Hack.
  ctx.fillStyle = "#33424f"; rr(ctx, SHEET.hackX - 26, SHEET.houseY - 7, 34, 14, 4); ctx.fill();

  // The house: four rings and the button.
  const ringCols = ["#1f6fb2", "#ffffff", "#e4572e", "#ffffff"];
  SHEET.rings.forEach((r, i) => {
    ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, r, 0, 7);
    ctx.fillStyle = ringCols[i]; ctx.fill();
    ctx.strokeStyle = "rgba(23,58,82,.35)"; ctx.lineWidth = 2; ctx.stroke();
  });
  ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, 7, 0, 7);
  ctx.fillStyle = "#173a52"; ctx.fill();
}

export function drawGrooves(ctx, state) {
  for (const g of state.grooves) {
    // Carved channel: dark cut, team-tinted walls, bright polished centre.
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(23,58,82,.28)"; ctx.lineWidth = 5 + g.depth * 6;
    ctx.beginPath(); ctx.moveTo(g.x1, g.y1 + 2); ctx.lineTo(g.x2, g.y2 + 2); ctx.stroke();
    ctx.strokeStyle = g.team === 0 ? "rgba(228,87,46,.5)" : "rgba(31,111,178,.5)";
    ctx.lineWidth = 3 + g.depth * 4;
    ctx.beginPath(); ctx.moveTo(g.x1, g.y1); ctx.lineTo(g.x2, g.y2); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(g.x1, g.y1 - 1); ctx.lineTo(g.x2, g.y2 - 1); ctx.stroke();
  }
  if (state.grooves.length) {
    ctx.fillStyle = "#173a52"; ctx.font = `800 15px ${FONT}`; ctx.textAlign = "left";
    ctx.fillText("CARVED GROOVES BEND LATER STONES", 700, SHEET.bottom - 14);
  }
}

export function drawStone(ctx, s, isShot) {
  ctx.save();
  ctx.shadowColor = "rgba(10,30,50,.45)"; ctx.shadowBlur = 7; ctx.shadowOffsetY = 4;
  const body = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, SHEET.stoneR + 2);
  body.addColorStop(0, "#f4f6f8"); body.addColorStop(0.7, "#b9c4cd"); body.addColorStop(1, "#7e8b96");
  ctx.beginPath(); ctx.arc(s.x, s.y, SHEET.stoneR, 0, 7); ctx.fillStyle = body; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "#4c5a66"; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(s.x, s.y, 10.5, 0, 7);
  ctx.fillStyle = SKIPS[s.team].color; ctx.fill();
  ctx.strokeStyle = SKIPS[s.team].dark; ctx.stroke();
  // Handle.
  ctx.strokeStyle = "#22303c"; ctx.lineWidth = 4.5; ctx.lineCap = "round";
  const a = (s.spin || 1) * 0.7;
  ctx.beginPath();
  ctx.moveTo(s.x - Math.cos(a) * 7, s.y - Math.sin(a) * 7);
  ctx.lineTo(s.x + Math.cos(a) * 7, s.y + Math.sin(a) * 7); ctx.stroke();
  if (isShot) {
    ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(s.x, s.y, SHEET.stoneR + 6, 0, 7); ctx.stroke();
    ctx.fillStyle = "#173a52"; ctx.font = `900 13px ${FONT}`; ctx.textAlign = "center";
    ctx.fillText("SHOT", s.x, s.y - SHEET.stoneR - 12);
  }
  ctx.restore();
}

export function drawBrush(ctx, state) {
  const b = state.brush;
  if (!b || !b.active) return;
  // Brush trail: swept, polished ice behind the broom heads.
  for (const p of b.trail) {
    ctx.fillStyle = "rgba(255,255,255,.5)";
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 30, 13, p.a, 0, 7); ctx.fill();
  }
  for (const side of [-1, 1]) {
    const x = b.x + side * 20, y = b.y + side * 26;
    ctx.save(); ctx.translate(x, y); ctx.rotate(b.a + side * 0.5);
    ctx.fillStyle = "#8a5a2b"; ctx.fillRect(-3, -46, 6, 46);
    ctx.fillStyle = "#e4572e"; rr(ctx, -17, 0, 34, 15, 4); ctx.fill();
    ctx.fillStyle = "#f2c14e";
    for (let i = -14; i <= 14; i += 7) ctx.fillRect(i, 15, 3, 9);
    ctx.restore();
  }
  ctx.fillStyle = "#173a52"; ctx.font = `900 16px ${FONT}`; ctx.textAlign = "center";
  ctx.fillText("SWEEPING BENDS THE LINE!", b.x, b.y - 62);
}

export function drawAim(ctx, state) {
  if (state.phase !== "aim" || state.turn !== 0) return;
  const { angle, power, spin } = state.aim;
  // Predicted line with curl, drawn as fading dots.
  let x = SHEET.hackX, y = SHEET.houseY;
  let vx = Math.cos(angle) * power, vy = Math.sin(angle) * power;
  ctx.fillStyle = "#e4572e";
  for (let i = 0; i < 420; i++) {
    const sp = Math.hypot(vx, vy);
    const curl = 0.00010 * state.ice.curl * spin * Math.min(2.2, 90 / (sp * 60 + 18));
    vx += (-vy / sp) * curl * sp * 10; vy += (vx / sp) * curl * sp * 10;
    vx *= state.ice.friction; vy *= state.ice.friction;
    x += vx; y += vy;
    if (i % 9 === 0) {
      ctx.globalAlpha = Math.max(0.15, 1 - i / 430);
      ctx.beginPath(); ctx.arc(x, y, 4.6, 0, 7); ctx.fill();
    }
    if (sp < 0.14 || x > SHEET.right) break;
  }
  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(x, y, 19, 0, 7);
  ctx.strokeStyle = "#e4572e"; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = "#173a52"; ctx.font = `800 15px ${FONT}`; ctx.textAlign = "center";
  ctx.fillText("predicted rest", x, y - 28);
}

export function drawPanel(ctx, state) {
  ctx.fillStyle = "#10293d"; ctx.fillRect(0, 0, 244, 720);
  ctx.fillStyle = "#f2c14e"; ctx.font = `900 27px ${FONT}`; ctx.textAlign = "left";
  ctx.fillText("GROOVE", 18, 40); ctx.fillText("STONE", 18, 68);
  ctx.fillStyle = "#cfe3f2"; ctx.font = `600 12.5px ${FONT}`;
  ctx.fillText("8 ends x 4 rinks x 6 ice", 18, 90);
  ctx.fillText("sheets x 12 contracts", 18, 106);
  ctx.fillStyle = "#ffffff"; ctx.font = `800 15px ${FONT}`;
  ctx.fillText("= 2,304 matches", 18, 126);

  // Scoreboard in the sport's own spirit: ends across, totals, hammer.
  ctx.fillStyle = "#173a52"; rr(ctx, 12, 140, 220, 126, 10); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.font = `800 14px ${FONT}`;
  ctx.fillText(`END ${Math.min(state.end, 8)} OF 8`, 22, 163);
  const mins = Math.max(0, Math.floor(state.clock / 60));
  const secs = String(Math.max(0, Math.floor(state.clock % 60))).padStart(2, "0");
  ctx.textAlign = "right"; ctx.fillText(`clock ${mins}:${secs}`, 222, 163); ctx.textAlign = "left";
  [0, 1].forEach((t) => {
    const y = 190 + t * 36;
    ctx.fillStyle = SKIPS[t].color; ctx.beginPath(); ctx.arc(30, y - 6, 10, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = `900 19px ${FONT}`;
    ctx.fillText(SKIPS[t].short, 48, y);
    if (state.hammer === t) {
      ctx.fillStyle = "#f2c14e"; ctx.font = `900 12px ${FONT}`;
      ctx.fillText("HAMMER", 112, y);
    }
    ctx.fillStyle = "#ffffff"; ctx.font = `900 26px ${FONT}`; ctx.textAlign = "right";
    ctx.fillText(String(state.score[t]), 220, y); ctx.textAlign = "left";
    // Stones remaining this end, clear of the name above.
    for (let i = 0; i < state.stonesPerEnd - state.thrown[t]; i++) {
      ctx.fillStyle = SKIPS[t].color;
      ctx.beginPath(); ctx.arc(54 + i * 16, y + 12, 5.5, 0, 7); ctx.fill();
    }
  });
  ctx.fillStyle = "#cfe3f2"; ctx.font = `600 11.5px ${FONT}`;
  ctx.fillText(state.endScores.map((e, i) => `E${i + 1}:${e}`).join(" ") || "No ends scored yet", 22, 260);

  // Active contract = the mission in frame.
  const c = state.contract;
  ctx.fillStyle = "#1d4034"; rr(ctx, 12, 276, 220, 118, 10); ctx.fill();
  ctx.fillStyle = "#f2c14e"; ctx.font = `900 13px ${FONT}`;
  ctx.fillText("ACTIVE CONTRACT", 22, 297);
  ctx.fillStyle = "#ffffff"; ctx.font = `900 18px ${FONT}`;
  ctx.fillText(c.name, 22, 320);
  ctx.font = `600 13px ${FONT}`; ctx.fillStyle = "#d9ead9";
  wrapText(ctx, c.text, 22, 340, 200, 16);
  ctx.fillStyle = "#f2c14e"; ctx.font = `800 13px ${FONT}`;
  ctx.fillText(`Pays ${c.pay} pts · bank ${state.bank}`, 22, 386);

  ctx.fillStyle = "#173a52"; rr(ctx, 12, 402, 220, 88, 10); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.font = `800 14px ${FONT}`;
  ctx.fillText(state.ice.name, 22, 425);
  ctx.font = `600 12.5px ${FONT}`; ctx.fillStyle = "#cfe3f2";
  wrapText(ctx, state.ice.note, 22, 443, 200, 15);
  ctx.fillText(`Broom: ${state.broom.name}`, 22, 482);

  ctx.fillStyle = "#ffffff"; ctx.font = `700 13.5px ${FONT}`;
  const lines = state.phase === "aim"
    ? ["Mouse: aim line", "Wheel / ↑↓: weight", "Q/E: curl turn", "Click / Space: deliver", "1-4 rink · I ice · C contract"]
    : ["Hold mouse / S: SWEEP", "Sweeping bends the stone", "and carves a deeper groove", "M mute · P pause · R restart"];
  lines.forEach((l, i) => ctx.fillText(l, 18, 514 + i * 21));
  ctx.fillStyle = "#8fb6cf"; ctx.font = `600 12px ${FONT}`;
  wrapText(ctx, scopeLine(), 18, 632, 210, 15);
  ctx.fillText(`Feats: ${state.feats.length}/${8}`, 18, 690);
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(" "); let line = "", yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      ctx.fillText(line, x, yy); line = ""; yy += lh;
    }
    line += w + " ";
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

export function drawBanner(ctx, state) {
  if (!state.banner) return;
  ctx.fillStyle = "rgba(16,41,61,.94)";
  rr(ctx, 262, 646, 996, 56, 12); ctx.fill();
  ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
  let size = 21;
  ctx.font = `900 ${size}px ${FONT}`;
  while (ctx.measureText(state.banner).width > 960 && size > 13) {
    size -= 1; ctx.font = `900 ${size}px ${FONT}`;
  }
  ctx.fillText(state.banner, 760, 682);
  ctx.textAlign = "left";
}

export function drawContracts(ctx, state) {
  ctx.fillStyle = "rgba(8,20,32,.88)"; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = "#f2c14e"; ctx.font = `900 34px ${FONT}`; ctx.textAlign = "left";
  ctx.fillText("12 CONTRACTS — pick your mission (C to close)", 90, 70);
  state.contracts.forEach((c, i) => {
    const x = 90 + (i % 3) * 380, y = 100 + Math.floor(i / 3) * 140;
    ctx.fillStyle = c.done ? "#1d4034" : (c === state.contract ? "#5c3a12" : "#173a52");
    rr(ctx, x, y, 356, 122, 12); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = `900 19px ${FONT}`;
    ctx.fillText(`${i + 1}. ${c.name}  ${c.done ? "✓" : ""}`, x + 16, y + 32);
    ctx.font = `600 14px ${FONT}`; ctx.fillStyle = "#cfe3f2";
    wrapText(ctx, c.text, x + 16, y + 56, 324, 18);
    ctx.fillStyle = "#f2c14e"; ctx.font = `800 14px ${FONT}`;
    ctx.fillText(`Pays ${c.pay} pts`, x + 16, y + 108);
  });
}

export function drawEndCard(ctx, state) {
  ctx.fillStyle = "rgba(8,20,32,.82)"; ctx.fillRect(244, 0, 1036, 720);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f2c14e"; ctx.font = `900 46px ${FONT}`;
  ctx.fillText(state.matchOver ? "MATCH RESULT" : `END ${state.end - 1} SCORED`, 762, 210);
  ctx.fillStyle = "#ffffff"; ctx.font = `900 34px ${FONT}`;
  ctx.fillText(`WREN ${state.score[0]} — ${state.score[1]} VOSS`, 762, 268);
  ctx.font = `700 21px ${FONT}`; ctx.fillStyle = "#cfe3f2"; ctx.textAlign = "left";
  wrapText(ctx, state.banner || "", 500, 316, 540, 27);
  ctx.textAlign = "center";
  ctx.font = `600 17px ${FONT}`;
  ctx.fillText(state.matchOver
    ? (state.score[0] > state.score[1] ? "You out-read the sheet. Champion of the grooves!" :
       state.score[0] === state.score[1] ? "Dead level — the grooves keep the trophy tonight." :
       "Mara Voss takes it. Your grooves will be waiting next match.")
    : "Grooves are wiped between ends. The sheet forgets — plan fresh.", 762, 392);
  ctx.fillStyle = "#f2c14e"; ctx.font = `900 20px ${FONT}`;
  ctx.fillText(state.matchOver ? "Press R for a new match" : "Click or press Space for the next end", 762, 452);
  ctx.textAlign = "left";
}

export function drawTitle(ctx, state) {
  drawSheet(ctx, state); drawGrooves(ctx, state);
  const shot = shotStone(state.stones);
  for (const s of state.stones) if (!s.out) drawStone(ctx, s, s === shot);
  ctx.fillStyle = "rgba(8,20,32,.55)"; ctx.fillRect(244, 86, 1020, 548);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f2c14e"; ctx.font = `900 72px ${FONT}`;
  ctx.fillText("GROOVESTONE", 762, 300);
  ctx.fillStyle = "#ffffff"; ctx.font = `800 24px ${FONT}`;
  ctx.fillText("Every stone you stop carves the line the next one must follow", 762, 344);
  ctx.font = `600 18px ${FONT}`; ctx.fillStyle = "#cfe3f2";
  ctx.fillText("8 ends x 4 rinks x 6 ice sheets x 12 contracts = 2,304 matches vs Mara Voss", 762, 380);
  ctx.fillStyle = "#f2c14e"; ctx.font = `900 22px ${FONT}`;
  ctx.fillText("Click or press Space to deliver the first stone", 762, 440);
  ctx.textAlign = "left";
}

export function render(ctx, state) {
  ctx.clearRect(0, 0, 1280, 720);
  if (state.phase === "title") { drawPanel(ctx, state); drawTitle(ctx, state); return; }
  drawSheet(ctx, state);
  drawGrooves(ctx, state);
  drawAim(ctx, state);
  const shot = shotStone(state.stones);
  for (const s of state.stones) if (!s.out) drawStone(ctx, s, s === shot);
  drawBrush(ctx, state);
  drawPanel(ctx, state);
  drawBanner(ctx, state);
  if (state.showContracts) drawContracts(ctx, state);
  if (state.phase === "endCard") drawEndCard(ctx, state);
  if (state.paused) {
    ctx.fillStyle = "rgba(8,20,32,.7)"; ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = "#ffffff"; ctx.font = `900 44px ${FONT}`; ctx.textAlign = "center";
    ctx.fillText("PAUSED — P to resume", 640, 360); ctx.textAlign = "left";
  }
}
