import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

// Deterministic PRNG so rice/ingredient clusters look natural yet stay repeatable on reverse scroll
function seeded(index, salt = 1) {
  const s = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function domeSurfaceY(radius) {
  const norm = Math.min(1, radius / 1.48);
  return 0.44 * (1 - norm * norm * 0.92) - 0.16;
}

function createCeramicTextures() {
  const size = 512;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const ctx = bumpCanvas.getContext('2d');

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 9000; i += 1) {
    const x = seeded(i, 11) * size;
    const y = seeded(i, 23) * size;
    const r = 0.6 + seeded(i, 37) * 1.9;
    const tone = Math.floor(105 + seeded(i, 41) * 52);
    ctx.fillStyle = `rgb(${tone},${tone},${tone})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle horizontal wheel-thrown ceramic rings
  for (let y = 0; y < size; y += 6) {
    ctx.fillStyle = `rgba(255,255,255,${(seeded(y, 53) * 0.045).toFixed(3)})`;
    ctx.fillRect(0, y, size, 2);
  }

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(2, 2);
  return bumpTex;
}

function createRiceBedTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#733d14';
  ctx.fillRect(0, 0, size, size);

  const tones = ['#c8832d', '#e4ab4e', '#a1581c', '#f2cb79', '#6e2514', '#4e7a2b'];
  for (let i = 0; i < 4200; i += 1) {
    const x = seeded(i, 71) * size;
    const y = seeded(i, 83) * size;
    const rot = seeded(i, 97) * Math.PI;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = tones[i % tones.length];
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createRadialGlowTexture(innerRgba, midRgba) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.45, midRgba);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBowlMesh(ceramicBump) {
  // Lathe profile defining foot ring, stoneware curve, rounded rim, and deep interior basin
  const profile = [
    new THREE.Vector2(0.0, -1.16),
    new THREE.Vector2(0.7, -1.16),
    new THREE.Vector2(0.75, -1.08),
    new THREE.Vector2(0.95, -0.96),
    new THREE.Vector2(1.25, -0.74),
    new THREE.Vector2(1.52, -0.44),
    new THREE.Vector2(1.66, -0.14),
    new THREE.Vector2(1.71, 0.05),
    new THREE.Vector2(1.66, 0.12),
    new THREE.Vector2(1.57, 0.09),
    new THREE.Vector2(1.48, -0.16),
    new THREE.Vector2(1.24, -0.52),
    new THREE.Vector2(0.84, -0.82),
    new THREE.Vector2(0.32, -0.94),
    new THREE.Vector2(0.0, -0.95),
  ];

  const geom = new THREE.LatheGeometry(profile, 64);
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x141214,
    roughness: 0.46,
    metalness: 0.1,
    clearcoat: 0.22,
    clearcoatRoughness: 0.42,
    bumpMap: ceramicBump,
    bumpScale: 0.015,
    roughnessMap: ceramicBump,
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return { mesh, geom, mat };
}

function createRiceGrainGeometry() {
  const pts = [
    new THREE.Vector2(0.0, -0.056),
    new THREE.Vector2(0.015, -0.044),
    new THREE.Vector2(0.022, -0.014),
    new THREE.Vector2(0.023, 0.012),
    new THREE.Vector2(0.016, 0.042),
    new THREE.Vector2(0.0, 0.056),
  ];
  const geom = new THREE.LatheGeometry(pts, 10);
  return geom;
}

function createChickenChunkGeometry() {
  const geom = new THREE.IcosahedronGeometry(0.115, 1);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const bump = 0.85 + seeded(i, 13) * 0.34;
    pos.setXYZ(i, vx * 1.18 * bump, vy * 0.84 * bump, vz * 1.05 * bump);
  }
  geom.computeVertexNormals();
  return geom;
}

function buildParticleRecords(count, kind, isMobile) {
  const records = [];
  const spreadScaleX = isMobile ? 0.56 : 1.0;
  const spreadScaleZ = isMobile ? 0.65 : 1.0;

  for (let i = 0; i < count; i += 1) {
    const u1 = seeded(i, 101 + kind.charCodeAt(0));
    const u2 = seeded(i, 203 + kind.charCodeAt(0));
    const u3 = seeded(i, 307 + kind.charCodeAt(0));
    const u4 = seeded(i, 409 + kind.charCodeAt(0));
    const u5 = seeded(i, 521 + kind.charCodeAt(0));
    const u6 = seeded(i, 631 + kind.charCodeAt(0));

    // Radial distribution packed strictly inside the bowl rim (r <= 1.44)
    const rFactor = kind === 'rice' ? Math.pow(u1, 0.58) : Math.pow(u1, 0.68);
    const r0 = 0.06 + rFactor * (kind === 'rice' ? 1.38 : 1.28);
    const theta0 = u2 * Math.PI * 2;
    const baseSurface = domeSurfaceY(r0);
    // Keep packed mound depth inside bowl cleanly with surface visibility for chicken & veggies
    const y0 =
      kind === 'rice'
        ? baseSurface - (u3 < 0.35 ? u3 * 0.32 : -u3 * 0.05)
        : baseSurface + 0.015 + u3 * 0.04;

    const startX = Math.cos(theta0) * r0;
    const startZ = Math.sin(theta0) * r0;

    // Sequential peel-off timing: top center grains erupt slightly earlier than rim grains
    const centerPriority = 1 - Math.min(1, r0 / 1.45);
    const launchStart = Math.max(0.06, Math.min(0.46, 0.09 + (1 - centerPriority) * 0.24 + u4 * 0.14));
    const launchEnd = Math.min(0.98, launchStart + 0.44 + u5 * 0.14);

    // Divide particles smoothly into upper plume, left/right wings, and hovering mid-vortex
    const wingSide = i % 3 === 0 ? -1 : i % 3 === 1 ? 1 : 0;
    const spiralTwist = (1.6 + u4 * 2.6) * (i % 2 === 0 ? 1 : -1);

    let targetRadius = (1.45 + u5 * 2.55) * spreadScaleX;
    let targetHeight = 0.95 + u6 * 2.55;
    if (wingSide === 0) {
      // Towering upper center plume
      targetRadius = (0.28 + u5 * 1.45) * spreadScaleX;
      targetHeight = 1.65 + u6 * 2.05;
    } else if (kind === 'chicken') {
      targetRadius = (0.7 + u5 * 1.9) * spreadScaleX;
      targetHeight = 0.85 + u6 * 2.15;
    }

    const endTheta = theta0 + spiralTwist;
    const sideBias = wingSide !== 0 ? wingSide * (0.45 + u4 * 0.95) * spreadScaleX : 0;
    const endX = Math.cos(endTheta) * targetRadius + sideBias;
    const endZ = Math.sin(endTheta) * targetRadius * 0.62 * spreadScaleZ + (u3 - 0.5) * 0.9;

    const scaleBase =
      kind === 'rice'
        ? 0.86 + u4 * 0.45
        : kind === 'chicken'
          ? 0.78 + u5 * 0.5
          : 0.82 + u5 * 0.42;

    records.push({
      startPos: new THREE.Vector3(startX, y0, startZ),
      endPos: new THREE.Vector3(endX, targetHeight, endZ),
      startRot: new THREE.Euler(u1 * Math.PI, u2 * Math.PI * 2, u3 * Math.PI),
      spinVel: new THREE.Vector3(
        (u4 - 0.5) * 9.5,
        (u5 - 0.5) * 11.0,
        (u6 - 0.5) * 9.0
      ),
      spiralTwist,
      launchStart,
      launchEnd,
      arcLift: 0.18 + u3 * 0.48,
      scaleBase,
      phase: u2 * Math.PI * 2,
    });
  }

  return records;
}

/**
 * Creates and manages the interactive 3D Chicken Fried Rice Three.js scene.
 */
export function createFriedRiceScene(canvas, { isMobile = false, reducedMotion = false } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  scene.fog = new THREE.FogExp2(0x000000, 0.032);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envTarget = pmrem.fromScene(envScene, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.55;
  envScene.dispose();

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 45);

  // Warm gold + amber + deep burgundy cinematic lighting
  const ambientLight = new THREE.AmbientLight(0x3a1c14, 0.72);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffdfb0, 2.8);
  keyLight.position.set(3.2, 5.8, 4.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 16;
  keyLight.shadow.camera.left = -3.2;
  keyLight.shadow.camera.right = 3.2;
  keyLight.shadow.camera.top = 4.2;
  keyLight.shadow.camera.bottom = -2.2;
  keyLight.shadow.bias = -0.0006;
  scene.add(keyLight);

  const amberRimLight = new THREE.PointLight(0xff9b2f, 18, 15, 1.5);
  amberRimLight.position.set(-2.4, 2.8, -3.2);
  scene.add(amberRimLight);

  const burgundyFillLight = new THREE.PointLight(0x9e1c34, 14, 14, 1.6);
  burgundyFillLight.position.set(2.8, 0.9, -2.5);
  scene.add(burgundyFillLight);

  const topWarmLight = new THREE.SpotLight(0xffcb78, 22, 16, Math.PI / 4, 0.65, 1.4);
  topWarmLight.position.set(0, 6.2, 1.4);
  scene.add(topWarmLight);

  // Subtle floor shadow + dark reflection disc beneath bowl
  const floorTex = createRadialGlowTexture('rgba(28, 17, 10, 0.58)', 'rgba(110, 20, 35, 0.14)');
  const floorGeom = new THREE.PlaneGeometry(8.5, 8.5);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    transparent: true,
    roughness: 0.25,
    metalness: 0.45,
    depthWrite: false,
  });
  const floorMesh = new THREE.Mesh(floorGeom, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = -1.165;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  // Warm ambient backlit glow plane behind bowl
  const backGlowTex = createRadialGlowTexture('rgba(218, 128, 36, 0.3)', 'rgba(110, 20, 35, 0.18)');
  const backGlowGeom = new THREE.PlaneGeometry(7.6, 7.6);
  const backGlowMat = new THREE.MeshBasicMaterial({
    map: backGlowTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const backGlowMesh = new THREE.Mesh(backGlowGeom, backGlowMat);
  backGlowMesh.position.set(0, 0.55, -2.8);
  scene.add(backGlowMesh);

  // Rotating root containing bowl, base rice bed, and instanced grains/ingredients
  const bowlGroup = new THREE.Group();
  scene.add(bowlGroup);

  const ceramicBump = createCeramicTextures();
  const bowlObj = createBowlMesh(ceramicBump);
  bowlGroup.add(bowlObj.mesh);

  // Core packed cooked fried rice mound resting strictly below rim inside the bowl
  const riceBedTex = createRiceBedTexture();
  const riceBedGeom = new THREE.SphereGeometry(1.42, 36, 22);
  const bedPos = riceBedGeom.attributes.position;
  for (let i = 0; i < bedPos.count; i += 1) {
    const px = bedPos.getX(i);
    const py = bedPos.getY(i);
    const pz = bedPos.getZ(i);
    const wave = 1 + Math.sin(px * 7.2 + pz * 5.8) * 0.045;
    bedPos.setXYZ(i, px * wave, py > 0 ? py * 0.34 * wave : py * 0.38, pz * wave);
  }
  riceBedGeom.computeVertexNormals();
  const riceBedMat = new THREE.MeshStandardMaterial({
    map: riceBedTex,
    bumpMap: ceramicBump,
    bumpScale: 0.04,
    roughness: 0.52,
    metalness: 0.04,
  });
  const riceBedMesh = new THREE.Mesh(riceBedGeom, riceBedMat);
  riceBedMesh.position.set(0, -0.18, 0);
  riceBedMesh.castShadow = true;
  riceBedMesh.receiveShadow = true;
  bowlGroup.add(riceBedMesh);

  // Instanced meshes for high-FPS grain & ingredient explosion
  const riceCount = isMobile ? 520 : 1150;
  const chickenCount = isMobile ? 22 : 44;
  const carrotCount = isMobile ? 18 : 38;
  const beanCount = isMobile ? 16 : 34;
  const scallionCount = isMobile ? 20 : 42;
  const chilliCount = isMobile ? 14 : 28;
  const spiceCount = isMobile ? 42 : 88;

  const riceGeom = createRiceGrainGeometry();
  const riceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.06,
  });
  const riceMesh = new THREE.InstancedMesh(riceGeom, riceMat, riceCount);
  riceMesh.castShadow = false;
  riceMesh.receiveShadow = true;
  const ricePalette = [
    new THREE.Color('#f7d58b'),
    new THREE.Color('#e3a749'),
    new THREE.Color('#f8e4b8'),
    new THREE.Color('#c8792c'),
    new THREE.Color('#9a521b'),
  ];
  for (let i = 0; i < riceCount; i += 1) {
    riceMesh.setColorAt(i, ricePalette[i % ricePalette.length]);
  }
  riceMesh.instanceColor.needsUpdate = true;
  bowlGroup.add(riceMesh);

  const chickenGeom = createChickenChunkGeometry();
  const chickenMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.44,
    metalness: 0.05,
  });
  const chickenMesh = new THREE.InstancedMesh(chickenGeom, chickenMat, chickenCount);
  const chickenPalette = [
    new THREE.Color('#b6531e'),
    new THREE.Color('#8f3016'),
    new THREE.Color('#cc6e28'),
    new THREE.Color('#6f2113'),
  ];
  for (let i = 0; i < chickenCount; i += 1) {
    chickenMesh.setColorAt(i, chickenPalette[i % chickenPalette.length]);
  }
  chickenMesh.instanceColor.needsUpdate = true;
  bowlGroup.add(chickenMesh);

  const carrotGeom = new THREE.BoxGeometry(0.082, 0.082, 0.082);
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xec6f1e, roughness: 0.36 });
  const carrotMesh = new THREE.InstancedMesh(carrotGeom, carrotMat, carrotCount);
  bowlGroup.add(carrotMesh);

  const beanGeom = new THREE.CylinderGeometry(0.033, 0.033, 0.145, 8);
  const beanMat = new THREE.MeshStandardMaterial({ color: 0x338b34, roughness: 0.38 });
  const beanMesh = new THREE.InstancedMesh(beanGeom, beanMat, beanCount);
  bowlGroup.add(beanMesh);

  const scallionGeom = new THREE.TorusGeometry(0.062, 0.02, 8, 14);
  const scallionMat = new THREE.MeshStandardMaterial({ color: 0x6dd147, roughness: 0.32 });
  const scallionMesh = new THREE.InstancedMesh(scallionGeom, scallionMat, scallionCount);
  bowlGroup.add(scallionMesh);

  const chilliGeom = new THREE.CylinderGeometry(0.028, 0.02, 0.11, 8);
  const chilliMat = new THREE.MeshStandardMaterial({ color: 0xd91f18, roughness: 0.3 });
  const chilliMesh = new THREE.InstancedMesh(chilliGeom, chilliMat, chilliCount);
  bowlGroup.add(chilliMesh);

  const spiceGeom = new THREE.OctahedronGeometry(0.024, 0);
  const spiceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const spiceMesh = new THREE.InstancedMesh(spiceGeom, spiceMat, spiceCount);
  const spicePalette = [new THREE.Color('#2c150c'), new THREE.Color('#c8671c'), new THREE.Color('#5a161b')];
  for (let i = 0; i < spiceCount; i += 1) {
    spiceMesh.setColorAt(i, spicePalette[i % spicePalette.length]);
  }
  spiceMesh.instanceColor.needsUpdate = true;
  bowlGroup.add(spiceMesh);

  const groups = [
    { mesh: riceMesh, records: buildParticleRecords(riceCount, 'rice', isMobile) },
    { mesh: chickenMesh, records: buildParticleRecords(chickenCount, 'chicken', isMobile) },
    { mesh: carrotMesh, records: buildParticleRecords(carrotCount, 'carrot', isMobile) },
    { mesh: beanMesh, records: buildParticleRecords(beanCount, 'bean', isMobile) },
    { mesh: scallionMesh, records: buildParticleRecords(scallionCount, 'scallion', isMobile) },
    { mesh: chilliMesh, records: buildParticleRecords(chilliCount, 'chilli', isMobile) },
    { mesh: spiceMesh, records: buildParticleRecords(spiceCount, 'spice', isMobile) },
  ];

  // Rising soft 3D steam wisps above the hot fried rice
  const steamCount = isMobile ? 16 : 30;
  const steamPositions = new Float32Array(steamCount * 3);
  const steamSeeds = [];
  for (let i = 0; i < steamCount; i += 1) {
    steamSeeds.push({
      x: (seeded(i, 901) - 0.5) * 1.45,
      z: (seeded(i, 907) - 0.5) * 1.1,
      speed: 0.24 + seeded(i, 911) * 0.24,
      offset: seeded(i, 919),
      swirl: 0.14 + seeded(i, 929) * 0.2,
    });
  }
  const steamGeom = new THREE.BufferGeometry();
  steamGeom.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));
  const steamTex = createRadialGlowTexture('rgba(255, 240, 218, 0.22)', 'rgba(255, 224, 180, 0.06)');
  const steamMat = new THREE.PointsMaterial({
    size: isMobile ? 1.55 : 1.75,
    map: steamTex,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const steamPoints = new THREE.Points(steamGeom, steamMat);
  scene.add(steamPoints);

  // Reusable math scratch objects (zero per-frame allocations)
  const dummy = new THREE.Object3D();
  const interpPos = new THREE.Vector3();
  const lookTarget = new THREE.Vector3(0, 0.22, 0);

  let scrollProgress = 0;
  let idleAngle = 0;
  let elapsed = 0;
  let lastTime = performance.now();
  let rafId = 0;
  let disposed = false;
  let dirtyMatrices = true;

  function updateInstancedGroups(timeSec, progress) {
    const p = Math.max(0, Math.min(1, progress));

    // Gently lower inner cooked rice bed as grains explode upward into the air
    const bedShrink = 1 - smoothstep(0.08, 0.72, p) * 0.3;
    riceBedMesh.scale.set(0.98 + 0.02 * bedShrink, bedShrink, 0.98 + 0.02 * bedShrink);
    riceBedMesh.position.y = -0.18 - (1 - bedShrink) * 0.24;

    for (let g = 0; g < groups.length; g += 1) {
      const { mesh, records } = groups[g];
      for (let i = 0; i < records.length; i += 1) {
        const rec = records[i];
        const u = smoothstep(rec.launchStart, rec.launchEnd, p);
        const eased = easeOutCubic(u);

        interpPos.lerpVectors(rec.startPos, rec.endPos, eased);

        // Spiral curvature & vertical rise arc when separated from bowl
        if (u > 0.001) {
          const arc = Math.sin(u * Math.PI) * rec.arcLift;
          const swirlAngle = rec.spiralTwist * u * 0.42;
          const cosA = Math.cos(swirlAngle);
          const sinA = Math.sin(swirlAngle);
          const rx = interpPos.x * cosA - interpPos.z * sinA;
          const rz = interpPos.x * sinA + interpPos.z * cosA;
          interpPos.x = rx;
          interpPos.z = rz;
          interpPos.y += arc;

          if (!reducedMotion) {
            interpPos.y += Math.sin(timeSec * 1.15 + rec.phase) * 0.032 * u;
            interpPos.x += Math.cos(timeSec * 0.9 + rec.phase) * 0.02 * u;
          }
        }

        dummy.position.copy(interpPos);
        dummy.rotation.set(
          rec.startRot.x + rec.spinVel.x * u,
          rec.startRot.y + rec.spinVel.y * u,
          rec.startRot.z + rec.spinVel.z * u
        );
        dummy.scale.setScalar(rec.scaleBase);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  function updateSteam(timeSec, progress) {
    const posAttr = steamGeom.attributes.position;
    const heightBoost = progress * 0.9;
    for (let i = 0; i < steamCount; i += 1) {
      const s = steamSeeds[i];
      const life = (timeSec * s.speed + s.offset) % 1;
      const y = 0.15 + life * (2.65 + heightBoost);
      const x = s.x + Math.sin(life * 5 + s.offset * 10) * s.swirl * (0.4 + life);
      const z = s.z + Math.cos(life * 4 + s.offset * 8) * s.swirl * 0.5;
      posAttr.setXYZ(i, x, y, z);
    }
    posAttr.needsUpdate = true;
    steamMat.opacity = Math.max(0.18, 0.52 - progress * 0.28);
  }

  function resize() {
    if (disposed) return;
    const parent = canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    const safeW = Math.max(300, w);
    const safeH = Math.max(300, h);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(safeW, safeH, false);
    camera.aspect = safeW / safeH;
    camera.updateProjectionMatrix();
  }

  function updateCamera(progress) {
    const aspect = camera.aspect || 1;
    const portraitPad = aspect < 0.9 ? (0.9 - aspect) * 6.4 : 0;
    const widePullBack = smoothstep(0.25, 1, progress) * (isMobile ? 1.1 : 1.35);
    camera.position.set(
      Math.sin(progress * 0.35) * 0.25,
      2.12 - smoothstep(0.15, 0.9, progress) * 0.28 + portraitPad * 0.18,
      7.45 + portraitPad + widePullBack
    );
    lookTarget.set(0, 0.14 + smoothstep(0.18, 0.95, progress) * 0.62, 0);
    camera.lookAt(lookTarget);
  }

  function tick(now) {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    // Continuous smooth vertical rotation around bowl Y axis (noticeable increase on initial scroll)
    if (!reducedMotion) {
      const spinRate = 0.2 + smoothstep(0.02, 0.35, scrollProgress) * 0.32;
      idleAngle += dt * spinRate;
    }

    bowlGroup.rotation.y = idleAngle + scrollProgress * Math.PI * 0.72;
    bowlGroup.position.y = -smoothstep(0.25, 1, scrollProgress) * 0.26;

    if (dirtyMatrices || scrollProgress > 0.01) {
      updateInstancedGroups(elapsed, scrollProgress);
      dirtyMatrices = false;
    }

    if (!reducedMotion) {
      updateSteam(elapsed, scrollProgress);
    } else {
      updateSteam(0.4, scrollProgress);
    }

    updateCamera(scrollProgress);
    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(tick);
  }

  resize();
  updateInstancedGroups(0, 0);
  updateSteam(0.4, 0);
  updateCamera(0);
  renderer.render(scene, camera);
  rafId = window.requestAnimationFrame(tick);

  return {
    setScrollProgress(val) {
      const clamped = Math.max(0, Math.min(1, val));
      const hitEndpoint =
        (clamped === 0 && scrollProgress !== 0) ||
        (clamped === 1 && scrollProgress !== 1);
      if (hitEndpoint || Math.abs(clamped - scrollProgress) > 0.0002) {
        scrollProgress = clamped;
        dirtyMatrices = true;
      }
    },
    resize,
    dispose() {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);

      for (let g = 0; g < groups.length; g += 1) {
        groups[g].mesh.geometry.dispose();
        groups[g].mesh.material.dispose();
      }
      bowlObj.geom.dispose();
      bowlObj.mat.dispose();
      riceBedGeom.dispose();
      riceBedMat.dispose();
      floorGeom.dispose();
      floorMat.dispose();
      floorTex.dispose();
      backGlowGeom.dispose();
      backGlowMat.dispose();
      backGlowTex.dispose();
      ceramicBump.dispose();
      riceBedTex.dispose();
      steamGeom.dispose();
      steamMat.dispose();
      steamTex.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
