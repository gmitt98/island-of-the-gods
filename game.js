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
let battleEffects = [];
let visualEffects = [];
let screenShakeAmount = 0;
let battleParticles = [];
let selectedAnimal = '';
let tapHintHidden = false;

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

// --- OCEAN ---
function buildOceanMesh() {
  const geo = new THREE.PlaneGeometry(9000, 9000);
  const mat = new THREE.MeshPhongMaterial({
    color: 0x1565c0,
    shininess: 80,
    transparent: true,
    opacity: 0.9,
  });
  oceanMesh = new THREE.Mesh(geo, mat);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.y = -2;
  scene.add(oceanMesh);
}

// --- ISLAND TERRAIN ---
function buildIslandMesh() {
  const shape = new THREE.Shape();
  const pts = island.points;
  shape.moveTo(w2x(pts[0].x), -w2z(pts[0].y));
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(w2x(pts[i].x), -w2z(pts[i].y));
  }
  shape.closePath();

  const extrudeSettings = { depth: 30, bevelEnabled: true, bevelThickness: 5, bevelSize: 10, bevelSegments: 3 };
  const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  const mat = new THREE.MeshPhongMaterial({ color: 0x588157, flatShading: false });
  islandMesh = new THREE.Mesh(geo, mat);
  islandMesh.rotation.x = -Math.PI / 2;
  islandMesh.position.y = -20;
  scene.add(islandMesh);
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

function buildMountainMesh() {
  mountainMeshes = [];
  for (const peak of MOUNTAIN_PEAKS) {
    const px = MOUNTAIN_RANGE_CX + peak.dx;
    const py = MOUNTAIN_RANGE_CY + peak.dy;
    const baseR = MOUNTAIN_BASE_R * peak.scale;
    const height = MOUNTAIN_BASE_H * peak.scale;

    const geo = new THREE.ConeGeometry(baseR, height, 8);
    const mat = new THREE.MeshPhongMaterial({ color: 0x6d6875, flatShading: true });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(w2x(px), height / 2 + 10, w2z(py));
    scene.add(mesh);
    mountainMeshes.push(mesh);

    // Snow cap on taller peaks
    if (peak.scale > 0.55) {
      const snowGeo = new THREE.ConeGeometry(baseR * 0.3, height * 0.3, 8);
      const snowMat = new THREE.MeshPhongMaterial({ color: 0xe0e0e0, flatShading: true });
      const snow = new THREE.Mesh(snowGeo, snowMat);
      snow.position.set(w2x(px), height * 0.78 + 10, w2z(py));
      scene.add(snow);
    }
  }
}

// --- TREES ---
function buildTreeMeshes() {
  // Share materials and geometries across all trees
  const trunkMat = new THREE.MeshPhongMaterial({ color: 0x795548 });
  const darkCanopyMat = new THREE.MeshPhongMaterial({ color: 0x2e7d32, flatShading: true });
  const lightCanopyMat = new THREE.MeshPhongMaterial({ color: 0x388e3c, flatShading: true });
  const trunkGeo = new THREE.CylinderGeometry(1.5, 2, 1, 4);
  const canopyGeo = new THREE.SphereGeometry(1, 5, 4);

  for (const tree of trees) {
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.scale.set(1, tree.size * 0.6, 1);
    trunk.position.set(w2x(tree.x), tree.size * 0.3 + 10, w2z(tree.y));
    scene.add(trunk);

    const canopy = new THREE.Mesh(canopyGeo, tree.dark ? darkCanopyMat : lightCanopyMat);
    canopy.scale.set(tree.size, tree.size, tree.size);
    canopy.position.set(w2x(tree.x), tree.size * 0.6 + 10, w2z(tree.y));
    scene.add(canopy);

    treeMeshes.push({ trunk, canopy });
  }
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

    const pillarGeo = new THREE.CylinderGeometry(3, 3, 60, 8);
    const pillarMat = new THREE.MeshBasicMaterial({
      color: god.hex,
      transparent: true,
      opacity: 0.3,
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(w2x(base.x), 40, w2z(base.y));
    scene.add(pillar);

    baseMeshes[key] = { platform: mesh, ring, pillar };

    const baseLabel = makeTextSprite(god.icon + ' ' + god.name, god.color, 26);
    baseLabel.position.set(w2x(base.x), 85, w2z(base.y));
    scene.add(baseLabel);
    baseLabels[key] = baseLabel;
  }
}

// --- DYNAMIC MESHES ---
function getOrCreatePlayerMesh(godKey) {
  if (playerMeshes[godKey]) return playerMeshes[godKey];

  const god = GODS[godKey];
  const bodyGeo = new THREE.SphereGeometry(PLAYER_RADIUS, 12, 10);
  const bodyMat = new THREE.MeshPhongMaterial({
    color: god.hex,
    emissive: god.hex,
    emissiveIntensity: 0.2,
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

    // Sphere — scale instead of new geometry
    slot.sphere.scale.set(radius, radius, radius);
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
    // Territory circle
    const tGeo = new THREE.CircleGeometry(80, 16);
    const tMat = new THREE.MeshBasicMaterial({ color: oc, transparent: true, opacity: cp.owner ? 0.18 : 0.08 });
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
    // Pole
    const pGeo = new THREE.CylinderGeometry(1, 1, 55, 6);
    const pMat = new THREE.MeshPhongMaterial({ color: 0x8d6e63 });
    const pole = new THREE.Mesh(pGeo, pMat);
    pole.position.set(w2x(cp.x), 37 + cpElev, w2z(cp.y));
    scene.add(pole); cpMeshPool.push(pole);
    // Flag
    const fGeo = new THREE.PlaneGeometry(24, 14);
    const fMat = new THREE.MeshBasicMaterial({ color: oc, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    const flag = new THREE.Mesh(fGeo, fMat);
    flag.position.set(w2x(cp.x) + 13, 58 + cpElev, w2z(cp.y));
    scene.add(flag); cpMeshPool.push(flag);
    // Name label
    const nLabel = makeTextSprite(cp.name, '#ffffff', 24);
    nLabel.position.set(w2x(cp.x), 78 + cpElev, w2z(cp.y));
    scene.add(nLabel); cpMeshPool.push(nLabel);
    // Bonus label
    const bLabel = makeTextSprite('+' + cp.troopBonus + ' troops  +' + cp.goldBonus + ' gold', '#ffd54f', 20);
    bLabel.position.set(w2x(cp.x), 68 + cpElev, w2z(cp.y));
    scene.add(bLabel); cpMeshPool.push(bLabel);

    cpSlots.push({ territory: terr, ring, flag, lastOwner: cp.owner || '' });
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
    slot.territory.material.opacity = cp.owner ? 0.18 : 0.08;
    slot.ring.material.color.set(oc);
    slot.flag.material.color.set(oc);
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
    const s = 10 + (1 - fx.life) * 15;
    mesh.scale.set(s, s, s);
    mesh.material.color.set(0xff4444);
    mesh.material.opacity = fx.life * 0.6;
    mesh.position.set(w2x(fx.x), 30 + (1 - fx.life) * 20, w2z(fx.y));
  }

  for (const fx of visualEffects) {
    const mesh = getFxMesh();
    const s = 20 + (1 - fx.life) * 30;
    mesh.scale.set(s, s, s);
    mesh.material.color.set(FX_COLORS[fx.kind] || 0xffffff);
    mesh.material.opacity = fx.life * 0.5;
    mesh.position.set(w2x(fx.x), 30 + (1 - fx.life) * 40, w2z(fx.y));
  }

  for (const p of battleParticles) {
    const mesh = getFxMesh();
    const pElev = getElevation(p.x, p.y);
    const s = 2 + p.life * 2;
    mesh.scale.set(s, s, s);
    mesh.material.color.set(p.color);
    mesh.material.opacity = p.life * 0.8;
    mesh.position.set(w2x(p.x), 18 + pElev + (1 - p.life) * 20, w2z(p.y));
  }

  // Hide unused pool meshes
  for (let i = fxPoolIdx; i < fxMeshPool.length; i++) {
    fxMeshPool[i].visible = false;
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
    if (isMe) {
      group.children[1].material.color.set(0xffffff);
      group.scale.set(1.15, 1.15, 1.15);
    } else {
      group.children[1].material.color.set(god.hex);
      group.scale.set(1, 1, 1);
    }

    group.position.y += Math.sin(Date.now() * 0.003 + p.x) * 2;
  }

  updateSquadMeshes();
  updateCapturePointMeshes();
  updateEffectMeshes();
  updateDayNightVisuals();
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
    allianceInfo.style.display = "";
  } else {
    allianceInfo.style.display = "none";
  }
}

function updateBattleEffects() {
  for (let i = battleEffects.length - 1; i >= 0; i--) {
    battleEffects[i].life -= 0.02;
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
  for (let i = 0; i < 10; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 3;
    battleParticles.push({
      x: wx, y: wy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1, color: color || 0xffffff,
    });
  }
}

function updateBattleParticles() {
  for (const p of battleParticles) {
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.03;
  }
  battleParticles = battleParticles.filter(p => p.life > 0);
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
    const msg = JSON.parse(event.data);
    handleServerMessage(msg);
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
    const gods = GOD_KEYS.filter((k) => k !== "spirit");
    const choice = prompt("Shield which god? (water, fire, air, plant, electricity)");
    if (choice && gods.includes(choice.toLowerCase().trim())) {
      ws.send(JSON.stringify({ type: "use_power", targetGod: choice.toLowerCase().trim() }));
    }
  } else {
    ws.send(JSON.stringify({ type: "use_power", targetX: myX, targetY: myY }));
  }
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
    troop_strength: { name: "Stronger Troops", costs: [10, 25, 50, 100], maxLevel: 4 },
    troop_speed:    { name: "Faster Troops",   costs: [10, 25, 50, 100], maxLevel: 4 },
    spawn_rate:     { name: "Faster Spawns",   costs: [15, 35, 60],      maxLevel: 3 },
    base_defense:   { name: "Base Defense",    costs: [20, 40, 80],      maxLevel: 3 },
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

    const info = document.createElement("div");
    info.className = "shop-item-info";
    const nameEl = document.createElement("div");
    nameEl.className = "shop-item-name";
    nameEl.textContent = upg.name;
    const levelEl = document.createElement("div");
    levelEl.className = "shop-item-level";
    levelEl.textContent = maxed ? `Level ${level} (MAX)` : `Level ${level} \u2192 ${level + 1}`;
    info.appendChild(nameEl);
    info.appendChild(levelEl);

    const btn = document.createElement("button");
    btn.className = "shop-buy-btn";
    btn.textContent = maxed ? "MAX" : `${cost} Gold`;
    btn.disabled = maxed || !canAfford;
    if (!maxed) {
      btn.addEventListener("click", () => {
        ws.send(JSON.stringify({ type: "buy_upgrade", upgrade: key }));
        setTimeout(showShop, 200);
      });
    }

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
