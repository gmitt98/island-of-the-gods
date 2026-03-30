// --- GOD DEFINITIONS ---
const GODS = {
  spirit:      { name: "Spirit",      icon: "\u{1F47B}", color: "#b388ff", hex: 0xb388ff, wantsPeace: true  },
  water:       { name: "Water",       icon: "\u{1F30A}", color: "#4fc3f7", hex: 0x4fc3f7, wantsPeace: true  },
  fire:        { name: "Fire",        icon: "\u{1F525}", color: "#ff7043", hex: 0xff7043, wantsPeace: true  },
  air:         { name: "Air",         icon: "\u{1F32A}\uFE0F", color: "#b0bec5", hex: 0xb0bec5, wantsPeace: true  },
  plant:       { name: "Plant",       icon: "\u{1F33F}", color: "#66bb6a", hex: 0x66bb6a, wantsPeace: false },
  electricity: { name: "Electricity", icon: "\u26A1",    color: "#ffd54f", hex: 0xffd54f, wantsPeace: false },
};

const GOD_KEYS = ["spirit", "water", "fire", "air", "plant", "electricity"];

const GOD_POWER_DESCS = {
  spirit: "Protect a god's base for 10s",
  water: "Push all enemy squads away",
  fire: "Burn enemies near a target",
  air: "Scatter enemy squads in an area",
  plant: "Slow all enemy squads",
  electricity: "Destroy a small enemy squad",
};

const ANIMALS = {
  wolf:  { name: "Wolves", icon: "\u{1F43A}", strength: 1.0, speed: 1.8 },
  bear:  { name: "Bears",  icon: "\u{1F43B}", strength: 2.0, speed: 0.7 },
  eagle: { name: "Eagles", icon: "\u{1F985}", strength: 0.8, speed: 2.5 },
  snake: { name: "Snakes", icon: "\u{1F40D}", strength: 1.5, speed: 1.0 },
  deer:  { name: "Deer",   icon: "\u{1F98C}", strength: 0.5, speed: 2.0 },
  lion:  { name: "Lions",  icon: "\u{1F981}", strength: 1.8, speed: 1.3 },
};
const ANIMAL_KEYS = Object.keys(ANIMALS);

// Per-animal squad shape scaling (stretches the squad sphere)
const ANIMAL_SQUAD_SCALE = {
  wolf:  { x: 1.0, y: 0.8, z: 1.4 },  // lean, elongated
  bear:  { x: 1.2, y: 0.9, z: 1.2 },  // wide, bulky
  eagle: { x: 1.5, y: 0.5, z: 1.0 },  // flat, wide wingspan
  snake: { x: 0.6, y: 0.6, z: 2.0 },  // long, thin
  deer:  { x: 0.9, y: 1.3, z: 0.9 },  // tall
  lion:  { x: 1.1, y: 1.0, z: 1.1 },  // slightly larger all around
};

// --- WORLD ---
const WORLD_W = 6000;
const WORLD_H = 6000;
const ISLAND_CX = WORLD_W / 2;
const ISLAND_CY = WORLD_H / 2;
const ISLAND_RX = 2100;
const ISLAND_RY = 1800;
const PLAYER_SPEED = 3;
const PLAYER_RADIUS = 16;

const BASE_POSITIONS = {
  spirit:      { x: ISLAND_CX,        y: ISLAND_CY - 1200 },
  water:       { x: ISLAND_CX - 1350, y: ISLAND_CY + 300 },
  fire:        { x: ISLAND_CX + 1350, y: ISLAND_CY + 300 },
  air:         { x: ISLAND_CX,        y: ISLAND_CY + 1200 },
  plant:       { x: ISLAND_CX - 975,  y: ISLAND_CY - 675 },
  electricity: { x: ISLAND_CX + 975,  y: ISLAND_CY - 675 },
};

// --- CLIENT STATE ---
let ws = null;
let chosenGod = null;
let chosenGender = null;
let pendingGod = null;
let myX = 0;
let myY = 0;
let containerW = 0;
let containerH = 0;

// Server state
let serverPlayers = [];
let serverTroops = {};
let serverGold = {};
let serverUpgrades = {};
let serverSquads = [];
let serverTakenGods = [];
let serverCapturePoints = [];
let serverShieldedBases = {};
let serverPowerCooldowns = {};
let serverDayPhase = 0;
let serverWeather = null;
let serverNextMeetingAt = null;
let serverAlliances = {};
let serverEliminated = {};
let serverSeason = null;
let battleEffects = [];
let visualEffects = [];
let screenShakeAmount = 0;
let battleParticles = [];
let selectedAnimal = '';
let tapHintHidden = false;

// Weather/season particle state
let weatherParticles = [];
let seasonalParticleTimer = 0;
let starMeshes = [];
let moonMesh = null;
let weatherFlashTimer = 0;

// Input
const keys = {};
let joystick = null;

// Chat
let chatOpen = false;

// Peace meeting
let meetingActive = false;
let meetingVotes = {};
let playerVoted = false;

// Spirit supply
let spiritSelectedGod = null;
let spiritSelectedAnimal = null;

// Island
let island = null;
let trees = [];

// --- DOM REFS ---
const titleScreen = document.getElementById("title-screen");
const gameScreen = document.getElementById("game-screen");
const genderScreen = document.getElementById("gender-screen");
const threeContainer = document.getElementById("three-container");
const minimapCanvas = document.getElementById("minimap-canvas");
const mctx = minimapCanvas.getContext("2d");
const hudIcon = document.getElementById("hud-icon");
const hudName = document.getElementById("hud-name");
const troopCountEl = document.getElementById("troop-count");
const peaceTimerEl = document.getElementById("peace-timer");
const chatToggleBtn = document.getElementById("chat-toggle-btn");
const backBtn = document.getElementById("back-btn");
const godCards = document.querySelectorAll(".god-card");
const genderBtns = document.querySelectorAll(".gender-btn");
const chatPanel = document.getElementById("chat-panel");
const chatMessagesEl = document.getElementById("chat-messages");
const chatInput = document.getElementById("chat-input");
const chatSendBtn = document.getElementById("chat-send-btn");
const chatCloseBtn = document.getElementById("chat-close-btn");
const peaceOverlay = document.getElementById("peace-overlay");
const peaceVotesEl = document.getElementById("peace-votes");
const peaceBtnsDiv = document.getElementById("peace-buttons");
const votePeaceBtn = document.getElementById("vote-peace");
const voteWarBtn = document.getElementById("vote-war");
const peaceResultEl = document.getElementById("peace-result");
const peaceCloseBtn = document.getElementById("peace-close");
const endOverlay = document.getElementById("end-overlay");
const endTitle = document.getElementById("end-title");
const endMessage = document.getElementById("end-message");
const endBtn = document.getElementById("end-btn");

// --- SEEDED RANDOM ---
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- ISLAND SHAPE ---
function buildIsland() {
  const points = [];
  const numPoints = 80;
  for (let i = 0; i < numPoints; i++) {
    const angle = (i / numPoints) * Math.PI * 2;
    const noise =
      1 +
      0.12 * Math.sin(angle * 3 + 1) +
      0.08 * Math.cos(angle * 5 + 2) +
      0.05 * Math.sin(angle * 7 + 3) +
      0.06 * Math.cos(angle * 2 + 4);
    points.push({
      x: ISLAND_CX + Math.cos(angle) * ISLAND_RX * noise,
      y: ISLAND_CY + Math.sin(angle) * ISLAND_RY * noise,
    });
  }
  return { cx: ISLAND_CX, cy: ISLAND_CY, rx: ISLAND_RX, ry: ISLAND_RY, points };
}

function isOnIsland(wx, wy) {
  const pts = island.points;
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x, yi = pts[i].y;
    const xj = pts[j].x, yj = pts[j].y;
    if ((yi > wy) !== (yj > wy) && wx < ((xj - xi) * (wy - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function generateTrees() {
  trees = [];
  const rng = mulberry32(42);
  for (let i = 0; i < 80; i++) {
    const x = island.cx + (rng() - 0.5) * island.rx * 1.9;
    const y = island.cy + (rng() - 0.5) * island.ry * 1.9;
    if (!isOnIsland(x, y)) continue;
    if (Math.hypot(x - island.cx, y - island.cy) < 120) continue;
    let onBase = false;
    for (const key of GOD_KEYS) {
      const b = BASE_POSITIONS[key];
      if (Math.hypot(x - b.x, y - b.y) < 60) { onBase = true; break; }
    }
    if (onBase) continue;
    trees.push({ x, y, size: 8 + rng() * 12, dark: rng() > 0.5 });
  }

  // Dense forest clusters
  const forests = [
    { cx: ISLAND_CX - 600, cy: ISLAND_CY - 400 },
    { cx: ISLAND_CX + 500, cy: ISLAND_CY + 400 },
    { cx: ISLAND_CX - 400, cy: ISLAND_CY + 600 },
  ];
  for (const forest of forests) {
    const count = 25 + Math.floor(rng() * 6);
    for (let i = 0; i < count; i++) {
      const angle = rng() * Math.PI * 2;
      const dist = rng() * 200;
      const x = forest.cx + Math.cos(angle) * dist;
      const y = forest.cy + Math.sin(angle) * dist;
      if (!isOnIsland(x, y)) continue;
      let onBase = false;
      for (const key of GOD_KEYS) {
        const b = BASE_POSITIONS[key];
        if (Math.hypot(x - b.x, y - b.y) < 60) { onBase = true; break; }
      }
      if (onBase) continue;
      trees.push({ x, y, size: 12 + rng() * 10, dark: true });
    }
  }
}

// ============================
// THREE.JS SETUP
// ============================
let scene, camera, renderer;
let ambientLight, dirLight, hemiLight;
let oceanMesh, islandMesh, beachMesh;
let mountainMeshes = [];
let lakeMeshes = [];
let treeMeshes = [];
let baseMeshes = {};
let baseLabels = {};
let cpMeshes = [];
let playerMeshes = {};
let squadMeshPool = [];
let effectMeshes = [];

// Performance: shared geometries and materials for pooled objects
const sharedGeo = {
  squadSphere: null,
  shadow: null,
  cone: null,
  particle: null,
  battleFx: null,
  visualFx: null,
};
let frameCount = 0;
let lastCpHash = '';  // Track capture point changes
let minimapSized = false;

// Convert world coords to 3D: world X -> 3D X, world Y -> 3D Z
function w2x(wx) { return wx - WORLD_W / 2; }
function w2z(wy) { return wy - WORLD_H / 2; }

function initThreeJS() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d47a1);
  scene.fog = new THREE.Fog(0x0d47a1, 1800, 4000);

  camera = new THREE.PerspectiveCamera(50, 1, 10, 4200);
  camera.position.set(0, 1100, 900);
  camera.lookAt(0, 0, 0);

  // Detect mobile/tablet for lower quality settings
  const isMobile = /iPad|iPhone|iPod|Android/i.test(navigator.userAgent);
  renderer = new THREE.WebGLRenderer({ antialias: !isMobile });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
  threeContainer.appendChild(renderer.domElement);

  ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambientLight);

  dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
  dirLight.position.set(500, 1000, 300);
  scene.add(dirLight);

  hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x3a6b35, 0.3);
  scene.add(hemiLight);

  // Pre-allocate shared geometries (reused every frame)
  sharedGeo.squadSphere = new THREE.SphereGeometry(1, 8, 6);
  sharedGeo.shadow = new THREE.CircleGeometry(1, 8);
  sharedGeo.cone = new THREE.ConeGeometry(3, 8, 4);
  sharedGeo.particle = new THREE.SphereGeometry(1, 4, 3);
  sharedGeo.battleFx = new THREE.SphereGeometry(1, 6, 4);

  buildStars();
  buildOceanMesh();
  buildIslandMesh();
  buildBeachMesh();
  buildLakeMeshes();
  buildMountainMesh();
  buildTreeMeshes();
  buildBaseMeshes();

  resizeThree();
  setupPointerEvents();
}

// --- STARS & MOON ---
function buildStars() {
  const starMat = new THREE.SpriteMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
  });
  for (let i = 0; i < 150; i++) {
    const sprite = new THREE.Sprite(starMat.clone());
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.4; // upper hemisphere only
    const r = 3500 + Math.random() * 500;
    sprite.position.set(
      Math.sin(phi) * Math.cos(theta) * r,
      Math.cos(phi) * r,
      Math.sin(phi) * Math.sin(theta) * r
    );
    const size = 3 + Math.random() * 5;
    sprite.scale.set(size, size, 1);
    scene.add(sprite);
    starMeshes.push(sprite);
  }
  // Moon
  const moonGeo = new THREE.SphereGeometry(40, 12, 8);
  const moonMat = new THREE.MeshBasicMaterial({
    color: 0xffffee, transparent: true, opacity: 0,
  });
  moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonMesh.position.set(1500, 2500, -1500);
  scene.add(moonMesh);
}

// --- OCEAN ---
function buildOceanMesh() {
  const geo = new THREE.PlaneGeometry(9000, 9000, 64, 64);
  const mat = new THREE.MeshPhongMaterial({
    color: 0x1565c0,
    shininess: 80,
    transparent: true,
    opacity: 0.9,
  });
  oceanMesh = new THREE.Mesh(geo, mat);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.y = -2;
  // Store original vertex Y positions for wave animation
  const posAttr = oceanMesh.geometry.attributes.position;
  oceanMesh.userData.baseY = new Float32Array(posAttr.count);
  for (let i = 0; i < posAttr.count; i++) {
    oceanMesh.userData.baseY[i] = posAttr.getY(i);
  }
  scene.add(oceanMesh);
}

/** Animate capture point flags and crystals. */
function updateCapturePointAnimations() {
  const t = Date.now() * 0.001;
  for (const slot of cpSlots) {
    if (slot.flag) slot.flag.rotation.y = Math.sin(t * 3) * 0.3;
    if (slot.crystal) {
      slot.crystal.rotation.y = t * 1.5;
      slot.crystal.rotation.x = Math.sin(t * 0.7) * 0.3;
      // Use stored base Y to avoid drift
      if (slot.crystalBaseY === undefined) slot.crystalBaseY = slot.crystal.position.y;
      slot.crystal.position.y = slot.crystalBaseY + Math.sin(t * 2) * 3;
    }
  }
}

/** Animate ocean vertices each frame for wave effect. */
function updateOceanWaves() {
  if (!oceanMesh) return;
  const posAttr = oceanMesh.geometry.attributes.position;
  const baseY = oceanMesh.userData.baseY;
  const t = Date.now() * 0.001;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const wave = Math.sin(x * 0.008 + t * 1.2) * 3
               + Math.sin(z * 0.006 + t * 0.9) * 2
               + Math.sin((x + z) * 0.005 + t * 1.5) * 1.5;
    posAttr.setY(i, baseY[i] + wave);
  }
  posAttr.needsUpdate = true;
}

// Height zone color palettes for low-poly terrain
const TERRAIN_COLORS = {
  water:     [[ 0.08, 0.25, 0.50 ], [ 0.06, 0.20, 0.45 ]],
  sand:      [[ 0.91, 0.84, 0.64 ], [ 0.83, 0.75, 0.57 ], [ 0.80, 0.71, 0.49 ]],
  grassLow:  [[ 0.29, 0.55, 0.25 ], [ 0.35, 0.62, 0.30 ], [ 0.42, 0.69, 0.34 ]],
  grassHigh: [[ 0.24, 0.48, 0.21 ], [ 0.31, 0.55, 0.26 ], [ 0.18, 0.42, 0.17 ]],
  rock:      [[ 0.48, 0.48, 0.48 ], [ 0.55, 0.55, 0.47 ], [ 0.42, 0.42, 0.38 ]],
  snow:      [[ 0.92, 0.93, 0.96 ], [ 0.88, 0.88, 0.90 ], [ 0.96, 0.96, 0.98 ]],
};

/** Pick a random color from a zone palette. */
function pickZoneColor(zone, rng) {
  const palette = TERRAIN_COLORS[zone];
  return palette[Math.floor(rng() * palette.length)];
}

/** Get terrain height at a local plane position, including mountain peaks. */
function getTerrainHeight(wx, wz, rng) {
  if (!isOnIsland(wx, wz)) return -30;
  // Gentle rolling hills
  const hill = Math.sin(wx * 0.005) * 5
             + Math.sin(wz * 0.007 + 1) * 4
             + Math.sin((wx + wz) * 0.004) * 3;
  // Mountain contribution
  const mtn = getElevation(wx, wz) * 0.35;
  // Edge falloff
  const edge = getIslandEdgeDist(wx, wz);
  const edgeFactor = Math.min(1, edge * 5);
  return Math.max((hill + mtn) * edgeFactor + (rng() - 0.5) * 2, -1);
}

/** Get color zone based on height. */
function getHeightZone(h) {
  if (h < -5) return 'water';
  if (h < 1) return 'sand';
  if (h < 15) return 'grassLow';
  if (h < 40) return 'grassHigh';
  if (h < 70) return 'rock';
  return 'snow';
}

// --- ISLAND TERRAIN (low-poly with vertex colors per face) ---
function buildIslandMesh() {
  const planeSize = Math.max(ISLAND_RX, ISLAND_RY) * 2.5;
  const segs = 80;
  let geo = new THREE.PlaneGeometry(planeSize, planeSize, segs, segs);
  const posAttr = geo.attributes.position;
  const rng = mulberry32(777);

  // Displace vertices by terrain height
  for (let i = 0; i < posAttr.count; i++) {
    const lx = posAttr.getX(i);
    const lz = posAttr.getY(i);
    const wx = lx + ISLAND_CX;
    const wz = -lz + ISLAND_CY;
    const h = getTerrainHeight(wx, wz, rng);
    posAttr.setZ(i, h);
  }

  // Convert to non-indexed for flat faceted look
  geo = geo.toNonIndexed();
  geo.computeVertexNormals();

  // Per-face vertex colors (every 3 verts = 1 triangle)
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const rng2 = mulberry32(888);
  for (let f = 0; f < pos.count; f += 3) {
    // Average height of face
    const h = (pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2)) / 3;
    const zone = getHeightZone(h);
    const col = pickZoneColor(zone, rng2);
    // Small lightness variation per face
    const vary = (rng2() - 0.5) * 0.04;
    for (let v = 0; v < 3; v++) {
      colors[(f + v) * 3] = col[0] + vary;
      colors[(f + v) * 3 + 1] = col[1] + vary;
      colors[(f + v) * 3 + 2] = col[2] + vary;
    }
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const mat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
  });
  islandMesh = new THREE.Mesh(geo, mat);
  islandMesh.rotation.x = -Math.PI / 2;
  islandMesh.position.set(w2x(ISLAND_CX), 8, w2z(ISLAND_CY));
  scene.add(islandMesh);
}

/** Get approximate distance from point to island edge (0=edge, 1=center). */
function getIslandEdgeDist(wx, wy) {
  const dx = (wx - ISLAND_CX) / ISLAND_RX;
  const dy = (wy - ISLAND_CY) / ISLAND_RY;
  const d = Math.sqrt(dx * dx + dy * dy);
  return Math.max(0, 1 - d);
}

// --- BEACH ---
function buildBeachMesh() {
  const shape = new THREE.Shape();
  const pts = island.points;
  const scale = 1.04;
  const cx = island.cx, cy = island.cy;
  const bpts = pts.map(p => ({
    x: cx + (p.x - cx) * scale,
    y: cy + (p.y - cy) * scale,
  }));
  shape.moveTo(w2x(bpts[0].x), -w2z(bpts[0].y));
  for (let i = 1; i < bpts.length; i++) {
    shape.lineTo(w2x(bpts[i].x), -w2z(bpts[i].y));
  }
  shape.closePath();

  const extrudeSettings = { depth: 10, bevelEnabled: false };
  const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  const mat = new THREE.MeshPhongMaterial({ color: 0xdda15e });
  beachMesh = new THREE.Mesh(geo, mat);
  beachMesh.rotation.x = -Math.PI / 2;
  beachMesh.position.y = -25;
  scene.add(beachMesh);
}

// --- LAKES ---
function buildLakeMeshes() {
  const lakes = [
    { x: ISLAND_CX - 350, y: ISLAND_CY + 150, r: 80 },
    { x: ISLAND_CX + 300, y: ISLAND_CY - 250, r: 60 },
  ];
  lakeMeshes = [];
  for (const lake of lakes) {
    const geo = new THREE.CircleGeometry(lake.r, 24);
    const mat = new THREE.MeshPhongMaterial({
      color: 0x2196f3,
      transparent: true,
      opacity: 0.7,
      shininess: 100,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(w2x(lake.x), 12, w2z(lake.y));
    scene.add(mesh);
    lakeMeshes.push(mesh);
  }
}

// --- MOUNTAIN RANGE ---
// Mountain peak data (world coords + dimensions for elevation calc)
const MOUNTAIN_PEAKS = [
  { dx: -450, dy: -120, scale: 0.7 },
  { dx: -220, dy: 30,   scale: 1.0 },
  { dx: 0,    dy: -50,  scale: 0.9 },
  { dx: 180,  dy: 60,   scale: 0.65 },
  { dx: 380,  dy: -30,  scale: 0.85 },
  { dx: 550,  dy: 50,   scale: 0.55 },
];
const MOUNTAIN_RANGE_CX = ISLAND_CX;
const MOUNTAIN_RANGE_CY = ISLAND_CY - ISLAND_RY * 0.05;
const MOUNTAIN_BASE_R = 200;
const MOUNTAIN_BASE_H = 300;

// Precomputed peak positions in world coords
const mountainPeakData = MOUNTAIN_PEAKS.map(p => ({
  wx: MOUNTAIN_RANGE_CX + p.dx,
  wy: MOUNTAIN_RANGE_CY + p.dy,
  radius: MOUNTAIN_BASE_R * p.scale,
  height: MOUNTAIN_BASE_H * p.scale,
}));

/** Returns ground elevation at world position (wx, wy). */
function getElevation(wx, wy) {
  let elev = 0;
  for (const pk of mountainPeakData) {
    const dist = Math.hypot(wx - pk.wx, wy - pk.wy);
    if (dist < pk.radius) {
      const t = 1 - dist / pk.radius;
      const h = pk.height * t * t;
      if (h > elev) elev = h;
    }
  }
  return elev;
}

/** Build a smooth low-poly mountain cone with vertex colors for snow. */
function buildLowPolyMountain(baseR, height, seed) {
  // Use a cone with enough segments for low-poly feel, gentle vertex noise
  const radialSegs = 8;
  const heightSegs = 4;
  const geo = new THREE.ConeGeometry(baseR, height, radialSegs, heightSegs);
  const posAttr = geo.attributes.position;
  const rng = mulberry32(seed);
  const colors = [];

  for (let i = 0; i < posAttr.count; i++) {
    let x = posAttr.getX(i);
    let y = posAttr.getY(i);
    let z = posAttr.getZ(i);
    // Add gentle noise to non-tip vertices for organic look
    const heightRatio = (y + height / 2) / height; // 0=base, 1=tip
    if (heightRatio < 0.95) {
      const noiseScale = baseR * 0.12 * (1 - heightRatio);
      x += (rng() - 0.5) * noiseScale;
      z += (rng() - 0.5) * noiseScale;
      y += (rng() - 0.5) * height * 0.04;
    }
    posAttr.setXYZ(i, x, y, z);
    // Vertex colors: snow on top, grey-rock mid, dark base
    if (heightRatio > 0.65) {
      colors.push(0.92, 0.93, 0.96);
    } else if (heightRatio > 0.35) {
      colors.push(0.48, 0.45, 0.52);
    } else {
      colors.push(0.38, 0.36, 0.42);
    }
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildMountainMesh() {
  mountainMeshes = [];
  let seed = 100;
  for (const peak of MOUNTAIN_PEAKS) {
    const px = MOUNTAIN_RANGE_CX + peak.dx;
    const py = MOUNTAIN_RANGE_CY + peak.dy;
    const baseR = MOUNTAIN_BASE_R * peak.scale;
    const height = MOUNTAIN_BASE_H * peak.scale;

    const geo = buildLowPolyMountain(baseR, height, seed++);
    const mat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(w2x(px), height / 2 + 10, w2z(py));
    scene.add(mesh);
    mountainMeshes.push(mesh);
  }
}

// --- TREES ---
let treeCanopyMats = { dark: null, light: null };

// Season color palettes for trees and ground
const SEASON_COLORS = {
  spring: { dark: 0x4caf50, light: 0x81c784, ground: 0x588157 },
  summer: { dark: 0x2e7d32, light: 0x388e3c, ground: 0x4a7c45 },
  autumn: { dark: 0xbf360c, light: 0xe65100, ground: 0x7a6842 },
  winter: { dark: 0x607d8b, light: 0x90a4ae, ground: 0x6b7b5e },
};
let currentSeasonId = null;

function buildTreeMeshes() {
  // Materials — use Lambert for better perf on mobile
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5d4037 });
  treeCanopyMats.dark = new THREE.MeshLambertMaterial({ color: 0x2e7d32, flatShading: true });
  treeCanopyMats.light = new THREE.MeshLambertMaterial({ color: 0x43a047, flatShading: true });
  const trunkGeo = new THREE.CylinderGeometry(1, 1.8, 1, 5);
  // Layered pine cone geometries (non-indexed for faceted look)
  const pineLayerGeo = new THREE.ConeGeometry(1, 1, 6).toNonIndexed();

  const rng = mulberry32(99);
  for (const tree of trees) {
    const mat = tree.dark ? treeCanopyMats.dark : treeCanopyMats.light;
    const tx = w2x(tree.x);
    const tz = w2z(tree.y);
    const s = tree.size;

    // Trunk
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    const trunkH = s * 0.5;
    trunk.scale.set(1.2, trunkH, 1.2);
    trunk.position.set(tx, trunkH * 0.5 + 10, tz);
    scene.add(trunk);

    // 3 layered pine cone tiers, each smaller and offset up
    const layers = [];
    for (let i = 0; i < 3; i++) {
      const layer = new THREE.Mesh(pineLayerGeo, mat);
      const tierScale = 1 - i * 0.25;
      const layerW = s * tierScale * 0.9;
      const layerH = s * tierScale * 0.8;
      layer.scale.set(layerW, layerH, layerW);
      const yPos = trunkH + i * s * 0.3 + s * 0.2 + 10;
      layer.position.set(tx, yPos, tz);
      layer.rotation.y = rng() * Math.PI * 2;
      scene.add(layer);
      layers.push(layer);
    }
    treeMeshes.push({ trunk, layers });
  }
}

function updateSeasonVisuals() {
  if (!serverSeason || !serverSeason.id) return;
  if (serverSeason.id === currentSeasonId) return;
  currentSeasonId = serverSeason.id;

  const colors = SEASON_COLORS[currentSeasonId] || SEASON_COLORS.summer;
  if (treeCanopyMats.dark) treeCanopyMats.dark.color.setHex(colors.dark);
  if (treeCanopyMats.light) treeCanopyMats.light.color.setHex(colors.light);
  if (islandMesh) islandMesh.material.color.setHex(colors.ground);

  // Seasonal particles state
  seasonalParticleTimer = 0;
}

// --- BASES ---
function buildBaseMeshes() {
  for (const key of GOD_KEYS) {
    const base = BASE_POSITIONS[key];
    const god = GODS[key];

    const geo = new THREE.CylinderGeometry(40, 44, 15, 16);
    const mat = new THREE.MeshPhongMaterial({
      color: god.hex,
      transparent: true,
      opacity: 0.6,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(w2x(base.x), 17, w2z(base.y));
    scene.add(mesh);

    const ringGeo = new THREE.TorusGeometry(42, 2, 8, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: god.hex });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(w2x(base.x), 12, w2z(base.y));
    scene.add(ring);

    // Beacon pillar — wider cone with additive blending
    const pillarGeo = new THREE.ConeGeometry(12, 120, 8);
    const pillarMat = new THREE.MeshBasicMaterial({
      color: god.hex,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(w2x(base.x), 70, w2z(base.y));
    scene.add(pillar);

    // Elemental decorations
    const decos = buildBaseDecorations(key, base, god);
    baseMeshes[key] = { platform: mesh, ring, pillar, decos };

    const baseLabel = makeTextSprite(god.icon + ' ' + god.name, god.color, 26);
    baseLabel.position.set(w2x(base.x), 140, w2z(base.y));
    scene.add(baseLabel);
    baseLabels[key] = baseLabel;
  }
}

/** Build element-specific decorations around each base. */
function buildBaseDecorations(godKey, base, god) {
  const bx = w2x(base.x);
  const bz = w2z(base.y);
  const meshes = [];

  switch (godKey) {
    case 'fire': {
      // 4 torch pillars around base
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2;
        const tx = bx + Math.cos(angle) * 52;
        const tz = bz + Math.sin(angle) * 52;
        const torchGeo = new THREE.ConeGeometry(3, 20, 5);
        const torchMat = new THREE.MeshPhongMaterial({ color: 0xff4500, emissive: 0xff2200, emissiveIntensity: 0.5 });
        const torch = new THREE.Mesh(torchGeo, torchMat);
        torch.position.set(tx, 25, tz);
        scene.add(torch);
        meshes.push(torch);
      }
      break;
    }
    case 'water': {
      // Water ring moat
      const moatGeo = new THREE.TorusGeometry(55, 4, 8, 24);
      const moatMat = new THREE.MeshPhongMaterial({ color: 0x2196f3, transparent: true, opacity: 0.5 });
      const moat = new THREE.Mesh(moatGeo, moatMat);
      moat.rotation.x = -Math.PI / 2;
      moat.position.set(bx, 11, bz);
      scene.add(moat);
      meshes.push(moat);
      break;
    }
    case 'plant': {
      // Ring of small trees
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const tx = bx + Math.cos(angle) * 55;
        const tz = bz + Math.sin(angle) * 55;
        const tGeo = new THREE.ConeGeometry(5, 18, 5);
        const tMat = new THREE.MeshPhongMaterial({ color: 0x2e7d32, flatShading: true });
        const t = new THREE.Mesh(tGeo, tMat);
        t.position.set(tx, 20, tz);
        scene.add(t);
        meshes.push(t);
      }
      break;
    }
    case 'electricity': {
      // Lightning rod spikes
      for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2 + 0.5;
        const tx = bx + Math.cos(angle) * 48;
        const tz = bz + Math.sin(angle) * 48;
        const rodGeo = new THREE.CylinderGeometry(0.5, 2, 40, 4);
        const rodMat = new THREE.MeshPhongMaterial({ color: 0xffd54f, emissive: 0xffd54f, emissiveIntensity: 0.3 });
        const rod = new THREE.Mesh(rodGeo, rodMat);
        rod.position.set(tx, 30, tz);
        scene.add(rod);
        meshes.push(rod);
      }
      break;
    }
    case 'spirit': {
      // Floating orbs orbiting the base (updated in game loop)
      for (let i = 0; i < 5; i++) {
        const orbGeo = new THREE.SphereGeometry(3, 6, 4);
        const orbMat = new THREE.MeshBasicMaterial({
          color: 0xb388ff, transparent: true, opacity: 0.5,
          blending: THREE.AdditiveBlending, depthWrite: false,
        });
        const orb = new THREE.Mesh(orbGeo, orbMat);
        orb.userData.orbitIndex = i;
        orb.userData.baseX = bx;
        orb.userData.baseZ = bz;
        scene.add(orb);
        meshes.push(orb);
      }
      break;
    }
    case 'air': {
      // Spinning disc particles
      for (let i = 0; i < 4; i++) {
        const discGeo = new THREE.CircleGeometry(6, 8);
        const discMat = new THREE.MeshBasicMaterial({
          color: 0xb0bec5, transparent: true, opacity: 0.3, side: THREE.DoubleSide,
        });
        const disc = new THREE.Mesh(discGeo, discMat);
        disc.userData.orbitIndex = i;
        disc.userData.baseX = bx;
        disc.userData.baseZ = bz;
        scene.add(disc);
        meshes.push(disc);
      }
      break;
    }
  }
  return meshes;
}

/** Animate elemental base decorations each frame. */
function updateBaseDecorations() {
  const t = Date.now() * 0.001;
  for (const key of GOD_KEYS) {
    const bm = baseMeshes[key];
    if (!bm || !bm.decos) continue;
    if (key === 'spirit') {
      for (const orb of bm.decos) {
        const i = orb.userData.orbitIndex;
        const angle = t * 0.8 + (i / 5) * Math.PI * 2;
        orb.position.set(
          orb.userData.baseX + Math.cos(angle) * 50,
          30 + Math.sin(t * 1.5 + i) * 8,
          orb.userData.baseZ + Math.sin(angle) * 50
        );
      }
    }
    if (key === 'air') {
      for (const disc of bm.decos) {
        const i = disc.userData.orbitIndex;
        const angle = t * 1.2 + (i / 4) * Math.PI * 2;
        disc.position.set(
          disc.userData.baseX + Math.cos(angle) * 45,
          20 + Math.sin(t * 2 + i * 2) * 10,
          disc.userData.baseZ + Math.sin(angle) * 45
        );
        disc.rotation.x = t + i;
        disc.rotation.y = t * 0.5 + i;
      }
    }
  }
}

// --- DYNAMIC MESHES ---
/** Create a god-specific body geometry for visual distinction. */
function createGodBodyGeo(godKey) {
  switch (godKey) {
    case 'fire': {
      // Flame teardrop: lathe geometry
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        const r = Math.sin(t * Math.PI) * PLAYER_RADIUS * (1 - t * 0.3);
        pts.push(new THREE.Vector2(r, t * PLAYER_RADIUS * 2.2 - PLAYER_RADIUS));
      }
      pts.push(new THREE.Vector2(0, PLAYER_RADIUS * 1.3));
      return new THREE.LatheGeometry(pts, 10);
    }
    case 'water': {
      // Water droplet: vertically squished sphere
      const geo = new THREE.SphereGeometry(PLAYER_RADIUS, 12, 10);
      geo.scale(1, 0.7, 1);
      return geo;
    }
    case 'electricity': {
      // Spiky star: octahedron with displaced vertices
      const geo = new THREE.OctahedronGeometry(PLAYER_RADIUS, 1);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const len = Math.sqrt(pos.getX(i) ** 2 + pos.getY(i) ** 2 + pos.getZ(i) ** 2);
        if (len > 0) {
          const spike = (i % 3 === 0) ? 1.4 : 0.85;
          pos.setXYZ(i, pos.getX(i) / len * PLAYER_RADIUS * spike,
                        pos.getY(i) / len * PLAYER_RADIUS * spike,
                        pos.getZ(i) / len * PLAYER_RADIUS * spike);
        }
      }
      geo.computeVertexNormals();
      return geo;
    }
    case 'spirit': {
      // Translucent orb — same sphere, material handles transparency
      return new THREE.SphereGeometry(PLAYER_RADIUS, 12, 10);
    }
    case 'plant': {
      // Organic: dodecahedron
      return new THREE.DodecahedronGeometry(PLAYER_RADIUS, 0);
    }
    case 'air': {
      // Wispy: flattened wide sphere
      const geo = new THREE.SphereGeometry(PLAYER_RADIUS, 12, 10);
      geo.scale(1.3, 0.6, 1.3);
      return geo;
    }
    default:
      return new THREE.SphereGeometry(PLAYER_RADIUS, 12, 10);
  }
}

function getOrCreatePlayerMesh(godKey) {
  if (playerMeshes[godKey]) return playerMeshes[godKey];

  const god = GODS[godKey];
  const bodyGeo = createGodBodyGeo(godKey);
  const isSpirit = godKey === 'spirit';
  const bodyMat = new THREE.MeshPhongMaterial({
    color: god.hex,
    emissive: god.hex,
    emissiveIntensity: isSpirit ? 0.4 : 0.2,
    transparent: isSpirit,
    opacity: isSpirit ? 0.6 : 1.0,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);

  const haloGeo = new THREE.TorusGeometry(PLAYER_RADIUS + 4, 1.5, 8, 16);
  const haloMat = new THREE.MeshBasicMaterial({ color: god.hex });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = PLAYER_RADIUS * 0.6;

  const group = new THREE.Group();
  group.add(body);
  group.add(halo);

  // Ground selection ring for current player
  const selectGeo = new THREE.TorusGeometry(PLAYER_RADIUS * 1.2, 1.5, 6, 24);
  const selectMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
  const selectRing = new THREE.Mesh(selectGeo, selectMat);
  selectRing.rotation.x = -Math.PI / 2;
  selectRing.position.y = -PLAYER_RADIUS + 12;
  group.add(selectRing);

  const shadowGeo = new THREE.CircleGeometry(PLAYER_RADIUS * 0.8, 12);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.3,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -PLAYER_RADIUS + 11;
  group.add(shadow);

  const nameSprite = makeTextSprite(god.icon + ' ' + god.name, god.color, 24);
  nameSprite.position.set(0, PLAYER_RADIUS + 15, 0);
  group.add(nameSprite);

  scene.add(group);
  playerMeshes[godKey] = group;
  return group;
}

function cleanupPlayerMeshes() {
  const activeGods = new Set(serverPlayers.map(p => p.godKey));
  for (const key of Object.keys(playerMeshes)) {
    if (!activeGods.has(key)) {
      scene.remove(playerMeshes[key]);
      delete playerMeshes[key];
    }
  }
}

function makeTextSprite(text, color, fontSize) {
  fontSize = fontSize || 28;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 256;
  canvas.height = 64;
  ctx.font = 'bold ' + fontSize + 'px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 3;
  ctx.strokeText(text, 128, 32);
  ctx.fillStyle = color || '#ffffff';
  ctx.fillText(text, 128, 32);
  const texture = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(60, 15, 1);
  // Store canvas ref for reuse
  sprite.userData.canvas = canvas;
  sprite.userData.ctx = ctx;
  return sprite;
}

// Update an existing sprite's text without creating new canvas/texture/material
function updateSpriteText(sprite, text, color, fontSize) {
  fontSize = fontSize || 28;
  const canvas = sprite.userData.canvas;
  const ctx = sprite.userData.ctx;
  if (!canvas || !ctx) return;
  ctx.clearRect(0, 0, 256, 64);
  ctx.font = 'bold ' + fontSize + 'px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 3;
  ctx.strokeText(text, 128, 32);
  ctx.fillStyle = color || '#ffffff';
  ctx.fillText(text, 128, 32);
  sprite.material.map.needsUpdate = true;
}

// Squad mesh pool: reuse mesh objects instead of recreating every frame
let squadPool = [];  // { sphere, shadow, label, cone, inUse }
let squadPoolIdx = 0;

function getSquadSlot() {
  if (squadPoolIdx < squadPool.length) {
    const slot = squadPool[squadPoolIdx];
    slot.sphere.visible = true;
    slot.shadow.visible = true;
    slot.label.visible = true;
    slot.cone.visible = false;
    squadPoolIdx++;
    return slot;
  }
  // Create new slot
  const sphereMat = new THREE.MeshPhongMaterial({ color: 0x888888, emissive: 0x888888, emissiveIntensity: 0.15 });
  const sphere = new THREE.Mesh(sharedGeo.squadSphere, sphereMat);
  scene.add(sphere);

  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.2 });
  const shadow = new THREE.Mesh(sharedGeo.shadow, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  const label = makeTextSprite('', '#fff', 32);
  scene.add(label);

  const coneMat = new THREE.MeshBasicMaterial({ color: 0x888888, transparent: true, opacity: 0.7 });
  const cone = new THREE.Mesh(sharedGeo.cone, coneMat);
  cone.rotation.z = -Math.PI / 2;
  cone.visible = false;
  scene.add(cone);

  const slot = { sphere, shadow, label, cone, lastLabel: '' };
  squadPool.push(slot);
  squadPoolIdx++;
  return slot;
}

function updateSquadMeshes() {
  squadPoolIdx = 0;
  for (const sq of serverSquads) {
    const god = GODS[sq.owner];
    const color = god ? god.hex : 0x888888;
    const colorStr = god ? god.color : '#888';
    const sqElev = getElevation(sq.x, sq.y);
    const radius = 6 + Math.min(sq.count, 20) * 0.3;
    const baseY = 18 + sqElev + Math.sin(Date.now() * 0.005 + sq.x) * 2;
    const slot = getSquadSlot();

    // Sphere — scale with animal-specific proportions
    const animalScale = ANIMAL_SQUAD_SCALE[sq.animal] || { x: 1, y: 1, z: 1 };
    slot.sphere.scale.set(radius * animalScale.x, radius * animalScale.y, radius * animalScale.z);
    slot.sphere.material.color.set(color);
    slot.sphere.material.emissive.set(color);
    slot.sphere.position.set(w2x(sq.x), baseY, w2z(sq.y));

    // Shadow
    const shR = 8 + Math.min(sq.count, 20) * 0.4;
    slot.shadow.scale.set(shR, shR, 1);
    slot.shadow.position.set(w2x(sq.x), 11 + sqElev, w2z(sq.y));

    // Label — only update texture when text changes
    const animal = ANIMALS[sq.animal];
    const labelText = (animal ? animal.icon + ' ' : '') + sq.count;
    if (slot.lastLabel !== labelText + colorStr) {
      updateSpriteText(slot.label, labelText, colorStr, 32);
      slot.lastLabel = labelText + colorStr;
    }
    slot.label.position.set(w2x(sq.x), baseY + radius + 12, w2z(sq.y));

    // Direction cone
    const dx = sq.targetX - sq.x;
    const dy = sq.targetY - sq.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 10) {
      const angle = Math.atan2(dx, -dy);
      slot.cone.visible = true;
      slot.cone.material.color.set(color);
      slot.cone.rotation.y = angle;
      const od = radius + 6;
      slot.cone.position.set(w2x(sq.x) + Math.sin(angle) * od, baseY, w2z(sq.y) - Math.cos(angle) * od);
    }
  }
  // Hide unused pool slots
  for (let i = squadPoolIdx; i < squadPool.length; i++) {
    squadPool[i].sphere.visible = false;
    squadPool[i].shadow.visible = false;
    squadPool[i].label.visible = false;
    squadPool[i].cone.visible = false;
  }
}

// --- CAPTURE POINT MESHES ---
// Built once, updated only when ownership changes
let cpMeshPool = [];
let cpSlots = [];  // { territory, ring, pole, flag, nameLabel, bonusLabel, lastOwner }

function buildCapturePointMeshes() {
  for (const m of cpMeshPool) { scene.remove(m); }
  cpMeshPool = [];
  cpSlots = [];
  for (const cp of serverCapturePoints) {
    const oc = cp.owner && GODS[cp.owner] ? GODS[cp.owner].hex : 0x888888;
    const cpElev = getElevation(cp.x, cp.y);
    // Territory circle — more visible
    const tGeo = new THREE.CircleGeometry(80, 16);
    const tMat = new THREE.MeshBasicMaterial({ color: oc, transparent: true, opacity: cp.owner ? 0.3 : 0.15 });
    const terr = new THREE.Mesh(tGeo, tMat);
    terr.rotation.x = -Math.PI / 2;
    terr.position.set(w2x(cp.x), 11 + cpElev, w2z(cp.y));
    scene.add(terr); cpMeshPool.push(terr);
    // Border ring
    const rGeo = new THREE.TorusGeometry(80, 2.5, 6, 24);
    const rMat = new THREE.MeshBasicMaterial({ color: oc, transparent: true, opacity: 0.6 });
    const ring = new THREE.Mesh(rGeo, rMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(w2x(cp.x), 11.5 + cpElev, w2z(cp.y));
    scene.add(ring); cpMeshPool.push(ring);
    // Thicker pole
    const pGeo = new THREE.CylinderGeometry(2.5, 2.5, 55, 6);
    const pMat = new THREE.MeshPhongMaterial({ color: 0x8d6e63 });
    const pole = new THREE.Mesh(pGeo, pMat);
    pole.position.set(w2x(cp.x), 37 + cpElev, w2z(cp.y));
    scene.add(pole); cpMeshPool.push(pole);
    // Flag (animated in game loop)
    const fGeo = new THREE.PlaneGeometry(24, 14);
    const fMat = new THREE.MeshBasicMaterial({ color: oc, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    const flag = new THREE.Mesh(fGeo, fMat);
    flag.position.set(w2x(cp.x) + 13, 58 + cpElev, w2z(cp.y));
    scene.add(flag); cpMeshPool.push(flag);
    // Floating crystal above pole
    const cGeo = new THREE.OctahedronGeometry(8, 0);
    const cMat = new THREE.MeshPhongMaterial({
      color: oc, emissive: oc, emissiveIntensity: 0.3,
      transparent: true, opacity: 0.8,
    });
    const crystal = new THREE.Mesh(cGeo, cMat);
    crystal.position.set(w2x(cp.x), 72 + cpElev, w2z(cp.y));
    scene.add(crystal); cpMeshPool.push(crystal);
    // Name label
    const nLabel = makeTextSprite(cp.name, '#ffffff', 24);
    nLabel.position.set(w2x(cp.x), 90 + cpElev, w2z(cp.y));
    scene.add(nLabel); cpMeshPool.push(nLabel);
    // Bonus label
    const bLabel = makeTextSprite('+' + cp.troopBonus + ' troops  +' + cp.goldBonus + ' gold', '#ffd54f', 20);
    bLabel.position.set(w2x(cp.x), 82 + cpElev, w2z(cp.y));
    scene.add(bLabel); cpMeshPool.push(bLabel);

    cpSlots.push({ territory: terr, ring, flag, crystal, lastOwner: cp.owner || '' });
  }
}

function updateCapturePointMeshes() {
  // Hash current ownership to detect changes
  const hash = serverCapturePoints.map(cp => cp.owner || '').join(',');
  if (hash === lastCpHash && cpSlots.length > 0) return;
  lastCpHash = hash;

  if (cpSlots.length !== serverCapturePoints.length) {
    buildCapturePointMeshes();
    return;
  }
  // Just update colors for ownership changes
  for (let i = 0; i < serverCapturePoints.length; i++) {
    const cp = serverCapturePoints[i];
    const slot = cpSlots[i];
    const newOwner = cp.owner || '';
    if (slot.lastOwner === newOwner) continue;
    slot.lastOwner = newOwner;
    const oc = cp.owner && GODS[cp.owner] ? GODS[cp.owner].hex : 0x888888;
    slot.territory.material.color.set(oc);
    slot.territory.material.opacity = cp.owner ? 0.3 : 0.15;
    slot.ring.material.color.set(oc);
    slot.flag.material.color.set(oc);
    if (slot.crystal) {
      slot.crystal.material.color.set(oc);
      slot.crystal.material.emissive.set(oc);
    }
  }
}

// --- EFFECT MESHES ---
let fxMeshPool = [];
let fxPoolIdx = 0;

function getFxMesh() {
  if (fxPoolIdx < fxMeshPool.length) {
    fxMeshPool[fxPoolIdx].visible = true;
    return fxMeshPool[fxPoolIdx++];
  }
  const mat = new THREE.MeshBasicMaterial({ color: 0xff4444, transparent: true, opacity: 0.6 });
  const mesh = new THREE.Mesh(sharedGeo.battleFx, mat);
  scene.add(mesh);
  fxMeshPool.push(mesh);
  fxPoolIdx++;
  return mesh;
}

const FX_COLORS = {
  fire: 0xff4500, wave: 0x4fc3f7, tornado: 0xb0bec5,
  lightning: 0xffd54f, shield: 0xb388ff, shield_block: 0xb388ff, overgrowth: 0x66bb6a,
  volcano: 0xff4500, flood: 0x4fc3f7, eclipse: 0x1a1a2e, meteor: 0xff6600,
};

function updateEffectMeshes() {
  fxPoolIdx = 0;

  for (const fx of battleEffects) {
    const mesh = getFxMesh();
    if (fx.isShockwave) {
      // Expanding flat ring
      const s = 5 + (1 - fx.life) * 40;
      mesh.scale.set(s, 1, s);
      mesh.material.color.set(0xffffff);
      mesh.material.opacity = fx.life * 0.5;
      mesh.position.set(w2x(fx.x), 13, w2z(fx.y));
    } else {
      // Flash sphere
      const s = 10 + (1 - fx.life) * 15;
      mesh.scale.set(s, s, s);
      mesh.material.color.set(0xff4444);
      mesh.material.opacity = fx.life * 0.6;
      mesh.position.set(w2x(fx.x), 30 + (1 - fx.life) * 20, w2z(fx.y));
    }
  }

  for (const fx of visualEffects) {
    const color = FX_COLORS[fx.kind] || 0xffffff;
    const progress = 1 - fx.life;
    if (fx.kind === 'tornado') {
      // Rotating cone that grows
      const mesh = getFxMesh();
      const s = 15 + progress * 25;
      mesh.scale.set(s * 0.5, s * 1.5, s * 0.5);
      mesh.material.color.set(color);
      mesh.material.opacity = fx.life * 0.5;
      mesh.rotation.y = Date.now() * 0.01;
      mesh.position.set(w2x(fx.x), 20 + progress * 60, w2z(fx.y));
    } else if (fx.kind === 'wave' || fx.kind === 'flood') {
      // Expanding flat ring on ground
      const mesh = getFxMesh();
      const s = 10 + progress * 80;
      mesh.scale.set(s, 2, s);
      mesh.material.color.set(color);
      mesh.material.opacity = fx.life * 0.4;
      mesh.position.set(w2x(fx.x), 15, w2z(fx.y));
    } else if (fx.kind === 'lightning') {
      // Bright vertical bolt from sky
      const mesh = getFxMesh();
      mesh.scale.set(3, 80 + progress * 40, 3);
      mesh.material.color.set(0xffffff);
      mesh.material.opacity = fx.life * 0.9;
      mesh.position.set(w2x(fx.x), 60, w2z(fx.y));
      // Secondary glow
      const glow = getFxMesh();
      const gs = 10 + progress * 20;
      glow.scale.set(gs, gs, gs);
      glow.material.color.set(color);
      glow.material.opacity = fx.life * 0.4;
      glow.position.set(w2x(fx.x), 15, w2z(fx.y));
    } else if (fx.kind === 'fire' || fx.kind === 'volcano') {
      // Upward burst particles
      for (let i = 0; i < 3; i++) {
        const mesh = getFxMesh();
        const s = 5 + progress * 10;
        mesh.scale.set(s, s, s);
        mesh.material.color.set(i === 0 ? 0xff4500 : 0xff8800);
        mesh.material.opacity = fx.life * 0.6;
        mesh.position.set(
          w2x(fx.x) + Math.sin(Date.now() * 0.01 + i * 2) * 10,
          20 + progress * 60 + i * 15,
          w2z(fx.y) + Math.cos(Date.now() * 0.01 + i * 2) * 10
        );
      }
    } else if (fx.kind === 'shield' || fx.kind === 'shield_block') {
      // Dome shape
      const mesh = getFxMesh();
      const s = 30 + progress * 15;
      mesh.scale.set(s, s * 0.6, s);
      mesh.material.color.set(color);
      mesh.material.opacity = fx.life * 0.3;
      mesh.position.set(w2x(fx.x), 25, w2z(fx.y));
    } else if (fx.kind === 'overgrowth') {
      // Green expanding ring
      const mesh = getFxMesh();
      const s = 10 + progress * 60;
      mesh.scale.set(s, 3, s);
      mesh.material.color.set(color);
      mesh.material.opacity = fx.life * 0.4;
      mesh.position.set(w2x(fx.x), 12, w2z(fx.y));
    } else {
      // Default: expanding sphere
      const mesh = getFxMesh();
      const s = 20 + progress * 30;
      mesh.scale.set(s, s, s);
      mesh.material.color.set(color);
      mesh.material.opacity = fx.life * 0.5;
      mesh.position.set(w2x(fx.x), 30 + progress * 40, w2z(fx.y));
    }
  }

  for (const p of battleParticles) {
    const mesh = getFxMesh();
    const pElev = getElevation(p.x, p.y);
    const pSize = (p.size || 2);
    const s = pSize + p.life * pSize;
    mesh.scale.set(s, s, s);
    mesh.material.color.set(p.color);
    mesh.material.opacity = p.life * 0.8;
    mesh.position.set(w2x(p.x), 18 + pElev + (1 - p.life) * 25, w2z(p.y));
  }

  // Weather particles also rendered in the fx pool
  renderWeatherFx();

  // Hide unused pool meshes
  for (let i = fxPoolIdx; i < fxMeshPool.length; i++) {
    fxMeshPool[i].visible = false;
  }
}

/** Render weather particles into the fx mesh pool. Called from updateEffectMeshes. */
function renderWeatherFx() {
  for (const wp of weatherParticles) {
    const mesh = getFxMesh();
    if (wp.type === 'rain') {
      mesh.scale.set(0.5, 4, 0.5);
      mesh.material.color.set(0x6699cc);
      mesh.material.opacity = wp.life * 0.4;
    } else if (wp.type === 'wind') {
      mesh.scale.set(3, 0.5, 0.5);
      mesh.material.color.set(0xcccccc);
      mesh.material.opacity = wp.life * 0.3;
    } else if (wp.type === 'growth') {
      mesh.scale.set(2, 2, 2);
      mesh.material.color.set(0x66bb6a);
      mesh.material.opacity = wp.life * 0.5;
    } else {
      mesh.scale.set(1, 1, 1);
      mesh.material.color.set(0xffffff);
      mesh.material.opacity = wp.life * 0.3;
    }
    mesh.position.set(wp.x, wp.y, wp.z);
  }
}

// --- DAY/NIGHT VISUALS ---
function updateDayNightVisuals() {
  const phase = serverDayPhase;
  const totalDarkness = Math.sin(phase * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5;

  const dayR = 0x87 / 255, dayG = 0xce / 255, dayB = 0xeb / 255;
  const nightR = 0x0a / 255, nightG = 0x0a / 255, nightB = 0x2e / 255;
  const r = dayR + (nightR - dayR) * totalDarkness;
  const g = dayG + (nightG - dayG) * totalDarkness;
  const b = dayB + (nightB - dayB) * totalDarkness;
  scene.background.setRGB(r, g, b);
  scene.fog.color.setRGB(r, g, b);

  ambientLight.intensity = 0.5 - totalDarkness * 0.42;
  dirLight.intensity = 0.8 - totalDarkness * 0.75;
  hemiLight.intensity = 0.3 - totalDarkness * 0.25;

  if (oceanMesh) {
    const oR = 0x15 / 255 + (0x05 / 255 - 0x15 / 255) * totalDarkness;
    const oG = 0x65 / 255 + (0x10 / 255 - 0x65 / 255) * totalDarkness;
    const oB = 0xc0 / 255 + (0x40 / 255 - 0xc0 / 255) * totalDarkness;
    oceanMesh.material.color.setRGB(oR, oG, oB);
  }

  // Stars fade in at night
  const starOpacity = Math.max(0, totalDarkness - 0.3) / 0.7;
  for (const star of starMeshes) {
    star.material.opacity = starOpacity * (0.3 + Math.random() * 0.1);
  }
  // Moon
  if (moonMesh) {
    moonMesh.material.opacity = starOpacity * 0.8;
  }
}

// --- 3D SCENE UPDATE ---
function updateThreeScene() {
  for (const p of serverPlayers) {
    const god = GODS[p.godKey];
    if (!god) continue;
    const group = getOrCreatePlayerMesh(p.godKey);
    const elev = getElevation(p.x, p.y);
    group.position.set(w2x(p.x), PLAYER_RADIUS + 10 + elev, w2z(p.y));

    const isMe = p.godKey === chosenGod;
    // children: [0] body, [1] halo, [2] selectRing, [3] shadow, [4] nameSprite
    if (isMe) {
      group.children[1].material.color.set(0xffffff);
      group.scale.set(1.15, 1.15, 1.15);
      // Pulse selection ring
      const selectRing = group.children[2];
      if (selectRing) {
        selectRing.material.opacity = 0.4 + Math.sin(Date.now() * 0.004) * 0.3;
      }
    } else {
      group.children[1].material.color.set(god.hex);
      group.scale.set(1, 1, 1);
      const selectRing = group.children[2];
      if (selectRing) selectRing.material.opacity = 0;
    }

    group.position.y += Math.sin(Date.now() * 0.003 + p.x) * 2;
  }

  updateSquadMeshes();
  updateCapturePointMeshes();
  updateEffectMeshes();
  updateDayNightVisuals();
  updateSeasonVisuals();
  cleanupPlayerMeshes();

  for (const key of GOD_KEYS) {
    const bm = baseMeshes[key];
    if (bm) {
      const pulse = 0.2 + Math.sin(Date.now() * 0.002) * 0.1;
      bm.pillar.material.opacity = pulse;
    }
  }
}

// --- CAMERA ---
function updateCamera3D() {
  const px = w2x(myX);
  const pz = w2z(myY);
  const elev = getElevation(myX, myY);
  const camDist = 600;
  const camHeight = 500 + elev;
  const lookAhead = 100;

  const targetX = px;
  const targetZ = pz + camDist * 0.4;
  const targetY = camHeight;

  camera.position.x += (targetX - camera.position.x) * 0.08;
  camera.position.y += (targetY - camera.position.y) * 0.08;
  camera.position.z += (targetZ - camera.position.z) * 0.08;
  camera.lookAt(px, 10 + elev, pz - lookAhead);

  // Screen shake
  if (screenShakeAmount > 0) {
    camera.position.x += (Math.random() - 0.5) * screenShakeAmount;
    camera.position.y += (Math.random() - 0.5) * screenShakeAmount * 0.5;
    screenShakeAmount *= 0.92;
    if (screenShakeAmount < 0.5) screenShakeAmount = 0;
  }
}

// --- PLAYER MOVEMENT ---
function updatePlayerMovement() {
  let dx = 0;
  let dy = 0;
  if (keys["ArrowLeft"] || keys["KeyA"]) dx -= 1;
  if (keys["ArrowRight"] || keys["KeyD"]) dx += 1;
  if (keys["ArrowUp"] || keys["KeyW"]) dy -= 1;
  if (keys["ArrowDown"] || keys["KeyS"]) dy += 1;

  if (joystick) {
    const jdx = joystick.currentX - joystick.originX;
    const jdy = joystick.currentY - joystick.originY;
    const dist = Math.hypot(jdx, jdy);
    if (dist > 10) {
      dx += jdx / dist;
      dy += jdy / dist;
    }
  }

  const mag = Math.hypot(dx, dy);
  if (mag > 0) {
    dx = (dx / mag) * PLAYER_SPEED;
    dy = (dy / mag) * PLAYER_SPEED;
  }

  myX = Math.max(50, Math.min(WORLD_W - 50, myX + dx));
  myY = Math.max(50, Math.min(WORLD_H - 50, myY + dy));

  if (ws && ws.readyState === 1 && (dx !== 0 || dy !== 0)) {
    ws.send(JSON.stringify({ type: "move", x: myX, y: myY }));
  }
}

// --- HUD ---
function updateHUD() {
  troopCountEl.textContent = "Troops: " + (serverTroops[chosenGod] || 0);
  document.getElementById("gold-count").textContent = "Gold: " + (serverGold[chosenGod] || 0);
  // Meeting countdown
  const playerCount = serverPlayers.length;
  if (serverNextMeetingAt && !meetingActive) {
    const secsLeft = Math.max(0, Math.ceil((serverNextMeetingAt - Date.now()) / 1000));
    const mins = Math.floor(secsLeft / 60);
    const secs = secsLeft % 60;
    peaceTimerEl.textContent = `Players: ${playerCount}/6 | Meeting: ${mins}:${secs.toString().padStart(2, '0')}`;
  } else if (meetingActive) {
    peaceTimerEl.textContent = `Players: ${playerCount}/6 | MEETING NOW`;
  } else {
    peaceTimerEl.textContent = `Players: ${playerCount}/6`;
  }

  const powerBtn = document.getElementById("power-btn");
  const cd = serverPowerCooldowns[chosenGod] || 0;
  if (cd > 0) {
    powerBtn.textContent = "Power (" + Math.ceil(cd / 1000) + "s)";
    powerBtn.classList.add("on-cooldown");
  } else {
    const GOD_POWERS = {
      spirit: "Soul Shield", water: "Tidal Wave", fire: "Wildfire",
      air: "Tornado", plant: "Overgrowth", electricity: "Lightning Storm",
    };
    powerBtn.textContent = GOD_POWERS[chosenGod] || "Power";
    powerBtn.classList.remove("on-cooldown");
  }
  document.getElementById('power-btn').title = GOD_POWER_DESCS[chosenGod] || '';

  // Season indicator
  const seasonEl = document.getElementById("season-indicator");
  if (serverSeason) {
    seasonEl.textContent = serverSeason.icon + " " + serverSeason.name;
    seasonEl.title = serverSeason.desc;
  }

  // Day/night indicator
  const dnEl = document.getElementById("day-night-indicator");
  const night = serverDayPhase > 0.5;
  dnEl.textContent = night ? "\u{1F319}" : "\u2600\uFE0F";

  // Weather indicator
  const wEl = document.getElementById("weather-indicator");
  if (serverWeather) {
    wEl.textContent = serverWeather.icon + " " + serverWeather.name;
  } else {
    wEl.textContent = "";
  }

  // Alliance indicator
  const allianceInfo = document.getElementById("alliance-info");
  const myAlly = serverAlliances[chosenGod];
  if (myAlly && GODS[myAlly]) {
    allianceInfo.textContent = "Allied: " + GODS[myAlly].icon + " " + GODS[myAlly].name;
    allianceInfo.style.visibility = "visible";
  } else {
    allianceInfo.style.visibility = "hidden";
  }

  // Scoreboard — show all gods' troops, sorted by troop count
  const sb = document.getElementById("scoreboard");
  if (sb) {
    const entries = GOD_KEYS
      .filter(k => serverTakenGods.includes(k))
      .map(k => ({
        key: k,
        icon: GODS[k]?.icon || "?",
        name: GODS[k]?.name || k,
        troops: serverTroops[k] || 0,
        gold: serverGold[k] || 0,
        points: (serverCapturePoints || []).filter(cp => cp.owner === k).length,
        dead: !!serverEliminated[k],
      }))
      .sort((a, b) => {
        if (a.dead !== b.dead) return a.dead ? 1 : -1;
        return b.troops - a.troops;
      });

    sb.innerHTML = '<div class="sb-header"><span class="sb-icon"></span><span class="sb-name">God</span><span class="sb-stat">Troops</span><span class="sb-stat">Gold</span><span class="sb-stat">Pts</span></div>' + entries.map(e => {
      const isMe = e.key === chosenGod;
      if (e.dead) {
        return `<div class="sb-row sb-dead">` +
          `<span class="sb-icon sb-dead-x">X</span>` +
          `<span class="sb-name">${e.name}</span>` +
          `<span class="sb-stat sb-dead-out">OUT</span>` +
          `</div>`;
      }
      return `<div class="sb-row${isMe ? " sb-me" : ""}">` +
        `<span class="sb-icon">${e.icon}</span>` +
        `<span class="sb-name">${e.name}</span>` +
        `<span class="sb-stat">🗡️${e.troops}</span>` +
        `<span class="sb-stat">💰${e.gold}</span>` +
        `<span class="sb-stat">⚑${e.points}</span>` +
        `</div>`;
    }).join("");
  }
}

function updateBattleEffects() {
  for (let i = battleEffects.length - 1; i >= 0; i--) {
    battleEffects[i].life -= 0.012;
    if (battleEffects[i].life <= 0) battleEffects.splice(i, 1);
  }
}

function updateVisualEffects() {
  for (let i = visualEffects.length - 1; i >= 0; i--) {
    visualEffects[i].life -= 0.015;
    if (visualEffects[i].life <= 0) visualEffects.splice(i, 1);
  }
}

// --- MINIMAP ---
function drawMinimap() {
  const mw = 150;
  const mh = 150;
  // Only resize canvas once (reallocating every frame is expensive)
  if (!minimapSized) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    minimapCanvas.width = mw * dpr;
    minimapCanvas.height = mh * dpr;
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    minimapSized = true;
  }

  mctx.fillStyle = "#0d47a1";
  mctx.fillRect(0, 0, mw, mh);

  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;

  mctx.beginPath();
  mctx.ellipse(ISLAND_CX * sx, ISLAND_CY * sy, ISLAND_RX * sx, ISLAND_RY * sy, 0, 0, Math.PI * 2);
  mctx.fillStyle = "#588157";
  mctx.fill();

  // Capture points
  for (const cp of serverCapturePoints) {
    mctx.beginPath();
    mctx.arc(cp.x * sx, cp.y * sy, 3, 0, Math.PI * 2);
    mctx.fillStyle = cp.owner ? GODS[cp.owner].color : "#888";
    mctx.fill();
  }

  // Bases
  for (const key of GOD_KEYS) {
    const b = BASE_POSITIONS[key];
    mctx.beginPath();
    mctx.rect(b.x * sx - 2, b.y * sy - 2, 4, 4);
    mctx.fillStyle = GODS[key].color;
    mctx.fill();
  }

  // Squads
  for (const sq of serverSquads) {
    mctx.beginPath();
    mctx.arc(sq.x * sx, sq.y * sy, 1.5, 0, Math.PI * 2);
    mctx.fillStyle = GODS[sq.owner] ? GODS[sq.owner].color : "#fff";
    mctx.fill();
  }

  // Alliance lines
  mctx.strokeStyle = '#ffd54f';
  mctx.lineWidth = 1.5;
  mctx.setLineDash([3, 3]);
  for (const p of serverPlayers) {
    const ally = serverAlliances[p.godKey];
    if (!ally || ally <= p.godKey) continue;
    const ap = serverPlayers.find(pp => pp.godKey === ally);
    if (!ap) continue;
    mctx.beginPath();
    mctx.moveTo((p.x / WORLD_W) * mw, (p.y / WORLD_H) * mh);
    mctx.lineTo((ap.x / WORLD_W) * mw, (ap.y / WORLD_H) * mh);
    mctx.stroke();
  }
  mctx.setLineDash([]);

  // Players
  for (const p of serverPlayers) {
    mctx.beginPath();
    mctx.arc(p.x * sx, p.y * sy, 3, 0, Math.PI * 2);
    mctx.fillStyle = p.godKey === chosenGod ? "#fff" : (GODS[p.godKey] ? GODS[p.godKey].color : "#888");
    mctx.fill();
  }
}

// --- RESIZE ---
function resizeThree() {
  const rect = threeContainer.getBoundingClientRect();
  containerW = rect.width;
  containerH = rect.height;
  camera.aspect = containerW / containerH;
  camera.updateProjectionMatrix();
  renderer.setSize(containerW, containerH);
}

// --- RAYCASTING ---
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -10);

function screenToWorld3D(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  const mouse = new THREE.Vector2(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1
  );
  raycaster.setFromCamera(mouse, camera);
  const target = new THREE.Vector3();
  const hit = raycaster.ray.intersectPlane(groundPlane, target);
  if (!hit) return null;
  return {
    x: target.x + WORLD_W / 2,
    y: target.z + WORLD_H / 2,
  };
}

function spawnBattleParticles(wx, wy, color) {
  // More particles, varied sizes, higher speed
  for (let i = 0; i < 20; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2 + Math.random() * 5;
    battleParticles.push({
      x: wx, y: wy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      color: color || 0xffffff,
      size: 1 + Math.random() * 3,
    });
  }
  // Shockwave ring effect
  battleEffects.push({ x: wx, y: wy, life: 1, isShockwave: true });
}

function updateBattleParticles() {
  for (const p of battleParticles) {
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.03;
  }
  battleParticles = battleParticles.filter(p => p.life > 0);
}

// --- WEATHER PARTICLES ---
/** Spawn and update 3D weather particles based on current serverWeather. */
function updateWeatherParticles() {
  if (!serverWeather) {
    // Clear weather particles when no weather
    weatherParticles = [];
    weatherFlashTimer = 0;
    return;
  }

  const name = serverWeather.name || '';
  const camX = camera.position.x;
  const camZ = camera.position.z;

  // Spawn new particles
  if (name.includes('Rain') || name.includes('rain')) {
    for (let i = 0; i < 5; i++) {
      weatherParticles.push({
        x: camX + (Math.random() - 0.5) * 800,
        y: 300 + Math.random() * 100,
        z: camZ + (Math.random() - 0.5) * 800,
        vx: 0, vy: -8 - Math.random() * 4, vz: 0,
        life: 1, type: 'rain',
      });
    }
  } else if (name.includes('Wind') || name.includes('wind')) {
    for (let i = 0; i < 3; i++) {
      weatherParticles.push({
        x: camX - 400,
        y: 20 + Math.random() * 80,
        z: camZ + (Math.random() - 0.5) * 600,
        vx: 6 + Math.random() * 4, vy: Math.random() - 0.5, vz: Math.random() * 2,
        life: 1, type: 'wind',
      });
    }
  } else if (name.includes('Lightning') || name.includes('lightning')) {
    // Occasional flash
    weatherFlashTimer -= 1;
    if (weatherFlashTimer <= 0) {
      weatherFlashTimer = 60 + Math.floor(Math.random() * 120);
      // Brief screen flash via overlay
      const flash = document.getElementById('weather-flash');
      if (flash) {
        flash.style.opacity = '0.3';
        setTimeout(function() { flash.style.opacity = '0'; }, 100);
      }
    }
  } else if (name.includes('Growth') || name.includes('growth')) {
    for (let i = 0; i < 2; i++) {
      weatherParticles.push({
        x: camX + (Math.random() - 0.5) * 600,
        y: 12,
        z: camZ + (Math.random() - 0.5) * 600,
        vx: 0, vy: 1.5 + Math.random() * 2, vz: 0,
        life: 1, type: 'growth',
      });
    }
  }

  // Update existing particles
  for (const wp of weatherParticles) {
    wp.x += wp.vx;
    wp.y += wp.vy;
    wp.z += wp.vz;
    wp.life -= 0.02;
  }
  weatherParticles = weatherParticles.filter(function(p) { return p.life > 0 && p.y > -10; });
  // Rendering happens in updateEffectMeshes -> renderWeatherFx
}

// --- GAME LOOP ---
function gameLoop() {
  if (!gameScreen.classList.contains("active")) {
    requestAnimationFrame(gameLoop);
    return;
  }

  frameCount++;
  updatePlayerMovement();
  updateCamera3D();
  updateBattleEffects();
  updateBattleParticles();
  updateVisualEffects();
  updateThreeScene();
  updateBaseDecorations();
  updateCapturePointAnimations();
  updateWeatherParticles();

  // Animate ocean every other frame for perf
  if (frameCount % 2 === 0) {
    updateOceanWaves();
  }

  // Throttle expensive non-critical updates
  if (frameCount % 3 === 0) {
    updateHUD();
    drawMinimap();
  }

  renderer.render(scene, camera);
  requestAnimationFrame(gameLoop);
}

// --- WEBSOCKET ---
function connectToServer() {
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const url = protocol + "//" + location.host;
  ws = new WebSocket(url);

  ws.onopen = () => {
    console.log("Connected to server");
  };

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      handleServerMessage(msg);
    } catch (err) {
      console.error("Failed to parse server message:", err);
    }
  };

  ws.onclose = () => {
    console.log("Disconnected from server");
    setTimeout(connectToServer, 2000);
  };
}

function handleServerMessage(msg) {
  switch (msg.type) {
    case "welcome":
      serverTakenGods = msg.takenGods || [];
      updateGodCardAvailability();
      for (const m of (msg.chatHistory || [])) {
        displayChatMessage(m.godKey, m.text, m.isSystem);
      }
      break;

    case "state":
      serverPlayers = msg.players || [];
      serverTroops = msg.baseTroops || {};
      serverGold = msg.gold || {};
      serverUpgrades = msg.upgrades || {};
      serverSquads = msg.squads || [];
      serverTakenGods = msg.takenGods || [];
      serverCapturePoints = msg.capturePoints || [];
      serverShieldedBases = msg.shieldedBases || {};
      serverPowerCooldowns = msg.powerCooldowns || {};
      serverDayPhase = msg.dayPhase || 0;
      serverWeather = msg.weather || null;
      serverNextMeetingAt = msg.nextMeetingAt || null;
      serverAlliances = msg.alliances || {};
      serverEliminated = msg.eliminated || {};
      serverSeason = msg.season || null;
      if (titleScreen.classList.contains("active")) {
        updateGodCardAvailability();
      }
      break;

    case "effect":
      visualEffects.push({ kind: msg.kind, x: msg.x || myX, y: msg.y || myY, life: 1 });
      break;

    case "screen_shake":
      screenShakeAmount = 20;
      break;

    case "joined":
      break;

    case "join_error":
      alert(msg.reason || "Could not join");
      showTitle();
      break;

    case "chat":
      displayChatMessage(msg.godKey, msg.text, msg.isSystem);
      break;

    case "alliance_proposal":
      showAllianceProposal(msg.fromGod);
      break;

    case "battle":
      battleEffects.push({ x: msg.x, y: msg.y, life: 1 });
      spawnBattleParticles(msg.x, msg.y, GODS[msg.colorA] ? GODS[msg.colorA].hex : 0xffffff);
      spawnBattleParticles(msg.x, msg.y, GODS[msg.colorB] ? GODS[msg.colorB].hex : 0xffffff);
      screenShakeAmount = Math.max(screenShakeAmount, 5);
      break;

    case "eliminated":
      if (msg.godKey === chosenGod) {
        screenShakeAmount = 30;
        showBanner("💀 YOU HAVE BEEN ELIMINATED!", "#ff4444");
      } else {
        showBanner(`💀 ${GODS[msg.godKey]?.name || msg.godKey} eliminated!`, "#ff8800");
      }
      break;

    case "peace_meeting":
      meetingActive = true;
      playerVoted = false;
      meetingVotes = msg.votes || {};
      peaceOverlay.classList.remove("hidden");
      peaceBtnsDiv.style.display = "flex";
      peaceResultEl.classList.add("hidden");
      peaceCloseBtn.classList.add("hidden");
      renderVotes();
      break;

    case "peace_vote":
      meetingVotes = msg.votes || {};
      renderVotes();
      break;

    case "peace_result":
      peaceResultEl.classList.remove("hidden");
      peaceCloseBtn.classList.remove("hidden");
      if (msg.peaceWins) {
        peaceResultEl.textContent = "Unanimous! Peace is achieved!";
        peaceResultEl.style.color = "#81c784";
        setTimeout(() => {
          const god = GODS[chosenGod];
          if (god.wantsPeace) {
            endTitle.textContent = "PEACE VICTORY!";
            endTitle.style.color = "#81c784";
            endMessage.textContent = "Peace has been achieved across the island!";
          } else {
            endTitle.textContent = "Defeat...";
            endTitle.style.color = "#ff8a65";
            endMessage.textContent = "Peace was forced on you. The warmonger loses.";
          }
          endOverlay.classList.remove("hidden");
        }, 2000);
      } else {
        peaceResultEl.textContent = `Peace rejected (${msg.peaceCount}/6 \u2014 need all 6).`;
        peaceResultEl.style.color = "#ff8a65";
      }
      break;

    case "victory":
      handleVictory(msg);
      break;

  }
}

// --- VICTORY HANDLING ---
function handleVictory(msg) {
  const winner = msg.winner;
  const kind = msg.kind;
  const isMe = winner === chosenGod;

  if (kind === "domination") {
    endTitle.textContent = isMe ? "DOMINATION VICTORY!" : "DOMINATED!";
    endTitle.style.color = isMe ? "#ffd54f" : "#ff8a65";
    endMessage.textContent = isMe
      ? "You control every point on the island! Total domination!"
      : `${GODS[winner] ? GODS[winner].name : winner} controls every point! You have been dominated.`;
  } else if (kind === "elimination") {
    endTitle.textContent = isMe ? "ELIMINATION VICTORY!" : "ELIMINATED!";
    endTitle.style.color = isMe ? "#ff4444" : "#ff8a65";
    endMessage.textContent = isMe
      ? "All opponents have been crushed! You are the supreme god!"
      : `${GODS[winner] ? GODS[winner].name : winner} eliminated all opposition!`;
  }
  endOverlay.classList.remove("hidden");
}

// --- GOD CARD AVAILABILITY ---
function updateGodCardAvailability() {
  godCards.forEach((card) => {
    const key = card.dataset.god;
    if (serverTakenGods.includes(key)) {
      card.style.opacity = "0.35";
      card.style.pointerEvents = "none";
      card.querySelector(".god-desc").textContent = "Taken by another player";
    } else {
      card.style.opacity = "1";
      card.style.pointerEvents = "auto";
      const descs = {
        spirit: "Supply troops & heal allies nearby",
        water: "Stronger near coast, tidal power",
        fire: "Burn damage, stronger at night",
        air: "Fast troops, tornado storms",
        plant: "Troops regenerate, stronger by day",
        electricity: "Stun enemies, lightning strikes",
      };
      card.querySelector(".god-desc").textContent = descs[key];
    }
  });
}

// --- CHAT ---
function showBanner(text, color) {
  const banner = document.createElement("div");
  banner.className = "game-banner";
  banner.style.color = color || "#fff";
  banner.textContent = text;
  document.getElementById("game-screen").appendChild(banner);
  setTimeout(() => { banner.classList.add("fade-out"); }, 2500);
  setTimeout(() => { banner.remove(); }, 3500);
}

function displayChatMessage(godKey, text, isSystem) {
  const god = godKey ? GODS[godKey] : null;
  const div = document.createElement("div");
  div.className = "chat-msg" + (isSystem ? " system-msg" : "");
  if (isSystem) {
    div.textContent = text;
  } else {
    const author = document.createElement("span");
    author.className = "chat-author";
    author.style.color = god ? god.color : "#fff";
    author.textContent = god ? god.icon + " " + god.name + ":" : "";
    div.appendChild(author);
    div.appendChild(document.createTextNode(" " + text));
  }
  chatMessagesEl.appendChild(div);
  chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;

  if (!chatOpen) {
    chatToggleBtn.style.background = "rgba(255,213,79,0.3)";
    setTimeout(() => { chatToggleBtn.style.background = ""; }, 1000);
  }
}

function sendPlayerChat() {
  const text = chatInput.value.trim();
  if (!text || !ws) return;
  ws.send(JSON.stringify({ type: "chat", text }));
  chatInput.value = "";
}

// --- PEACE VOTES ---
function renderVotes() {
  peaceVotesEl.innerHTML = "";
  for (const key of GOD_KEYS) {
    const god = GODS[key];
    const row = document.createElement("div");
    row.className = "vote-row";
    const nameSpan = document.createElement("span");
    nameSpan.textContent = god.icon + " " + god.name;
    nameSpan.style.color = god.color;
    row.appendChild(nameSpan);
    const statusSpan = document.createElement("span");
    statusSpan.className = "vote-status";
    const v = meetingVotes[key];
    if (v === null || v === undefined) {
      statusSpan.classList.add("pending");
      statusSpan.textContent = "Voting...";
    } else if (v === "peace") {
      statusSpan.classList.add("peace");
      statusSpan.textContent = "\u270C\uFE0F Peace";
    } else {
      statusSpan.classList.add("war");
      statusSpan.textContent = "\u2694\uFE0F War";
    }
    row.appendChild(statusSpan);
    peaceVotesEl.appendChild(row);
  }
}

function playerVote(choice) {
  if (playerVoted || !ws) return;
  playerVoted = true;
  peaceBtnsDiv.style.display = "none";
  ws.send(JSON.stringify({ type: "vote", choice }));
}

// --- SPIRIT SUPPLY UI ---
function showSpiritSupplyUI() {
  const overlay = document.getElementById("spirit-overlay");
  overlay.classList.remove("hidden");

  const godBtnContainer = document.getElementById("spirit-god-buttons");
  godBtnContainer.innerHTML = "";
  for (const key of GOD_KEYS) {
    if (key === "spirit") continue;
    const god = GODS[key];
    const btn = document.createElement("button");
    btn.className = "spirit-pick-btn";
    btn.textContent = god.icon + " " + god.name;
    btn.addEventListener("click", () => {
      spiritSelectedGod = key;
      godBtnContainer.querySelectorAll(".spirit-pick-btn").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      updateSpiritConfirmBtn();
    });
    godBtnContainer.appendChild(btn);
  }

  const animalBtnContainer = document.getElementById("spirit-animal-buttons");
  animalBtnContainer.innerHTML = "";
  for (const key of ANIMAL_KEYS) {
    const animal = ANIMALS[key];
    const btn = document.createElement("button");
    btn.className = "spirit-pick-btn";
    btn.textContent = animal.icon + " " + animal.name;
    btn.addEventListener("click", () => {
      spiritSelectedAnimal = key;
      animalBtnContainer.querySelectorAll(".spirit-pick-btn").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      updateSpiritConfirmBtn();
    });
    animalBtnContainer.appendChild(btn);
  }
  updateSpiritConfirmBtn();
}

function updateSpiritConfirmBtn() {
  document.getElementById("spirit-confirm-btn").disabled = !(spiritSelectedGod && spiritSelectedAnimal);
}

function hideSpiritSupplyUI() {
  document.getElementById("spirit-overlay").classList.add("hidden");
}

function spiritConfirmSupply() {
  if (!spiritSelectedGod || !spiritSelectedAnimal || !ws) return;
  ws.send(JSON.stringify({
    type: "spirit_supply",
    targetGod: spiritSelectedGod,
    animal: spiritSelectedAnimal,
  }));
  hideSpiritSupplyUI();
}

function updateSupplyButton() {
  const btn = document.getElementById("supply-btn");
  if (chosenGod === "spirit") {
    btn.classList.remove("hidden");
    btn.textContent = "\u{1F47B} Supply";
  } else {
    btn.classList.add("hidden");
  }
}

// --- INPUT ---
window.addEventListener("keydown", (e) => { keys[e.code] = true; });
window.addEventListener("keyup", (e) => { keys[e.code] = false; });

function setupPointerEvents() {
  const el = renderer.domElement;
  el.addEventListener("pointerdown", handlePointerDown);
  el.addEventListener("pointermove", handlePointerMove);
  el.addEventListener("pointerup", handlePointerUp);
  el.addEventListener("pointercancel", handlePointerCancel);
}

function handlePointerDown(e) {
  e.preventDefault();
  const rect = renderer.domElement.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;

  if (sx < containerW * 0.35 && sy > containerH * 0.6) {
    joystick = { originX: sx, originY: sy, currentX: sx, currentY: sy, id: e.pointerId };
    return;
  }

  if (!ws) return;

  const w = screenToWorld3D(e.clientX, e.clientY);
  if (w) {
    ws.send(JSON.stringify({ type: "send_troops", targetX: w.x, targetY: w.y, animal: selectedAnimal || undefined }));
    if (!tapHintHidden) {
      tapHintHidden = true;
      var hint = document.getElementById('tap-hint');
      if (hint) hint.style.display = 'none';
    }
  }
}

function handlePointerMove(e) {
  e.preventDefault();
  if (joystick && e.pointerId === joystick.id) {
    const rect = renderer.domElement.getBoundingClientRect();
    joystick.currentX = e.clientX - rect.left;
    joystick.currentY = e.clientY - rect.top;
  }
}

function handlePointerUp(e) {
  if (joystick && e.pointerId === joystick.id) joystick = null;
}

function handlePointerCancel(e) {
  if (joystick && e.pointerId === joystick.id) joystick = null;
}

// --- CHAT EVENTS ---
chatToggleBtn.addEventListener("click", () => {
  chatOpen = !chatOpen;
  chatPanel.classList.toggle("chat-hidden", !chatOpen);
});
chatCloseBtn.addEventListener("click", () => {
  chatOpen = false;
  chatPanel.classList.add("chat-hidden");
});
chatSendBtn.addEventListener("click", sendPlayerChat);
chatInput.addEventListener("keydown", (e) => {
  e.stopPropagation();
  if (e.key === "Enter") sendPlayerChat();
});

// --- POWER BUTTON ---
document.getElementById("power-btn").addEventListener("click", () => {
  if (!ws || !chosenGod) return;
  const cd = serverPowerCooldowns[chosenGod] || 0;
  if (cd > 0) return;

  if (chosenGod === "spirit") {
    showShieldOverlay();
  } else {
    ws.send(JSON.stringify({ type: "use_power", targetX: myX, targetY: myY }));
  }
});

/** Show a modal for Spirit's shield target selection. */
function showShieldOverlay() {
  const overlay = document.getElementById("shield-overlay");
  const btns = document.getElementById("shield-god-buttons");
  btns.innerHTML = "";
  const gods = GOD_KEYS.filter(function(k) { return k !== "spirit"; });
  for (const key of gods) {
    const god = GODS[key];
    const btn = document.createElement("button");
    btn.className = "spirit-pick-btn";
    btn.textContent = god.icon + " " + god.name;
    btn.addEventListener("click", function() {
      ws.send(JSON.stringify({ type: "use_power", targetGod: key }));
      overlay.classList.add("hidden");
    });
    btns.appendChild(btn);
  }
  overlay.classList.remove("hidden");
}

document.getElementById("shield-cancel").addEventListener("click", function() {
  document.getElementById("shield-overlay").classList.add("hidden");
});

// --- SHOP ---
document.getElementById("shop-btn").addEventListener("click", () => {
  showShop();
});

document.getElementById("shop-close").addEventListener("click", () => {
  document.getElementById("shop-overlay").classList.add("hidden");
});

function showShop() {
  const overlay = document.getElementById("shop-overlay");
  overlay.classList.remove("hidden");
  const container = document.getElementById("shop-items");
  container.innerHTML = "";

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

  const myGold = serverGold[chosenGod] || 0;
  const myUpgrades = serverUpgrades[chosenGod] || {};

  for (const [key, upg] of Object.entries(UPGRADES)) {
    const level = myUpgrades[key] || 0;
    const maxed = level >= upg.maxLevel;
    const cost = maxed ? 0 : upg.costs[level];
    const canAfford = myGold >= cost;

    const item = document.createElement("div");
    item.className = "shop-item";

    const iconEl = document.createElement("div");
    iconEl.className = "shop-item-icon";
    iconEl.textContent = upg.icon;

    const info = document.createElement("div");
    info.className = "shop-item-info";
    const nameEl = document.createElement("div");
    nameEl.className = "shop-item-name";
    nameEl.textContent = upg.name;
    const descEl = document.createElement("div");
    descEl.className = "shop-item-desc";
    descEl.textContent = upg.desc;

    // Level pips
    const pips = document.createElement("div");
    pips.className = "shop-item-pips";
    for (let i = 0; i < upg.maxLevel; i++) {
      const pip = document.createElement("span");
      pip.className = "shop-pip" + (i < level ? " filled" : "");
      pips.appendChild(pip);
    }
    info.appendChild(nameEl);
    info.appendChild(descEl);
    info.appendChild(pips);

    const btn = document.createElement("button");
    btn.className = "shop-buy-btn";
    btn.textContent = maxed ? "MAX" : `${cost} 💰`;
    btn.disabled = maxed || !canAfford;
    if (!maxed) {
      btn.addEventListener("click", () => {
        ws.send(JSON.stringify({ type: "buy_upgrade", upgrade: key }));
        setTimeout(showShop, 200);
      });
    }

    item.appendChild(iconEl);
    item.appendChild(info);
    item.appendChild(btn);
    container.appendChild(item);
  }
}

// --- ALLIANCE HELPERS ---
function areAlliedClient(godA, godB) {
  return serverAlliances[godA] === godB && serverAlliances[godB] === godA;
}

function showAllianceOverlay() {
  const overlay = document.getElementById("alliance-overlay");
  const btns = document.getElementById("alliance-god-buttons");
  btns.innerHTML = "";

  const myAlly = serverAlliances[chosenGod];
  if (myAlly) {
    const god = GODS[myAlly];
    const breakBtn = document.createElement("button");
    breakBtn.className = "peace-btn peace-no";
    breakBtn.textContent = `Break alliance with ${god.icon} ${god.name}`;
    breakBtn.onclick = () => {
      ws.send(JSON.stringify({ type: "break_alliance" }));
      overlay.classList.add("hidden");
    };
    btns.appendChild(breakBtn);
  } else {
    for (const key of GOD_KEYS) {
      if (key === chosenGod) continue;
      const god = GODS[key];
      const btn = document.createElement("button");
      btn.className = "peace-btn";
      btn.textContent = `${god.icon} ${god.name}`;
      btn.onclick = () => {
        ws.send(JSON.stringify({ type: "propose_alliance", targetGod: key }));
        overlay.classList.add("hidden");
      };
      btns.appendChild(btn);
    }
  }
  overlay.classList.remove("hidden");
}

function showAllianceProposal(fromGod) {
  const overlay = document.getElementById("alliance-proposal-overlay");
  const text = document.getElementById("alliance-proposal-text");
  const god = GODS[fromGod];
  text.textContent = `${god.icon} ${god.name} wants to form an alliance with you!`;

  document.getElementById("alliance-accept-btn").onclick = () => {
    ws.send(JSON.stringify({ type: "alliance_respond", fromGod, accept: true }));
    overlay.classList.add("hidden");
  };
  document.getElementById("alliance-decline-btn").onclick = () => {
    ws.send(JSON.stringify({ type: "alliance_respond", fromGod, accept: false }));
    overlay.classList.add("hidden");
  };
  document.getElementById("alliance-proposal-close").onclick = () => {
    overlay.classList.add("hidden");
  };
  overlay.classList.remove("hidden");
}

// --- ALLIANCE EVENTS ---
document.getElementById("alliance-btn").addEventListener("click", showAllianceOverlay);
document.getElementById("alliance-close").addEventListener("click", () => {
  document.getElementById("alliance-overlay").classList.add("hidden");
});

// --- SPIRIT SUPPLY EVENTS ---
document.getElementById("supply-btn").addEventListener("click", () => {
  showSpiritSupplyUI();
});
document.getElementById("spirit-confirm-btn").addEventListener("click", spiritConfirmSupply);

// --- PEACE MEETING EVENTS ---
votePeaceBtn.addEventListener("click", () => playerVote("peace"));
voteWarBtn.addEventListener("click", () => playerVote("war"));
peaceCloseBtn.addEventListener("click", () => {
  meetingActive = false;
  peaceOverlay.classList.add("hidden");
});

// --- END SCREEN ---
endBtn.addEventListener("click", () => {
  endOverlay.classList.add("hidden");
  showTitle();
});

// --- SCREEN SWITCHING ---
function showGenderChoice(godKey) {
  pendingGod = godKey;
  titleScreen.classList.remove("active");
  genderScreen.classList.add("active");
}

function showGame(gender) {
  // If WebSocket isn't connected, reconnect and retry
  if (!ws || ws.readyState !== 1) {
    connectToServer();
    const waitForWs = setInterval(() => {
      if (ws && ws.readyState === 1) {
        clearInterval(waitForWs);
        showGame(gender);
      }
    }, 200);
    return;
  }

  chosenGender = gender;
  chosenGod = pendingGod;
  const god = GODS[chosenGod];
  hudIcon.textContent = god.icon;
  hudName.textContent = god.name + " " + (chosenGender === "goddess" ? "Goddess" : "God");

  const base = BASE_POSITIONS[chosenGod];
  myX = base.x;
  myY = base.y;

  chatMessagesEl.innerHTML = "";
  chatOpen = false;
  chatPanel.classList.add("chat-hidden");
  endOverlay.classList.add("hidden");
  peaceOverlay.classList.add("hidden");
  updateSupplyButton();

  ws.send(JSON.stringify({ type: "join", godKey: chosenGod, gender: chosenGender }));

  genderScreen.classList.remove("active");
  gameScreen.classList.add("active");
  resizeThree();
}

function showTitle() {
  gameScreen.classList.remove("active");
  genderScreen.classList.remove("active");
  titleScreen.classList.add("active");
  chosenGod = null;
  chosenGender = null;
  if (ws) ws.close();
}

godCards.forEach((card) => {
  card.addEventListener("click", () => showGenderChoice(card.dataset.god));
});
genderBtns.forEach((btn) => {
  btn.addEventListener("click", () => showGame(btn.dataset.gender));
});
backBtn.addEventListener("click", showTitle);

document.querySelectorAll('.animal-btn').forEach(function(btn) {
  btn.addEventListener('click', function(e) {
    e.stopPropagation();
    document.querySelectorAll('.animal-btn').forEach(function(b) { b.classList.remove('selected'); });
    btn.classList.add('selected');
    selectedAnimal = btn.dataset.animal;
  });
});

window.addEventListener("resize", () => {
  if (gameScreen.classList.contains("active")) resizeThree();
});

// --- INIT ---
island = buildIsland();
generateTrees();
initThreeJS();
connectToServer();
requestAnimationFrame(gameLoop);
