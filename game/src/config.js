// GROOVESTONE catalogue: rinks, ice sheets, contracts, skips and brooms.
// Scope arithmetic shown in the title is real: 8 ends x 4 rinks x 6 ice
// sheets x 12 contracts = 2,304 distinct match setups.

export const SHEET = {
  left: 252, right: 1264, top: 86, bottom: 634,
  hackX: 332, houseX: 1092, houseY: 360,
  rings: [112, 82, 52, 22], stoneR: 16, hogX: 520, teeGuardX: 928,
};

export const RINKS = [
  { name: "Kestrel Quarry Rink", town: "Port Sable", ice: "#dceef7", ice2: "#b9d9ec",
    boards: "#173a52", accent: "#e4572e", crowd: "#f2c14e", aiError: 15,
    note: "Quarry walls sweat in the sun; the sheet runs honest and quick." },
  { name: "Lantern Yard", town: "Vesko", ice: "#e6f0e9", ice2: "#c4ddcf",
    boards: "#1d4034", accent: "#f2c14e", crowd: "#e4572e", aiError: 12,
    note: "Paper lanterns over a yard sheet. Mara learned her draw weight here." },
  { name: "The Saltworks", town: "Brine Hollow", ice: "#eef1f6", ice2: "#ccd6e8",
    boards: "#2b2f5c", accent: "#17a2b8", crowd: "#f6f0e6", aiError: 10,
    note: "Salt in the air, frost on the boards, no mercy for a light stone." },
  { name: "Cinder Chapel Ice", town: "Ashcombe", ice: "#e9e4da", ice2: "#cfc4ae",
    boards: "#4a2c20", accent: "#c0392b", crowd: "#e8dcc3", aiError: 8,
    note: "A chapel nave flooded and frozen. The bell tolls every blank end." },
];

// Friction is per physics substep (3 per frame): a 7.55 draw rests in
// the house on Fresh Pebble, takeout weight (10.6) drives through it.
export const ICE_SHEETS = [
  { name: "Fresh Pebble", friction: 0.9908, curl: 1.0, groove: 1.0,
    note: "Textbook pebble. Grooves bite exactly as carved." },
  { name: "Glass Morning", friction: 0.9924, curl: 0.72, groove: 1.35,
    note: "Fast and straight — until a groove grabs your runner." },
  { name: "Heavy Frost", friction: 0.9886, curl: 1.28, groove: 0.8,
    note: "Slow, swingy ice. Weight first, line second." },
  { name: "River Sheen", friction: 0.9916, curl: 1.12, groove: 1.15,
    note: "Polished sheen; remembers brush strokes." },
  { name: "Old Scars", friction: 0.9900, curl: 0.92, groove: 1.6,
    note: "Last week's grooves never healed. Read the sheet, not the skip." },
  { name: "Championship Cut", friction: 0.9912, curl: 1.05, groove: 1.25,
    note: "The final sheet: true curl, deep grooves, no excuses." },
];

export const SKIPS = [
  { name: "You — Skip Wren", short: "WREN", color: "#e4572e", dark: "#9c3517" },
  { name: "Mara Voss", short: "VOSS", color: "#1f6fb2", dark: "#124a78" },
];

export const BROOMS = [
  { name: "Yard Broom", sweep: 1.0, unlock: 0 },
  { name: "Horsehair Heads", sweep: 1.25, unlock: 40 },
  { name: "Carbon Feather", sweep: 1.5, unlock: 110 },
  { name: "The Chapel Bell Brush", sweep: 1.85, unlock: 220 },
];

export const CONTRACTS = [
  { id: "first-groove", name: "First Groove", pay: 10,
    text: "Stop a stone in the house and let its groove settle." },
  { id: "ride-it", name: "Ride Your Own Line", pay: 18,
    text: "Have a later stone bend inside one of your grooves." },
  { id: "takeout", name: "Clean Takeout", pay: 16,
    text: "Knock a Voss stone out of the house with yours." },
  { id: "double", name: "Double Trouble", pay: 30,
    text: "Move two Voss stones with one delivery." },
  { id: "steal", name: "The Steal", pay: 26,
    text: "Score in an end where Voss holds the hammer." },
  { id: "blank", name: "Blank Canvas", pay: 14,
    text: "Blank an end on purpose: nobody scores, hammer kept." },
  { id: "guard", name: "Guard the Button", pay: 18,
    text: "Finish an end with a guard stone short of the house." },
  { id: "deuce", name: "Deuce", pay: 22,
    text: "Score two or more in a single end." },
  { id: "comeback", name: "From Behind", pay: 28,
    text: "Win an end while trailing in the match." },
  { id: "freeze", name: "The Freeze", pay: 24,
    text: "Stop your stone touching a Voss stone in the house." },
  { id: "hammer-hero", name: "Hammer Hero", pay: 20,
    text: "Score with the last stone of an end." },
  { id: "champion", name: "Groovestone Champion", pay: 60,
    text: "Win the full 8-end match against Mara Voss." },
];

export const FEATS = [
  "Groove Reader", "Weight Whisperer", "Takeout Artist", "End Planner",
  "Sweep Captain", "Button Thief", "Ice Cartographer", "Final Stone Nerves",
];

export function scopeLine() {
  return "8 ends x 4 rinks x 6 ice sheets x 12 contracts = 2,304 matches";
}
