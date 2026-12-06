import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  createGoldenSparkShower,
  createVolumetricSteam,
} from './backgroundAtmosphere.js';
import {
  createCeramicTextures,
  createChickenTextures,
  createEggTextures,
  createObsidianPlinthTexture,
  createRiceBedTextures,
  createRiceGrainBumpTexture,
  createVolumetricSmokeTexture,
} from './proceduralTextures.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function seeded(index, salt = 1) {
  const s = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function domeSurfaceY(radius) {
  const norm = Math.min(1, radius / 1.44);
  return 0.45 * (1 - norm * norm * 0.94) - 0.16;
}

function getCapabilityProfile(isMobile) {
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const mem = typeof navigator !== 'undefined' ? navigator.deviceMemory || 4 : 4;
  const isLowEnd = isMobile || cores <= 4 || mem <= 2;

  if (isMobile) {
    return {
      pixelRatioMax: cores <= 4 ? 1.25 : 1.5,
      shadowSize: 512,
      riceCount: cores <= 4 ? 460 : 640,
      chickenCount: 22,
      eggCount: 20,
      herbCount: 18,
      carrotCount: 16,
      beanCount: 14,
      scallionCount: 20,
      chilliCount: 12,
      spiceCount: 38,
      sparkCount: 75,
      steamCount: 18,
    };
  }

  return {
    pixelRatioMax: isLowEnd ? 1.5 : 2,
    shadowSize: isLowEnd ? 512 : 1024,
    riceCount: isLowEnd ? 1100 : 1650,
    chickenCount: isLowEnd ? 40 : 56,
    eggCount: isLowEnd ? 34 : 48,
    herbCount: isLowEnd ? 30 : 44,
    carrotCount: isLowEnd ? 28 : 42,
    beanCount: isLowEnd ? 26 : 36,
    scallionCount: isLowEnd ? 32 : 48,
    chilliCount: isLowEnd ? 22 : 32,
    spiceCount: isLowEnd ? 64 : 96,
    sparkCount: isLowEnd ? 110 : 170,
    steamCount: isLowEnd ? 24 : 36,
  };
}

function createBowlMesh(ceramicTextures) {
  // Lathe profile with foot pedestal, curved stoneware body, rounded rim, and interior crease
  const profile = [
    new THREE.Vector2(0.0, -1.16),
    new THREE.Vector2(0.72, -1.16),
    new THREE.Vector2(0.76, -1.07),
    new THREE.Vector2(0.96, -0.95),
    new THREE.Vector2(1.26, -0.73),
    new THREE.Vector2(1.53, -0.43),
    new THREE.Vector2(1.67, -0.14),
    new THREE.Vector2(1.72, 0.05),
    new THREE.Vector2(1.67, 0.13),
    new THREE.Vector2(1.56, 0.1),
    new THREE.Vector2(1.47, -0.16),
    new THREE.Vector2(1.22, -0.52),
    new THREE.Vector2(0.82, -0.82),
    new THREE.Vector2(0.32, -0.94),
    new THREE.Vector2(0.0, -0.95),
  ];

  const geom = new THREE.LatheGeometry(profile, 72);
  // Add subtle ambient occlusion darkening toward interior basin and underside foot crease
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const r = Math.hypot(px, pos.getZ(i));
    const rimShade = py > 0 ? 1.0 : Math.max(0.45, 0.72 + (py + 1.16) * 0.25);
    const radialAO = r < 1.0 && py < -0.5 ? 0.58 : 1.0;
    const tone = rimShade * radialAO;
    colors[i * 3] = tone;
    colors[i * 3 + 1] = tone;
    colors[i * 3 + 2] = tone;
  }
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x161416,
    vertexColors: true,
    roughness: 0.44,
    metalness: 0.12,
    clearcoat: 0.28,
    clearcoatRoughness: 0.38,
    bumpMap: ceramicTextures.bumpMap,
    bumpScale: 0.016,
    roughnessMap: ceramicTextures.roughnessMap,
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return { mesh, geom, mat };
}

function createRiceGrainGeometry() {
  // Elongated cooked basmati shape with subtle realistic C-curvature
  const pts = [
    new THREE.Vector2(0.0, -0.058),
    new THREE.Vector2(0.014, -0.046),
    new THREE.Vector2(0.022, -0.014),
    new THREE.Vector2(0.023, 0.014),
    new THREE.Vector2(0.015, 0.045),
    new THREE.Vector2(0.0, 0.058),
  ];
  const geom = new THREE.LatheGeometry(pts, 10);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const py = pos.getY(i);
    const bend = (1 - (py / 0.058) * (py / 0.058)) * 0.009;
    pos.setX(i, pos.getX(i) + bend);
  }
  geom.computeVertexNormals();
  return geom;
}

function createChickenChunkGeometry() {
  // Smooth organic rounded chunk with gentle low-frequency culinary shaping (avoids jagged faceting)
  const geom = new THREE.SphereGeometry(0.118, 16, 12);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const lobe = 1 + Math.sin(vx * 18.0 + vz * 14.0) * 0.12 + Math.cos(vy * 22.0) * 0.08;
    pos.setXYZ(i, vx * 1.26 * lobe, vy * 0.78 * lobe, vz * 1.04 * lobe);
  }
  geom.computeVertexNormals();
  return geom;
}

function createEggCurdGeometry() {
  const geom = new THREE.SphereGeometry(0.072, 12, 10);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const fold = 1 + Math.sin(vx * 24.0 - vy * 18.0) * 0.18;
    pos.setXYZ(i, vx * 1.3 * fold, vy * 0.56 * fold, vz * 1.12 * fold);
  }
  geom.computeVertexNormals();
  return geom;
}

function createHerbLeafGeometry() {
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, -0.05);
  leafShape.quadraticCurveTo(-0.048, -0.02, -0.052, 0.025);
  leafShape.quadraticCurveTo(-0.025, 0.058, 0, 0.042);
  leafShape.quadraticCurveTo(0.025, 0.058, 0.052, 0.025);
  leafShape.quadraticCurveTo(0.048, -0.02, 0, -0.05);

  const geom = new THREE.ShapeGeometry(leafShape, 6);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    pos.setZ(i, (px * px + py * py) * 4.5);
  }
  geom.computeVertexNormals();
  return geom;
}

function buildParticleRecords(count, kind, isMobile) {
  const records = [];
  const spreadScaleX = isMobile ? 0.52 : 1.18;
  const spreadScaleZ = isMobile ? 0.6 : 1.05;

  for (let i = 0; i < count; i += 1) {
    const u1 = seeded(i, 101 + kind.charCodeAt(0));
    const u2 = seeded(i, 203 + kind.charCodeAt(0));
    const u3 = seeded(i, 307 + kind.charCodeAt(0));
    const u4 = seeded(i, 409 + kind.charCodeAt(0));
    const u5 = seeded(i, 521 + kind.charCodeAt(0));
    const u6 = seeded(i, 631 + kind.charCodeAt(0));

    // Stage 1: packed strictly inside bowl dome (r <= 1.42, flush/below dome surface)
    const rFactor = kind === 'rice' ? Math.pow(u1, 0.56) : Math.pow(u1, 0.66);
    const r0 = 0.05 + rFactor * (kind === 'rice' ? 1.37 : 1.26);
    const theta0 = u2 * Math.PI * 2;
    const baseSurface = domeSurfaceY(r0);
    const y0 =
      kind === 'rice'
        ? baseSurface - (u3 < 0.38 ? u3 * 0.3 : -u3 * 0.045)
        : baseSurface + 0.018 + u3 * 0.04;

    const startX = Math.cos(theta0) * r0;
    const startZ = Math.sin(theta0) * r0;

    // Keep ~24% of grains/ingredients nestled inside the bowl so it never exposes a bare textured sphere at Stage 4
    const staysInsideBowl = i % 4 === 0 && (kind === 'rice' || kind === 'egg' || kind === 'chicken');

    // Sequential eruption timing from inside bowl center out toward rim
    const centerPriority = 1 - Math.min(1, r0 / 1.44);
    const launchStart = Math.max(0.05, Math.min(0.44, 0.07 + (1 - centerPriority) * 0.25 + u4 * 0.13));
    const launchEnd = Math.min(0.98, launchStart + 0.45 + u5 * 0.13);

    // Composition zones: wide left wing, wide right wing, towering rear/top plume
    const zone = i % 4; // 0: left wing, 1: right wing, 2: rear high plume behind bowl, 3: mid vortex
    const spiralTwist = (1.8 + u4 * 2.7) * (i % 2 === 0 ? 1 : -1);

    let targetRadius = (1.6 + u5 * 2.55) * spreadScaleX;
    let targetHeight = 0.85 + u6 * 2.45;
    let rearShiftZ = (u3 - 0.5) * 1.1;

    if (zone === 2) {
      // Rear vertical column rising behind and above the bowl
      targetRadius = (0.35 + u5 * 1.55) * spreadScaleX;
      targetHeight = 1.65 + u6 * 2.1;
      rearShiftZ = -0.85 - u3 * 1.1;
    } else if (kind === 'chicken') {
      targetRadius = (0.75 + u5 * 1.95) * spreadScaleX;
      targetHeight = 0.85 + u6 * 2.1;
    }

    const endTheta = theta0 + spiralTwist;
    const sidePush =
      zone === 0
        ? -(0.6 + u4 * 1.15) * spreadScaleX
        : zone === 1
          ? (0.6 + u4 * 1.15) * spreadScaleX
          : 0;

    const endX = staysInsideBowl ? startX * 0.96 : Math.cos(endTheta) * targetRadius + sidePush;
    const endY = staysInsideBowl ? y0 - 0.12 : targetHeight;
    const endZ = staysInsideBowl
      ? startZ * 0.96
      : Math.sin(endTheta) * targetRadius * 0.56 * spreadScaleZ + rearShiftZ;

    const scaleBase =
      kind === 'rice'
        ? 0.88 + u4 * 0.44
        : kind === 'chicken'
          ? 0.8 + u5 * 0.46
          : 0.84 + u5 * 0.4;

    records.push({
      startPos: new THREE.Vector3(startX, y0, startZ),
      endPos: new THREE.Vector3(endX, endY, endZ),
      staysInsideBowl,
      startRot: new THREE.Euler(u1 * Math.PI, u2 * Math.PI * 2, u3 * Math.PI),
      spinVel: staysInsideBowl
        ? new THREE.Vector3(0, 0, 0)
        : new THREE.Vector3(
            (u4 - 0.5) * 10.0,
            (u5 - 0.5) * 11.5,
            (u6 - 0.5) * 9.5
          ),
      spiralTwist,
      launchStart,
      launchEnd,
      arcLift: staysInsideBowl ? 0 : 0.2 + u3 * 0.48,
      scaleBase,
      phase: u2 * Math.PI * 2,
    });
  }

  return records;
}

/**
 * Builds and manages the Three.js 3D Chicken Fried Rice Scroll Experience.
 */
export function createFriedRiceScene(canvas, { isMobile = false, reducedMotion = false } = {}) {
  const cap = getCapabilityProfile(isMobile);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  scene.fog = new THREE.FogExp2(0x000000, 0.028);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envTarget = pmrem.fromScene(envScene, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.58;
  envScene.dispose();

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 45);

  // Studio Lighting Rig: Warm Amber Key, Metallic Gold Top Specular, Deep Burgundy Contrast Rim
  const ambientLight = new THREE.AmbientLight(0x2a1410, 0.66);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffe0b2, 2.9);
  keyLight.position.set(3.4, 5.9, 4.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(cap.shadowSize, cap.shadowSize);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 16;
  keyLight.shadow.camera.left = -3.4;
  keyLight.shadow.camera.right = 3.4;
  keyLight.shadow.camera.top = 4.4;
  keyLight.shadow.camera.bottom = -2.2;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rearAmberLight = new THREE.PointLight(0xff9a24, 24, 16, 1.45);
  rearAmberLight.position.set(0.2, 2.3, -3.1);
  scene.add(rearAmberLight);

  const leftGoldRim = new THREE.PointLight(0xd6a642, 16, 14, 1.5);
  leftGoldRim.position.set(-3.1, 2.4, -2.0);
  scene.add(leftGoldRim);

  const burgundyRim = new THREE.PointLight(0x650d18, 22, 14, 1.4);
  burgundyRim.position.set(3.0, 0.75, -2.1);
  scene.add(burgundyRim);

  const topSpot = new THREE.SpotLight(0xffcc7a, 24, 16, Math.PI / 4.2, 0.68, 1.35);
  topSpot.position.set(-0.4, 6.4, 1.6);
  scene.add(topSpot);

  // Dark obsidian reflection floor beneath bowl
  const plinthTex = createObsidianPlinthTexture();
  const floorGeom = new THREE.PlaneGeometry(9.2, 9.2);
  const floorMat = new THREE.MeshStandardMaterial({
    map: plinthTex,
    transparent: true,
    roughness: 0.16,
    metalness: 0.58,
    depthWrite: false,
  });
  const floorMesh = new THREE.Mesh(floorGeom, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = -1.168;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  // Fire-like golden particle shower + volumetric smoke strictly behind bowl
  const sparkShower = createGoldenSparkShower({ count: cap.sparkCount, isMobile });
  scene.add(sparkShower.points);

  const smokeTex = createVolumetricSmokeTexture();
  const volumetricSteam = createVolumetricSteam({
    smokeTexture: smokeTex,
    count: cap.steamCount,
    isMobile,
  });
  scene.add(volumetricSteam.points);

  // Foreground rotating root for bowl + packed rice mound + all 9 ingredient meshes
  const bowlGroup = new THREE.Group();
  scene.add(bowlGroup);

  const ceramicTextures = createCeramicTextures();
  const bowlObj = createBowlMesh(ceramicTextures);
  bowlGroup.add(bowlObj.mesh);

  const riceBedTextures = createRiceBedTextures();
  const riceBedGeom = new THREE.SphereGeometry(1.42, 48, 30);
  const bedPos = riceBedGeom.attributes.position;
  for (let i = 0; i < bedPos.count; i += 1) {
    const px = bedPos.getX(i);
    const py = bedPos.getY(i);
    const pz = bedPos.getZ(i);
    const clusterWave =
      1 +
      Math.sin(px * 8.4 + pz * 6.8) * 0.042 +
      Math.cos(px * 13.5 - pz * 11.2) * 0.02;
    bedPos.setXYZ(i, px * clusterWave, py > 0 ? py * 0.34 * clusterWave : py * 0.38, pz * clusterWave);
  }
  riceBedGeom.computeVertexNormals();
  const riceBedMat = new THREE.MeshStandardMaterial({
    map: riceBedTextures.map,
    bumpMap: riceBedTextures.bumpMap,
    bumpScale: 0.05,
    roughness: 0.48,
    metalness: 0.05,
  });
  const riceBedMesh = new THREE.Mesh(riceBedGeom, riceBedMat);
  riceBedMesh.position.set(0, -0.18, 0);
  riceBedMesh.castShadow = true;
  riceBedMesh.receiveShadow = true;
  bowlGroup.add(riceBedMesh);

  // 1. Sculpted Individual Glossy Rice Grains
  const riceGrainBump = createRiceGrainBumpTexture();
  const riceGeom = createRiceGrainGeometry();
  const riceMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.24,
    metalness: 0.04,
    clearcoat: 0.56,
    clearcoatRoughness: 0.2,
    bumpMap: riceGrainBump,
    bumpScale: 0.008,
  });
  const riceMesh = new THREE.InstancedMesh(riceGeom, riceMat, cap.riceCount);
  riceMesh.receiveShadow = true;
  const ricePalette = [
    new THREE.Color('#f7d58b'),
    new THREE.Color('#e2a548'),
    new THREE.Color('#fae6ba'),
    new THREE.Color('#c8792a'),
    new THREE.Color('#9f561a'),
  ];
  for (let i = 0; i < cap.riceCount; i += 1) {
    riceMesh.setColorAt(i, ricePalette[i % ricePalette.length]);
  }
  riceMesh.instanceColor.needsUpdate = true;
  bowlGroup.add(riceMesh);

  // 2. Char-Grilled Chicken Pieces
  const chickenTextures = createChickenTextures();
  const chickenGeom = createChickenChunkGeometry();
  const chickenMat = new THREE.MeshPhysicalMaterial({
    map: chickenTextures.map,
    bumpMap: chickenTextures.bumpMap,
    bumpScale: 0.025,
    roughness: 0.42,
    clearcoat: 0.38,
    clearcoatRoughness: 0.26,
  });
  const chickenMesh = new THREE.InstancedMesh(chickenGeom, chickenMat, cap.chickenCount);
  const chickenPalette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#f0c8a8'),
    new THREE.Color('#d99b78'),
  ];
  for (let i = 0; i < cap.chickenCount; i += 1) {
    chickenMesh.setColorAt(i, chickenPalette[i % chickenPalette.length]);
  }
  chickenMesh.instanceColor.needsUpdate = true;
  bowlGroup.add(chickenMesh);

  // 3. Scrambled Fried Egg Curds
  const eggTex = createEggTextures();
  const eggGeom = createEggCurdGeometry();
  const eggMat = new THREE.MeshStandardMaterial({
    map: eggTex,
    roughness: 0.45,
    metalness: 0.02,
  });
  const eggMesh = new THREE.InstancedMesh(eggGeom, eggMat, cap.eggCount);
  bowlGroup.add(eggMesh);

  // 4. Fresh Coriander / Herb Leaves
  const herbGeom = createHerbLeafGeometry();
  const herbMat = new THREE.MeshStandardMaterial({
    color: 0x3b9630,
    roughness: 0.36,
    side: THREE.DoubleSide,
  });
  const herbMesh = new THREE.InstancedMesh(herbGeom, herbMat, cap.herbCount);
  bowlGroup.add(herbMesh);

  // 5. Crisp Diced Carrots
  const carrotGeom = new THREE.BoxGeometry(0.08, 0.08, 0.08);
  const carrotMat = new THREE.MeshPhysicalMaterial({
    color: 0xee731e,
    roughness: 0.3,
    clearcoat: 0.25,
  });
  const carrotMesh = new THREE.InstancedMesh(carrotGeom, carrotMat, cap.carrotCount);
  bowlGroup.add(carrotMesh);

  // 6. Fresh French Green Beans
  const beanGeom = new THREE.CylinderGeometry(0.032, 0.032, 0.14, 8);
  const beanMat = new THREE.MeshStandardMaterial({ color: 0x2e8c33, roughness: 0.36 });
  const beanMesh = new THREE.InstancedMesh(beanGeom, beanMat, cap.beanCount);
  bowlGroup.add(beanMesh);

  // 7. Spring Onion Rings
  const scallionGeom = new THREE.TorusGeometry(0.06, 0.019, 8, 14);
  const scallionMat = new THREE.MeshStandardMaterial({
    color: 0x72d649,
    roughness: 0.3,
  });
  const scallionMesh = new THREE.InstancedMesh(scallionGeom, scallionMat, cap.scallionCount);
  bowlGroup.add(scallionMesh);

  // 8. Red Chilli Cuts
  const chilliGeom = new THREE.TorusGeometry(0.044, 0.016, 8, 12);
  const chilliMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc1d14,
    roughness: 0.26,
    clearcoat: 0.35,
  });
  const chilliMesh = new THREE.InstancedMesh(chilliGeom, chilliMat, cap.chilliCount);
  bowlGroup.add(chilliMesh);

  // 9. Crushed Black Peppercorns & Aromatic Spices
  const spiceGeom = new THREE.OctahedronGeometry(0.023, 0);
  const spiceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const spiceMesh = new THREE.InstancedMesh(spiceGeom, spiceMat, cap.spiceCount);
  const spicePalette = [
    new THREE.Color('#2a150b'),
    new THREE.Color('#cc671c'),
    new THREE.Color('#650d18'),
  ];
  for (let i = 0; i < cap.spiceCount; i += 1) {
    spiceMesh.setColorAt(i, spicePalette[i % spicePalette.length]);
  }
  spiceMesh.instanceColor.needsUpdate = true;
  bowlGroup.add(spiceMesh);

  const groups = [
    { mesh: riceMesh, records: buildParticleRecords(cap.riceCount, 'rice', isMobile) },
    { mesh: chickenMesh, records: buildParticleRecords(cap.chickenCount, 'chicken', isMobile) },
    { mesh: eggMesh, records: buildParticleRecords(cap.eggCount, 'egg', isMobile) },
    { mesh: herbMesh, records: buildParticleRecords(cap.herbCount, 'herb', isMobile) },
    { mesh: carrotMesh, records: buildParticleRecords(cap.carrotCount, 'carrot', isMobile) },
    { mesh: beanMesh, records: buildParticleRecords(cap.beanCount, 'bean', isMobile) },
    { mesh: scallionMesh, records: buildParticleRecords(cap.scallionCount, 'scallion', isMobile) },
    { mesh: chilliMesh, records: buildParticleRecords(cap.chilliCount, 'chilli', isMobile) },
    { mesh: spiceMesh, records: buildParticleRecords(cap.spiceCount, 'spice', isMobile) },
  ];

  // Reusable scratch transforms
  const dummy = new THREE.Object3D();
  const interpPos = new THREE.Vector3();
  const lookTarget = new THREE.Vector3(0, 0.14, 0);

  let scrollProgress = 0;
  let idleAngle = 0;
  let elapsed = 0;
  let lastTime = performance.now();
  let rafId = 0;
  let disposed = false;
  let dirtyMatrices = true;
  let currentPixelRatio = 1;

  function updateInstancedGroups(timeSec, progress) {
    const p = Math.max(0, Math.min(1, progress));

    // Gently lower inner cooked rice base as grains erupt upward cleanly
    const bedShrink = 1 - smoothstep(0.07, 0.72, p) * 0.34;
    riceBedMesh.scale.set(0.98 + 0.02 * bedShrink, bedShrink, 0.98 + 0.02 * bedShrink);
    riceBedMesh.position.y = -0.18 - (1 - bedShrink) * 0.25;

    for (let g = 0; g < groups.length; g += 1) {
      const { mesh, records } = groups[g];
      for (let i = 0; i < records.length; i += 1) {
        const rec = records[i];
        const u = smoothstep(rec.launchStart, rec.launchEnd, p);
        const eased = easeOutCubic(u);

        interpPos.lerpVectors(rec.startPos, rec.endPos, eased);

        if (!rec.staysInsideBowl && u > 0.001) {
          const arc = Math.sin(u * Math.PI) * rec.arcLift;
          const swirlAngle = rec.spiralTwist * u * 0.44;
          const cosA = Math.cos(swirlAngle);
          const sinA = Math.sin(swirlAngle);
          const rx = interpPos.x * cosA - interpPos.z * sinA;
          const rz = interpPos.x * sinA + interpPos.z * cosA;
          interpPos.x = rx;
          interpPos.z = rz;
          interpPos.y += arc;

          if (!reducedMotion) {
            interpPos.y += Math.sin(timeSec * 1.1 + rec.phase) * 0.03 * u;
            interpPos.x += Math.cos(timeSec * 0.85 + rec.phase) * 0.02 * u;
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

  function resize() {
    if (disposed) return;
    const parent = canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    const safeW = Math.max(300, w);
    const safeH = Math.max(300, h);

    currentPixelRatio = Math.min(window.devicePixelRatio || 1, cap.pixelRatioMax);
    renderer.setPixelRatio(currentPixelRatio);
    renderer.setSize(safeW, safeH, false);
    camera.aspect = safeW / safeH;
    camera.updateProjectionMatrix();
  }

  function updateCamera(progress) {
    const aspect = camera.aspect || 1;
    const portraitPad = aspect < 0.9 ? (0.9 - aspect) * 6.8 : 0;
    const widePullBack = smoothstep(0.2, 1, progress) * (isMobile ? 1.2 : 1.55);
    camera.position.set(
      Math.sin(progress * 0.35) * 0.22,
      2.02 - smoothstep(0.15, 0.92, progress) * 0.22 + portraitPad * 0.16,
      7.75 + portraitPad + widePullBack
    );
    // Keep bowl seated safely above the lower ALTAF FOOD COURT branding band
    lookTarget.set(0, -0.74 + smoothstep(0.16, 0.95, progress) * 1.02, 0);
    camera.lookAt(lookTarget);
  }

  function tick(now) {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    // Bowl rotates continuously on Y axis, slightly faster as scroll begins
    if (!reducedMotion) {
      const spinRate = 0.2 + smoothstep(0.02, 0.32, scrollProgress) * 0.34;
      idleAngle += dt * spinRate;
    }

    bowlGroup.rotation.y = idleAngle + scrollProgress * Math.PI * 0.78;
    bowlGroup.position.y = 0.18 - smoothstep(0.25, 1, scrollProgress) * 0.12;

    if (dirtyMatrices || (!reducedMotion && scrollProgress > 0.005)) {
      updateInstancedGroups(elapsed, scrollProgress);
      dirtyMatrices = false;
    }

    const animTime = reducedMotion ? 0.35 : elapsed;
    sparkShower.update(animTime, scrollProgress, currentPixelRatio);
    volumetricSteam.update(animTime, scrollProgress, currentPixelRatio);

    // Subtle flicker modulation on rear amber light matching fire sparks
    if (!reducedMotion) {
      rearAmberLight.intensity = 22 + Math.sin(elapsed * 3.1) * 2.4 + scrollProgress * 6;
    }

    updateCamera(scrollProgress);
    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(tick);
  }

  resize();
  updateInstancedGroups(0, 0);
  sparkShower.update(0.35, 0, currentPixelRatio);
  volumetricSteam.update(0.35, 0, currentPixelRatio);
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

      ceramicTextures.bumpMap.dispose();
      ceramicTextures.roughnessMap.dispose();
      riceBedTextures.map.dispose();
      riceBedTextures.bumpMap.dispose();
      chickenTextures.map.dispose();
      chickenTextures.bumpMap.dispose();
      eggTex.dispose();
      riceGrainBump.dispose();
      plinthTex.dispose();
      smokeTex.dispose();

      sparkShower.dispose();
      volumetricSteam.dispose();

      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
