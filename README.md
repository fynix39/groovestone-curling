# GROOVESTONE — every stone you stop carves the line the next one must follow

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/fynix39/groovestone-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/fynix39/groovestone-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

A top-down curling game where the sheet remembers. Every stone that stops
carves its path into the ice as a **groove**; later stones that cross a
groove bend along it and keep their speed. Sweeping bends your stone now
*and* carves the groove deeper for whoever comes next — including Mara
Voss, the opposing skip, who will happily ride your own line into the
house. Plan the sheet, not just the shot.

**8 ends × 4 rinks × 6 ice sheets × 12 contracts = 2,304 matches.**
Draws, guards, freezes and takeouts all matter; the hammer and last-stone
advantage decide ends; contracts pay for steals, blanks, doubles and
riding your own groove, and the bank unlocks better brooms.

## Play

- Mouse aims the line (the dotted prediction includes curl)
- Wheel or ↑/↓ sets weight · Q/E chooses the curl turn
- Click or Space delivers · hold mouse or S to **sweep** — sweeping
  visibly bends the stone and deepens its groove
- 1–4 picks a rink (Kestrel Quarry, Lantern Yard, The Saltworks,
  Cinder Chapel) · I cycles ice (Fresh Pebble to Championship Cut)
- C shows the 12 contracts · M mute · P pause · R new match

Six stones a side per end, eight ends, hammer to the team that did not
score. Mara Voss reads the house: she draws, guards her shot stone,
freezes onto yours, takes out your best, and rides deep grooves.

## Structure

- `game/src/config.js` — rinks, ice sheets, contracts, brooms, skips
- `game/src/physics.js` — friction, curl, collisions, grooves, scoring
- `game/src/ai.js` — Mara Voss shot planning and callouts
- `game/src/render.js` — sheet, house, brush trails, scoreboard, contracts
- `game/src/main.js` — turns, deliveries, sweeping, contract checks,
  deterministic `?shot=cover|aim|contracts|end&seed=N` screenshot setups
- `main.ts` — hands `game/` and `screenshots/` to `/output` with the
  vendored dossier builder

Static files, no network, no library. Open `game/index.html` in a desktop
browser, or serve the folder with any static server.
