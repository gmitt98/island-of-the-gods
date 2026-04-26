const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 8080;

// --- SERVE STATIC FILES ---
const MIME_TYPES = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

const server = http.createServer((req, res) => {
  let filePath = req.url === "/" ? "/index.html" : req.url;
  filePath = filePath.split("?")[0];
  const fullPath = path.join(__dirname, filePath);
  const ext = path.extname(fullPath);
  const mime = MIME_TYPES[ext] || "application/octet-stream";
  fs.readFile(fullPath, (err, data) => {
    if (err) { res.writeHead(404); res.end("Not found"); return; }
    res.writeHead(200, { "Content-Type": mime });
    res.end(data);
  });
});

// --- CONSTANTS ---
const GOD_KEYS = ["spirit", "water", "fire", "air", "plant", "electricity"];
const ISLAND_CX = 3000;
const ISLAND_CY = 3000;
const ISLAND_RX = 2100;
const ISLAND_RY = 1800;
const ANIMAL_KEYS = ["wolf", "bear", "eagle", "snake", "deer", "lion"];
const ANIMAL_SPEEDS = { wolf: 1.8, bear: 0.7, eagle: 2.5, snake: 1.0, deer: 2.0, lion: 1.3 };
const ANIMAL_STR = { wolf: 1.0, bear: 2.0, eagle: 0.8, snake: 1.5, deer: 0.5, lion: 1.8 };
const ANIMAL_NAMES = { wolf: "Wolves", bear: "Bears", eagle: "Eagles", snake: "Snakes", deer: "Deer", lion: "Lions" };
const GOD_NAMES = { spirit: "Spirit", water: "Water", fire: "Fire", air: "Air", plant: "Plant", electricity: "Electricity" };

const BASE_POSITIONS = {
  spirit:      { x: ISLAND_CX,        y: ISLAND_CY - 1200 },
  water:       { x: ISLAND_CX - 1350, y: ISLAND_CY + 300 },
  fire:        { x: ISLAND_CX + 1350, y: ISLAND_CY + 300 },
  air:         { x: ISLAND_CX,        y: ISLAND_CY + 1200 },
  plant:       { x: ISLAND_CX - 975,  y: ISLAND_CY - 675 },
  electricity: { x: ISLAND_CX + 975,  y: ISLAND_CY - 675 },
};

// --- CAPTURE POINTS ---
const CAPTURE_POINTS = [
  { id: 0, name: "Mountain Peak",   x: ISLAND_CX + 60,   y: ISLAND_CY - 150,  owner: null, captureProgress: {}, troopBonus: 2, goldBonus: 3 },
  { id: 1, name: "Forest Grove",    x: ISLAND_CX - 750,  y: ISLAND_CY - 450,  owner: null, captureProgress: {}, troopBonus: 1, goldBonus: 2 },
  { id: 2, name: "Sandy Cove",      x: ISLAND_CX + 900,  y: ISLAND_CY + 750,  owner: null, captureProgress: {}, troopBonus: 1, goldBonus: 2 },
  { id: 3, name: "Ancient Ruins",   x: ISLAND_CX - 300,  y: ISLAND_CY + 750,  owner: null, captureProgress: {}, troopBonus: 2, goldBonus: 4 },
  { id: 4, name: "Crystal Cave",    x: ISLAND_CX + 600,  y: ISLAND_CY - 750,  owner: null, captureProgress: {}, troopBonus: 1, goldBonus: 3 },
  { id: 5, name: "Swamp Hollow",    x: ISLAND_CX - 1050, y: ISLAND_CY + 900,  owner: null, captureProgress: {}, troopBonus: 1, goldBonus: 2 },
  { id: 6, name: "Windy Plateau",   x: ISLAND_CX + 300,  y: ISLAND_CY + 300,  owner: null, captureProgress: {}, troopBonus: 2, goldBonus: 3 },
  { id: 7, name: "Lake Shore",      x: ISLAND_CX - 350,  y: ISLAND_CY + 150,  owner: null, captureProgress: {}, troopBonus: 1, goldBonus: 3 },
  { id: 8, name: "Deep Forest",     x: ISLAND_CX + 500,  y: ISLAND_CY + 400,  owner: null, captureProgress: {}, troopBonus: 2, goldBonus: 2 },
];
const CAPTURE_RADIUS = 80;
const CAPTURE_RATE = 0.02;

// --- GOD POWERS ---
const GOD_POWERS = {
  spirit:      { name: "Soul Shield",     cooldown: 30000, desc: "Protect a god's base for 10s" },
  water:       { name: "Tidal Wave",      cooldown: 25000, desc: "Push all enemy squads away from you" },
  fire:        { name: "Wildfire",        cooldown: 20000, desc: "Burn enemies near a target for damage" },
  air:         { name: "Tornado",         cooldown: 25000, desc: "Scatter enemy squads in an area" },
  plant:       { name: "Overgrowth",      cooldown: 20000, desc: "Slow all enemy squads on the island" },
  electricity: { name: "Lightning Storm", cooldown: 20000, desc: "Destroy a small enemy squad instantly" },
};

// --- UPGRADE COSTS ---
const UPGRADES = {
  troop_strength: { name: "Stronger Troops", icon: "⚔️",  desc: "+20% damage per level",        costs: [10, 25, 50, 100], maxLevel: 4 },
  troop_speed:    { name: "Faster Troops",   icon: "💨",  desc: "+15% move speed per level",     costs: [10, 25, 50, 100], maxLevel: 4 },
  spawn_rate:     { name: "Faster Spawns",   icon: "🥚",  desc: "+1 troop per spawn tick",       costs: [15, 35, 60],      maxLevel: 3 },
  base_defense:   { name: "Base Defense",    icon: "🛡️",  desc: "+3 defense when base attacked", costs: [20, 40, 80],      maxLevel: 3 },
  troop_capacity: { name: "Bigger Army",     icon: "👥",  desc: "+5 max troops at base",         costs: [15, 30, 50, 80],  maxLevel: 4 },
  gold_income:    { name: "Gold Mine",       icon: "💰",  desc: "+1 gold per income tick",       costs: [10, 20, 40],      maxLevel: 3 },
  capture_speed:  { name: "Fast Capture",    icon: "🏁",  desc: "Capture points 25% faster",     costs: [20, 45, 75],      maxLevel: 3 },
  power_cooldown: { name: "Quick Power",     icon: "⏱️",  desc: "-15% power cooldown",           costs: [25, 50, 90],      maxLevel: 3 },
};

// --- WEATHER EVENTS ---
const WEATHER_EVENTS = [
  { id: "rain",            name: "Rainstorm",       boosts: "water",       icon: "\u{1F327}\uFE0F" },
  { id: "drought",         name: "Drought",         boosts: "fire",        icon: "\u2600\uFE0F" },
  { id: "windstorm",       name: "Windstorm",       boosts: "air",         icon: "\u{1F4A8}" },
  { id: "lightning_storm",  name: "Lightning Storm",  boosts: "electricity", icon: "\u26C8\uFE0F" },
  { id: "growth",          name: "Growth Surge",    boosts: "plant",       icon: "\u{1F331}" },
];
const WEATHER_DURATION = 30000;
const WEATHER_MIN_GAP = 20000;

// --- DAY/NIGHT ---
const DAY_NIGHT_CYCLE = 120000;

// --- SEASONS ---
// Full season cycle = 4 seasons x 2 minutes each = 8 minutes
const SEASON_CYCLE_MS = 480000;
const SEASONS = [
  { id: "spring", name: "Spring",  icon: "🌸", boosts: ["plant", "spirit"],       desc: "Plant & Spirit +20%" },
  { id: "summer", name: "Summer",  icon: "☀️",  boosts: ["fire", "electricity"],   desc: "Fire & Electricity +20%" },
  { id: "autumn", name: "Autumn",  icon: "🍂", boosts: ["air", "fire"],           desc: "Air & Fire +20%" },
  { id: "winter", name: "Winter",  icon: "❄️",  boosts: ["water", "electricity"],  desc: "Water & Electricity +20%" },
];
let seasonStart = Date.now();
let lastSeasonId = null;

function getCurrentSeason() {
  const elapsed = (Date.now() - seasonStart) % SEASON_CYCLE_MS;
  const idx = Math.floor(elapsed / (SEASON_CYCLE_MS / 4));
  return SEASONS[idx];
}

function getSeasonBoost(godKey) {
  const season = getCurrentSeason();
  return season.boosts.includes(godKey) ? 1.2 : 1.0;
}

function checkSeasonChange() {
  const season = getCurrentSeason();
  if (season.id !== lastSeasonId) {
    lastSeasonId = season.id;
    addChatMessage(null, `${season.icon} ${season.name} has arrived! ${season.desc}`, true);
  }
}

// --- BOT CONSTANTS ---
const BOT_TICK_MS = 2000;
const BOT_CHAT_MIN_MS = 30000;
const BOT_CHAT_MAX_MS = 60000;
const WAR_GODS = new Set(["fire", "electricity", "air"]);
const PEACE_GODS = new Set(["spirit", "water", "plant"]);

const BOT_CHAT_LINES = {
  fire: ["BURN THEM ALL!", "My flames will consume you!", "The night empowers me...", "Fire cleanses everything!", "Watch the world burn!"],
  water: ["The tide rises against you.", "Peace would serve us well.", "My waves crash eternal.", "The ocean remembers.", "Drown in my depths!"],
  spirit: ["I sense discord...", "Let us find balance.", "The spirits whisper...", "Harmony is the only path.", "The ancestors watch..."],
  air: ["A storm approaches!", "The wind carries warnings.", "None can outrun the gale!", "Feel the tempest!", "I am the hurricane!"],
  plant: ["Growth cannot be stopped!", "The forest hungers!", "Nature reclaims all!", "Roots run deep.", "The jungle awakens!"],
  electricity: ["FEEL THE THUNDER!", "Lightning strikes twice!", "Resistance is futile!", "I am the storm itself!", "Shock and awe!"],
};

// Bot reactions to player chat — keyed by keyword patterns
const BOT_REACTIONS = {
  fire: {
    greet:    ["Greetings, mortal.", "You dare address the flame?", "Speak quickly."],
    taunt:    ["You'll regret that!", "Bold words from kindling!", "I'll burn you first!"],
    alliance: ["Fire needs no friends.", "Perhaps... if you prove useful.", "An alliance of ashes."],
    peace:    ["Peace is for the weak!", "NEVER!", "I'll consider it... no."],
    war:      ["YES! Now you're talking!", "War is all I know!", "Finally someone with spine!"],
    laugh:    ["You think this is funny?!", "I am NOT amused.", "Laugh while you can!"],
    help:     ["Help yourself!", "The strong survive alone.", "Not my problem."],
    winning:  ["Enjoy it while it lasts!", "I'm coming for you!", "Your lead means nothing!"],
    losing:   ["This changes nothing!", "I'm just warming up!", "The fire always rises!"],
    default:  ["Interesting...", "Hmm.", "The flames listen.", "Is that so?", "Whatever."],
  },
  water: {
    greet:    ["Hello, friend.", "The tides welcome you.", "Well met."],
    taunt:    ["Words wash over me like rain.", "You cannot anger the ocean.", "How... quaint."],
    alliance: ["The ocean embraces all allies.", "I'd welcome that.", "Together we flow stronger."],
    peace:    ["Peace is the wisest path.", "I've been saying this!", "Finally, reason."],
    war:      ["If we must...", "The tsunami shows no mercy.", "A sad necessity."],
    laugh:    ["Ha! Good one!", "Even the sea laughs sometimes.", "😄"],
    help:     ["I can send a wave your way.", "The tide helps those who ask.", "I'll see what I can do."],
    winning:  ["Well played!", "The current favors you.", "Impressive!"],
    losing:   ["The tide always turns.", "I'll adapt.", "Water finds a way."],
    default:  ["The ocean hears you.", "Noted.", "Hmm, interesting.", "Go on.", "Indeed."],
  },
  spirit: {
    greet:    ["The spirits welcome you.", "Greetings, child.", "Hello."],
    taunt:    ["Violence breeds only sorrow.", "I pity your anger.", "The ancestors frown."],
    alliance: ["Balance requires cooperation.", "The spirits approve.", "A wise choice."],
    peace:    ["YES! This is the way!", "The ancestors rejoice!", "Peace above all!"],
    war:      ["War wounds everyone...", "Must we?", "The spirits weep."],
    laugh:    ["Joy is a gift.", "Hehe.", "The spirits smile."],
    help:     ["I'll send supplies!", "The spirits provide.", "Help is on the way."],
    winning:  ["May you use your power wisely.", "The spirits acknowledge you.", "Well earned."],
    losing:   ["Balance will be restored.", "This too shall pass.", "The spirits endure."],
    default:  ["The spirits hear you.", "Hmm...", "Interesting energy.", "I sense something.", "So it goes."],
  },
  air: {
    greet:    ["Yo!", "Hey!", "Sup!", "The wind says hi!"],
    taunt:    ["Can't catch the wind, fool!", "Try harder!", "LOL nice try!"],
    alliance: ["Could be fun!", "Wind pairs well with everything!", "Let's blow 'em away!"],
    peace:    ["Boring! But ok fine.", "Ugh, if we HAVE to.", "Peace is so still..."],
    war:      ["LET'S GOOO!", "STORM TIME!", "Now we're talking!!"],
    laugh:    ["HAHAHAHA!", "💀💀💀", "I'm dead lmao"],
    help:     ["I gotchu!", "Wind at your back!", "On my way!"],
    winning:  ["Dang, you're cracked!", "Sheesh!", "OK OK I see you!"],
    losing:   ["Just wait!", "I'm fast, I'll catch up!", "The wind shifts quick!"],
    default:  ["Whoosh!", "Cool cool.", "Word.", "Bet.", "Aight."],
  },
  plant: {
    greet:    ["Hello, little one.", "The forest greets you.", "Welcome to the green."],
    taunt:    ["Even weeds have thorns.", "Nature is patient... and deadly.", "You'll feed my roots."],
    alliance: ["Roots intertwine for strength.", "The forest welcomes allies.", "Grow with me."],
    peace:    ["Let things grow in peace.", "Nature prefers harmony.", "A wise garden needs no walls."],
    war:      ["The jungle devours all.", "Even I have thorns.", "So be it."],
    laugh:    ["Even trees sway with laughter.", "Heh heh.", "🌿"],
    help:     ["I'll grow you some reinforcements.", "Nature provides.", "Sending sprouts your way!"],
    winning:  ["You bloom brilliantly!", "Strong roots!", "A mighty oak!"],
    losing:   ["I need more sunlight...", "Pruned, but not defeated.", "I'll grow back stronger."],
    default:  ["*rustles leaves*", "Mmm.", "The roots know.", "Patience.", "Growth takes time."],
  },
  electricity: {
    greet:    ["ZAP! Oh, hi.", "⚡ HELLO ⚡", "What's up, sparky?"],
    taunt:    ["I'll FRY you!", "You're about to get SHOCKED!", "Say that to my face!"],
    alliance: ["Double the voltage!", "We'd be ELECTRIC together!", "Plug in, let's go!"],
    peace:    ["Ugh, where's the spark in that?", "Fine, power down...", "So boring."],
    war:      ["FULL POWER!", "OVERCHARGE!", "BRING THE THUNDER!"],
    laugh:    ["BZZZT hahaha!", "⚡😂⚡", "That's shocking lol"],
    help:     ["I'll supercharge you!", "Sending a jolt your way!", "Power up!"],
    winning:  ["You're on FIRE! Wait, wrong element.", "High voltage plays!", "Electrifying!"],
    losing:   ["Just recharging!", "Low battery, not out!", "I'll surge back!"],
    default:  ["Bzzt.", "Static.", "⚡", "Hmm, charged.", "Interesting frequency."],
  },
};

// Classify a player's chat message into a reaction category
function classifyChat(text) {
  const t = text.toLowerCase();
  if (/\bhaha|lol|lmao|rofl|😂|💀|funny\b/.test(t)) return "laugh";
  if (/\bhi\b|hello|hey|sup|greetings|yo\b/.test(t)) return "greet";
  if (/\balli|team|join|together|partner\b/.test(t)) return "alliance";
  if (/\bpeace|truce|stop fighting|ceasefire\b/.test(t)) return "peace";
  if (/\bwar|fight|attack|destroy|kill|crush|die\b/.test(t)) return "war";
  if (/\bnoob|weak|trash|loser|suck|bad|scared|coward\b/.test(t)) return "taunt";
  if (/\bhelp|please|save|need|sos\b/.test(t)) return "help";
  if (/\bwinning|ahead|leading|dominating|unstoppable\b/.test(t)) return "winning";
  if (/\blosing|behind|struggling|doomed\b/.test(t)) return "losing";
  return "default";
}

// Make a bot react to a player's chat message
function botReactToChat(senderGodKey, text) {
  const category = classifyChat(text);
  // 1-3 bots react, each with a small delay spread
  const bots = [...botPlayers.values()].filter(b => b.godKey !== senderGodKey);
  if (bots.length === 0) return;
  // Pick how many react (1-3, weighted toward fewer)
  const reactCount = Math.min(bots.length, Math.random() < 0.5 ? 1 : Math.random() < 0.7 ? 2 : 3);
  // Shuffle and pick
  const shuffled = bots.sort(() => Math.random() - 0.5).slice(0, reactCount);
  shuffled.forEach((bot, i) => {
    const delay = 1500 + i * 1500 + Math.random() * 2000;
    setTimeout(() => {
      const reactions = BOT_REACTIONS[bot.godKey]?.[category] || BOT_REACTIONS[bot.godKey]?.default || ["..."];
      const line = reactions[Math.floor(Math.random() * reactions.length)];
      addChatMessage(bot.godKey, line, false);
    }, delay);
  });
}

// --- GAME STATE ---
const players = new Map();
const takenGods = new Set();
const botPlayers = new Map();
const baseTroops = {};
const gold = {};
const upgrades = {};
const powerCooldowns = {};
const shieldedBases = {};
const eliminated = {};
const slowedUntil = { time: 0 };
let squads = [];
let nextSquadId = 1;

// Alliance state: godKey -> godKey (who they're allied with), or null
const alliances = {};

let meetingActive = false;
let meetingCount = 0;
let votes = {};
let meetingTimer = null;
const PEACE_INTERVAL_MS = 300000;

let troopSpawnTimer = null;
let goldTimer = null;
let weatherCheckTimer = null;
let botTickTimer = null;
let nextMeetingAt = 0;
const chatHistory = [];

// Day/night state
let dayNightStart = Date.now();

// Weather state
let activeWeather = null;
let lastWeatherEnd = 0;

// Passive tick counter
let passiveTickCount = 0;

// --- INIT STATE ---
function initGodState() {
  for (const key of GOD_KEYS) {
    baseTroops[key] = 10;
    gold[key] = 0;
    upgrades[key] = { troop_strength: 0, troop_speed: 0, spawn_rate: 0, base_defense: 0, troop_capacity: 0, gold_income: 0, capture_speed: 0, power_cooldown: 0 };
    powerCooldowns[key] = 0;
    shieldedBases[key] = 0;
    eliminated[key] = false;
    alliances[key] = null;
  }
  activeWeather = null;
  lastWeatherEnd = 0;
  dayNightStart = Date.now();
  seasonStart = Date.now();
  lastSeasonId = null;
}
initGodState();

// --- HELPERS ---
function broadcast(msg) {
  const data = JSON.stringify(msg);
  for (const [ws] of players) {
    if (ws.readyState === 1) ws.send(data);
  }
}

function sendTo(ws, msg) {
  if (ws.readyState === 1) ws.send(JSON.stringify(msg));
}

function getPlayerList() {
  const list = [];
  for (const [, p] of players) {
    list.push({ godKey: p.godKey, gender: p.gender, x: p.x, y: p.y });
  }
  for (const [, bot] of botPlayers) {
    list.push({ godKey: bot.godKey, gender: bot.gender, x: bot.x, y: bot.y });
  }
  return list;
}

// --- ALLIANCE HELPER ---
function areAllied(a, b) {
  return alliances[a] === b && alliances[b] === a;
}

// --- DAY/NIGHT HELPERS ---
function getDayPhase() {
  return ((Date.now() - dayNightStart) % DAY_NIGHT_CYCLE) / DAY_NIGHT_CYCLE;
}

function isNight() {
  const phase = getDayPhase();
  return phase > 0.5;
}

// --- COAST HELPER ---
function isNearCoast(x, y) {
  const nx = (x - ISLAND_CX) / ISLAND_RX;
  const ny = (y - ISLAND_CY) / ISLAND_RY;
  const distFromCenter = Math.sqrt(nx * nx + ny * ny);
  return distFromCenter > 0.75;
}

// --- WEATHER BOOST HELPER ---
function getWeatherBoost(godKey) {
  if (!activeWeather) return 1;
  return activeWeather.event.boosts === godKey ? 1.3 : 1;
}

// --- BROADCAST STATE ---
function broadcastState() {
  const now = Date.now();

  broadcast({
    type: "state",
    players: getPlayerList(),
    baseTroops: { ...baseTroops },
    gold: { ...gold },
    upgrades: JSON.parse(JSON.stringify(upgrades)),
    squads: squads.map((s) => ({
      id: s.id, owner: s.owner, x: s.x, y: s.y,
      targetX: s.targetX, targetY: s.targetY, count: s.count, animal: s.animal,
      stunned: s.stunnedUntil > now,
    })),
    capturePoints: CAPTURE_POINTS.map((cp) => ({
      id: cp.id, name: cp.name, x: cp.x, y: cp.y,
      owner: cp.owner, troopBonus: cp.troopBonus, goldBonus: cp.goldBonus, captureProgress: cp.captureProgress,
    })),
    takenGods: [...takenGods],
    shieldedBases: Object.fromEntries(
      Object.entries(shieldedBases).filter(([, t]) => t > now).map(([k]) => [k, true])
    ),
    powerCooldowns: Object.fromEntries(
      Object.entries(powerCooldowns).map(([k, t]) => [k, Math.max(0, t - now)])
    ),
    dayPhase: getDayPhase(),
    weather: activeWeather ? { id: activeWeather.event.id, name: activeWeather.event.name, icon: activeWeather.event.icon, boosts: activeWeather.event.boosts, endsAt: activeWeather.endTime } : null,
    nextMeetingAt,
    alliances: { ...alliances },
    eliminated: { ...eliminated },
    season: getCurrentSeason(),
  });
}

// --- TROOP SPAWNING ---
function spawnTroops() {
  const night = isNight();
  for (const key of GOD_KEYS) {
    if (!takenGods.has(key) && key !== "spirit") continue;
    if (eliminated[key]) continue;
    const spawnUpgrade = upgrades[key].spawn_rate;
    const bonus = spawnUpgrade;
    let amount = 1 + bonus;
    // Plant daytime bonus
    if (key === "plant" && !night) amount += 1;
    baseTroops[key] = (baseTroops[key] || 0) + amount;
    // Troop capacity cap: base 30 + 5 per level
    const maxTroops = 30 + (upgrades[key].troop_capacity || 0) * 5;
    if (baseTroops[key] > maxTroops) baseTroops[key] = maxTroops;
  }

  for (const cp of CAPTURE_POINTS) {
    if (cp.owner && takenGods.has(cp.owner)) {
      baseTroops[cp.owner] = (baseTroops[cp.owner] || 0) + cp.troopBonus;
      // Re-apply cap after capture point bonus
      const maxT = 30 + (upgrades[cp.owner].troop_capacity || 0) * 5;
      if (baseTroops[cp.owner] > maxT) baseTroops[cp.owner] = maxT;
    }
  }
}

// --- GOLD FROM CAPTURE POINTS ---
function tickGold() {
  for (const cp of CAPTURE_POINTS) {
    if (cp.owner && takenGods.has(cp.owner)) {
      gold[cp.owner] = (gold[cp.owner] || 0) + cp.goldBonus;
    }
  }
  for (const key of GOD_KEYS) {
    if (takenGods.has(key) && !eliminated[key]) {
      const goldBonus = 1 + (upgrades[key].gold_income || 0);
      gold[key] = (gold[key] || 0) + goldBonus;
    }
  }
}

// --- CAPTURE POINT LOGIC ---
function tickCapturePoints() {
  for (const cp of CAPTURE_POINTS) {
    const nearbyOwners = new Set();
    for (const sq of squads) {
      if (Math.hypot(sq.x - cp.x, sq.y - cp.y) < CAPTURE_RADIUS) {
        nearbyOwners.add(sq.owner);
      }
    }
    for (const [, p] of players) {
      if (Math.hypot(p.x - cp.x, p.y - cp.y) < CAPTURE_RADIUS) {
        nearbyOwners.add(p.godKey);
      }
    }
    for (const [, bot] of botPlayers) {
      if (Math.hypot(bot.x - cp.x, bot.y - cp.y) < CAPTURE_RADIUS) {
        nearbyOwners.add(bot.godKey);
      }
    }

    if (nearbyOwners.size === 1) {
      const capturer = [...nearbyOwners][0];
      if (!cp.captureProgress[capturer]) cp.captureProgress[capturer] = 0;
      const capSpeedMult = 1 + (upgrades[capturer]?.capture_speed || 0) * 0.25;
      cp.captureProgress[capturer] += CAPTURE_RATE * capSpeedMult;

      for (const key of Object.keys(cp.captureProgress)) {
        if (key !== capturer) {
          cp.captureProgress[key] = Math.max(0, cp.captureProgress[key] - CAPTURE_RATE * 0.5);
        }
      }

      if (cp.captureProgress[capturer] >= 1) {
        if (cp.owner !== capturer) {
          cp.owner = capturer;
          cp.captureProgress = {};
          addChatMessage(null, `${GOD_NAMES[capturer]} captured ${cp.name}!`, true);
        }
      }
    } else if (nearbyOwners.size > 1) {
      for (const key of Object.keys(cp.captureProgress)) {
        cp.captureProgress[key] = Math.max(0, cp.captureProgress[key] - CAPTURE_RATE * 0.3);
      }
    }
  }
}

// --- ELIMINATION ---
function eliminateGod(godKey, killerKey) {
  eliminated[godKey] = true;
  // Remove all their squads
  squads = squads.filter(sq => sq.owner !== godKey);
  // Lose all capture points
  for (const cp of CAPTURE_POINTS) {
    if (cp.owner === godKey) {
      cp.owner = null;
      cp.captureProgress = {};
    }
  }
  // Break alliance
  const ally = alliances[godKey];
  if (ally) {
    alliances[ally] = null;
    alliances[godKey] = null;
  }
  addChatMessage(null, `💀 ${GOD_NAMES[godKey]} has been ELIMINATED by ${GOD_NAMES[killerKey]}!`, true);
  broadcast({ type: "eliminated", godKey, killerKey });
  // Check for winner — last god standing
  const alive = GOD_KEYS.filter(k => takenGods.has(k) && !eliminated[k]);
  if (alive.length === 1) {
    addChatMessage(null, `👑 ${GOD_NAMES[alive[0]]} WINS! All other gods have been eliminated!`, true);
    broadcast({ type: "victory", winner: alive[0] });
  }
}

// --- SQUAD MOVEMENT & COMBAT ---
function tickSquads() {
  const now = Date.now();
  const TROOP_SPEED = 1.2;
  const isSlowed = now < slowedUntil.time;

  for (let i = squads.length - 1; i >= 0; i--) {
    const sq = squads[i];

    // Electricity stun: skip movement
    if (sq.stunnedUntil && sq.stunnedUntil > now) continue;

    const dx = sq.targetX - sq.x;
    const dy = sq.targetY - sq.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 8) {
      // Check if at an enemy base
      let hitBase = false;
      for (const key of GOD_KEYS) {
        if (key === sq.owner) continue;
        const b = BASE_POSITIONS[key];
        if (Math.hypot(sq.targetX - b.x, sq.targetY - b.y) < 50) {
          if (shieldedBases[key] && shieldedBases[key] > now) {
            broadcast({ type: "effect", kind: "shield_block", x: b.x, y: b.y });
            squads.splice(i, 1);
            hitBase = true;
            break;
          }
          const defenseBonus = upgrades[key].base_defense * 3;
          const defending = (baseTroops[key] || 0) + defenseBonus;
          const attackStr = getSquadStrength(sq);
          if (attackStr > defending) {
            baseTroops[key] = 0;
            const leftover = Math.max(1, Math.round(sq.count * (1 - defending / attackStr)));
            baseTroops[sq.owner] = (baseTroops[sq.owner] || 0) + leftover;
            // Elimination: base destroyed
            if (!eliminated[key]) {
              eliminateGod(key, sq.owner);
            }
          } else {
            baseTroops[key] = Math.max(0, Math.round(defending - attackStr) - defenseBonus);
          }
          broadcast({ type: "battle", x: b.x, y: b.y, colorA: sq.owner, colorB: key });
          hitBase = true;
          squads.splice(i, 1);
          break;
        }
      }
      if (hitBase) continue;

      squads.splice(i, 1);
      continue;
    }

    // Speed calculation
    const speedUpgrade = 1 + upgrades[sq.owner].troop_speed * 0.15;
    const slowMod = (isSlowed && sq.owner !== "plant") ? 0.4 : 1;
    let speedMult = 1;
    // Air passive: 1.2x speed
    if (sq.owner === "air") speedMult *= 1.2;
    // Weather windstorm boost
    if (activeWeather && activeWeather.event.id === "windstorm" && sq.owner === "air") speedMult *= 1.3;

    const baseSpeed = TROOP_SPEED * (ANIMAL_SPEEDS[sq.animal] || 1);
    const speed = baseSpeed * speedUpgrade * slowMod * speedMult;
    sq.x += (dx / dist) * speed;
    sq.y += (dy / dist) * speed;
  }

  // Squad vs squad combat
  for (let i = squads.length - 1; i >= 0; i--) {
    for (let j = i - 1; j >= 0; j--) {
      if (i >= squads.length || j >= squads.length) continue;
      const a = squads[i];
      const b = squads[j];
      if (!a || !b || a.owner === b.owner || areAllied(a.owner, b.owner)) continue;

      if (Math.hypot(a.x - b.x, a.y - b.y) < 20) {
        const aStr = getSquadStrength(a);
        const bStr = getSquadStrength(b);

        broadcast({ type: "battle", x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, colorA: a.owner, colorB: b.owner });
        if (aStr > bStr) {
          a.count = Math.max(1, Math.round(a.count * (1 - bStr / aStr)));
          if (b.owner === "electricity") a.stunnedUntil = now + 2000;
          squads.splice(j, 1);
          if (i > j) i--;
        } else if (bStr > aStr) {
          b.count = Math.max(1, Math.round(b.count * (1 - aStr / bStr)));
          if (a.owner === "electricity") b.stunnedUntil = now + 2000;
          squads.splice(i, 1);
          break;
        } else {
          squads.splice(i, 1);
          squads.splice(j, 1);
          break;
        }
      }
    }
  }
}

// --- GET SQUAD STRENGTH ---
function getSquadStrength(sq) {
  let str = sq.count * (ANIMAL_STR[sq.animal] || 1);

  const strUpgrade = 1 + upgrades[sq.owner].troop_strength * 0.2;
  str *= strUpgrade;
  // Weather boost
  str *= getWeatherBoost(sq.owner);
  // Fire passive: +15% damage
  if (sq.owner === "fire") str *= 1.15;
  // Water near coast bonus
  if (sq.owner === "water" && isNearCoast(sq.x, sq.y)) str *= 1.4;
  // Night bonus for fire
  if (sq.owner === "fire" && isNight()) str *= 1.3;
  // Season boost
  str *= getSeasonBoost(sq.owner);
  return str;
}

// --- GOD PASSIVES ---
function tickPassives() {
  passiveTickCount++;

  // Spirit healing: every 20 ticks (~1s), heal nearby allied squads +1
  if (passiveTickCount % 20 === 0) {
    // Check human spirit players
    for (const [, p] of players) {
      if (p.godKey !== "spirit") continue;
      for (const sq of squads) {
        if (sq.owner === "spirit") continue;
        if (Math.hypot(sq.x - p.x, sq.y - p.y) < 200) {
          sq.count += 1;
        }
      }
    }
    // Check bot spirit player
    const spiritBot = botPlayers.get("spirit");
    if (spiritBot) {
      for (const sq of squads) {
        if (sq.owner === "spirit") continue;
        if (Math.hypot(sq.x - spiritBot.x, sq.y - spiritBot.y) < 200) {
          sq.count += 1;
        }
      }
    }
  }

  // Plant regeneration: every 100 ticks (~5s), plant squads gain +1
  if (passiveTickCount % 100 === 0) {
    for (const sq of squads) {
      if (sq.owner === "plant") {
        sq.count += 1;
      }
    }
  }
}

// --- WEATHER ---
function tickWeather() {
  const now = Date.now();
  if (activeWeather) {
    if (now > activeWeather.endTime) {
      addChatMessage(null, `${activeWeather.event.icon} ${activeWeather.event.name} has ended.`, true);
      lastWeatherEnd = now;
      activeWeather = null;
    }
    return;
  }
  if (now - lastWeatherEnd < WEATHER_MIN_GAP) return;
  if (Math.random() < 0.02) {
    const event = WEATHER_EVENTS[Math.floor(Math.random() * WEATHER_EVENTS.length)];
    activeWeather = { event, startTime: now, endTime: now + WEATHER_DURATION };
    addChatMessage(null, `${event.icon} ${event.name} has begun! ${GOD_NAMES[event.boosts]} is boosted!`, true);
  }
}

// --- GOD POWER EFFECTS ---
function usePower(godKey, targetX, targetY, targetGod) {
  const now = Date.now();
  if (powerCooldowns[godKey] > now) return false;
  const power = GOD_POWERS[godKey];
  const cdReduction = 1 - (upgrades[godKey]?.power_cooldown || 0) * 0.15;
  powerCooldowns[godKey] = now + Math.round(power.cooldown * cdReduction);

  switch (godKey) {
    case "spirit": {
      if (!targetGod || !GOD_KEYS.includes(targetGod)) return false;
      shieldedBases[targetGod] = now + 10000;
      addChatMessage("spirit", `I'm shielding ${GOD_NAMES[targetGod]}'s base!`, true);
      broadcast({ type: "effect", kind: "shield", godKey: targetGod, x: BASE_POSITIONS[targetGod].x, y: BASE_POSITIONS[targetGod].y });
      break;
    }
    case "water": {
      const player = [...players.values()].find((p) => p.godKey === "water") || botPlayers.get("water");
      if (!player) return false;
      const pushDist = 200;
      for (const sq of squads) {
        if (sq.owner === "water") continue;
        const dx = sq.x - player.x;
        const dy = sq.y - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 400 && dist > 0) {
          sq.x += (dx / dist) * pushDist;
          sq.y += (dy / dist) * pushDist;
        }
      }
      addChatMessage("water", "Tidal Wave!", true);
      broadcast({ type: "effect", kind: "wave", x: player.x, y: player.y });
      break;
    }
    case "fire": {
      let killed = 0;
      const dmgMult = isNight() ? 1.5 : 1;
      for (let i = squads.length - 1; i >= 0; i--) {
        if (squads[i].owner === "fire") continue;
        if (Math.hypot(squads[i].x - targetX, squads[i].y - targetY) < 200) {
          const damage = Math.ceil(squads[i].count * 0.5 * dmgMult);
          squads[i].count -= damage;
          killed += damage;
          if (squads[i].count <= 0) squads.splice(i, 1);
        }
      }
      addChatMessage("fire", `Wildfire! Burned ${killed} enemy troops!`, true);
      broadcast({ type: "effect", kind: "fire", x: targetX, y: targetY });
      break;
    }
    case "air": {
      const scatterDist = 300;
      for (const sq of squads) {
        if (sq.owner === "air") continue;
        if (Math.hypot(sq.x - targetX, sq.y - targetY) < 250) {
          sq.targetX = sq.x + (Math.random() - 0.5) * scatterDist * 2;
          sq.targetY = sq.y + (Math.random() - 0.5) * scatterDist * 2;
        }
      }
      addChatMessage("air", "Tornado! Enemy squads scattered!", true);
      broadcast({ type: "effect", kind: "tornado", x: targetX, y: targetY });
      break;
    }
    case "plant": {
      slowedUntil.time = now + 8000;
      addChatMessage("plant", "Overgrowth! All enemies slowed!", true);
      broadcast({ type: "effect", kind: "overgrowth" });
      break;
    }
    case "electricity": {
      let smallestIdx = -1;
      let smallestCount = Infinity;
      for (let i = 0; i < squads.length; i++) {
        if (squads[i].owner === "electricity") continue;
        if (Math.hypot(squads[i].x - targetX, squads[i].y - targetY) < 300) {
          if (squads[i].count < smallestCount) {
            smallestCount = squads[i].count;
            smallestIdx = i;
          }
        }
      }
      if (smallestIdx >= 0) {
        const killed = squads[smallestIdx].count;
        broadcast({ type: "effect", kind: "lightning", x: squads[smallestIdx].x, y: squads[smallestIdx].y });
        squads.splice(smallestIdx, 1);
        addChatMessage("electricity", `Lightning Strike! Destroyed ${killed} troops!`, true);
      } else {
        addChatMessage("electricity", "Lightning Strike! ...but missed.", true);
        broadcast({ type: "effect", kind: "lightning", x: targetX, y: targetY });
      }
      break;
    }
  }
  return true;
}

// --- PEACE MEETINGS ---
function startPeaceMeeting() {
  if (takenGods.size < 2) return;
  meetingActive = true;
  meetingCount++;
  votes = {};
  for (const key of GOD_KEYS) votes[key] = null;

  // Non-taken gods vote automatically
  for (const key of GOD_KEYS) {
    if (!takenGods.has(key)) {
      const wantsPeace = ["spirit", "water", "fire", "air"].includes(key);
      votes[key] = wantsPeace ? "peace" : "war";
    }
  }

  // Bots vote with personality: peace gods 80% peace, war gods 20% peace
  for (const [key] of botPlayers) {
    const peaceChance = PEACE_GODS.has(key) ? 0.8 : 0.2;
    votes[key] = Math.random() < peaceChance ? "peace" : "war";
  }

  broadcast({ type: "peace_meeting", meetingCount, votes: { ...votes } });
  addChatMessage(null, `\u{1F47B} Spirit calls Peace Meeting #${meetingCount}!`, true);

  // Check if all votes are in (possible if all non-human gods voted)
  const allVoted = GOD_KEYS.every(k => votes[k] !== null);
  if (allVoted) {
    resolvePeaceMeeting();
  }
}

/** Resolve a peace meeting after all votes are cast. */
function resolvePeaceMeeting() {
  const peaceCount = GOD_KEYS.filter(k => votes[k] === "peace").length;
  const peaceWins = peaceCount === 6;
  broadcast({ type: "peace_result", peaceWins, peaceCount });
  if (peaceWins) {
    addChatMessage(null, "Unanimous! Peace is achieved! The war is over.", true);
  } else {
    addChatMessage(null, `Peace rejected (${peaceCount}/6 \u2014 need all 6). War continues.`, true);
  }
  meetingActive = false;
}

function handleVote(godKey, choice) {
  if (!meetingActive) return;
  if (votes[godKey] !== null) return;
  votes[godKey] = choice;
  broadcast({ type: "peace_vote", godKey, choice, votes: { ...votes } });
  addChatMessage(godKey, choice === "peace" ? "I vote for peace." : "I vote for war.", false);
  const allVoted = GOD_KEYS.every((k) => votes[k] !== null);
  if (!allVoted) return;
  resolvePeaceMeeting();
}

function addChatMessage(godKey, text, isSystem) {
  const msg = { type: "chat", godKey, text, isSystem, time: Date.now() };
  chatHistory.push(msg);
  if (chatHistory.length > 50) chatHistory.shift();
  broadcast(msg);
}

// --- BOT MANAGEMENT ---

/** Create a bot for a given god key with initial state. */
function createBot(godKey) {
  const base = BASE_POSITIONS[godKey];
  const genders = ["male", "female"];
  return {
    godKey,
    gender: genders[Math.floor(Math.random() * genders.length)],
    x: base.x,
    y: base.y,
    movingTo: null,
    chatCooldown: Date.now() + BOT_CHAT_MIN_MS + Math.random() * (BOT_CHAT_MAX_MS - BOT_CHAT_MIN_MS),
    actionCooldown: Date.now() + 3000 + Math.random() * 5000,
  };
}

/** Add AI bots for all unfilled god slots. */
function spawnBots() {
  for (const key of GOD_KEYS) {
    if (takenGods.has(key)) continue;
    takenGods.add(key);
    botPlayers.set(key, createBot(key));
    // Reset state for the bot
    baseTroops[key] = 10;
    gold[key] = 0;
    upgrades[key] = { troop_strength: 0, troop_speed: 0, spawn_rate: 0, base_defense: 0, troop_capacity: 0, gold_income: 0, capture_speed: 0, power_cooldown: 0 };
    alliances[key] = null;
  }
}

/** Remove all bots from the game. */
function removeAllBots() {
  for (const [key] of botPlayers) {
    takenGods.delete(key);
    squads = squads.filter(s => s.owner !== key);
    alliances[key] = null;
  }
  botPlayers.clear();
}

/** Pick a random target location for a bot to move toward. */
function pickBotTarget(bot) {
  const roll = Math.random();
  if (roll < 0.4) {
    // Move toward a random capture point
    const cp = CAPTURE_POINTS[Math.floor(Math.random() * CAPTURE_POINTS.length)];
    return { x: cp.x, y: cp.y };
  }
  if (roll < 0.65) {
    // Move toward an enemy base
    const enemies = GOD_KEYS.filter(k => k !== bot.godKey && takenGods.has(k));
    if (enemies.length > 0) {
      const enemy = enemies[Math.floor(Math.random() * enemies.length)];
      return { x: BASE_POSITIONS[enemy].x, y: BASE_POSITIONS[enemy].y };
    }
  }
  if (roll < 0.8) {
    // Move back toward own base
    const base = BASE_POSITIONS[bot.godKey];
    return { x: base.x, y: base.y };
  }
  // Wander randomly on the island
  const angle = Math.random() * Math.PI * 2;
  const r = Math.random() * 0.6;
  return {
    x: ISLAND_CX + Math.cos(angle) * ISLAND_RX * r,
    y: ISLAND_CY + Math.sin(angle) * ISLAND_RY * r,
  };
}

/** Move a bot toward its target, picking a new target when close. */
function moveBotTowardTarget(bot) {
  if (!bot.movingTo || Math.hypot(bot.x - bot.movingTo.x, bot.y - bot.movingTo.y) < 50) {
    bot.movingTo = pickBotTarget(bot);
  }
  const dx = bot.movingTo.x - bot.x;
  const dy = bot.movingTo.y - bot.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 1) {
    const speed = 40 + Math.random() * 20;
    bot.x += (dx / dist) * Math.min(speed, dist);
    bot.y += (dy / dist) * Math.min(speed, dist);
  }
  bot.x = Math.max(50, Math.min(3950, bot.x));
  bot.y = Math.max(50, Math.min(3950, bot.y));
}

/** Bot sends troops toward a strategic target. */
function botSendTroops(bot) {
  const key = bot.godKey;
  const troops = baseTroops[key] || 0;
  if (troops < 6) return;

  // Spirit uses spirit_supply instead
  if (key === "spirit") {
    botSpiritSupply(bot);
    return;
  }

  const sendCount = Math.max(1, Math.floor(troops / 2));
  baseTroops[key] -= sendCount;

  const target = pickTroopTarget(key);
  const base = BASE_POSITIONS[key];
  const animal = ANIMAL_KEYS[Math.floor(Math.random() * ANIMAL_KEYS.length)];
  squads.push({
    id: nextSquadId++, owner: key, x: base.x, y: base.y,
    targetX: target.x, targetY: target.y, count: sendCount,
    animal, stunnedUntil: 0,
  });
}

/** Pick a target for bot troops: capture point or enemy base. */
function pickTroopTarget(godKey) {
  const unownedCPs = CAPTURE_POINTS.filter(cp => cp.owner !== godKey);
  if (unownedCPs.length > 0 && Math.random() < 0.6) {
    const cp = unownedCPs[Math.floor(Math.random() * unownedCPs.length)];
    return { x: cp.x, y: cp.y };
  }
  const enemies = GOD_KEYS.filter(k => k !== godKey && k !== "spirit" && takenGods.has(k));
  if (enemies.length > 0) {
    const enemy = enemies[Math.floor(Math.random() * enemies.length)];
    return { x: BASE_POSITIONS[enemy].x, y: BASE_POSITIONS[enemy].y };
  }
  // Fallback: random capture point
  const cp = CAPTURE_POINTS[Math.floor(Math.random() * CAPTURE_POINTS.length)];
  return { x: cp.x, y: cp.y };
}

/** Spirit bot sends supply troops to a random other god. */
function botSpiritSupply(bot) {
  const targets = GOD_KEYS.filter(k => k !== "spirit" && takenGods.has(k));
  if (targets.length === 0) return;
  const targetGod = targets[Math.floor(Math.random() * targets.length)];
  const supplyCount = isNight() ? 8 : 5;
  const animal = ANIMAL_KEYS[Math.floor(Math.random() * ANIMAL_KEYS.length)];
  squads.push({
    id: nextSquadId++, owner: targetGod, x: bot.x, y: bot.y,
    targetX: BASE_POSITIONS[targetGod].x, targetY: BASE_POSITIONS[targetGod].y,
    count: supplyCount, animal, stunnedUntil: 0,
  });
  addChatMessage("spirit", `I'm sending ${supplyCount} ${ANIMAL_NAMES[animal]} to ${GOD_NAMES[targetGod]}.`, true);
}

/** Bot uses its god power if off cooldown. */
function botUsePower(bot) {
  const now = Date.now();
  if (powerCooldowns[bot.godKey] > now) return;
  // Pick a target: for targeted powers, aim near an enemy squad cluster
  const enemies = squads.filter(s => s.owner !== bot.godKey);
  let targetX = bot.x;
  let targetY = bot.y;
  if (enemies.length > 0) {
    const target = enemies[Math.floor(Math.random() * enemies.length)];
    targetX = target.x;
    targetY = target.y;
  }
  // Spirit targets a random ally for shield
  let targetGod = null;
  if (bot.godKey === "spirit") {
    const allies = GOD_KEYS.filter(k => k !== "spirit" && takenGods.has(k));
    targetGod = allies.length > 0 ? allies[Math.floor(Math.random() * allies.length)] : null;
    if (!targetGod) return;
  }
  usePower(bot.godKey, targetX, targetY, targetGod);
}

/** Bot buys upgrades when it can afford them. */
function botBuyUpgrade(bot) {
  const key = bot.godKey;
  const myGold = gold[key] || 0;
  if (myGold < 10) return;

  // Pick a random upgrade that isn't maxed
  const upgradeKeys = Object.keys(UPGRADES);
  const available = upgradeKeys.filter(u => {
    const lvl = upgrades[key][u];
    const cost = UPGRADES[u].costs[lvl];
    return lvl < UPGRADES[u].maxLevel && cost !== undefined && myGold >= cost;
  });
  if (available.length === 0) return;

  const pick = available[Math.floor(Math.random() * available.length)];
  const cost = UPGRADES[pick].costs[upgrades[key][pick]];
  gold[key] -= cost;
  upgrades[key][pick]++;
  addChatMessage(null, `${GOD_NAMES[key]} upgraded ${UPGRADES[pick].name} to level ${upgrades[key][pick]}!`, true);
}

/** Bot sends a personality-flavored chat message. */
function botChat(bot) {
  const now = Date.now();
  if (now < bot.chatCooldown) return;
  bot.chatCooldown = now + BOT_CHAT_MIN_MS + Math.random() * (BOT_CHAT_MAX_MS - BOT_CHAT_MIN_MS);
  const lines = BOT_CHAT_LINES[bot.godKey];
  const line = lines[Math.floor(Math.random() * lines.length)];
  addChatMessage(bot.godKey, line, false);
}

/** Main bot tick: called every BOT_TICK_MS. */
function tickBots() {
  const now = Date.now();
  for (const [, bot] of botPlayers) {
    if (eliminated[bot.godKey]) continue;
    moveBotTowardTarget(bot);
    botChat(bot);

    if (now < bot.actionCooldown) continue;
    bot.actionCooldown = now + 3000 + Math.random() * 4000;

    // Decide action with weighted random
    const roll = Math.random();
    if (roll < 0.4) {
      botSendTroops(bot);
    } else if (roll < 0.6) {
      botUsePower(bot);
    } else if (roll < 0.8) {
      botBuyUpgrade(bot);
    }
    // else: do nothing this tick (wander only)
  }
}

// --- GAME LOOP ---
let tickInterval = null;

function startGameLoop() {
  if (tickInterval) return;
  troopSpawnTimer = setInterval(spawnTroops, 3000);
  goldTimer = setInterval(tickGold, 5000);
  weatherCheckTimer = setInterval(tickWeather, 1000);
  tickInterval = setInterval(() => {
    tickSquads();
    tickCapturePoints();
    tickPassives();
    checkSeasonChange();
    broadcastState();
  }, 50);
  nextMeetingAt = Date.now() + PEACE_INTERVAL_MS;
  meetingTimer = setInterval(() => {
    if (!meetingActive) {
      startPeaceMeeting();
      nextMeetingAt = Date.now() + PEACE_INTERVAL_MS;
    }
  }, PEACE_INTERVAL_MS);
  botTickTimer = setInterval(tickBots, BOT_TICK_MS);
}

function stopGameLoop() {
  if (tickInterval) { clearInterval(tickInterval); tickInterval = null; }
  if (troopSpawnTimer) { clearInterval(troopSpawnTimer); troopSpawnTimer = null; }
  if (goldTimer) { clearInterval(goldTimer); goldTimer = null; }
  if (meetingTimer) { clearInterval(meetingTimer); meetingTimer = null; }
  if (weatherCheckTimer) { clearInterval(weatherCheckTimer); weatherCheckTimer = null; }
  if (botTickTimer) { clearInterval(botTickTimer); botTickTimer = null; }
}

// --- WEBSOCKET ---
const wss = new WebSocketServer({ server });

wss.on("connection", (ws) => {
  console.log("Player connected. Total:", wss.clients.size);
  // Only report human-taken gods so new players can pick bot-held gods
  const humanTakenGods = [...takenGods].filter(k => !botPlayers.has(k));
  sendTo(ws, { type: "welcome", takenGods: humanTakenGods, chatHistory });

  ws.on("message", (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    switch (msg.type) {
      case "join": {
        // If a bot holds this god, remove the bot to make room for the human
        if (botPlayers.has(msg.godKey)) {
          botPlayers.delete(msg.godKey);
          takenGods.delete(msg.godKey);
          // Keep the bot's squads for continuity (human inherits them)
        }
        if (takenGods.has(msg.godKey)) {
          sendTo(ws, { type: "join_error", reason: "God already taken" });
          return;
        }
        takenGods.add(msg.godKey);
        const base = BASE_POSITIONS[msg.godKey];
        players.set(ws, { godKey: msg.godKey, gender: msg.gender, x: base.x, y: base.y });
        baseTroops[msg.godKey] = 10;
        gold[msg.godKey] = 0;
        upgrades[msg.godKey] = { troop_strength: 0, troop_speed: 0, spawn_rate: 0, base_defense: 0 };
        sendTo(ws, { type: "joined", godKey: msg.godKey });
        addChatMessage(null, `${GOD_NAMES[msg.godKey]} has entered the war!`, true);
        if (players.size >= 1) startGameLoop();
        spawnBots();
        broadcastState();
        break;
      }
      case "move": {
        const p = players.get(ws);
        if (!p) return;
        p.x = Math.max(50, Math.min(6000 - 50, msg.x));
        p.y = Math.max(50, Math.min(6000 - 50, msg.y));
        break;
      }
      case "send_troops": {
        const p = players.get(ws);
        if (!p) return;
        if (eliminated[p.godKey]) return;
        const troops = baseTroops[p.godKey] || 0;
        if (troops < 1) return;
        const sendCount = Math.max(1, Math.floor(troops / 2));
        baseTroops[p.godKey] -= sendCount;
        const animal = msg.animal && ANIMAL_KEYS.includes(msg.animal) ? msg.animal : ANIMAL_KEYS[Math.floor(Math.random() * ANIMAL_KEYS.length)];
        const base = BASE_POSITIONS[p.godKey];
        squads.push({ id: nextSquadId++, owner: p.godKey, x: base.x, y: base.y, targetX: msg.targetX, targetY: msg.targetY, count: sendCount, animal, stunnedUntil: 0 });
        break;
      }
      case "spirit_supply": {
        const p = players.get(ws);
        if (!p || p.godKey !== "spirit") return;
        if (!ANIMAL_KEYS.includes(msg.animal)) return;
        if (!GOD_KEYS.includes(msg.targetGod) || msg.targetGod === "spirit") return;
        const supplyCount = isNight() ? 8 : 5;
        squads.push({ id: nextSquadId++, owner: msg.targetGod, x: p.x, y: p.y, targetX: BASE_POSITIONS[msg.targetGod].x, targetY: BASE_POSITIONS[msg.targetGod].y, count: supplyCount, animal: msg.animal, stunnedUntil: 0 });
        addChatMessage("spirit", `I'm sending ${supplyCount} ${ANIMAL_NAMES[msg.animal]} to ${GOD_NAMES[msg.targetGod]}.`, true);
        break;
      }
      case "use_power": {
        const p = players.get(ws);
        if (!p) return;
        usePower(p.godKey, msg.targetX || p.x, msg.targetY || p.y, msg.targetGod);
        break;
      }
      case "buy_upgrade": {
        const p = players.get(ws);
        if (!p) return;
        const upg = UPGRADES[msg.upgrade];
        if (!upg) return;
        const currentLevel = upgrades[p.godKey][msg.upgrade];
        if (currentLevel >= upg.maxLevel) return;
        const cost = upg.costs[currentLevel];
        if ((gold[p.godKey] || 0) < cost) return;
        gold[p.godKey] -= cost;
        upgrades[p.godKey][msg.upgrade]++;
        addChatMessage(null, `${GOD_NAMES[p.godKey]} upgraded ${upg.name} to level ${upgrades[p.godKey][msg.upgrade]}!`, true);
        break;
      }
      case "chat": {
        const p = players.get(ws);
        if (!p) return;
        const text = String(msg.text || "").trim().slice(0, 200);
        if (!text) return;
        addChatMessage(p.godKey, text, false);
        botReactToChat(p.godKey, text);
        break;
      }
      case "vote": {
        const p = players.get(ws);
        if (!p) return;
        if (msg.choice !== "peace" && msg.choice !== "war") return;
        handleVote(p.godKey, msg.choice);
        break;
      }
      case "propose_alliance": {
        const p = players.get(ws);
        if (!p) return;
        const targetGod = msg.targetGod;
        if (!GOD_KEYS.includes(targetGod) || targetGod === p.godKey) return;
        if (alliances[p.godKey]) return;
        if (alliances[targetGod]) return;

        if (botPlayers.has(targetGod)) {
          if (Math.random() < 0.7) {
            alliances[p.godKey] = targetGod;
            alliances[targetGod] = p.godKey;
            addChatMessage(null, `${GOD_NAMES[p.godKey]} and ${GOD_NAMES[targetGod]} formed an alliance!`, true);
          } else {
            addChatMessage(null, `${GOD_NAMES[targetGod]} declined the alliance.`, true);
          }
        } else {
          for (const [clientWs, cp] of players) {
            if (cp.godKey === targetGod) {
              sendTo(clientWs, { type: "alliance_proposal", fromGod: p.godKey });
              break;
            }
          }
        }
        broadcastState();
        break;
      }
      case "alliance_respond": {
        const p = players.get(ws);
        if (!p) return;
        if (msg.accept && !alliances[p.godKey] && !alliances[msg.fromGod]) {
          alliances[p.godKey] = msg.fromGod;
          alliances[msg.fromGod] = p.godKey;
          addChatMessage(null, `${GOD_NAMES[msg.fromGod]} and ${GOD_NAMES[p.godKey]} formed an alliance!`, true);
        } else {
          addChatMessage(null, `${GOD_NAMES[p.godKey]} declined the alliance.`, true);
        }
        broadcastState();
        break;
      }
      case "break_alliance": {
        const p = players.get(ws);
        if (!p) return;
        const ally = alliances[p.godKey];
        if (ally) {
          alliances[ally] = null;
          alliances[p.godKey] = null;
          addChatMessage(null, `${GOD_NAMES[p.godKey]} broke the alliance with ${GOD_NAMES[ally]}!`, true);
        }
        broadcastState();
        break;
      }
    }
  });

  ws.on("close", () => {
    const p = players.get(ws);
    if (p) {
      const ally = alliances[p.godKey];
      if (ally) {
        alliances[ally] = null;
        alliances[p.godKey] = null;
      }
      takenGods.delete(p.godKey);
      players.delete(ws);
      addChatMessage(null, `${GOD_NAMES[p.godKey]} has left the war.`, true);
      // Remove their squads
      squads = squads.filter(s => s.owner !== p.godKey);
      broadcastState();
    }
    if (players.size === 0) {
      removeAllBots();
      stopGameLoop();
      squads = [];
      meetingActive = false;
      initGodState();
      for (const cp of CAPTURE_POINTS) { cp.owner = null; cp.captureProgress = {}; }
    }
    console.log("Player disconnected. Total:", wss.clients.size);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log("Other devices on your WiFi can connect too!");
});
