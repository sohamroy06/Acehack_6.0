import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Pre-allocated math helpers for zero-GC render loop
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

const CAMERA_PRESETS = {
  isometric: {
    label: 'Isometric Overview',
    position: new THREE.Vector3(34, 27, 36),
    target: new THREE.Vector3(2, 3.5, 0),
  },
  waterfront: {
    label: 'Waterfront Boulevard',
    position: new THREE.Vector3(36, 10.5, 22),
    target: new THREE.Vector3(6, 4.5, -2),
  },
  skyline: {
    label: 'Downtown Skyline',
    position: new THREE.Vector3(-28, 17, 29),
    target: new THREE.Vector3(-1, 7.5, -1),
  },
};

function detectSoftwareGl() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

/**
 * Creates a rounded rectangular closed curve on the XZ plane for collision-free lanes.
 */
function createRoundedLoopCurve(halfExtent, cornerRadius, y = 0.03) {
  const r = cornerRadius;
  const e = halfExtent;
  const pts = [
    new THREE.Vector3(e - r, y, e),
    new THREE.Vector3(0, y, e),
    new THREE.Vector3(-(e - r), y, e),
    new THREE.Vector3(-e + r * 0.29, y, e - r * 0.29),
    new THREE.Vector3(-e, y, e - r),
    new THREE.Vector3(-e, y, 0),
    new THREE.Vector3(-e, y, -(e - r)),
    new THREE.Vector3(-e + r * 0.29, y, -e + r * 0.29),
    new THREE.Vector3(-(e - r), y, -e),
    new THREE.Vector3(0, y, -e),
    new THREE.Vector3(e - r, y, -e),
    new THREE.Vector3(e - r * 0.29, y, -e + r * 0.29),
    new THREE.Vector3(e, y, -(e - r)),
    new THREE.Vector3(e, y, 0),
    new THREE.Vector3(e, y, e - r),
    new THREE.Vector3(e - r * 0.29, y, e - r * 0.29),
  ];
  return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.35);
}

/**
 * Generates procedural illuminated window textures for nighttime skyscrapers.
 */
function createWindowTexture(maxAnisotropy, accentTint = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#15161d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const cols = 10;
  const rows = 26;
  const padX = 8;
  const padY = 6;
  const cellW = canvas.width / cols;
  const cellH = canvas.height / rows;

  for (let r = 1; r < rows - 1; r++) {
    for (let c = 0; c < cols; c++) {
      const rand = Math.sin(r * 12.9898 + c * 78.233) * 43758.5453;
      const frac = rand - Math.floor(rand);
      if (frac > 0.44) {
        if (accentTint && frac > 0.93) {
          ctx.fillStyle = '#E84C91';
        } else if (frac > 0.78) {
          ctx.fillStyle = '#F2E4C8';
        } else {
          ctx.fillStyle = '#9BA4B8';
        }
        ctx.fillRect(
          c * cellW + padX * 0.5,
          r * cellH + padY * 0.5,
          cellW - padX,
          cellH - padY
        );
      } else {
        ctx.fillStyle = '#1d1e28';
        ctx.fillRect(
          c * cellW + padX * 0.5,
          r * cellH + padY * 0.5,
          cellW - padX,
          cellH - padY
        );
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a procedural asphalt road texture with crisp lane markings.
 */
function createAsphaltTexture(maxAnisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#191a21';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle surface grain
  for (let i = 0; i < 1600; i++) {
    const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * 256;
    const y = (Math.cos(i * 47.3) * 0.5 + 0.5) * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(242,240,234,0.035)' : 'rgba(10,10,14,0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Builds a composite 4–7 part skyscraper/building group grounded flush at y = 0.
 */
function createCompositeBuilding(spec, materials) {
  const group = new THREE.Group();
  const { x, z, w, d, h, hasPinkCrown, hasSpire } = spec;

  // 1. Stepped podium base
  const podiumH = Math.min(2.2, h * 0.18);
  const podiumGeo = new THREE.BoxGeometry(w, podiumH, d);
  const podium = new THREE.Mesh(podiumGeo, materials.podium);
  podium.position.y = podiumH * 0.5;
  podium.castShadow = true;
  podium.receiveShadow = true;
  group.add(podium);

  // 2. Main tower shaft with lit window texture
  const shaftW = w * 0.86;
  const shaftD = d * 0.86;
  const shaftH = h - podiumH;
  const shaftGeo = new THREE.BoxGeometry(shaftW, shaftH, shaftD);
  const shaftMat = hasPinkCrown ? materials.towerAccent : materials.towerStandard;
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  shaft.position.y = podiumH + shaftH * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  // 3. Upper setback tier for tall towers
  let topY = podiumH + shaftH;
  if (h > 10) {
    const tierH = h * 0.16;
    const tierGeo = new THREE.BoxGeometry(shaftW * 0.68, tierH, shaftD * 0.68);
    const tier = new THREE.Mesh(tierGeo, materials.podium);
    tier.position.y = topY + tierH * 0.5;
    tier.castShadow = true;
    tier.receiveShadow = true;
    group.add(tier);
    topY += tierH;
  }

  // 4. Roof parapet / crown trim
  const trimGeo = new THREE.BoxGeometry(shaftW * (h > 10 ? 0.7 : 0.88), 0.24, shaftD * (h > 10 ? 0.7 : 0.88));
  const trim = new THREE.Mesh(trimGeo, hasPinkCrown ? materials.neonPink : materials.metalTrim);
  trim.position.y = topY + 0.12;
  group.add(trim);

  // 5. Rooftop mechanical penthouse
  const mechGeo = new THREE.BoxGeometry(shaftW * 0.28, 0.75, shaftD * 0.28);
  const mech = new THREE.Mesh(mechGeo, materials.metalTrim);
  mech.position.set(shaftW * 0.1, topY + 0.6, -shaftD * 0.08);
  group.add(mech);

  // 6. Optional spire mast
  if (hasSpire) {
    const mastGeo = new THREE.CylinderGeometry(0.06, 0.12, 3.6, 8);
    const mast = new THREE.Mesh(mastGeo, materials.metalTrim);
    mast.position.set(0, topY + 2.0, 0);
    group.add(mast);

    const beaconGeo = new THREE.SphereGeometry(0.16, 10, 10);
    const beacon = new THREE.Mesh(beaconGeo, materials.neonPink);
    beacon.position.set(0, topY + 3.85, 0);
    group.add(beacon);
  }

  group.position.set(x, 0, z);
  return group;
}

/**
 * Builds a composite 8-part vehicle group grounded at y = 0.03 facing +Z.
 */
function createCompositeVehicle(bodyColor, materials) {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.28,
    metalness: 0.65,
  });

  // 1. Lower chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 1.72), bodyMat);
  chassis.position.y = 0.24;
  chassis.castShadow = true;
  car.add(chassis);

  // 2. Cabin greenhouse
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.24, 0.92), materials.carGlass);
  cabin.position.set(0, 0.48, -0.08);
  cabin.castShadow = true;
  car.add(cabin);

  // 3. Roof cap
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.72), bodyMat);
  roof.position.set(0, 0.61, -0.1);
  car.add(roof);

  // 4-7. Four wheels
  const wheelGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.1, 12);
  wheelGeo.rotateZ(Math.PI * 0.5);
  const wheelOffsets = [
    [-0.36, 0.14, 0.52],
    [0.36, 0.14, 0.52],
    [-0.36, 0.14, -0.52],
    [0.36, 0.14, -0.52],
  ];
  wheelOffsets.forEach(([wx, wy, wz]) => {
    const wheel = new THREE.Mesh(wheelGeo, materials.tire);
    wheel.position.set(wx, wy, wz);
    car.add(wheel);
  });

  // 8. Headlights (+Z front) & Taillights (-Z rear)
  const headGeo = new THREE.BoxGeometry(0.16, 0.08, 0.04);
  const headL = new THREE.Mesh(headGeo, materials.headlight);
  headL.position.set(-0.24, 0.24, 0.87);
  const headR = new THREE.Mesh(headGeo, materials.headlight);
  headR.position.set(0.24, 0.24, 0.87);
  car.add(headL, headR);

  const tailGeo = new THREE.BoxGeometry(0.58, 0.07, 0.04);
  const tailBar = new THREE.Mesh(tailGeo, materials.taillight);
  tailBar.position.set(0, 0.27, -0.87);
  car.add(tailBar);

  return car;
}

/**
 * Builds a composite coastal palm tree grounded at y = 0.
 */
function createPalmTree(height, leanAngle, materials) {
  const palm = new THREE.Group();

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanAngle * 0.4, height * 0.45, leanAngle * 0.2),
    new THREE.Vector3(leanAngle, height, leanAngle * 0.4),
  ]);
  const trunkGeo = new THREE.TubeGeometry(trunkCurve, 8, 0.11, 6, false);
  const trunk = new THREE.Mesh(trunkGeo, materials.palmTrunk);
  trunk.castShadow = true;
  palm.add(trunk);

  const crown = new THREE.Group();
  crown.position.set(leanAngle, height, leanAngle * 0.4);

  const frondGeo = new THREE.ConeGeometry(0.28, 1.7, 4);
  frondGeo.translate(0, 0.85, 0);
  frondGeo.rotateX(Math.PI * 0.42);

  for (let i = 0; i < 6; i++) {
    const frond = new THREE.Mesh(frondGeo, materials.palmFrond);
    frond.rotation.y = (i / 6) * Math.PI * 2;
    frond.rotation.x = 0.2;
    crown.add(frond);
  }
  palm.add(crown);
  palm.userData.crown = crown;

  return palm;
}

/**
 * Initializes Section 2: The Horizon — Coordinated Three.js miniature nighttime city.
 * @param {boolean} prefersReducedMotion
 */
export function initThreeHorizon(prefersReducedMotion) {
  const sectionEl = document.getElementById('the-horizon');
  const mountEl = document.getElementById('three-canvas-mount');
  const fallbackEl = document.getElementById('three-fallback');
  const cameraLabelEl = document.getElementById('three-camera-label');
  const dockWrapper = document.getElementById('three-dock-wrapper');
  const collapseBtn = document.getElementById('dock-collapse-btn');
  const collapseText = document.getElementById('dock-collapse-text');
  const presetBtns = Array.from(document.querySelectorAll('[data-camera-preset]'));
  const trafficToggleBtn = document.getElementById('traffic-toggle-btn');

  if (!sectionEl || !mountEl) return;

  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  const isSoftwareGl = detectSoftwareGl();

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
  } catch {
    if (fallbackEl) fallbackEl.hidden = false;
    return;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(mountEl.clientWidth, mountEl.clientHeight);
  mountEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x111116);
  scene.fog = new THREE.FogExp2(0x111116, 0.0115);

  // Studio environment map for crisp metallic and glass reflections
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(
    isMobile ? 48 : 38,
    Math.max(1, mountEl.clientWidth) / Math.max(1, mountEl.clientHeight),
    0.5,
    240
  );
  camera.position.copy(CAMERA_PRESETS.isometric.position);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(CAMERA_PRESETS.isometric.target);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 20;
  controls.maxDistance = 68;
  controls.maxPolarAngle = Math.PI * 0.43;
  controls.minPolarAngle = Math.PI * 0.14;
  controls.update();

  // Structured Scene Graph Groups
  const environmentGroup = new THREE.Group();
  const roadsGroup = new THREE.Group();
  const buildingsGroup = new THREE.Group();
  const vehiclesGroup = new THREE.Group();
  const lightingGroup = new THREE.Group();
  const decorativeGroup = new THREE.Group();

  scene.add(
    environmentGroup,
    roadsGroup,
    buildingsGroup,
    vehiclesGroup,
    lightingGroup,
    decorativeGroup
  );

  // Shared Materials & Procedural Textures
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const windowTexStandard = createWindowTexture(maxAniso, false);
  const windowTexAccent = createWindowTexture(maxAniso, true);
  const asphaltTex = createAsphaltTexture(maxAniso);

  const materials = {
    ground: new THREE.MeshStandardMaterial({ color: 0x14141b, roughness: 0.92, metalness: 0.05 }),
    water: new THREE.MeshStandardMaterial({ color: 0x0d111a, roughness: 0.14, metalness: 0.85 }),
    seawall: new THREE.MeshStandardMaterial({ color: 0x24242e, roughness: 0.75, metalness: 0.1 }),
    road: new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.72, metalness: 0.08 }),
    laneDash: new THREE.MeshStandardMaterial({
      color: 0xf2f0ea,
      roughness: 0.6,
      transparent: true,
      opacity: 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    podium: new THREE.MeshStandardMaterial({ color: 0x1b1b22, roughness: 0.78, metalness: 0.15 }),
    towerStandard: new THREE.MeshStandardMaterial({
      map: windowTexStandard,
      emissiveMap: windowTexStandard,
      emissive: new THREE.Color(0xd8d2c6),
      emissiveIntensity: 0.55,
      roughness: 0.35,
      metalness: 0.48,
    }),
    towerAccent: new THREE.MeshStandardMaterial({
      map: windowTexAccent,
      emissiveMap: windowTexAccent,
      emissive: new THREE.Color(0xf2e8e4),
      emissiveIntensity: 0.62,
      roughness: 0.32,
      metalness: 0.55,
    }),
    metalTrim: new THREE.MeshStandardMaterial({ color: 0x2c2c38, roughness: 0.38, metalness: 0.82 }),
    neonPink: new THREE.MeshStandardMaterial({
      color: 0xe84c91,
      emissive: new THREE.Color(0xe84c91),
      emissiveIntensity: 2.0,
      roughness: 0.2,
    }),
    carGlass: new THREE.MeshStandardMaterial({ color: 0x101218, roughness: 0.12, metalness: 0.9 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x0c0c10, roughness: 0.9, metalness: 0.05 }),
    headlight: new THREE.MeshStandardMaterial({
      color: 0xf2f0ea,
      emissive: new THREE.Color(0xfff3d6),
      emissiveIntensity: 2.2,
    }),
    taillight: new THREE.MeshStandardMaterial({
      color: 0xe84c91,
      emissive: new THREE.Color(0xe84c91),
      emissiveIntensity: 2.1,
    }),
    palmTrunk: new THREE.MeshStandardMaterial({ color: 0x282124, roughness: 0.9 }),
    palmFrond: new THREE.MeshStandardMaterial({ color: 0x172421, roughness: 0.78, side: THREE.DoubleSide }),
    lampPole: new THREE.MeshStandardMaterial({ color: 0x2b2b36, roughness: 0.45, metalness: 0.75 }),
    lampBulb: new THREE.MeshStandardMaterial({
      color: 0xf2e4c8,
      emissive: new THREE.Color(0xf5cf90),
      emissiveIntensity: 1.8,
    }),
  };

  // 1. ENVIRONMENT GROUP: Ground extending to horizon fog, coastal bay, seawall, distant hills
  const terrain = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), materials.ground);
  terrain.rotation.x = -Math.PI * 0.5;
  terrain.position.y = -0.02;
  terrain.receiveShadow = true;
  environmentGroup.add(terrain);

  const harborWater = new THREE.Mesh(new THREE.PlaneGeometry(110, 240), materials.water);
  harborWater.rotation.x = -Math.PI * 0.5;
  harborWater.position.set(81, 0.0, 0);
  environmentGroup.add(harborWater);

  const seawall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 130), materials.seawall);
  seawall.position.set(25.2, 0.16, 0);
  seawall.receiveShadow = true;
  environmentGroup.add(seawall);

  // Distant low-poly western ridges so outdoor perimeter blends into fog
  const ridgeGeo = new THREE.ConeGeometry(18, 12, 6);
  const ridgePositions = [
    [-72, -40, 1.4],
    [-78, 10, 1.8],
    [-68, 52, 1.2],
  ];
  ridgePositions.forEach(([rx, rz, rs]) => {
    const ridge = new THREE.Mesh(ridgeGeo, materials.ground);
    ridge.position.set(rx, 4.5, rz);
    ridge.scale.set(rs, 1, rs * 1.4);
    environmentGroup.add(ridge);
  });

  // 2. ROADS GROUP: Clean intersecting avenues + perimeter boulevard (Y = 0.02 to avoid Z-fighting)
  const roadWidths = 4.6;
  const roadCoords = [-18, 0, 18];
  roadCoords.forEach((coord) => {
    const nsRoad = new THREE.Mesh(new THREE.PlaneGeometry(roadWidths, 54), materials.road);
    nsRoad.rotation.x = -Math.PI * 0.5;
    nsRoad.position.set(coord, 0.02, 0);
    nsRoad.receiveShadow = true;
    roadsGroup.add(nsRoad);

    const ewRoad = new THREE.Mesh(new THREE.PlaneGeometry(54, roadWidths), materials.road);
    ewRoad.rotation.x = -Math.PI * 0.5;
    ewRoad.position.set(0, 0.025, coord);
    ewRoad.receiveShadow = true;
    roadsGroup.add(ewRoad);
  });

  // Dashed lane divider markings via InstancedMesh
  const dashGeo = new THREE.PlaneGeometry(0.14, 1.4);
  dashGeo.rotateX(-Math.PI * 0.5);
  const dashCount = 84;
  const dashInstanced = new THREE.InstancedMesh(dashGeo, materials.laneDash, dashCount);
  const dummy = new THREE.Object3D();
  let dashIdx = 0;

  [-18, 18].forEach((coord) => {
    for (let t = -15; t <= 15; t += 3) {
      if (Math.abs(t) < 2.2) continue;
      if (dashIdx < dashCount) {
        dummy.position.set(coord, 0.032, t);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        dashInstanced.setMatrixAt(dashIdx++, dummy.matrix);
      }
      if (dashIdx < dashCount) {
        dummy.position.set(t, 0.032, coord);
        dummy.rotation.set(0, Math.PI * 0.5, 0);
        dummy.updateMatrix();
        dashInstanced.setMatrixAt(dashIdx++, dummy.matrix);
      }
    }
  });
  dashInstanced.count = dashIdx;
  dashInstanced.instanceMatrix.needsUpdate = true;
  dashInstanced.computeBoundingSphere();
  roadsGroup.add(dashInstanced);

  // 3. BUILDINGS GROUP: Stationary composite city blocks inside strict non-road zones
  const buildingSpecs = [
    // Central 4 blocks (safely inside [-14, -3] and [3, 14])
    { x: -10.5, z: -10.5, w: 5.4, d: 5.4, h: 17.5, hasPinkCrown: true, hasSpire: true },
    { x: -5.4, z: -6.2, w: 3.6, d: 4.4, h: 9.2, hasPinkCrown: false, hasSpire: false },
    { x: -11.0, z: -4.8, w: 4.0, d: 3.6, h: 6.8, hasPinkCrown: false, hasSpire: false },

    { x: 9.8, z: -9.8, w: 5.8, d: 5.4, h: 14.2, hasPinkCrown: false, hasSpire: true },
    { x: 5.2, z: -11.2, w: 3.2, d: 3.4, h: 8.4, hasPinkCrown: true, hasSpire: false },
    { x: 11.4, z: -4.5, w: 3.4, d: 3.8, h: 6.4, hasPinkCrown: false, hasSpire: false },

    { x: -9.4, z: 9.2, w: 5.2, d: 5.6, h: 12.8, hasPinkCrown: false, hasSpire: false },
    { x: -5.2, z: 5.2, w: 3.4, d: 3.4, h: 7.4, hasPinkCrown: false, hasSpire: false },
    { x: -11.5, z: 12.0, w: 3.6, d: 3.2, h: 5.8, hasPinkCrown: true, hasSpire: false },

    { x: 9.2, z: 9.8, w: 5.4, d: 5.0, h: 15.6, hasPinkCrown: true, hasSpire: false },
    { x: 5.0, z: 5.6, w: 3.4, d: 3.6, h: 8.8, hasPinkCrown: false, hasSpire: false },
    { x: 11.6, z: 5.0, w: 3.2, d: 3.2, h: 6.2, hasPinkCrown: false, hasSpire: false },

    // Outer West & North perimeter skyline blocks (beyond x = -22 or z = -22)
    { x: -25.2, z: -10.5, w: 4.8, d: 5.2, h: 11.4, hasPinkCrown: false, hasSpire: false },
    { x: -25.2, z: 8.5, w: 4.6, d: 5.6, h: 9.6, hasPinkCrown: true, hasSpire: false },
    { x: -9.5, z: -25.2, w: 5.2, d: 4.4, h: 10.5, hasPinkCrown: false, hasSpire: false },
    { x: 8.5, z: -25.2, w: 5.6, d: 4.4, h: 12.2, hasPinkCrown: true, hasSpire: false },
    { x: -8.5, z: 25.0, w: 4.8, d: 4.2, h: 7.8, hasPinkCrown: false, hasSpire: false },
    { x: 9.0, z: 25.0, w: 4.6, d: 4.2, h: 8.5, hasPinkCrown: false, hasSpire: false },
  ];

  buildingSpecs.forEach((spec) => {
    buildingsGroup.add(createCompositeBuilding(spec, materials));
  });

  // 4. VEHICLES GROUP: Coordinated non-intersecting loop traffic + coastal bay boat
  const outerLaneCurve = createRoundedLoopCurve(19.1, 2.4, 0.03);
  const innerLaneCurve = createRoundedLoopCurve(16.9, 1.6, 0.03);

  const vehicleColors = [0xf2f0ea, 0x2c2c38, 0xe84c91, 0x3b3d4a, 0xc8c5bc, 0x262630];
  const vehicles = [];

  // 3 vehicles clockwise on outer lane, 3 vehicles counter-clockwise on inner lane
  for (let i = 0; i < 6; i++) {
    const isOuter = i < 3;
    const laneIdx = i % 3;
    const car = createCompositeVehicle(vehicleColors[i], materials);
    vehiclesGroup.add(car);

    vehicles.push({
      mesh: car,
      curve: isOuter ? outerLaneCurve : innerLaneCurve,
      direction: isOuter ? 1 : -1,
      progress: (laneIdx / 3) + (isOuter ? 0.04 : 0.19),
      baseSpeed: isOuter ? 0.042 : 0.036,
      currentSpeed: isOuter ? 0.042 : 0.036,
      laneGroup: isOuter ? 'outer' : 'inner',
    });
  }

  // Subtle offshore patrol/harbor boat gliding smoothly on the bay water
  const boatGroup = new THREE.Group();
  const boatHull = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.32, 2.6), materials.podium);
  boatHull.position.y = 0.16;
  const boatCabin = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.35, 1.0), materials.carGlass);
  boatCabin.position.set(0, 0.45, -0.1);
  const boatLight = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.06), materials.neonPink);
  boatLight.position.set(0, 0.64, -0.5);
  boatGroup.add(boatHull, boatCabin, boatLight);
  boatGroup.position.set(36, 0.02, 0);
  vehiclesGroup.add(boatGroup);

  // 5. LIGHTING GROUP: Balanced 3-point rig + selective neon accents
  const hemiLight = new THREE.HemisphereLight(0x46577d, 0x111116, 0.85);
  lightingGroup.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffdfb8, 1.6);
  keyLight.position.set(-28, 40, 26);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = isMobile ? 1024 : 2048;
    keyLight.shadow.mapSize.height = isMobile ? 1024 : 2048;
    keyLight.shadow.camera.near = 5;
    keyLight.shadow.camera.far = 110;
    const d = 34;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  lightingGroup.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xe84c91, 0.65);
  rimLight.position.set(34, 18, -28);
  lightingGroup.add(rimLight);

  const waterfrontPinkGlow = new THREE.PointLight(0xe84c91, 14, 28, 1.6);
  waterfrontPinkGlow.position.set(12, 6, 10);
  lightingGroup.add(waterfrontPinkGlow);

  // 6. DECORATIVE GROUP: Waterfront palm trees, instanced streetlamps, rotating rooftop beacon
  const palmPositions = [-22, -13, -5, 5, 13, 22];
  const palmTrees = [];
  palmPositions.forEach((pz, idx) => {
    const palm = createPalmTree(
      3.8 + (idx % 2) * 0.7,
      idx % 2 === 0 ? 0.32 : -0.26,
      materials
    );
    palm.position.set(22.8, 0, pz);
    decorativeGroup.add(palm);
    palmTrees.push(palm);
  });

  // Instanced streetlamps along central and perimeter avenues
  const poleGeo = new THREE.CylinderGeometry(0.05, 0.07, 2.3, 6);
  poleGeo.translate(0, 1.15, 0);
  const bulbGeo = new THREE.BoxGeometry(0.24, 0.1, 0.24);
  bulbGeo.translate(0, 2.34, 0);

  const lampCoords = [];
  [-12, -5, 5, 12].forEach((offset) => {
    lampCoords.push([2.7, offset], [-2.7, offset], [offset, 2.7], [offset, -2.7]);
  });

  const poleInstanced = new THREE.InstancedMesh(poleGeo, materials.lampPole, lampCoords.length);
  const bulbInstanced = new THREE.InstancedMesh(bulbGeo, materials.lampBulb, lampCoords.length);
  lampCoords.forEach(([lx, lz], idx) => {
    dummy.position.set(lx, 0, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    poleInstanced.setMatrixAt(idx, dummy.matrix);
    bulbInstanced.setMatrixAt(idx, dummy.matrix);
  });
  poleInstanced.instanceMatrix.needsUpdate = true;
  bulbInstanced.instanceMatrix.needsUpdate = true;
  poleInstanced.computeBoundingSphere();
  bulbInstanced.computeBoundingSphere();
  decorativeGroup.add(poleInstanced, bulbInstanced);

  // Rotating rooftop radar bar on the main tower
  const radarPivot = new THREE.Group();
  radarPivot.position.set(-10.5, 20.5, -10.5);
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.16), materials.metalTrim);
  radarPivot.add(radarBar);
  decorativeGroup.add(radarPivot);

  // Subtle floating city dust/light motes (reduced on mobile)
  const particleCount = isMobile ? 40 : 110;
  const particlePositions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    particlePositions[i * 3] = (Math.random() - 0.5) * 60;
    particlePositions[i * 3 + 1] = 1.5 + Math.random() * 18;
    particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 60;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: 0xf2f0ea,
    size: 0.16,
    transparent: true,
    opacity: 0.32,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  decorativeGroup.add(particles);

  // Pre-warm shaders on GPU devices
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Camera Preset & Traffic Flow State (single coordinated ownership)
  let activePreset = 'isometric';
  let isTransitioningCamera = false;
  let isTrafficActive = !prefersReducedMotion;
  let isInViewport = true;
  let isDisposed = false;
  let frameId = 0;

  if (trafficToggleBtn) {
    trafficToggleBtn.classList.toggle('is-active', isTrafficActive);
    trafficToggleBtn.setAttribute('aria-pressed', String(isTrafficActive));
    trafficToggleBtn.textContent = isTrafficActive ? 'Active Flow' : 'Paused';
  }

  // Cancel preset transition immediately when user manually grabs the camera
  controls.addEventListener('start', () => {
    isTransitioningCamera = false;
  });

  // Camera preset buttons
  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const presetKey = btn.getAttribute('data-camera-preset');
      if (!presetKey || !CAMERA_PRESETS[presetKey]) return;

      activePreset = presetKey;
      isTransitioningCamera = true;
      presetBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      if (cameraLabelEl) {
        cameraLabelEl.textContent = CAMERA_PRESETS[presetKey].label;
      }
      if (prefersReducedMotion) {
        camera.position.copy(CAMERA_PRESETS[presetKey].position);
        controls.target.copy(CAMERA_PRESETS[presetKey].target);
        controls.update();
        isTransitioningCamera = false;
        renderer.render(scene, camera);
      }
    });
  });

  // Traffic pause/resume button
  if (trafficToggleBtn) {
    trafficToggleBtn.addEventListener('click', () => {
      isTrafficActive = !isTrafficActive;
      trafficToggleBtn.classList.toggle('is-active', isTrafficActive);
      trafficToggleBtn.setAttribute('aria-pressed', String(isTrafficActive));
      trafficToggleBtn.textContent = isTrafficActive ? 'Active Flow' : 'Paused';
    });
  }

  // Collapsible HUD dock
  if (collapseBtn && dockWrapper && collapseText) {
    collapseBtn.addEventListener('click', () => {
      const collapsed = dockWrapper.classList.toggle('is-collapsed');
      collapseBtn.setAttribute('aria-expanded', String(!collapsed));
      collapseText.textContent = collapsed ? 'Show Controls' : 'Hide Controls';
    });
  }

  // Vehicle movement & spatial distance separation check
  function updateVehicles(delta, elapsed) {
    if (!isTrafficActive) return;

    // 1. Check minimum spacing inside each lane so vehicles never overlap
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      let targetSpeed = v.baseSpeed;

      v.curve.getPointAt(((v.progress % 1) + 1) % 1, _vecA);

      for (let j = 0; j < vehicles.length; j++) {
        if (i === j || vehicles[j].laneGroup !== v.laneGroup) continue;
        const other = vehicles[j];
        other.curve.getPointAt(((other.progress % 1) + 1) % 1, _vecB);

        const dist = _vecA.distanceTo(_vecB);
        if (dist < 4.5) {
          // Determine if `other` is ahead along travel direction
          const diff =
            v.direction > 0
              ? (((other.progress - v.progress) % 1) + 1) % 1
              : (((v.progress - other.progress) % 1) + 1) % 1;
          if (diff > 0 && diff < 0.25) {
            targetSpeed = v.baseSpeed * 0.35;
          }
        }
      }

      v.currentSpeed = THREE.MathUtils.damp(v.currentSpeed, targetSpeed, 4.5, delta);
      v.progress = (v.progress + v.direction * v.currentSpeed * delta + 1) % 1;

      const u = ((v.progress % 1) + 1) % 1;
      v.curve.getPointAt(u, _vecA);
      v.curve.getTangentAt(u, _vecB);
      if (v.direction < 0) _vecB.negate();

      v.mesh.position.copy(_vecA);
      v.mesh.rotation.y = Math.atan2(_vecB.x, _vecB.z);
    }

    // 2. Smooth offshore harbor boat glide
    const boatAngle = elapsed * 0.14;
    const bx = 38 + Math.cos(boatAngle) * 5.5;
    const bz = Math.sin(boatAngle) * 19;
    const dx = -Math.sin(boatAngle) * 5.5;
    const dz = Math.cos(boatAngle) * 19;
    boatGroup.position.set(bx, 0.04 + Math.sin(elapsed * 1.8) * 0.04, bz);
    boatGroup.rotation.y = Math.atan2(dx, dz);
  }

  function updateEnvironmentDetails(delta, elapsed) {
    if (prefersReducedMotion) return;

    radarPivot.rotation.y += delta * 0.65;
    particles.rotation.y += delta * 0.015;

    for (let i = 0; i < palmTrees.length; i++) {
      const crown = palmTrees[i].userData.crown;
      if (crown) {
        crown.rotation.z = Math.sin(elapsed * 1.2 + i * 0.9) * 0.045;
      }
    }
  }

  function updateCameraTransition(delta) {
    if (!isTransitioningCamera) return;
    const preset = CAMERA_PRESETS[activePreset];
    if (!preset) return;

    _targetPos.copy(preset.position);
    _targetLook.copy(preset.target);

    camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 4.2, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 4.2, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 4.2, delta);

    controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 4.2, delta);
    controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 4.2, delta);
    controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 4.2, delta);

    if (
      camera.position.distanceTo(_targetPos) < 0.08 &&
      controls.target.distanceTo(_targetLook) < 0.08
    ) {
      camera.position.copy(_targetPos);
      controls.target.copy(_targetLook);
      isTransitioningCamera = false;
    }
  }

  // Initial vehicle placement before first render
  updateVehicles(0, 0);

  const clock = new THREE.Clock();

  function afterDraw(cb) {
    const gl = renderer.getContext();
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (isDisposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function scheduleNext() {
    if (isDisposed || !isInViewport) return;
    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  function tick() {
    if (isDisposed || !isInViewport) return;
    const delta = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.getElapsedTime();

    updateCameraTransition(delta);
    controls.update();
    updateVehicles(delta, elapsed);
    updateEnvironmentDetails(delta, elapsed);

    renderer.render(scene, camera);
    scheduleNext();
  }

  function startLoop() {
    if (isDisposed || !isInViewport) return;
    clock.getDelta();
    cancelPendingFrame();
    tick();
  }

  function cancelPendingFrame() {
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
  }

  // Pause rendering automatically when section scrolls outside viewport
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const visible = entry.isIntersecting;
          if (visible && !isInViewport) {
            isInViewport = true;
            startLoop();
          } else if (!visible && isInViewport) {
            isInViewport = false;
            cancelPendingFrame();
          }
        });
      },
      { threshold: 0.05 }
    );
    observer.observe(sectionEl);
  }

  // Responsive resizing
  function handleResize() {
    if (!mountEl || isDisposed) return;
    const width = Math.max(1, mountEl.clientWidth);
    const height = Math.max(1, mountEl.clientHeight);
    const mobileNow = window.matchMedia('(max-width: 768px)').matches;
    camera.fov = mobileNow ? 48 : 38;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    if (!isInViewport) {
      renderer.render(scene, camera);
    }
  }

  window.addEventListener('resize', handleResize);

  // WebGL context loss safety
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    cancelPendingFrame();
    if (fallbackEl) fallbackEl.hidden = false;
  });

  renderer.domElement.addEventListener('webglcontextrestored', () => {
    if (fallbackEl) fallbackEl.hidden = true;
    startLoop();
  });

  // Render initial frame immediately and begin loop
  renderer.render(scene, camera);
  startLoop();
}
