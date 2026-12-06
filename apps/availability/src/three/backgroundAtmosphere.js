import * as THREE from 'three';

function seeded(index, salt = 1) {
  const s = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

const SPARK_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform float uPixelRatio;

  attribute float aSeed;
  attribute float aSize;
  attribute float aSpeed;
  attribute float aDrift;

  varying float vLife;
  varying float vSeed;

  void main() {
    vSeed = aSeed;
    float cycle = fract(uTime * aSpeed + aSeed + uScroll * 0.24);
    vLife = cycle;

    vec3 pos = position;
    // Gentle convective upward draft strictly behind the bowl
    pos.y += cycle * 4.4;
    pos.x += sin(cycle * 5.4 + aSeed * 18.0) * aDrift;
    pos.z += cos(cycle * 3.8 + aSeed * 12.0) * (aDrift * 0.45);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float fadeScale = sin(cycle * 3.14159265);
    gl_PointSize = aSize * uPixelRatio * (0.45 + 0.75 * fadeScale) * (7.5 / max(1.0, -mvPosition.z));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const SPARK_FRAGMENT_SHADER = /* glsl */ `
  varying float vLife;
  varying float vSeed;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    float envelope = sin(vLife * 3.14159265);
    float core = pow(max(0.0, 1.0 - dist * 2.0), 2.8);
    float halo = pow(max(0.0, 1.0 - dist * 2.0), 1.35);

    vec3 hotCore = vec3(1.0, 0.94, 0.74);
    vec3 warmAmber = vec3(1.0, 0.604, 0.141);     // #FF9A24
    vec3 metallicGold = vec3(0.839, 0.651, 0.259); // #D6A642
    vec3 deepBurgundy = vec3(0.396, 0.051, 0.094); // #650D18

    vec3 emberTone = mix(metallicGold, warmAmber, smoothstep(0.2, 0.85, fract(vSeed * 3.7)));
    vec3 outerColor = mix(deepBurgundy, emberTone, halo);
    vec3 finalColor = mix(outerColor, hotCore, core * 0.9);

    float alpha = (core * 1.05 + halo * 0.62) * envelope * 0.95;
    gl_FragColor = vec4(finalColor, alpha);
  }
`;

/**
 * Creates a fire-like warm golden/amber & subtle crimson ember shower placed strictly behind the bowl (z < -1.7).
 */
export function createGoldenSparkShower({ count = 180, isMobile = false } = {}) {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  const speeds = new Float32Array(count);
  const drifts = new Float32Array(count);

  const widthSpan = isMobile ? 4.4 : 7.6;

  for (let i = 0; i < count; i += 1) {
    const rx = (seeded(i, 301) - 0.5) * widthSpan;
    const ry = -1.25 + seeded(i, 307) * 1.25;
    // Negative Z ensures all golden sparks stay physically behind the bowl and swirling front grains
    const rz = -1.75 - seeded(i, 313) * 3.2;

    positions[i * 3] = rx;
    positions[i * 3 + 1] = ry;
    positions[i * 3 + 2] = rz;

    seeds[i] = seeded(i, 317);
    sizes[i] = (isMobile ? 12 : 15) + seeded(i, 331) * 28;
    speeds[i] = 0.055 + seeded(i, 337) * 0.095;
    drifts[i] = 0.18 + seeded(i, 347) * 0.38;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geometry.setAttribute('aDrift', new THREE.BufferAttribute(drifts, 1));

  const material = new THREE.ShaderMaterial({
    vertexShader: SPARK_VERTEX_SHADER,
    fragmentShader: SPARK_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uPixelRatio: { value: 1 },
    },
  });

  const points = new THREE.Points(geometry, material);

  return {
    points,
    update(elapsedTime, scrollProgress, pixelRatio) {
      material.uniforms.uTime.value = elapsedTime;
      material.uniforms.uScroll.value = scrollProgress;
      material.uniforms.uPixelRatio.value = pixelRatio;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

const STEAM_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform float uPixelRatio;

  attribute float aOffset;
  attribute float aSpeed;
  attribute float aSize;
  attribute float aSwirl;
  attribute float aBacklit;

  varying float vLife;
  varying float vBacklit;

  void main() {
    float cycle = fract(uTime * aSpeed + aOffset);
    vLife = cycle;
    vBacklit = aBacklit;

    vec3 pos = position;
    pos.y += cycle * (2.6 + uScroll * 1.1);
    pos.x += sin(cycle * 4.5 + aOffset * 12.0) * aSwirl * (0.35 + cycle);
    pos.z += cos(cycle * 3.8 + aOffset * 9.0) * aSwirl * 0.45;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * uPixelRatio * (0.65 + cycle * 0.9) * (7.2 / max(1.0, -mvPosition.z));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STEAM_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uOpacityScale;

  varying float vLife;
  varying float vBacklit;

  void main() {
    vec4 tex = texture2D(uTexture, gl_PointCoord);
    float fade = sin(vLife * 3.14159265);
    vec3 coolMist = vec3(0.95, 0.90, 0.84);
    vec3 warmAmberSmoke = vec3(0.92, 0.56, 0.22);
    vec3 smokeColor = mix(coolMist, warmAmberSmoke, vBacklit * (1.0 - vLife * 0.55));
    float alpha = tex.a * fade * uOpacityScale;
    gl_FragColor = vec4(smokeColor, alpha);
  }
`;

/**
 * Creates dual-layer volumetric smoke & hot culinary steam rising above the rice and backlit behind the bowl.
 */
export function createVolumetricSteam({ smokeTexture, count = 34, isMobile = false } = {}) {
  const positions = new Float32Array(count * 3);
  const offsets = new Float32Array(count);
  const speeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  const swirls = new Float32Array(count);
  const backlits = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    const isRearSmoke = i % 3 === 0;
    positions[i * 3] = (seeded(i, 401) - 0.5) * (isRearSmoke ? 2.8 : 1.35);
    positions[i * 3 + 1] = isRearSmoke ? -0.25 + seeded(i, 409) * 0.4 : 0.12 + seeded(i, 409) * 0.22;
    positions[i * 3 + 2] = isRearSmoke ? -1.95 - seeded(i, 419) * 1.4 : (seeded(i, 419) - 0.5) * 0.95;

    offsets[i] = seeded(i, 421);
    speeds[i] = isRearSmoke ? 0.08 + seeded(i, 431) * 0.07 : 0.14 + seeded(i, 431) * 0.11;
    sizes[i] = (isMobile ? 64 : 88) + seeded(i, 439) * (isRearSmoke ? 68 : 44);
    swirls[i] = 0.18 + seeded(i, 443) * 0.24;
    backlits[i] = isRearSmoke ? 0.85 : 0.34;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aOffset', new THREE.BufferAttribute(offsets, 1));
  geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aSwirl', new THREE.BufferAttribute(swirls, 1));
  geometry.setAttribute('aBacklit', new THREE.BufferAttribute(backlits, 1));

  const material = new THREE.ShaderMaterial({
    vertexShader: STEAM_VERTEX_SHADER,
    fragmentShader: STEAM_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uPixelRatio: { value: 1 },
      uTexture: { value: smokeTexture },
      uOpacityScale: { value: 0.58 },
    },
  });

  const points = new THREE.Points(geometry, material);

  return {
    points,
    update(elapsedTime, scrollProgress, pixelRatio) {
      material.uniforms.uTime.value = elapsedTime;
      material.uniforms.uScroll.value = scrollProgress;
      material.uniforms.uPixelRatio.value = pixelRatio;
      material.uniforms.uOpacityScale.value = Math.max(0.28, 0.58 - scrollProgress * 0.16);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
