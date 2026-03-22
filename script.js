import * as THREE from "three";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import botModelUrl from "./assets/models/jumper_bot.obj?url";

function getElement(id) {
  const element = document.getElementById(id);

  if (!element) {
    throw new Error(`Lipseste elementul #${id}`);
  }

  return element;
}

// Keep all HUD references in one place.
const ui = {
  sceneHost: getElement("scene"),
  score: getElement("scoreValue"),
  best: getElement("bestValue"),
  height: getElement("heightValue"),
  status: getElement("statusText"),
  drone: getElement("droneText"),
  finalScore: getElement("finalScoreValue"),
  finalBest: getElement("finalBestValue"),
  gameOverCard: getElement("gameOverCard"),
  controls: {
    lightRange: getElement("lightRange"),
    lightValue: getElement("lightValue"),
    cameraRange: getElement("cameraRange"),
    cameraValue: getElement("cameraValue"),
    particleRange: getElement("particleRange"),
    particleValue: getElement("particleValue"),
    shadowToggle: getElement("shadowToggle"),
    restartButton: getElement("restartButton"),
    retryButton: getElement("retryButton")
  }
};

const TEXT = {
  defaultStatus: "Gaseste ritmul si urca.",
  airborneStatus: "Ramai aproape de centrul cutiei urmatoare.",
  boostStatus: "Cutie boost: urmatorul salt e mai puternic.",
  fragileStatus: "Platforma fragila. Nu sta prea mult.",
  lateGameStatus: "Ritmul creste. Traseul continua.",
  gameOverStatus: "Apasa Restart pentru o noua tura.",
  droneFree: "Drone libera",
  droneSelected: "Drone selectata",
  fragileLand: "Platforma fragila.",
  boostLand: "Boost perfect."
};

const HIGH_SCORE_KEY = "sky-crate-rush-best";
const ROTATION_KEY_STEP = 0.16;
const KEY_CODES_TO_BLOCK = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"]);

// Main tuning values live here.
const SCENE_TUNING = {
  cameraFov: 56,
  cameraNear: 0.1,
  cameraFar: 250,
  fogDensity: 0.012,
  terrainTextureRepeat: 10,
  metalTextureRepeat: 1.3
};

const LIGHT_TUNING = {
  hemiIntensity: 0.9,
  sunIntensity: 1.15,
  sunPosition: new THREE.Vector3(16, 28, 12),
  sunShadowSize: 2048,
  sunShadowBounds: 55,
  sunShadowNear: 2,
  sunShadowFar: 90,
  fillIntensity: 0.3,
  fillRange: 60,
  fillDecay: 2,
  fillPosition: new THREE.Vector3(-18, 18, -24),
  hemiBaseIntensity: 0.55,
  hemiMixIntensity: 0.45,
  sunBaseIntensity: 0.7,
  sunMixIntensity: 0.55,
  fillBaseIntensity: 0.16,
  fillScoreIntensityStep: 0.008,
  fillBaseHeight: 14,
  fillScoreHeightStep: 0.5,
  droneBaseIntensity: 0.75,
  droneMixIntensity: 0.75,
  dronePulseSpeed: 3,
  dronePulseAmplitude: 0.08,
  fogDenseValue: 0.016,
  fogLightValue: 0.008,
  fogMixOffset: 0.45
};

const CAMERA_TUNING = {
  defaultPitch: 0.55,
  minPitch: 0.34,
  maxPitch: 0.78,
  dragYawSpeed: 0.0065,
  dragPitchSpeed: 0.004,
  autoAlignSpeed: 1.7,
  targetHeight: 1.45,
  extraHeight: 2.05,
  followLerpSpeed: 5.5,
  defaultDistance: 9
};

const PLAYER_TUNING = {
  radius: 0.42,
  moveSpeed: 6.6,
  strafeSpeed: 5.8,
  turnSpeed: 9,
  airControl: 0.48,
  jumpSpeed: 10.8,
  gravity: 15.6,
  coyoteTime: 0.12,
  jumpBufferTime: 0.16,
  backwardFactor: 0.82,
  groundControl: 9.5,
  groundBrake: 12.5,
  airBrake: 5.4,
  dragPlaneBaseHeight: 3.4,
  dragPlaneFollowOffset: 2.5,
  fallOutY: -14,
  spawnHeight: 1.6,
  modelBaseScale: 0.95,
  modelBaseY: -0.1,
  jumpSquashFull: 1,
  jumpSquashDecaySpeed: 5,
  groundedBobSpeed: 12,
  groundedBobAmount: 0.02,
  groundedStretchFactor: 0.12,
  groundedWidthFactor: 0.08,
  airStretchFactor: 0.025,
  airStretchMin: 0.92,
  airStretchMax: 1.12,
  airWidthFactor: 0.015,
  airWidthMin: 0.9,
  airWidthMax: 1.08,
  modelYawLerpSpeed: 11,
  modelTiltLerpSpeed: 8,
  modelScaleLerpSpeed: 10,
  airTiltFactor: 0.03,
  airTiltMin: -0.18,
  airTiltMax: 0.15,
  gameOverTilt: -0.7,
  gameOverTiltLerpSpeed: 3,
  landingBurstHeight: 0.1
};

const PLATFORM_TUNING = {
  initialPlatformCount: 80,
  refillThreshold: 18,
  refillCount: 28,
  basePlatformSize: new THREE.Vector3(5, 1.1, 5),
  sizeOptions: [
    { w: 4.2, d: 4.2 },
    { w: 3.2, d: 3.2 },
    { w: 2.4, d: 2.4 }
  ],
  platformHeight: 0.9,
  difficultyDivisor: 85,
  maxDifficulty: 1.25,
  challengeChanceBase: 0.72,
  challengeChanceDifficultyFactor: 0.14,
  normalHeightStep: 1.26,
  challengeHeightStep: 1.55,
  normalHeightDifficulty: 0.62,
  challengeHeightDifficulty: 0.72,
  normalHeightJitter: 0.22,
  challengeHeightJitter: 0.3,
  primaryAttempts: 36,
  fallbackAttempts: 16,
  keepDirectionChance: 0.38,
  normalLateralStep: 2.4,
  challengeLateralStep: 4,
  normalLateralDifficulty: 0.95,
  challengeLateralDifficulty: 1.25,
  normalLateralJitter: 3,
  challengeLateralJitter: 1.8,
  normalForwardStep: 4.35,
  challengeForwardStep: 5.2,
  normalForwardDifficulty: 0.65,
  challengeForwardDifficulty: 0.8,
  normalForwardJitter: 0.9,
  challengeForwardJitter: 0.6,
  lateralNoise: 0.45,
  minX: -7.2,
  maxX: 7.2,
  redirectStep: 2.2,
  redirectJitter: 3.6,
  minHorizontalShift: 1.7,
  minJumpDistance: 4.9,
  maxJumpDistance: 7.8,
  maxJumpDifficulty: 0.45,
  fallbackStep: 3,
  fallbackJitter: 3.8,
  fallbackMinX: -7,
  fallbackMaxX: 7,
  fallbackForwardStep: 4.9,
  fallbackForwardJitter: 0.6,
  emergencyStep: 3.6,
  emergencyMinX: -6.8,
  emergencyMaxX: 6.8,
  emergencyForwardStep: 5.1,
  minSpacingFactor: 0.56,
  minSpacingPadding: 1.2,
  closeVerticalGap: 3.2,
  overlapVerticalGap: 6,
  overlapDistance: 2.4,
  boostEvery: 8,
  fragileEvery: 2,
  boostBobSpeed: 2,
  boostBobHeight: 0.05,
  fragileShakeSpeed: 30,
  fragileShakeAmount: 0.06,
  fragileBreakDelay: 0.75,
  brokenFallSpeed: 6.5,
  brokenSpinSpeed: 2.2,
  brokenFadeSpeed: 1.4,
  sideCollisionPadding: 0.65,
  landingTopTolerance: 0.02,
  landingBottomTolerance: 0.12,
  insideHeightMinFactor: 0.25,
  insideHeightMaxFactor: 0.05,
  collisionPushOut: 0.01,
  boostJumpBonus: 2.8
};

const DRONE_TUNING = {
  boxSize: 0.65,
  boxHeight: 0.34,
  ringRadius: 0.42,
  ringTube: 0.05,
  lightIntensity: 1.2,
  lightDistance: 28,
  lightAngle: Math.PI / 6,
  lightPenumbra: 0.45,
  lightDecay: 1,
  shadowMapSize: 1024,
  startPosition: new THREE.Vector3(3.5, 4.8, 0),
  hoverSpeed: 3.6,
  hoverAmount: 0.0025,
  ringSpinSpeed: 0.015,
  targetReach: 3,
  targetHeight: -4.2,
  moveClamp: 10
};

const PLATFORM_TYPE_STYLES = {
  start: { color: 0x799f7c, emissive: 0x2f5938, emissiveIntensity: 0.18 },
  normal: { color: 0x66788c, emissive: 0x1a1f27, emissiveIntensity: 0.04 },
  boost: { color: 0x4f7194, emissive: 0x2266ab, emissiveIntensity: 0.45 },
  fragile: { color: 0x8b5c43, emissive: 0x6e2c12, emissiveIntensity: 0.22 }
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0e1c29);
scene.fog = new THREE.FogExp2(0x0e1c29, SCENE_TUNING.fogDensity);

const camera = new THREE.PerspectiveCamera(
  SCENE_TUNING.cameraFov,
  window.innerWidth / window.innerHeight,
  SCENE_TUNING.cameraNear,
  SCENE_TUNING.cameraFar
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.style.touchAction = "none";
ui.sceneHost.appendChild(renderer.domElement);

const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -6);
const dragPoint = new THREE.Vector3();
const previousPlayerPosition = new THREE.Vector3();
const movementInput = new THREE.Vector2();
const desiredMove = new THREE.Vector3();
const cameraForward = new THREE.Vector3();
const cameraRight = new THREE.Vector3();
const cameraTarget = new THREE.Vector3();
const desiredCameraPosition = new THREE.Vector3();
const modelScaleTarget = new THREE.Vector3();

const keys = Object.create(null);
const platforms = [];
const bursts = [];

const textures = createTextures();
const lights = createLights();

const state = {
  score: 0,
  bestScore: loadBestScore(),
  highestY: 0,
  gameOver: false,
  currentPlatform: null,
  ambientParticles: null,
  options: {
    lightMix: Number(ui.controls.lightRange.value),
    cameraDistance: Number(ui.controls.cameraRange.value) || CAMERA_TUNING.defaultDistance,
    particleTarget: Number(ui.controls.particleRange.value),
    shadowEnabled: ui.controls.shadowToggle.checked
  },
  pointer: {
    selectedDrone: false,
    draggingDrone: false,
    draggingCamera: false,
    hoverDrone: false,
    lastX: 0,
    lastY: 0
  },
  camera: {
    pitch: CAMERA_TUNING.defaultPitch,
    yawOffset: 0
  },
  generation: {
    seed: 1,
    random: null,
    position: new THREE.Vector3(),
    height: 0,
    trend: 1,
    nextIndex: 1
  },
  statusOverride: {
    text: "",
    timer: 0
  }
};

const player = {
  group: new THREE.Group(),
  model: null,
  velocity: new THREE.Vector3(),
  radius: PLAYER_TUNING.radius,
  grounded: false,
  headingYaw: 0,
  jumpSquash: 0,
  coyoteTimer: 0,
  jumpBuffer: 0
};

const drone = {
  group: new THREE.Group(),
  body: null,
  ring: null,
  light: null,
  hoverAnchorY: DRONE_TUNING.startPosition.y
};

buildWorld();
bindEvents();
restartGame();
animate();

/** Seeded random used by the platform generator. */
function createSeededRandom(seed) {
  return function () {
    let t = seed += 0x6d2b79f5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function loadBestScore() {
  try {
    return Number(localStorage.getItem(HIGH_SCORE_KEY) || 0);
  } catch (error) {
    return 0;
  }
}

function saveBestScore(value) {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(value));
  } catch (error) {
    return;
  }
}

function frameStep(delta, speed) {
  // Turn a per-second speed into a frame-safe lerp factor.
  return Math.min(1, delta * speed);
}

function queueStatusMessage(text, duration) {
  state.statusOverride.text = text;
  state.statusOverride.timer = duration;
}

function setStatus(text) {
  ui.status.textContent = text;
}

function setDroneSelected(selected) {
  state.pointer.selectedDrone = selected;
  ui.drone.textContent = selected ? TEXT.droneSelected : TEXT.droneFree;
}

function refreshCursor() {
  if (state.pointer.draggingDrone || state.pointer.draggingCamera) {
    renderer.domElement.style.cursor = "grabbing";
    return;
  }

  renderer.domElement.style.cursor = state.pointer.hoverDrone ? "grab" : "default";
}

function createCanvasTexture(draw, size) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  draw(ctx, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  return texture;
}

function createTextures() {
  const terrain = createCanvasTexture(function (ctx, size) {
    const gradient = ctx.createLinearGradient(0, 0, 0, size);
    gradient.addColorStop(0, "#638a67");
    gradient.addColorStop(0.5, "#46654f");
    gradient.addColorStop(1, "#2f4238");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 1400; i += 1) {
      ctx.fillStyle = Math.random() > 0.35 ? "rgba(232, 192, 130, 0.14)" : "rgba(35, 57, 37, 0.18)";
      ctx.beginPath();
      ctx.arc(Math.random() * size, Math.random() * size, 2 + Math.random() * 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 256);

  const metal = createCanvasTexture(function (ctx, size) {
    ctx.fillStyle = "#4a5662";
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 12; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)";
      ctx.fillRect(0, i * (size / 12), size, size / 12);
    }

    ctx.strokeStyle = "rgba(255, 194, 98, 0.16)";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, size - 16, size - 16);
  }, 128);

  const glow = createCanvasTexture(function (ctx, size) {
    const center = size / 2;
    const gradient = ctx.createRadialGradient(center, center, size * 0.08, center, center, size * 0.48);
    gradient.addColorStop(0, "rgba(255, 246, 221, 1)");
    gradient.addColorStop(0.28, "rgba(255, 201, 111, 0.95)");
    gradient.addColorStop(0.62, "rgba(255, 173, 73, 0.2)");
    gradient.addColorStop(1, "rgba(255, 173, 73, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }, 96);

  terrain.repeat.set(SCENE_TUNING.terrainTextureRepeat, SCENE_TUNING.terrainTextureRepeat);
  metal.repeat.set(SCENE_TUNING.metalTextureRepeat, SCENE_TUNING.metalTextureRepeat);

  return { terrain, metal, glow };
}

function createLights() {
  const hemi = new THREE.HemisphereLight(0x8ec0ff, 0x1a1d12, LIGHT_TUNING.hemiIntensity);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffddaf, LIGHT_TUNING.sunIntensity);
  sun.position.copy(LIGHT_TUNING.sunPosition);
  sun.castShadow = true;
  sun.shadow.mapSize.set(LIGHT_TUNING.sunShadowSize, LIGHT_TUNING.sunShadowSize);
  sun.shadow.camera.left = -LIGHT_TUNING.sunShadowBounds;
  sun.shadow.camera.right = LIGHT_TUNING.sunShadowBounds;
  sun.shadow.camera.top = LIGHT_TUNING.sunShadowBounds;
  sun.shadow.camera.bottom = -LIGHT_TUNING.sunShadowBounds;
  sun.shadow.camera.near = LIGHT_TUNING.sunShadowNear;
  sun.shadow.camera.far = LIGHT_TUNING.sunShadowFar;
  scene.add(sun);

  const fill = new THREE.PointLight(0x63b9ff, LIGHT_TUNING.fillIntensity, LIGHT_TUNING.fillRange, LIGHT_TUNING.fillDecay);
  fill.position.copy(LIGHT_TUNING.fillPosition);
  scene.add(fill);

  return { hemi, sun, fill };
}

/**
 * Height function for the ground mesh.
 * Radial falloff keeps the center higher, sine/cosine adds some shape.
 * @param {number} x
 * @param {number} z
 * @returns {number}
 */
function sampleTerrainHeight(x, z) {
  const radial = Math.sqrt(x * x + z * z);
  const mask = Math.max(0, 1 - radial / 36);
  const ridge = Math.sin(x * 0.16) * Math.cos(z * 0.18) * 1.8;

  return ridge * mask - Math.pow(radial / 36, 2.3) * 4.6 - 3.4;
}

function buildWorld() {
  // Static scene setup. Restart only resets gameplay state.
  buildTerrain();
  buildTowerGlow();
  buildPlayerModel();
  buildDrone();
  buildAmbientParticles();
  buildSkyDots();
}

function buildTerrain() {
  const geometry = new THREE.PlaneGeometry(90, 90, 110, 110);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;

  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    positions.setY(i, sampleTerrainHeight(x, z));
  }

  geometry.computeVertexNormals();

  const terrain = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      map: textures.terrain,
      color: 0xffffff,
      roughness: 0.98,
      metalness: 0.02
    })
  );
  terrain.receiveShadow = true;
  scene.add(terrain);
}

function buildTowerGlow() {
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(14, 20, 150, 40, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x204055,
      transparent: true,
      opacity: 0.08,
      side: THREE.BackSide
    })
  );
  shaft.position.y = 48;
  scene.add(shaft);
}

function buildPlayerModel() {
  player.group.position.set(0, PLAYER_TUNING.spawnHeight, 0);
  scene.add(player.group);

  const loader = new OBJLoader();
  loader.load(
    botModelUrl,
    function (model) {
      setupPlayerModel(model);
    },
    undefined,
    function () {
      setupPlayerModel(createFallbackPlayerModel());
    }
  );
}

function createFallbackPlayerModel() {
  const model = new THREE.Group();

  addFallbackBotPart(model, "Body", new THREE.BoxGeometry(0.68, 0.58, 0.44), 0, 0.29, 0);
  addFallbackBotPart(model, "Head", new THREE.BoxGeometry(0.48, 0.4, 0.36), 0, 0.78, 0);
  addFallbackBotPart(model, "Visor", new THREE.BoxGeometry(0.32, 0.14, 0.04), 0, 0.81, 0.2);
  addFallbackBotPart(model, "LegLeft", new THREE.BoxGeometry(0.16, 0.34, 0.16), -0.12, -0.17, 0);
  addFallbackBotPart(model, "LegRight", new THREE.BoxGeometry(0.16, 0.34, 0.16), 0.12, -0.17, 0);
  addFallbackBotPart(model, "Antenna", new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), 0, 1.1, 0);
  addFallbackBotPart(model, "AntennaTip", new THREE.SphereGeometry(0.05, 12, 10), 0, 1.25, 0);

  return model;
}

function addFallbackBotPart(parent, name, geometry, x, y, z) {
  const mesh = new THREE.Mesh(geometry);
  mesh.name = name;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function setupPlayerModel(model) {
  if (player.model) {
    player.group.remove(player.model);
  }

  model.scale.setScalar(PLAYER_TUNING.modelBaseScale);
  model.position.y = PLAYER_TUNING.modelBaseY;
  model.rotation.y = player.headingYaw;

  model.traverse(function (child) {
    if (!child.isMesh) {
      return;
    }

    child.castShadow = true;
    child.receiveShadow = true;

    if (child.name.indexOf("Visor") >= 0) {
      child.material = new THREE.MeshStandardMaterial({
        color: 0x9de9ff,
        emissive: 0x49c1e8,
        emissiveIntensity: 0.9,
        roughness: 0.25,
        metalness: 0.18
      });
      return;
    }

    if (child.name.indexOf("Head") >= 0) {
      child.material = new THREE.MeshStandardMaterial({
        color: 0xecf2ff,
        roughness: 0.32,
        metalness: 0.1
      });
      return;
    }

    child.material = new THREE.MeshStandardMaterial({
      color: 0xe0a450,
      roughness: 0.62,
      metalness: 0.2
    });
  });

  player.group.add(model);
  player.model = model;
}

function buildDrone() {
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(DRONE_TUNING.boxSize, DRONE_TUNING.boxHeight, DRONE_TUNING.boxSize),
    new THREE.MeshStandardMaterial({
      color: 0x79c9ff,
      emissive: 0x247db7,
      emissiveIntensity: 0.65,
      roughness: 0.34,
      metalness: 0.24
    })
  );
  body.castShadow = true;
  drone.group.add(body);
  drone.body = body;

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(DRONE_TUNING.ringRadius, DRONE_TUNING.ringTube, 10, 30),
    new THREE.MeshStandardMaterial({
      color: 0xffcb76,
      emissive: 0xff9d3b,
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.22
    })
  );
  ring.rotation.x = Math.PI / 2;
  drone.group.add(ring);
  drone.ring = ring;

  const light = new THREE.SpotLight(
    0xffdeab,
    DRONE_TUNING.lightIntensity,
    DRONE_TUNING.lightDistance,
    DRONE_TUNING.lightAngle,
    DRONE_TUNING.lightPenumbra,
    DRONE_TUNING.lightDecay
  );
  light.castShadow = true;
  light.shadow.mapSize.set(DRONE_TUNING.shadowMapSize, DRONE_TUNING.shadowMapSize);
  light.position.set(0, 0.2, 0);
  drone.group.add(light);
  drone.group.add(light.target);
  light.target.position.set(0, DRONE_TUNING.targetHeight, 0);
  drone.light = light;

  drone.group.position.copy(DRONE_TUNING.startPosition);
  scene.add(drone.group);
}

function buildAmbientParticles() {
  const particleCount = 180;
  const positions = new Float32Array(particleCount * 3);
  const particleData = [];

  for (let i = 0; i < particleCount; i += 1) {
    particleData.push({
      angle: Math.random() * Math.PI * 2,
      radius: randomBetween(4, 16),
      speed: randomBetween(0.25, 0.8),
      height: randomBetween(0, 65),
      wobble: randomBetween(0, 100)
    });
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.userData.particles = particleData;
  geometry.setDrawRange(0, state.options.particleTarget);

  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      map: textures.glow,
      transparent: true,
      opacity: 0.85,
      color: 0xffd27f,
      size: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );

  scene.add(points);
  state.ambientParticles = points;
}

function buildSkyDots() {
  const count = 240;
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i += 1) {
    const radius = randomBetween(55, 100);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.48;

    positions[i * 3] = Math.cos(theta) * Math.sin(phi) * radius;
    positions[i * 3 + 1] = 14 + Math.cos(phi) * radius * 0.45;
    positions[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * radius;
  }

  const points = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(positions, 3)),
    new THREE.PointsMaterial({
      color: 0xdbe9ff,
      size: 0.24,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    })
  );

  scene.add(points);
}

function bindEvents() {
  window.addEventListener("resize", onResize);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("blur", clearKeys);

  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("keyup", onKeyUp);

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointermove", onPointerMove);

  ui.controls.lightRange.addEventListener("input", syncControls);
  ui.controls.cameraRange.addEventListener("input", syncControls);
  ui.controls.particleRange.addEventListener("input", syncControls);
  ui.controls.shadowToggle.addEventListener("change", syncControls);
  ui.controls.restartButton.addEventListener("click", restartGame);
  ui.controls.retryButton.addEventListener("click", restartGame);
}

function onKeyDown(event) {
  if (KEY_CODES_TO_BLOCK.has(event.code)) {
    event.preventDefault();
  }

  keys[event.code] = true;

  if (event.code === "KeyR") {
    restartGame();
    return;
  }

  if (state.pointer.selectedDrone && event.code === "KeyQ") {
    drone.group.rotation.y += ROTATION_KEY_STEP;
    return;
  }

  if (state.pointer.selectedDrone && event.code === "KeyE") {
    drone.group.rotation.y -= ROTATION_KEY_STEP;
    return;
  }

  if (event.code === "Space" && !state.gameOver) {
    player.jumpBuffer = PLAYER_TUNING.jumpBufferTime;
  }
}

function onKeyUp(event) {
  keys[event.code] = false;
}

function clearKeys() {
  Object.keys(keys).forEach(function (code) {
    keys[code] = false;
  });
}

function syncControls() {
  state.options.lightMix = Number(ui.controls.lightRange.value);
  state.options.cameraDistance = Number(ui.controls.cameraRange.value);
  state.options.particleTarget = Number(ui.controls.particleRange.value);
  state.options.shadowEnabled = ui.controls.shadowToggle.checked;

  ui.controls.lightValue.textContent = state.options.lightMix.toFixed(2);
  ui.controls.cameraValue.textContent = String(state.options.cameraDistance);
  ui.controls.particleValue.textContent = String(state.options.particleTarget);

  renderer.shadowMap.enabled = state.options.shadowEnabled;
  lights.sun.castShadow = state.options.shadowEnabled;

  if (drone.light) {
    drone.light.castShadow = state.options.shadowEnabled;
  }

  if (state.ambientParticles) {
    state.ambientParticles.geometry.setDrawRange(0, state.options.particleTarget);
  }

  applyLighting(clock.elapsedTime);
}

function restartGame() {
  resetRunState();
  rebuildPlatforms();
  resetPlayerToStart();
  resetDrone();
  clearBursts();
  syncControls();
  updateHud();
  updateStatus(0);
  updateCamera(1);
}

function resetRunState() {
  state.generation.seed = Math.floor(Date.now() % 100000);
  state.score = 0;
  state.highestY = 0;
  state.gameOver = false;
  state.currentPlatform = null;
  state.camera.yawOffset = 0;
  state.statusOverride.text = "";
  state.statusOverride.timer = 0;

  state.pointer.draggingDrone = false;
  state.pointer.draggingCamera = false;
  state.pointer.hoverDrone = false;
  state.pointer.lastX = 0;
  state.pointer.lastY = 0;

  setDroneSelected(false);
  setStatus(TEXT.defaultStatus);
  ui.gameOverCard.classList.add("hidden");
  refreshCursor();
}

function rebuildPlatforms() {
  clearPlatforms();
  resetPlatformGeneration();

  const basePlatform = createPlatform({
    index: 0,
    position: new THREE.Vector3(0, 0, 0),
    size: PLATFORM_TUNING.basePlatformSize.clone(),
    type: "start"
  });

  platforms.push(basePlatform);
  scene.add(basePlatform.group);
  appendPlatforms(PLATFORM_TUNING.initialPlatformCount);
}

function resetPlatformGeneration() {
  state.generation.random = createSeededRandom(state.generation.seed);
  state.generation.position.set(0, 0, 0);
  state.generation.height = 0;
  state.generation.trend = state.generation.random() > 0.5 ? 1 : -1;
  state.generation.nextIndex = 1;
}

/**
 * Builds the next chunk of platforms.
 * Spacing gets a bit harder as the index goes up.
 * @param {number} count
 */
function appendPlatforms(count) {
  const rng = state.generation.random;

  for (let step = 0; step < count; step += 1) {
    const index = state.generation.nextIndex;
    const difficulty = Math.min(index / PLATFORM_TUNING.difficultyDivisor, PLATFORM_TUNING.maxDifficulty);
    const size = pickPlatformSize(rng);
    const challengeJump = rng() > PLATFORM_TUNING.challengeChanceBase - difficulty * PLATFORM_TUNING.challengeChanceDifficultyFactor;
    const levelHeight = computeNextPlatformHeight(state.generation.height, difficulty, challengeJump, rng);
    const placement = findPlatformPlacement(
      state.generation.position,
      levelHeight,
      size,
      difficulty,
      challengeJump,
      state.generation.trend,
      rng
    );
    const platform = createPlatform({
      index: index,
      position: placement.candidate.clone(),
      size: size,
      type: getPlatformType(index)
    });

    platforms.push(platform);
    scene.add(platform.group);

    state.generation.position.copy(placement.candidate);
    state.generation.height = levelHeight;
    state.generation.trend = placement.lateralTrend;
    state.generation.nextIndex += 1;
  }
}

function pickPlatformSize(rng) {
  const size = PLATFORM_TUNING.sizeOptions[Math.floor(rng() * PLATFORM_TUNING.sizeOptions.length)];
  return new THREE.Vector3(size.w, PLATFORM_TUNING.platformHeight, size.d);
}

function getPlatformType(index) {
  if (index % PLATFORM_TUNING.boostEvery === 0) {
    return "boost";
  }

  if (index % PLATFORM_TUNING.fragileEvery === 0) {
    return "fragile";
  }

  return "normal";
}

/**
 * Next platform height.
 * Always goes up, then adds difficulty and a small random offset.
 * @param {number} baseHeight
 * @param {number} difficulty
 * @param {boolean} challengeJump
 * @param {() => number} rng
 * @returns {number}
 */
function computeNextPlatformHeight(baseHeight, difficulty, challengeJump, rng) {
  return (
    baseHeight +
    (challengeJump ? PLATFORM_TUNING.challengeHeightStep : PLATFORM_TUNING.normalHeightStep) +
    difficulty * (challengeJump ? PLATFORM_TUNING.challengeHeightDifficulty : PLATFORM_TUNING.normalHeightDifficulty) +
    rng() * (challengeJump ? PLATFORM_TUNING.challengeHeightJitter : PLATFORM_TUNING.normalHeightJitter)
  );
}

/**
 * Try the normal placement first, then a simpler fallback.
 * @param {THREE.Vector3} currentPosition
 * @param {number} levelHeight
 * @param {THREE.Vector3} size
 * @param {number} difficulty
 * @param {boolean} challengeJump
 * @param {number} lateralTrend
 * @param {() => number} rng
 * @returns {object}
 */
function findPlatformPlacement(currentPosition, levelHeight, size, difficulty, challengeJump, lateralTrend, rng) {
  return (
    tryPrimaryPlatformCandidate(currentPosition, levelHeight, size, difficulty, challengeJump, lateralTrend, rng) ||
    tryFallbackPlatformCandidate(currentPosition, levelHeight, size, lateralTrend, rng)
  );
}

/**
 * Main placement pass.
 * It samples a few candidates until one fits the jump distance and overlap rules.
 * @param {THREE.Vector3} currentPosition
 * @param {number} levelHeight
 * @param {THREE.Vector3} size
 * @param {number} difficulty
 * @param {boolean} challengeJump
 * @param {number} lateralTrend
 * @param {() => number} rng
 * @returns {object | null}
 */
function tryPrimaryPlatformCandidate(currentPosition, levelHeight, size, difficulty, challengeJump, lateralTrend, rng) {
  // First pass: try to keep the path varied but still reachable.
  for (let attempt = 0; attempt < PLATFORM_TUNING.primaryAttempts; attempt += 1) {
    // Reusing the last direction keeps some rhythm. Flipping it avoids long drift to one side.
    const direction = rng() > PLATFORM_TUNING.keepDirectionChance ? -lateralTrend : lateralTrend;
    const lateralStep = challengeJump
      ? PLATFORM_TUNING.challengeLateralStep + difficulty * PLATFORM_TUNING.challengeLateralDifficulty + rng() * PLATFORM_TUNING.challengeLateralJitter
      : PLATFORM_TUNING.normalLateralStep + difficulty * PLATFORM_TUNING.normalLateralDifficulty + rng() * PLATFORM_TUNING.normalLateralJitter;
    const forwardStep = challengeJump
      ? PLATFORM_TUNING.challengeForwardStep + difficulty * PLATFORM_TUNING.challengeForwardDifficulty + rng() * PLATFORM_TUNING.challengeForwardJitter
      : PLATFORM_TUNING.normalForwardStep + difficulty * PLATFORM_TUNING.normalForwardDifficulty + rng() * PLATFORM_TUNING.normalForwardJitter;

    // Small noise helps the route look less repetitive.
    let targetX = currentPosition.x + direction * lateralStep + (rng() - 0.5) * PLATFORM_TUNING.lateralNoise;

    if (targetX < PLATFORM_TUNING.minX || targetX > PLATFORM_TUNING.maxX) {
      targetX = currentPosition.x - direction * (PLATFORM_TUNING.redirectStep + rng() * PLATFORM_TUNING.redirectJitter);
    }

    targetX = THREE.MathUtils.clamp(targetX, PLATFORM_TUNING.minX, PLATFORM_TUNING.maxX);

    if (Math.abs(targetX - currentPosition.x) < PLATFORM_TUNING.minHorizontalShift) {
      continue;
    }

    const candidate = new THREE.Vector3(targetX, levelHeight, currentPosition.z + forwardStep);
    const stepDistance = Math.hypot(candidate.x - currentPosition.x, candidate.z - currentPosition.z);

    if (stepDistance < PLATFORM_TUNING.minJumpDistance || stepDistance > PLATFORM_TUNING.maxJumpDistance + difficulty * PLATFORM_TUNING.maxJumpDifficulty) {
      continue;
    }

    if (!isPlatformSpotFree(candidate, size)) {
      continue;
    }

    return { candidate, lateralTrend: direction };
  }

  return null;
}

/**
 * Fallback placement when the main search fails.
 * Looser rules make sure the route can keep going.
 * @param {THREE.Vector3} currentPosition
 * @param {number} levelHeight
 * @param {THREE.Vector3} size
 * @param {number} lateralTrend
 * @param {() => number} rng
 * @returns {object}
 */
function tryFallbackPlatformCandidate(currentPosition, levelHeight, size, lateralTrend, rng) {
  // Simpler backup placement.
  for (let attempt = 0; attempt < PLATFORM_TUNING.fallbackAttempts; attempt += 1) {
    const direction = rng() > 0.5 ? 1 : -1;
    const candidate = new THREE.Vector3(
      THREE.MathUtils.clamp(
        currentPosition.x + direction * (PLATFORM_TUNING.fallbackStep + rng() * PLATFORM_TUNING.fallbackJitter),
        PLATFORM_TUNING.fallbackMinX,
        PLATFORM_TUNING.fallbackMaxX
      ),
      levelHeight,
      currentPosition.z + PLATFORM_TUNING.fallbackForwardStep + rng() * PLATFORM_TUNING.fallbackForwardJitter
    );

    if (!isPlatformSpotFree(candidate, size)) {
      continue;
    }

    return { candidate, lateralTrend: direction };
  }

  const emergencyDirection = lateralTrend * -1;
  return {
    candidate: new THREE.Vector3(
      THREE.MathUtils.clamp(
        currentPosition.x + emergencyDirection * PLATFORM_TUNING.emergencyStep,
        PLATFORM_TUNING.emergencyMinX,
        PLATFORM_TUNING.emergencyMaxX
      ),
      levelHeight,
      currentPosition.z + PLATFORM_TUNING.emergencyForwardStep
    ),
    lateralTrend: emergencyDirection
  };
}

/**
 * Checks if a new platform would sit too close to an existing one.
 * @param {THREE.Vector3} position
 * @param {THREE.Vector3} size
 * @returns {boolean}
 */
function isPlatformSpotFree(position, size) {
  for (const platform of platforms) {
    const dx = position.x - platform.position.x;
    const dz = position.z - platform.position.z;
    const distance2D = Math.sqrt(dx * dx + dz * dz);
    const verticalGap = Math.abs(position.y - platform.position.y);
    const minDistance =
      Math.max(size.x, size.z) * PLATFORM_TUNING.minSpacingFactor +
      Math.max(platform.size.x, platform.size.z) * PLATFORM_TUNING.minSpacingFactor +
      PLATFORM_TUNING.minSpacingPadding;

    if (verticalGap < PLATFORM_TUNING.closeVerticalGap && distance2D < minDistance) {
      return false;
    }

    if (verticalGap < PLATFORM_TUNING.overlapVerticalGap && distance2D < PLATFORM_TUNING.overlapDistance) {
      return false;
    }
  }

  return true;
}

function ensurePlatformBuffer(currentIndex) {
  if (state.generation.nextIndex - currentIndex <= PLATFORM_TUNING.refillThreshold) {
    appendPlatforms(PLATFORM_TUNING.refillCount);
  }
}

function clearPlatforms() {
  while (platforms.length) {
    const platform = platforms.pop();
    scene.remove(platform.group);
  }
}

function createPlatform(config) {
  const group = new THREE.Group();
  group.position.copy(config.position);

  const style = PLATFORM_TYPE_STYLES[config.type];
  const mainMesh = new THREE.Mesh(
    new THREE.BoxGeometry(config.size.x, config.size.y, config.size.z),
    new THREE.MeshStandardMaterial({
      map: textures.metal,
      color: style.color,
      emissive: style.emissive,
      emissiveIntensity: style.emissiveIntensity,
      roughness: 0.76,
      metalness: 0.22
    })
  );
  mainMesh.castShadow = true;
  mainMesh.receiveShadow = true;
  group.add(mainMesh);

  const halo = createPlatformHalo(config);
  if (halo) {
    group.add(halo);
  }

  return {
    index: config.index,
    type: config.type,
    group: group,
    mainMesh: mainMesh,
    size: config.size.clone(),
    position: config.position.clone(),
    fragileTimer: 0,
    broken: false
  };
}

function createPlatformHalo(config) {
  if (config.type !== "boost" && config.type !== "fragile") {
    return null;
  }

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(Math.max(config.size.x, config.size.z) * 0.28, 0.08, 10, 28),
    new THREE.MeshStandardMaterial({
      color: config.type === "boost" ? 0x88d7ff : 0xffa070,
      emissive: config.type === "boost" ? 0x3aa9f7 : 0xd56a38,
      emissiveIntensity: 0.7,
      roughness: 0.35,
      metalness: 0.28
    })
  );

  halo.rotation.x = Math.PI / 2;
  halo.position.y = config.size.y * 0.52 + 0.05;

  return halo;
}

function resetPlayerToStart() {
  const basePlatform = platforms[0];
  const nextPlatform = platforms[1] || basePlatform;
  const startYaw = getStartYaw(basePlatform, nextPlatform);
  const spawnY = getPlatformTop(basePlatform) + player.radius + 0.2;

  player.group.position.set(basePlatform.position.x, spawnY, basePlatform.position.z);
  player.velocity.set(0, 0, 0);
  player.grounded = true;
  player.headingYaw = startYaw;
  player.jumpSquash = 0;
  player.coyoteTimer = 0;
  player.jumpBuffer = 0;

  state.currentPlatform = basePlatform;
  state.camera.yawOffset = startYaw;

  if (player.model) {
    player.model.position.y = PLAYER_TUNING.modelBaseY;
    player.model.rotation.x = 0;
    player.model.rotation.y = startYaw;
    player.model.scale.setScalar(PLAYER_TUNING.modelBaseScale);
  }
}

function getStartYaw(basePlatform, nextPlatform) {
  const dx = nextPlatform.position.x - basePlatform.position.x;
  const dz = nextPlatform.position.z - basePlatform.position.z;

  if (dx * dx + dz * dz <= 0.001) {
    return 0;
  }

  return Math.atan2(dx, dz);
}

function resetDrone() {
  drone.hoverAnchorY = DRONE_TUNING.startPosition.y;
  drone.group.position.copy(DRONE_TUNING.startPosition);
  drone.group.rotation.set(0, 0, 0);
}

function clearBursts() {
  while (bursts.length) {
    disposeBurst(bursts.pop());
  }
}

function disposeBurst(burst) {
  scene.remove(burst.points);
  burst.points.geometry.dispose();
  burst.points.material.dispose();
}

function updateHud() {
  ui.score.textContent = String(state.score);
  ui.best.textContent = String(state.bestScore);
  ui.height.textContent = `${Math.max(0, Math.round(state.highestY))} m`;
  ui.finalScore.textContent = String(state.score);
  ui.finalBest.textContent = String(state.bestScore);
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function updatePointer(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

function pointerHitsDrone() {
  if (!drone.body) {
    return false;
  }

  raycaster.setFromCamera(pointerNdc, camera);
  return raycaster.intersectObject(drone.body, false).length > 0;
}

function onPointerDown(event) {
  updatePointer(event);
  state.pointer.lastX = event.clientX;
  state.pointer.lastY = event.clientY;

  if (pointerHitsDrone()) {
    setDroneSelected(true);
    state.pointer.draggingDrone = true;
    state.pointer.draggingCamera = false;
    refreshCursor();
    return;
  }

  setDroneSelected(false);
  state.pointer.hoverDrone = false;
  state.pointer.draggingDrone = false;
  state.pointer.draggingCamera = true;
  refreshCursor();
}

function onPointerMove(event) {
  updatePointer(event);

  if (state.pointer.draggingDrone) {
    dragDroneToPointer();
    return;
  }

  if (state.pointer.draggingCamera) {
    dragCamera(event);
    return;
  }

  state.pointer.hoverDrone = pointerHitsDrone();
  refreshCursor();
}

function dragDroneToPointer() {
  dragPlane.constant = -Math.max(
    player.group.position.y + PLAYER_TUNING.dragPlaneFollowOffset,
    PLAYER_TUNING.dragPlaneBaseHeight
  );

  raycaster.setFromCamera(pointerNdc, camera);

  if (!raycaster.ray.intersectPlane(dragPlane, dragPoint)) {
    return;
  }

  dragPoint.x = THREE.MathUtils.clamp(dragPoint.x, -DRONE_TUNING.moveClamp, DRONE_TUNING.moveClamp);
  dragPoint.z = THREE.MathUtils.clamp(dragPoint.z, -DRONE_TUNING.moveClamp, DRONE_TUNING.moveClamp);
  drone.hoverAnchorY = -dragPlane.constant;
  drone.group.position.set(dragPoint.x, drone.hoverAnchorY, dragPoint.z);
}

function dragCamera(event) {
  const deltaX = event.clientX - state.pointer.lastX;
  const deltaY = event.clientY - state.pointer.lastY;

  state.camera.yawOffset -= deltaX * CAMERA_TUNING.dragYawSpeed;
  state.camera.pitch = THREE.MathUtils.clamp(
    state.camera.pitch + deltaY * CAMERA_TUNING.dragPitchSpeed,
    CAMERA_TUNING.minPitch,
    CAMERA_TUNING.maxPitch
  );
  state.pointer.lastX = event.clientX;
  state.pointer.lastY = event.clientY;
  refreshCursor();
}

function onPointerUp(event) {
  if (event) {
    updatePointer(event);
    state.pointer.hoverDrone = pointerHitsDrone();
  }

  state.pointer.draggingDrone = false;
  state.pointer.draggingCamera = false;
  refreshCursor();
}

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.033);
  const time = clock.elapsedTime;

  updatePlayer(delta, time);
  updatePlatforms(delta, time);
  updateDrone(time);
  updateAmbientParticles(time);
  updateBursts(delta);
  updateCamera(delta);
  updateStatus(delta);
  applyLighting(time);

  renderer.render(scene, camera);
}

/**
 * Player update for one frame.
 * Read input, move, solve collisions, then update visuals.
 * @param {number} delta
 * @param {number} time
 */
function updatePlayer(delta, time) {
  if (state.gameOver) {
    updateGameOverPose(delta);
    return;
  }

  previousPlayerPosition.copy(player.group.position);

  const input = readMovementInput();
  updateDesiredMoveFromInput(input, delta);
  updatePlayerTimers(delta);
  tryBufferedJump();
  updateHorizontalVelocity(input, delta);

  player.velocity.y -= PLAYER_TUNING.gravity * delta;
  player.jumpSquash = Math.max(0, player.jumpSquash - delta * PLAYER_TUNING.jumpSquashDecaySpeed);

  movePlayerAndDrone(delta);

  player.grounded = false;
  resolvePlayerCollisions(previousPlayerPosition);
  const touchedGround = resolveGroundCollision(previousPlayerPosition);

  updatePlayerModelVisuals(delta, time);

  if (touchedGround || player.group.position.y < PLAYER_TUNING.fallOutY) {
    finishRun();
  }
}

function updateGameOverPose(delta) {
  if (!player.model) {
    return;
  }

  player.model.rotation.x = THREE.MathUtils.lerp(
    player.model.rotation.x,
    PLAYER_TUNING.gameOverTilt,
    delta * PLAYER_TUNING.gameOverTiltLerpSpeed
  );
}

function readMovementInput() {
  movementInput.set(
    (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0),
    (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0)
  );

  return movementInput;
}

/**
 * Turns input into a world-space move direction using camera yaw.
 * @param {THREE.Vector2} input
 * @param {number} delta
 */
function updateDesiredMoveFromInput(input, delta) {
  if (input.lengthSq() === 0) {
    desiredMove.set(0, 0, 0);
    return;
  }

  input.normalize();

  // Build a flat forward/right basis from camera yaw.
  cameraForward.set(Math.sin(state.camera.yawOffset), 0, Math.cos(state.camera.yawOffset)).normalize();
  cameraRight.set(-cameraForward.z, 0, cameraForward.x).normalize();
  desiredMove.copy(cameraForward).multiplyScalar(input.y).addScaledVector(cameraRight, input.x);

  if (desiredMove.lengthSq() > 0) {
    desiredMove.normalize();
  }

  const movementYaw = Math.atan2(desiredMove.x, desiredMove.z);
  player.headingYaw = dampAngle(player.headingYaw, movementYaw, frameStep(delta, PLAYER_TUNING.turnSpeed));
}

function updatePlayerTimers(delta) {
  player.coyoteTimer = player.grounded ? PLAYER_TUNING.coyoteTime : Math.max(0, player.coyoteTimer - delta);
  player.jumpBuffer = Math.max(0, player.jumpBuffer - delta);
}

function tryBufferedJump() {
  if (player.jumpBuffer <= 0) {
    return;
  }

  if (!player.grounded && player.coyoteTimer <= 0) {
    return;
  }

  triggerJump();
}

function triggerJump() {
  player.velocity.y = PLAYER_TUNING.jumpSpeed;
  player.grounded = false;
  player.coyoteTimer = 0;
  player.jumpBuffer = 0;
  player.jumpSquash = PLAYER_TUNING.jumpSquashFull;
  state.currentPlatform = null;
}

/**
 * Smooth horizontal movement.
 * On ground it reacts faster, in air it reacts slower.
 * @param {THREE.Vector2} input
 * @param {number} delta
 */
function updateHorizontalVelocity(input, delta) {
  const moveSpeed = Math.abs(input.x) > 0.01 && Math.abs(input.y) < 0.01 ? PLAYER_TUNING.strafeSpeed : PLAYER_TUNING.moveSpeed;
  const backwardFactor = input.y < -0.1 ? PLAYER_TUNING.backwardFactor : 1;
  const desiredX = desiredMove.x * moveSpeed * backwardFactor;
  const desiredZ = desiredMove.z * moveSpeed * backwardFactor;
  const control = player.grounded ? PLAYER_TUNING.groundControl : PLAYER_TUNING.groundControl * PLAYER_TUNING.airControl;
  const braking = player.grounded ? PLAYER_TUNING.groundBrake : PLAYER_TUNING.airBrake;
  const responsiveness = desiredMove.lengthSq() > 0 ? control : braking;

  player.velocity.x = THREE.MathUtils.damp(player.velocity.x, desiredX, responsiveness, delta);
  player.velocity.z = THREE.MathUtils.damp(player.velocity.z, desiredZ, responsiveness, delta);
}

function movePlayerAndDrone(delta) {
  player.group.position.addScaledVector(player.velocity, delta);
  drone.group.position.x += player.velocity.x * delta;
  drone.group.position.z += player.velocity.z * delta;
  drone.hoverAnchorY += player.velocity.y * delta;
}

/**
 * Platform collision pass.
 * Top hits have priority, then bottom hits, then side push-out.
 * @param {THREE.Vector3} previousPosition
 */
function resolvePlayerCollisions(previousPosition) {
  // Keep the order simple: top, bottom, sides.
  for (const platform of platforms) {
    if (platform.broken) {
      continue;
    }

    if (canLandOnPlatform(platform, previousPosition)) {
      landOnPlatform(platform);
      return;
    }

    if (didHitPlatformFromBelow(platform, previousPosition)) {
      player.group.position.y = getPlatformBottom(platform) - player.radius - 0.01;
      player.velocity.y = Math.min(player.velocity.y, 0);
      continue;
    }

    resolvePlatformSideCollision(platform);
  }

  state.currentPlatform = null;
}

function canLandOnPlatform(platform, previousPosition) {
  const top = getPlatformTop(platform);

  return (
    isInsidePlatformXZ(platform, player.radius * PLATFORM_TUNING.sideCollisionPadding) &&
    player.velocity.y <= 0 &&
    previousPosition.y - player.radius >= top - PLATFORM_TUNING.landingTopTolerance &&
    player.group.position.y - player.radius <= top + PLATFORM_TUNING.landingBottomTolerance
  );
}

function didHitPlatformFromBelow(platform, previousPosition) {
  const bottom = getPlatformBottom(platform);

  return (
    isInsidePlatformXZ(platform, player.radius * PLATFORM_TUNING.sideCollisionPadding) &&
    player.velocity.y > 0 &&
    previousPosition.y + player.radius < bottom - PLATFORM_TUNING.landingTopTolerance &&
    player.group.position.y + player.radius >= bottom
  );
}

/**
 * Side collision against one platform.
 * Push on the axis with the smaller overlap.
 * @param {object} platform
 */
function resolvePlatformSideCollision(platform) {
  const top = getPlatformTop(platform);
  const bottom = getPlatformBottom(platform);
  const overlapX = platform.size.x * 0.5 + player.radius - Math.abs(player.group.position.x - platform.position.x);
  const overlapZ = platform.size.z * 0.5 + player.radius - Math.abs(player.group.position.z - platform.position.z);
  const insideHeight =
    player.group.position.y > bottom + player.radius * PLATFORM_TUNING.insideHeightMinFactor &&
    player.group.position.y < top - player.radius * PLATFORM_TUNING.insideHeightMaxFactor;

  if (overlapX <= 0 || overlapZ <= 0 || !insideHeight) {
    return;
  }

  if (overlapX < overlapZ) {
    player.group.position.x += player.group.position.x < platform.position.x
      ? -overlapX - PLATFORM_TUNING.collisionPushOut
      : overlapX + PLATFORM_TUNING.collisionPushOut;
    player.velocity.x = 0;
    return;
  }

  player.group.position.z += player.group.position.z < platform.position.z
    ? -overlapZ - PLATFORM_TUNING.collisionPushOut
    : overlapZ + PLATFORM_TUNING.collisionPushOut;
  player.velocity.z = 0;
}

function isInsidePlatformXZ(platform, padding) {
  const halfX = platform.size.x * 0.5 + padding;
  const halfZ = platform.size.z * 0.5 + padding;

  return (
    Math.abs(player.group.position.x - platform.position.x) <= halfX &&
    Math.abs(player.group.position.z - platform.position.z) <= halfZ
  );
}

function getPlatformTop(platform) {
  return platform.group.position.y + platform.size.y * 0.5;
}

function getPlatformBottom(platform) {
  return platform.group.position.y - platform.size.y * 0.5;
}

/**
 * Fallback collision with the ground mesh.
 * If this happens, the run is over.
 * @param {THREE.Vector3} previousPosition
 * @returns {boolean}
 */
function resolveGroundCollision(previousPosition) {
  // Only check ground when there is no platform below and the player is falling.
  if (state.currentPlatform || player.velocity.y > 0) {
    return false;
  }

  const terrainY = sampleTerrainHeight(player.group.position.x, player.group.position.z);
  const wasAboveGround = previousPosition.y - player.radius >= terrainY - PLATFORM_TUNING.landingTopTolerance;
  const isTouchingGround = player.group.position.y - player.radius <= terrainY;

  if (!wasAboveGround || !isTouchingGround) {
    return false;
  }

  player.group.position.y = terrainY + player.radius;
  player.velocity.y = 0;
  player.grounded = true;
  state.currentPlatform = null;

  return true;
}

/**
 * Handle a clean landing.
 * Also updates score and special platform behavior.
 * @param {object} platform
 */
function landOnPlatform(platform) {
  const previousPlatform = state.currentPlatform;
  const changedPlatform = platform !== previousPlatform;
  const top = getPlatformTop(platform);

  player.group.position.y = top + player.radius;
  player.velocity.y = 0;
  player.grounded = true;
  player.coyoteTimer = PLAYER_TUNING.coyoteTime;
  state.currentPlatform = platform;
  state.highestY = Math.max(state.highestY, platform.group.position.y);

  if (platform.index > state.score) {
    state.score = platform.index;

    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      saveBestScore(state.bestScore);
    }
  }

  updateHud();
  ensurePlatformBuffer(platform.index);

  if (changedPlatform) {
    spawnBurst(
      new THREE.Vector3(platform.position.x, top + PLAYER_TUNING.landingBurstHeight, platform.position.z),
      platform.type === "boost" ? 0x8ddcff : 0xffcf82
    );
  }

  if (platform.type === "boost" && changedPlatform) {
    player.velocity.y = PLAYER_TUNING.jumpSpeed + PLATFORM_TUNING.boostJumpBonus;
    player.grounded = false;
    state.currentPlatform = null;
    queueStatusMessage(TEXT.boostLand, 0.5);
    return;
  }

  if (platform.type === "fragile" && changedPlatform) {
    platform.fragileTimer = Math.max(platform.fragileTimer, PLATFORM_TUNING.fragileBreakDelay);
    queueStatusMessage(TEXT.fragileLand, 0.7);
  }
}

/**
 * Fake animation from movement values.
 * No clips here, just squash, stretch and tilt from physics.
 * @param {number} delta
 * @param {number} time
 */
function updatePlayerModelVisuals(delta, time) {
  if (!player.model) {
    return;
  }

  const bob = player.grounded ? Math.sin(time * PLAYER_TUNING.groundedBobSpeed) * PLAYER_TUNING.groundedBobAmount : 0;
  const stretch = player.grounded
    ? 1 - player.jumpSquash * PLAYER_TUNING.groundedStretchFactor
    : THREE.MathUtils.clamp(
      1 + player.velocity.y * PLAYER_TUNING.airStretchFactor,
      PLAYER_TUNING.airStretchMin,
      PLAYER_TUNING.airStretchMax
    );
  const width = player.grounded
    ? 1 + player.jumpSquash * PLAYER_TUNING.groundedWidthFactor
    : THREE.MathUtils.clamp(
      1 - player.velocity.y * PLAYER_TUNING.airWidthFactor,
      PLAYER_TUNING.airWidthMin,
      PLAYER_TUNING.airWidthMax
    );

  player.model.position.y = PLAYER_TUNING.modelBaseY + bob;
  player.model.rotation.y = THREE.MathUtils.lerp(
    player.model.rotation.y,
    player.headingYaw,
    delta * PLAYER_TUNING.modelYawLerpSpeed
  );
  player.model.rotation.x = THREE.MathUtils.lerp(
    player.model.rotation.x,
    player.grounded
      ? 0
      : THREE.MathUtils.clamp(
        -player.velocity.y * PLAYER_TUNING.airTiltFactor,
        PLAYER_TUNING.airTiltMin,
        PLAYER_TUNING.airTiltMax
      ),
    delta * PLAYER_TUNING.modelTiltLerpSpeed
  );

  modelScaleTarget.set(
    PLAYER_TUNING.modelBaseScale * width,
    PLAYER_TUNING.modelBaseScale * stretch,
    PLAYER_TUNING.modelBaseScale * width
  );
  player.model.scale.lerp(modelScaleTarget, delta * PLAYER_TUNING.modelScaleLerpSpeed);
}

function updatePlatforms(delta, time) {
  for (const platform of platforms) {
    updatePlatformVerticalMotion(platform, time);
    updateFragilePlatform(platform, delta, time);
    updateBrokenPlatform(platform, delta);
  }
}

function updatePlatformVerticalMotion(platform, time) {
  if (platform.broken) {
    return;
  }

  if (platform.type === "boost") {
    platform.group.position.y =
      platform.position.y +
      Math.sin(time * PLATFORM_TUNING.boostBobSpeed + platform.index) * PLATFORM_TUNING.boostBobHeight;
    return;
  }

  platform.group.position.y = platform.position.y;
}

function updateFragilePlatform(platform, delta, time) {
  if (platform.fragileTimer <= 0) {
    return;
  }

  platform.fragileTimer -= delta;
  platform.group.rotation.z = Math.sin(time * PLATFORM_TUNING.fragileShakeSpeed) * PLATFORM_TUNING.fragileShakeAmount;

  if (platform.fragileTimer <= 0) {
    platform.broken = true;
  }
}

function updateBrokenPlatform(platform, delta) {
  if (!platform.broken) {
    if (platform.type !== "fragile") {
      platform.group.rotation.z = 0;
    }
    return;
  }

  platform.group.position.y -= delta * PLATFORM_TUNING.brokenFallSpeed;
  platform.group.rotation.x += delta * PLATFORM_TUNING.brokenSpinSpeed;
  platform.mainMesh.material.opacity = THREE.MathUtils.clamp(
    platform.mainMesh.material.opacity - delta * PLATFORM_TUNING.brokenFadeSpeed,
    0,
    1
  );
  platform.mainMesh.material.transparent = true;
}

function updateDrone(time) {
  drone.group.position.y = drone.hoverAnchorY + Math.sin(time * DRONE_TUNING.hoverSpeed) * DRONE_TUNING.hoverAmount;
  drone.ring.rotation.z += DRONE_TUNING.ringSpinSpeed;
  drone.light.target.position.set(
    Math.sin(drone.group.rotation.y) * DRONE_TUNING.targetReach,
    DRONE_TUNING.targetHeight,
    Math.cos(drone.group.rotation.y) * DRONE_TUNING.targetReach
  );
}

function updateAmbientParticles(time) {
  const geometry = state.ambientParticles.geometry;
  const particleData = geometry.userData.particles;
  const positions = geometry.attributes.position.array;

  for (let i = 0; i < particleData.length; i += 1) {
    const item = particleData[i];
    const angle = item.angle + time * item.speed;
    positions[i * 3] = Math.cos(angle) * item.radius;
    positions[i * 3 + 1] = item.height + Math.sin(time * 2 + item.wobble) * 0.5;
    positions[i * 3 + 2] = Math.sin(angle * 1.2) * item.radius;
  }

  geometry.attributes.position.needsUpdate = true;
}

function spawnBurst(origin, color) {
  const count = 18;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const velocity = [];

  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = origin.x;
    positions[i * 3 + 1] = origin.y;
    positions[i * 3 + 2] = origin.z;

    velocity.push(
      new THREE.Vector3(
        randomBetween(-1, 1),
        randomBetween(0, 2.2),
        randomBetween(-1, 1)
      ).multiplyScalar(randomBetween(1.25, 2.65))
    );
  }

  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      map: textures.glow,
      color: color,
      size: 1.15,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );

  scene.add(points);
  bursts.push({ points, velocity, life: 0.9 });
}

function updateBursts(delta) {
  for (let i = bursts.length - 1; i >= 0; i -= 1) {
    const burst = bursts[i];
    const positions = burst.points.geometry.attributes.position.array;
    burst.life -= delta;

    for (let j = 0; j < burst.velocity.length; j += 1) {
      const item = burst.velocity[j];
      positions[j * 3] += item.x * delta;
      positions[j * 3 + 1] += item.y * delta;
      positions[j * 3 + 2] += item.z * delta;
      item.y -= 3.6 * delta;
    }

    burst.points.geometry.attributes.position.needsUpdate = true;
    burst.points.material.opacity = Math.max(burst.life, 0) * 1.1;

    if (burst.life <= 0) {
      disposeBurst(burst);
      bursts.splice(i, 1);
    }
  }
}

/**
 * Third-person follow camera.
 * Yaw + pitch give the orbit, then lerp keeps it smooth.
 * @param {number} delta
 */
function updateCamera(delta) {
  // While moving forward, gently pull the camera behind the player.
  const movingForward = (keys.KeyW || keys.ArrowUp) && !(keys.KeyS || keys.ArrowDown);

  if (!state.pointer.draggingCamera && movingForward) {
    state.camera.yawOffset = dampAngle(
      state.camera.yawOffset,
      player.headingYaw,
      frameStep(delta, CAMERA_TUNING.autoAlignSpeed)
    );
  }

  const planarDistance = Math.cos(state.camera.pitch) * state.options.cameraDistance;
  const verticalDistance = Math.sin(state.camera.pitch) * state.options.cameraDistance + CAMERA_TUNING.extraHeight;

  cameraTarget.set(
    player.group.position.x,
    player.group.position.y + CAMERA_TUNING.targetHeight,
    player.group.position.z
  );
  desiredCameraPosition.set(
    player.group.position.x - Math.sin(state.camera.yawOffset) * planarDistance,
    player.group.position.y + verticalDistance,
    player.group.position.z - Math.cos(state.camera.yawOffset) * planarDistance
  );

  camera.position.lerp(desiredCameraPosition, frameStep(delta, CAMERA_TUNING.followLerpSpeed));
  camera.lookAt(cameraTarget);
}

/**
 * Smooth one angle toward another without breaking at -PI / PI.
 * @param {number} current
 * @param {number} target
 * @param {number} amount
 * @returns {number}
 */
function dampAngle(current, target, amount) {
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + delta * amount;
}

function updateStatus(delta) {
  if (state.statusOverride.timer > 0) {
    state.statusOverride.timer = Math.max(0, state.statusOverride.timer - delta);

    if (state.statusOverride.timer > 0) {
      setStatus(state.statusOverride.text);
      return;
    }
  }

  setStatus(getStatusMessage());
}

function getStatusMessage() {
  if (state.gameOver) {
    return TEXT.gameOverStatus;
  }

  if (!player.grounded) {
    return TEXT.airborneStatus;
  }

  if (state.currentPlatform && state.currentPlatform.type === "fragile" && !state.currentPlatform.broken) {
    return TEXT.fragileStatus;
  }

  if (state.currentPlatform && state.currentPlatform.type === "boost") {
    return TEXT.boostStatus;
  }

  if (state.score >= 55) {
    return TEXT.lateGameStatus;
  }

  return TEXT.defaultStatus;
}

/**
 * Update light and fog from UI values and current score.
 * @param {number} time
 */
function applyLighting(time) {
  lights.hemi.intensity = LIGHT_TUNING.hemiBaseIntensity + state.options.lightMix * LIGHT_TUNING.hemiMixIntensity;
  lights.sun.intensity = LIGHT_TUNING.sunBaseIntensity + state.options.lightMix * LIGHT_TUNING.sunMixIntensity;
  lights.fill.intensity = LIGHT_TUNING.fillBaseIntensity + state.score * LIGHT_TUNING.fillScoreIntensityStep;
  lights.fill.position.y = LIGHT_TUNING.fillBaseHeight + state.score * LIGHT_TUNING.fillScoreHeightStep;
  drone.light.intensity =
    LIGHT_TUNING.droneBaseIntensity +
    state.options.lightMix * LIGHT_TUNING.droneMixIntensity +
    Math.sin(time * LIGHT_TUNING.dronePulseSpeed) * LIGHT_TUNING.dronePulseAmplitude;
  scene.fog.density = THREE.MathUtils.lerp(
    LIGHT_TUNING.fogDenseValue,
    LIGHT_TUNING.fogLightValue,
    Math.min(state.options.lightMix, 1.3) - LIGHT_TUNING.fogMixOffset
  );
}

function finishRun() {
  if (state.gameOver) {
    return;
  }

  state.gameOver = true;
  updateHud();
  ui.gameOverCard.classList.remove("hidden");
}
