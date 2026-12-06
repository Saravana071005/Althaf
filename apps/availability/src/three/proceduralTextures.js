import * as THREE from 'three';

function seeded(index, salt = 1) {
  const s = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Generates stoneware ceramic micro-speckle bump and roughness maps so lighting catches the rim realistically.
 */
export function createCeramicTextures() {
  const size = 512;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#9c9c9c';
  rCtx.fillRect(0, 0, size, size);

  // Subtle kiln mineral speckles
  for (let i = 0; i < 11000; i += 1) {
    const x = seeded(i, 11) * size;
    const y = seeded(i, 23) * size;
    const rad = 0.5 + seeded(i, 37) * 1.8;
    const shade = Math.floor(104 + seeded(i, 41) * 56);
    bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bCtx.beginPath();
    bCtx.arc(x, y, rad, 0, Math.PI * 2);
    bCtx.fill();

    const rShade = Math.floor(125 + seeded(i, 47) * 60);
    rCtx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
    rCtx.fillRect(x, y, rad, rad);
  }

  // Horizontal artisan pottery lathe bands
  for (let y = 0; y < size; y += 5) {
    const alpha = (seeded(y, 59) * 0.055).toFixed(3);
    bCtx.fillStyle = `rgba(255,255,255,${alpha})`;
    bCtx.fillRect(0, y, size, 2);
    rCtx.fillStyle = `rgba(40,40,40,${alpha})`;
    rCtx.fillRect(0, y, size, 1.5);
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 2);

  return { bumpMap, roughnessMap };
}

/**
 * Generates paired color and bump textures for the packed cooked fried rice mound inside the bowl.
 */
export function createRiceBedTextures() {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  cCtx.fillStyle = '#5c2d0e';
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#505050';
  bCtx.fillRect(0, 0, size, size);

  const tones = ['#c8832d', '#e8b354', '#9e541a', '#f6d58b', '#752915', '#52802e', '#f0bf42'];
  for (let i = 0; i < 6500; i += 1) {
    const x = seeded(i, 71) * size;
    const y = seeded(i, 83) * size;
    const rot = seeded(i, 97) * Math.PI;
    const w = 4.2 + seeded(i, 103) * 3.4;
    const h = 1.7 + seeded(i, 109) * 1.1;

    cCtx.save();
    cCtx.translate(x, y);
    cCtx.rotate(rot);
    cCtx.fillStyle = tones[i % tones.length];
    cCtx.beginPath();
    cCtx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();

    const bumpLum = Math.floor(145 + seeded(i, 113) * 95);
    bCtx.save();
    bCtx.translate(x, y);
    bCtx.rotate(rot);
    bCtx.fillStyle = `rgb(${bumpLum},${bumpLum},${bumpLum})`;
    bCtx.beginPath();
    bCtx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.restore();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Generates tandoori/charcoal-grilled chicken diffuse and sear bump textures.
 */
export function createChickenTextures() {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  const baseGrad = cCtx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, '#c86a23');
  baseGrad.addColorStop(0.5, '#a84718');
  baseGrad.addColorStop(1, '#d88332');
  cCtx.fillStyle = baseGrad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#8a8a8a';
  bCtx.fillRect(0, 0, size, size);

  // Warm charcoal grill sear bands + spice fleck crust
  for (let y = 12; y < size; y += 44) {
    cCtx.fillStyle = 'rgba(44, 12, 6, 0.72)';
    cCtx.fillRect(0, y, size, 12);
    bCtx.fillStyle = 'rgba(70, 70, 70, 0.8)';
    bCtx.fillRect(0, y, size, 10);
  }

  for (let i = 0; i < 1200; i += 1) {
    const x = seeded(i, 151) * size;
    const y = seeded(i, 163) * size;
    const rad = 1 + seeded(i, 173) * 3.2;
    cCtx.fillStyle = i % 3 === 0 ? 'rgba(65,16,8,0.45)' : 'rgba(244,174,90,0.3)';
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();

    const lum = Math.floor(110 + seeded(i, 179) * 110);
    bCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
    bCtx.beginPath();
    bCtx.arc(x, y, rad, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  return { map, bumpMap };
}

/**
 * Generates golden wok-scrambled egg curd texture with toasted edges.
 */
export function createEggTextures() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f2c444';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 800; i += 1) {
    const x = seeded(i, 211) * size;
    const y = seeded(i, 223) * size;
    const rad = 2 + seeded(i, 229) * 7;
    ctx.fillStyle = i % 5 === 0 ? 'rgba(176, 98, 22, 0.35)' : 'rgba(255, 236, 148, 0.45)';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/**
 * Generates micro-groove rice grain bump map for authentic cooked starch texture under directional lighting.
 */
export function createRiceGrainBumpTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i += 1) {
    const x = seeded(i, 251) * size;
    const y = seeded(i, 257) * size;
    const lum = Math.floor(105 + seeded(i, 263) * 60);
    ctx.fillStyle = `rgb(${lum},${lum},${lum})`;
    ctx.fillRect(x, y, 2, 5);
  }
  return new THREE.CanvasTexture(canvas);
}

/**
 * Creates a soft feathered radial obsidian floor glow map that fades smoothly to transparent #000000.
 */
export function createObsidianPlinthTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 16, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(32, 20, 14, 0.72)');
  grad.addColorStop(0.32, 'rgba(101, 13, 24, 0.22)');
  grad.addColorStop(0.65, 'rgba(20, 14, 10, 0.08)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates soft multi-lobed cloud texture for volumetric steam & atmospheric smoke wisps.
 */
export function createVolumetricSmokeTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const puffs = [
    { x: 128, y: 128, r: 92, a: 0.28 },
    { x: 96, y: 112, r: 64, a: 0.2 },
    { x: 158, y: 138, r: 66, a: 0.2 },
    { x: 124, y: 162, r: 58, a: 0.16 },
  ];

  for (const puff of puffs) {
    const grad = ctx.createRadialGradient(puff.x, puff.y, 4, puff.x, puff.y, puff.r);
    grad.addColorStop(0, `rgba(255, 242, 224, ${puff.a})`);
    grad.addColorStop(0.55, `rgba(255, 214, 168, ${puff.a * 0.45})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
