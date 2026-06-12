/**
 * 深空水晶花园 - Three.js 3D 互动场景
 * 包含：晶体几何体、星尘粒子、辉光后处理、鼠标交互
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ─── 配置 ───────────────────────────────────────────
const CONFIG = {
  crystals: 12,
  particles: 4000,
  bloom: { strength: 1.2, radius: 0.6, threshold: 0.15 },
  orbitRadius: { min: 4, max: 14 },
  colors: {
    iceBlue: 0x00d4ff,
    violet: 0x8b5cf6,
    rose: 0xf472b6,
    warmWhite: 0xfffbe6,
  },
};

// ─── 初始化场景 ──────────────────────────────────────
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance',
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030014);
scene.fog = new THREE.FogExp2(0x030014, 0.018);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  200
);
camera.position.set(0, 3, 18);

// ─── 后处理 - 辉光 ────────────────────────────────────
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  CONFIG.bloom.strength,
  CONFIG.bloom.radius,
  CONFIG.bloom.threshold
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// ─── 灯光 ────────────────────────────────────────────
const ambientLight = new THREE.AmbientLight(0x111133, 0.5);
scene.add(ambientLight);

const pointLight1 = new THREE.PointLight(0x00d4ff, 2, 50);
pointLight1.position.set(8, 8, 8);
scene.add(pointLight1);

const pointLight2 = new THREE.PointLight(0x8b5cf6, 1.5, 50);
pointLight2.position.set(-8, -4, -6);
scene.add(pointLight2);

const pointLight3 = new THREE.PointLight(0xf472b6, 1, 40);
pointLight3.position.set(0, -8, 4);
scene.add(pointLight3);

// ─── 晶体创建 ─────────────────────────────────────────
const crystalGroup = new THREE.Group();
scene.add(crystalGroup);

const geometryFactories = [
  () => new THREE.IcosahedronGeometry(1, 0),
  () => new THREE.OctahedronGeometry(1, 0),
  () => new THREE.DodecahedronGeometry(1, 0),
  () => new THREE.TetrahedronGeometry(1, 0),
];

const colorPalette = [
  CONFIG.colors.iceBlue,
  CONFIG.colors.violet,
  CONFIG.colors.rose,
];

const crystals = [];

for (let i = 0; i < CONFIG.crystals; i++) {
  const geomFactory =
    geometryFactories[i % geometryFactories.length];
  const color = colorPalette[i % colorPalette.length];

  // 实体晶体
  const solidMat = new THREE.MeshPhysicalMaterial({
    color,
    transparent: true,
    opacity: 0.3,
    roughness: 0.05,
    metalness: 0.2,
    transmission: 0.6,
    thickness: 1.5,
    side: THREE.DoubleSide,
  });
  const solidMesh = new THREE.Mesh(geomFactory(), solidMat);

  // 线框辉光
  const wireMat = new THREE.MeshBasicMaterial({
    color,
    wireframe: true,
    transparent: true,
    opacity: 0.5,
  });
  const wireMesh = new THREE.Mesh(geomFactory(), wireMat);

  // 组合
  const group = new THREE.Group();
  group.add(solidMesh);
  group.add(wireMesh);

  // 随机轨道参数
  const orbitRadius =
    CONFIG.orbitRadius.min +
    Math.random() * (CONFIG.orbitRadius.max - CONFIG.orbitRadius.min);
  const orbitSpeed = 0.1 + Math.random() * 0.2;
  const orbitPhase = Math.random() * Math.PI * 2;
  const orbitTilt = (Math.random() - 0.5) * 1.2;
  const scale = 0.4 + Math.random() * 0.8;
  const rotSpeed = new THREE.Vector3(
    (Math.random() - 0.5) * 0.02,
    (Math.random() - 0.5) * 0.02,
    (Math.random() - 0.5) * 0.02
  );

  group.scale.setScalar(scale);
  crystalGroup.add(group);

  crystals.push({
    group,
    solidMesh,
    wireMesh,
    solidMat,
    wireMat,
    orbitRadius,
    orbitSpeed,
    orbitPhase,
    orbitTilt,
    rotSpeed,
    baseScale: scale,
    pulseScale: 1,
    hovered: false,
    originalColor: new THREE.Color(color),
  });
}

// ─── 星尘粒子系统 ──────────────────────────────────────
const particleCount = CONFIG.particles;
const particleGeom = new THREE.BufferGeometry();
const positions = new Float32Array(particleCount * 3);
const sizes = new Float32Array(particleCount);
const alphas = new Float32Array(particleCount);

for (let i = 0; i < particleCount; i++) {
  // 球形分布
  const r = 5 + Math.random() * 60;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);

  positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
  positions[i * 3 + 2] = r * Math.cos(phi);

  sizes[i] = 0.5 + Math.random() * 2.5;
  alphas[i] = 0.2 + Math.random() * 0.6;
}

particleGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
particleGeom.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
particleGeom.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));

const particleMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(CONFIG.colors.warmWhite) },
  },
  vertexShader: `
    attribute float size;
    attribute float alpha;
    varying float vAlpha;
    uniform float uTime;
    void main() {
      vAlpha = alpha;
      vec3 pos = position;
      pos.x += sin(uTime * 0.05 + position.z * 0.02) * 0.5;
      pos.y += cos(uTime * 0.03 + position.x * 0.02) * 0.5;
      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = size * (80.0 / -mvPosition.z);
      gl_PointSize = max(gl_PointSize, 0.5);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    varying float vAlpha;
    uniform vec3 uColor;
    void main() {
      float d = length(gl_PointCoord - vec2(0.5));
      if (d > 0.5) discard;
      float glow = smoothstep(0.5, 0.0, d);
      gl_FragColor = vec4(uColor, vAlpha * glow * 0.6);
    }
  `,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});

const particles = new THREE.Points(particleGeom, particleMat);
scene.add(particles);

// ─── 鼠标交互 ─────────────────────────────────────────
const mouse = new THREE.Vector2(0, 0);
const mouseSmooth = new THREE.Vector2(0, 0);
const raycaster = new THREE.Raycaster();

window.addEventListener('mousemove', (e) => {
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
});

window.addEventListener('click', () => {
  raycaster.setFromCamera(mouseSmooth, camera);
  const meshes = crystals.map((c) => c.solidMesh);
  const intersects = raycaster.intersectObjects(meshes, false);
  if (intersects.length > 0) {
    const hit = intersects[0].object;
    const crystal = crystals.find((c) => c.solidMesh === hit);
    if (crystal) {
      triggerPulse(crystal);
    }
  }
});

function triggerPulse(crystal) {
  crystal.pulseScale = 1.8;
}

// ─── 控制按钮 ─────────────────────────────────────────
let paused = false;
const btnPause = document.getElementById('btn-pause');
const btnReset = document.getElementById('btn-reset');

btnPause.addEventListener('click', () => {
  paused = !paused;
  btnPause.textContent = paused ? '▶' : '⏸';
});

btnReset.addEventListener('click', () => {
  camera.position.set(0, 3, 18);
  camera.lookAt(0, 0, 0);
  targetCamPos.set(0, 3, 18);
});

// ─── UI 更新 ─────────────────────────────────────────
document.getElementById('crystal-count').textContent = CONFIG.crystals;
document.getElementById('particle-count').textContent = CONFIG.particles.toLocaleString();

// ─── 动画循环 ─────────────────────────────────────────
const clock = new THREE.Clock();
let frameCount = 0;
let fpsTime = 0;
const targetCamPos = new THREE.Vector3(0, 3, 18);

function animate() {
  requestAnimationFrame(animate);

  const delta = clock.getDelta();
  const elapsed = clock.getElapsedTime();

  // FPS 计算
  frameCount++;
  fpsTime += delta;
  if (fpsTime >= 1) {
    document.getElementById('fps-display').textContent = Math.round(frameCount / fpsTime);
    frameCount = 0;
    fpsTime = 0;
  }

  if (paused) {
    composer.render();
    return;
  }

  // 鼠标平滑跟随
  mouseSmooth.lerp(mouse, 0.05);

  // 相机跟随鼠标微偏移
  targetCamPos.x = mouseSmooth.x * 3;
  targetCamPos.y = 3 + mouseSmooth.y * 2;
  targetCamPos.z = 18;
  camera.position.lerp(targetCamPos, 0.02);
  camera.lookAt(0, 0, 0);

  // 晶体动画
  raycaster.setFromCamera(mouseSmooth, camera);
  const meshes = crystals.map((c) => c.solidMesh);
  const intersects = raycaster.intersectObjects(meshes, false);
  const hoveredSet = new Set(intersects.map((i) => i.object));

  for (const crystal of crystals) {
    const {
      group,
      solidMesh,
      wireMesh,
      solidMat,
      wireMat,
      orbitRadius,
      orbitSpeed,
      orbitPhase,
      orbitTilt,
      rotSpeed,
      baseScale,
      originalColor,
    } = crystal;

    // 公转
    const angle = elapsed * orbitSpeed + orbitPhase;
    group.position.x = Math.cos(angle) * orbitRadius;
    group.position.z = Math.sin(angle) * orbitRadius;
    group.position.y =
      Math.sin(angle * 0.7 + orbitTilt) * orbitRadius * 0.3 + orbitTilt;

    // 自转
    solidMesh.rotation.x += rotSpeed.x;
    solidMesh.rotation.y += rotSpeed.y;
    solidMesh.rotation.z += rotSpeed.z;
    wireMesh.rotation.copy(solidMesh.rotation);

    // 悬停检测
    crystal.hovered = hoveredSet.has(solidMesh);

    // 脉冲衰减
    crystal.pulseScale += (1 - crystal.pulseScale) * 0.05;

    // 缩放
    const targetScale = baseScale * crystal.pulseScale * (crystal.hovered ? 1.3 : 1.0);
    const currentScale = group.scale.x;
    const newScale = currentScale + (targetScale - currentScale) * 0.08;
    group.scale.setScalar(newScale);

    // 悬停颜色渐变
    const targetOpacity = crystal.hovered ? 0.55 : 0.3;
    solidMat.opacity += (targetOpacity - solidMat.opacity) * 0.1;
    wireMat.opacity += ((crystal.hovered ? 0.9 : 0.5) - wireMat.opacity) * 0.1;
  }

  // 灯光缓动
  pointLight1.position.x = 8 * Math.cos(elapsed * 0.15);
  pointLight1.position.z = 8 * Math.sin(elapsed * 0.15);
  pointLight2.position.x = -8 * Math.cos(elapsed * 0.1);
  pointLight2.position.z = -6 * Math.sin(elapsed * 0.1);

  // 粒子时间
  particleMat.uniforms.uTime.value = elapsed;

  // 粒子整体缓慢旋转
  particles.rotation.y = elapsed * 0.008;
  particles.rotation.x = Math.sin(elapsed * 0.005) * 0.05;

  // 渲染
  composer.render();
}

animate();

// ─── 窗口自适应 ────────────────────────────────────────
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.resolution.set(w, h);
});
