/* ==========================================================================
   three-scene.js — the single WebGL universe behind the whole story
   --------------------------------------------------------------------------
   Everything here is procedural: no model or texture downloads.

   Objects
   · Glass heart         — extruded bezier heart, custom fresnel/iridescent shader
                           rendered as back + front passes for glass thickness
   · Intertwined rings   — two PBR gold / rose-gold tori lit by a generated env map
   · Star field          — custom point shader: reveal, slow-motion explosion,
                           morph into a heart constellation, fake depth of field
   · Dust                — near-camera bokeh motes (same shader, heavy DOF)
   · Core light          — the "tiny golden light" sprite + halo
   · Arch corridor       — line-drawn colonnade the camera flies through (venue)

   The scene exposes a `rig` object. GSAP (animations.js) tweens rig values and
   shader uniforms; the render loop eases the real camera/objects toward them.
   ========================================================================== */

import * as THREE from 'three';

const GOLD = '#a9813f';
const GOLD_HI = '#d4ad62';
const IVORY = '#fffaf1';
const ROSE = '#c08a82';
const WINE = '#6e2434';
const INK = '#f8f2e8';   // page background (warm ivory)

/* ---------------------------------------------------------------- shaders */

const heartVert = /* glsl */ `
  uniform float uTime;
  uniform float uBreath;
  varying vec3 vN;
  varying vec3 vWorld;
  void main() {
    vec3 p = position;
    float beat = pow(sin(uTime * 1.1) * 0.5 + 0.5, 6.0);
    p *= 1.0 + uBreath * 0.035 * beat;
    p += normal * 0.035 * uBreath * sin(uTime * 1.4 + position.y * 2.6 + position.x * 1.9);
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vWorld = wp.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const heartFrag = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uGlow;
  uniform float uBack;
  uniform vec3 uGold;
  uniform vec3 uGoldHi;
  uniform vec3 uIvory;
  uniform vec3 uRose;
  uniform vec3 uWine;
  uniform vec3 uL1;
  uniform vec3 uL2;
  varying vec3 vN;
  varying vec3 vWorld;

  void main() {
    vec3 N = normalize(vN);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(cameraPosition - vWorld);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fres = pow(1.0 - ndv, 2.4);

    // slow internal "caustic" bands — reads as light bending inside glass
    float bands = sin(dot(vWorld, vec3(1.7, 2.3, 0.9)) * 1.6 + uTime * 0.35 + fres * 5.0) * 0.5 + 0.5;
    float bands2 = sin(dot(vWorld, vec3(-2.1, 1.1, 1.4)) * 2.2 - uTime * 0.27) * 0.5 + 0.5;

    vec3 body = mix(uRose * 0.95, uWine * 0.85, bands * 0.35);
    body += uGold * bands2 * bands * 0.12;

    // warm iridescence limited to champagne / rose hues
    vec3 irid = mix(uGold, uRose, 0.5 + 0.5 * sin(fres * 7.0 + uTime * 0.4));
    vec3 rim = mix(irid, uGoldHi, fres * fres * 0.6) * (0.4 + fres);

    vec3 L1 = normalize(uL1 - vWorld);
    vec3 L2 = normalize(uL2 - vWorld);
    float s1 = max(dot(N, normalize(L1 + V)), 0.0);
    float s2 = max(dot(N, normalize(L2 + V)), 0.0);
    float spec = pow(s1, 120.0) * 1.6 + pow(s2, 70.0) * 0.8 + pow(s1, 14.0) * 0.05;

    vec3 inner = uGoldHi * pow(ndv, 4.0) * 0.07 * uGlow;

    vec3 col = body + rim * 0.75 + inner + spec * uIvory;
    float alpha = clamp(0.2 + fres * 0.75 + spec * 0.7, 0.0, 1.0);

    if (uBack > 0.5) { col *= 0.45; alpha *= 0.4; }

    gl_FragColor = vec4(col, alpha * uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const starVert = /* glsl */ `
  attribute vec4 aRand;     // x: reveal delay, y: size, z: twinkle phase, w: morph weight
  attribute vec3 aColor;
  attribute vec3 aTarget;
  uniform float uTime;
  uniform float uReveal;
  uniform float uExplode;
  uniform float uMorph;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uFocus;
  uniform float uAperture;
  uniform float uSpin;
  uniform float uDrift;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vBlur;

  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

  void main() {
    vec3 p = position;

    // slow galactic rotation (in-shader so the constellation target stays still)
    p.xz = rot(uSpin + aRand.z * 0.02) * p.xz;
    // gentle floating
    p.y += sin(uTime * 0.25 + aRand.z * 6.2831) * 0.18 * uDrift;
    p.x += cos(uTime * 0.2 + aRand.x * 6.2831) * 0.12 * uDrift;

    // emerge from the dark: fade in while easing outward from slightly closer in
    float r = smoothstep(aRand.x, aRand.x + 0.35, uReveal * 1.35);
    p *= mix(0.82, 1.0, r);

    // slow-motion burst outward
    vec3 dir = normalize(position + vec3(0.0001));
    p += dir * uExplode * (5.0 + aRand.y * 22.0);

    // write the stars into a heart
    float m = smoothstep(0.0, 1.0, clamp(uMorph * 1.25 - aRand.x * 0.25, 0.0, 1.0)) * aRand.w;
    p = mix(p, aTarget, m);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float depth = max(-mv.z, 0.05);
    float coc = clamp(abs(depth - uFocus) * uAperture, 0.0, 9.0);
    float size = uSize * (0.45 + aRand.y * 1.4) * (1.0 + m * 1.1);
    gl_PointSize = clamp(size * uPixelRatio * (9.0 / depth) + coc * uPixelRatio, 0.0, 72.0 * uPixelRatio);

    float tw = 0.6 + 0.4 * sin(uTime * (1.0 + aRand.y * 2.0) + aRand.z * 6.2831);
    vAlpha = r * tw / (1.0 + coc * 0.55) * smoothstep(0.3, 1.6, depth);
    vBlur = clamp(coc / 6.0, 0.0, 1.0);
    vColor = aColor;
  }
`;

const starFrag = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vBlur;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float core = 1.0 - smoothstep(mix(0.05, 0.38, vBlur), 0.5, d);
    float glow = exp(-d * d * 28.0) * (1.0 - vBlur) * 0.9;
    float a = (core * mix(0.55, 0.32, vBlur) + glow) * vAlpha * uOpacity;
    gl_FragColor = vec4(vColor, min(a * 1.6, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const petalVert = /* glsl */ `
  attribute vec4 aP;        // x: phase, y: fall speed, z: size, w: spin
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vRot;
  varying float vFlip;
  varying float vTint;
  void main() {
    vec3 p = position;
    p.y = mod(position.y - uTime * aP.y + 7.0, 14.0) - 7.0;
    p.x += sin(uTime * 0.5 + aP.x * 6.2831) * 0.7;
    p.z += cos(uTime * 0.35 + aP.x * 3.0) * 0.4;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float depth = max(-mv.z, 0.5);
    gl_PointSize = aP.z * uPixelRatio * (80.0 / depth);
    vRot = uTime * aP.w + aP.x * 6.2831;
    vFlip = uTime * aP.w * 1.7 + aP.x * 12.0;
    vTint = aP.x;
  }
`;

const petalFrag = /* glsl */ `
  uniform vec3 uRose;
  uniform vec3 uBlush;
  uniform vec3 uIvory;
  uniform float uOpacity;
  varying float vRot;
  varying float vFlip;
  varying float vTint;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float cs = cos(vRot), sn = sin(vRot);
    c = mat2(cs, -sn, sn, cs) * c;
    c.x /= max(abs(cos(vFlip)), 0.22);           // tumbling in 3D
    // petal: rounded top, pinched base
    float w = mix(0.2, 0.34, smoothstep(-0.45, 0.15, c.y));
    float d = length(vec2(c.x / w, (c.y + 0.02) / 0.46));
    float shape = 1.0 - smoothstep(0.86, 1.0, d);
    if (shape < 0.01) discard;
    vec3 base = mix(uBlush, uRose, vTint * 0.8);
    vec3 col = mix(base, uIvory, smoothstep(-0.4, 0.45, c.y) * 0.55);
    col *= 0.9 + 0.1 * cos(vFlip);
    gl_FragColor = vec4(col, shape * uOpacity);
    #include <colorspace_fragment>
  }
`;

/* ---------------------------------------------------------------- helpers */

function heartShape() {
  // classic bezier heart (point at +y before flipping)
  const s = new THREE.Shape();
  s.moveTo(5, 5);
  s.bezierCurveTo(5, 5, 4, 0, 0, 0);
  s.bezierCurveTo(-6, 0, -6, 7, -6, 7);
  s.bezierCurveTo(-6, 11, -3, 15.4, 5, 19);
  s.bezierCurveTo(12, 15.4, 16, 11, 16, 7);
  s.bezierCurveTo(16, 7, 16, 0, 10, 0);
  s.bezierCurveTo(7, 0, 5, 5, 5, 5);
  return s;
}
const HEART_CENTER = new THREE.Vector2(5, 9.5);

function pointInPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/* ExtrudeGeometry is non-indexed, so its normals are faceted. Average the
   normals of coincident vertices (within a crease angle) for a molten-glass surface. */
function smoothNormals(geo, creaseDeg = 70) {
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  const cos = Math.cos(THREE.MathUtils.degToRad(creaseDeg));
  const buckets = new Map();
  const key = (i) => `${Math.round(pos.getX(i) * 1e3)}_${Math.round(pos.getY(i) * 1e3)}_${Math.round(pos.getZ(i) * 1e3)}`;
  for (let i = 0; i < pos.count; i++) {
    const k = key(i);
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(i);
  }
  const out = new Float32Array(nor.count * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), sum = new THREE.Vector3();
  for (const ids of buckets.values()) {
    for (const i of ids) {
      a.fromBufferAttribute(nor, i);
      sum.set(0, 0, 0);
      for (const j of ids) {
        b.fromBufferAttribute(nor, j);
        if (a.dot(b) >= cos) sum.add(b);
      }
      sum.normalize();
      out[i * 3] = sum.x; out[i * 3 + 1] = sum.y; out[i * 3 + 2] = sum.z;
    }
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(out, 3));
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,250,235,1)');
  grd.addColorStop(0.12, 'rgba(250,228,180,0.85)');
  grd.addColorStop(0.35, 'rgba(216,183,122,0.28)');
  grd.addColorStop(0.7, 'rgba(160,90,90,0.06)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* Small procedural studio — gives the metal rings something warm to reflect */
function buildEnvironment(renderer) {
  const env = new THREE.Scene();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { top: { value: new THREE.Color('#fff6e4') }, mid: { value: new THREE.Color('#d9b98a') }, bot: { value: new THREE.Color('#7a5a2e') } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top, mid, bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, pow(h, 1.6)) : mix(mid, bot, pow(-h, 0.6)); gl_FragColor = vec4(c, 1.0); }',
    })
  );
  env.add(sky);
  const panelMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.2, 3.2), side: THREE.DoubleSide });
  const roseMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.4, 1.3), side: THREE.DoubleSide });
  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), panelMat);
  p1.position.set(-8, 7, 6); p1.lookAt(0, 0, 0);
  const p2 = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), roseMat);
  p2.position.set(9, -2, 4); p2.lookAt(0, 0, 0);
  const p3 = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.2), panelMat);
  p3.position.set(0, 3, -10); p3.lookAt(0, 0, 0);
  env.add(p1, p2, p3);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.035).texture;
  pmrem.dispose();
  env.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return tex;
}

/* ------------------------------------------------------------------ scene */

export function createScene(canvas, { mobile = false, reducedMotion = false } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !mobile,
    alpha: true,           // transparent: the canvas floats over the photography
    powerPreference: 'high-performance',
  });
  const maxDpr = mobile ? 1.5 : 1.75;
  let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.environment = buildEnvironment(renderer);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 220);
  camera.position.set(0, 0, 18);
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

  /* --- rig: everything GSAP animates --- */
  const rig = {
    camZ: 18, camY: 0, camX: 0, dolly: 0, lookY: 0, roll: 0,
    fitWidth: 6.4,          // world units that must stay visible horizontally
    parallax: 0.55,
    heartX: 0, heartY: 0, heartZ: 0, heartScale: 0.001,
    heartOpacity: 0, heartGlow: 1, spin: 1,
    ringsOpacity: 0, ringsSeparate: 0, ringsScale: 1,
    arch: 0, archGlow: 0,
    coreGlow: 0, coreScale: 0.15, haloOpacity: 0,
    starOpacity: 1, spinSpeed: 1, exposure: 1.15,
    petals: 0,
    mobileShiftY: 0, // extra vertical offset used on portrait screens
  };

  const C = (hex) => new THREE.Color(hex);

  /* --- lights (rings use PBR; heart shader reads the two point lights) --- */
  scene.add(new THREE.AmbientLight(C(IVORY), 0.25));
  const key = new THREE.PointLight(C('#fff2d6'), 40, 0, 2);
  const fill = new THREE.PointLight(C(ROSE), 26, 0, 2);
  const rimLight = new THREE.DirectionalLight(C(IVORY), 0.8);
  rimLight.position.set(-3, 5, -4);
  scene.add(key, fill, rimLight);

  /* --- glass heart --- */
  const shape = heartShape();
  const heartGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.2,
    bevelEnabled: true,
    bevelThickness: 3.4,
    bevelSize: 1.7,
    bevelSegments: mobile ? 10 : 16,
    curveSegments: mobile ? 40 : 72,
  });
  heartGeo.center();
  heartGeo.rotateZ(Math.PI);
  heartGeo.scale(0.115, 0.115, 0.115);
  smoothNormals(heartGeo, 80);

  const heartUniforms = {
    uTime: { value: 0 },
    uBreath: { value: reducedMotion ? 0 : 1 },
    uOpacity: { value: 0 },
    uGlow: { value: 1 },
    uGold: { value: C(GOLD) },
    uGoldHi: { value: C(GOLD_HI) },
    uIvory: { value: C(IVORY) },
    uRose: { value: C(ROSE) },
    uWine: { value: C(WINE) },
    uL1: { value: new THREE.Vector3() },
    uL2: { value: new THREE.Vector3() },
  };
  const makeHeartMat = (back) =>
    new THREE.ShaderMaterial({
      uniforms: { ...heartUniforms, uBack: { value: back ? 1 : 0 } },
      vertexShader: heartVert,
      fragmentShader: heartFrag,
      transparent: true,
      depthWrite: false,
      side: back ? THREE.BackSide : THREE.FrontSide,
    });
  const heartBack = new THREE.Mesh(heartGeo, makeHeartMat(true));
  const heartFront = new THREE.Mesh(heartGeo, makeHeartMat(false));
  heartBack.renderOrder = 1;
  heartFront.renderOrder = 2;

  const heartGroup = new THREE.Group();
  const heartSpin = new THREE.Group();
  heartSpin.add(heartBack, heartFront);
  heartGroup.add(heartSpin);
  scene.add(heartGroup);

  /* --- intertwined rings --- */
  const ringSeg = mobile ? 140 : 240;
  const ringGeo = new THREE.TorusGeometry(2.35, 0.02, 12, ringSeg);
  const ringMatA = new THREE.MeshStandardMaterial({ color: C(GOLD), metalness: 1, roughness: 0.2, transparent: true, opacity: 0, envMapIntensity: 1.4 });
  const ringMatB = new THREE.MeshStandardMaterial({ color: C('#e0b0a4'), metalness: 1, roughness: 0.24, transparent: true, opacity: 0, envMapIntensity: 1.4 });
  const ringA = new THREE.Mesh(ringGeo, ringMatA);
  const ringB = new THREE.Mesh(ringGeo, ringMatB);
  const ringHalo = new THREE.Mesh(
    new THREE.TorusGeometry(3.1, 0.009, 6, ringSeg),
    new THREE.MeshBasicMaterial({ color: C(GOLD), transparent: true, opacity: 0, depthWrite: false })
  );
  const ringsGroup = new THREE.Group();
  ringsGroup.add(ringA, ringB, ringHalo);
  heartGroup.add(ringsGroup);

  /* --- core light + halo --- */
  const glowTex = glowTexture();
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C(GOLD_HI), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C(ROSE), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  core.renderOrder = 0;
  halo.renderOrder = 0;
  halo.scale.setScalar(11);
  heartGroup.add(halo, core);

  /* --- star field --- */
  const STAR_COUNT = Math.round((mobile ? 2600 : 7000) * (reducedMotion ? 0.6 : 1));
  const palette = [C(GOLD), C(GOLD_HI), C(GOLD), C(ROSE), C(WINE), C('#c9a25a')];

  // heart constellation targets
  const outline = shape.getSpacedPoints(220).map((p) => new THREE.Vector2(-(p.x - HEART_CENTER.x), -(p.y - HEART_CENTER.y)));
  const CONST_SCALE = 0.28;
  const polyForTest = outline;

  function makeStarGeometry(count, { near = false } = {}) {
    const pos = new Float32Array(count * 3);
    const tgt = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const rnd = new Float32Array(count * 4);
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      if (near) {
        // dust: a slab hugging the camera path
        v.set((Math.random() - 0.5) * 22, (Math.random() - 0.5) * 14, -6 + Math.random() * 22);
      } else if (Math.random() < 0.3) {
        // tilted galactic band
        const a = Math.random() * Math.PI * 2;
        const r = 9 + Math.pow(Math.random(), 0.7) * 26;
        v.set(Math.cos(a) * r, (Math.random() - 0.5) * 2.2, Math.sin(a) * r);
        v.applyAxisAngle(new THREE.Vector3(1, 0, 0.3).normalize(), 0.42);
      } else {
        // spherical shell
        const r = 7 + Math.pow(Math.random(), 0.55) * 42;
        v.randomDirection().multiplyScalar(r);
      }
      pos.set([v.x, v.y, v.z], i * 3);

      // morph target: ~38% trace the heart outline, ~22% fill it, the rest drift
      const pick = Math.random();
      let w = 0;
      if (!near && pick < 0.38) {
        const p = outline[(Math.random() * outline.length) | 0];
        tgt.set([p.x * CONST_SCALE + (Math.random() - 0.5) * 0.08, p.y * CONST_SCALE + (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.35], i * 3);
        w = 1;
      } else if (!near && pick < 0.6) {
        let x, y, guard = 0;
        do { x = -11 + Math.random() * 22; y = -10 + Math.random() * 20; guard++; } while (!pointInPolygon(x, y, polyForTest) && guard < 40);
        tgt.set([x * CONST_SCALE, y * CONST_SCALE, (Math.random() - 0.5) * 0.9], i * 3);
        w = 0.92;
      } else {
        tgt.set([v.x * 1.15, v.y * 1.15, v.z * 1.15], i * 3);
        w = 0.35;
      }

      const c = palette[(Math.random() * palette.length) | 0];
      col.set([c.r, c.g, c.b], i * 3);
      rnd.set([Math.random() * 0.75, Math.pow(Math.random(), 2.2), Math.random(), w], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aTarget', new THREE.BufferAttribute(tgt, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4));
    return g;
  }

  const starUniforms = {
    uTime: { value: 0 },
    uReveal: { value: 0 },
    uExplode: { value: 0 },
    uMorph: { value: 0 },
    uSize: { value: mobile ? 1.5 : 1.25 },
    uPixelRatio: { value: dpr },
    uFocus: { value: 10 },
    uAperture: { value: 0.22 },
    uOpacity: { value: 1 },
    uSpin: { value: 0 },
    uDrift: { value: reducedMotion ? 0 : 1 },
  };
  const starMat = new THREE.ShaderMaterial({
    uniforms: starUniforms,
    vertexShader: starVert,
    fragmentShader: starFrag,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const stars = new THREE.Points(makeStarGeometry(STAR_COUNT), starMat);
  stars.frustumCulled = false;
  scene.add(stars);

  // dust shares time/reveal/pixel-ratio with the stars but owns its spin & focus
  const dustUniforms = {
    uTime: starUniforms.uTime,
    uReveal: starUniforms.uReveal,
    uPixelRatio: starUniforms.uPixelRatio,
    uDrift: starUniforms.uDrift,
    uSpin: { value: 0 },
    uFocus: { value: 10 },
    uSize: { value: mobile ? 2.6 : 2.2 },
    uAperture: { value: 0.9 },
    uOpacity: { value: 0.5 },
    uMorph: { value: 0 },
    uExplode: { value: 0 },
  };
  const dust = new THREE.Points(
    makeStarGeometry(mobile ? 160 : 420, { near: true }),
    new THREE.ShaderMaterial({ uniforms: dustUniforms, vertexShader: starVert, fragmentShader: starFrag, transparent: true, depthWrite: false, blending: THREE.NormalBlending })
  );
  dust.frustumCulled = false;
  scene.add(dust);

  /* --- falling rose petals (follow the camera, always in view) --- */
  const PETALS = reducedMotion ? 0 : mobile ? 26 : 56;
  const petalUniforms = {
    uTime: starUniforms.uTime,
    uPixelRatio: starUniforms.uPixelRatio,
    uOpacity: { value: 0 },
    uRose: { value: C('#d49a95') },
    uBlush: { value: C('#f0cfc6') },
    uIvory: { value: C('#fff8ef') },
  };
  const petalGeo = new THREE.BufferGeometry();
  const pp = new Float32Array(PETALS * 3);
  const pa = new Float32Array(PETALS * 4);
  for (let i = 0; i < PETALS; i++) {
    pp.set([(Math.random() - 0.5) * 16, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 8], i * 3);
    pa.set([Math.random(), 0.25 + Math.random() * 0.35, 0.9 + Math.random() * 1.1, (Math.random() - 0.5) * 1.6], i * 4);
  }
  petalGeo.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  petalGeo.setAttribute('aP', new THREE.BufferAttribute(pa, 4));
  const petals = new THREE.Points(petalGeo, new THREE.ShaderMaterial({
    uniforms: petalUniforms, vertexShader: petalVert, fragmentShader: petalFrag, transparent: true, depthWrite: false,
  }));
  petals.frustumCulled = false;
  petals.renderOrder = 5;
  if (PETALS) scene.add(petals);

  /* --- arch corridor (venue) --- */
  const corridor = new THREE.Group();
  const archMat = new THREE.LineBasicMaterial({ color: C(GOLD), transparent: true, opacity: 0, depthWrite: false, fog: true });
  const archMatFaint = archMat.clone();
  const floorMat = archMat.clone();
  const archPoints = (w, h) => {
    const pts = [];
    const r = w / 2;
    const spring = h - r;
    pts.push(new THREE.Vector3(-r, 0, 0), new THREE.Vector3(-r, spring, 0));
    for (let i = 0; i <= 48; i++) {
      const a = Math.PI - (i / 48) * Math.PI;
      pts.push(new THREE.Vector3(Math.cos(a) * r, spring + Math.sin(a) * r, 0));
    }
    pts.push(new THREE.Vector3(r, 0, 0));
    return pts;
  };
  const ARCHES = mobile ? 9 : 12;
  const archGeo = new THREE.BufferGeometry().setFromPoints(archPoints(4.2, 5.6));
  const archGeoInner = new THREE.BufferGeometry().setFromPoints(archPoints(3.7, 5.2));
  const keystones = [];
  for (let i = 0; i < ARCHES; i++) {
    const z = 1 - i * 4.2;
    const a = new THREE.Line(archGeo, archMat);
    const b = new THREE.Line(archGeoInner, archMatFaint);
    a.position.z = b.position.z = z;
    corridor.add(a, b);
    const k = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C(GOLD), transparent: true, depthWrite: false, opacity: 0 }));
    k.position.set(0, 5.6, z);
    k.scale.setScalar(1.1);
    keystones.push(k);
    corridor.add(k);
  }
  const floorPts = [];
  for (let x = -2.1; x <= 2.11; x += 0.6) floorPts.push(new THREE.Vector3(x, 0, 3), new THREE.Vector3(x, 0, 1 - ARCHES * 4.2));
  for (let i = 0; i < ARCHES * 2; i++) {
    const z = 1 - i * 2.1;
    floorPts.push(new THREE.Vector3(-2.1, 0, z), new THREE.Vector3(2.1, 0, z));
  }
  const floor = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(floorPts), floorMat);
  corridor.add(floor);
  corridor.position.y = -2.4;
  corridor.visible = false;
  scene.add(corridor);

  /* ------------------------------------------------------------ pointer */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointer = (e) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = -((e.clientY / window.innerHeight) * 2 - 1);
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  /* ------------------------------------------------------------ sizing */
  let width = 0, height = 0, aspect = 1;
  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w === width && h === height) return;
    width = w; height = h; aspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  let resizeRaf = 0;
  const onResize = () => { cancelAnimationFrame(resizeRaf); resizeRaf = requestAnimationFrame(resize); };
  window.addEventListener('resize', onResize);
  resize();

  /* ------------------------------------------------------------ loop */
  const clock = new THREE.Clock();
  let elapsed = 0;
  let spinAcc = 0;
  let velocity = 0;
  let running = false;
  const camPos = new THREE.Vector3(0, 0, 18);
  const lookAt = new THREE.Vector3();
  const heartPos = new THREE.Vector3();

  // adaptive quality: if frames are slow early on, step the pixel ratio down
  let perfFrames = 0, perfTime = 0, perfDone = false;

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    const k = 1 - Math.exp(-dt * 2.6);   // framerate-independent damping
    const kf = 1 - Math.exp(-dt * 6);

    pointer.x += (pointer.tx - pointer.x) * kf * 0.5;
    pointer.y += (pointer.ty - pointer.y) * kf * 0.5;

    // camera: keep `fitWidth` world units visible regardless of aspect
    const fitZ = rig.fitWidth / (2 * tanHalf * aspect);
    const baseZ = Math.max(rig.camZ, fitZ);
    const sway = reducedMotion ? 0 : Math.sin(elapsed * 0.17) * 0.18;
    camPos.set(
      rig.camX + pointer.x * rig.parallax + sway,
      rig.camY + pointer.y * rig.parallax * 0.6 + rig.mobileShiftY,
      baseZ + rig.dolly
    );
    camera.position.lerp(camPos, k);
    lookAt.set(0, rig.lookY + rig.mobileShiftY, camera.position.z - 12);
    camera.lookAt(lookAt);
    camera.rotateZ(rig.roll + pointer.x * -0.015);

    // heart
    heartPos.set(rig.heartX, rig.heartY, rig.heartZ);
    heartGroup.position.lerp(heartPos, k);
    const s = THREE.MathUtils.lerp(heartGroup.scale.x, rig.heartScale, k);
    heartGroup.scale.setScalar(Math.max(s, 0.0001));
    heartSpin.rotation.y += dt * 0.32 * rig.spin;
    heartSpin.rotation.x = Math.sin(elapsed * 0.3) * 0.12 + pointer.y * 0.18;
    heartSpin.rotation.z = Math.sin(elapsed * 0.21) * 0.05;
    heartUniforms.uTime.value = elapsed;
    heartUniforms.uOpacity.value = rig.heartOpacity;
    heartUniforms.uGlow.value = rig.heartGlow;

    // rings: two orbits that drift apart and come back together
    const sep = rig.ringsSeparate;
    ringA.position.set(-sep * 2.6, sep * 0.4, 0);
    ringB.position.set(sep * 2.6, -sep * 0.4, 0);
    ringA.rotation.set(1.15 + Math.sin(elapsed * 0.4) * 0.12, elapsed * 0.35, 0.3);
    ringB.rotation.set(-1.1 + Math.cos(elapsed * 0.33) * 0.12, -elapsed * 0.3 + 1.2, -0.35);
    ringHalo.rotation.set(Math.PI / 2 + 0.25, 0, elapsed * 0.05);
    ringsGroup.scale.setScalar(rig.ringsScale);
    ringMatA.opacity = ringMatB.opacity = rig.ringsOpacity;
    ringHalo.material.opacity = rig.ringsOpacity * 0.35 * (1 - sep);

    // core glow
    const pulse = 1 + Math.sin(elapsed * 1.6) * 0.06;
    core.material.opacity = rig.coreGlow;
    core.scale.setScalar(rig.coreScale * pulse);
    halo.material.opacity = rig.haloOpacity;

    // lights orbit slowly
    key.position.set(Math.cos(elapsed * 0.35) * 5, 3 + Math.sin(elapsed * 0.5), Math.sin(elapsed * 0.35) * 5 + 3);
    fill.position.set(Math.cos(elapsed * 0.27 + 2.5) * -5, -2.5, Math.sin(elapsed * 0.27 + 2.5) * 4 + 4);
    heartUniforms.uL1.value.copy(key.position);
    heartUniforms.uL2.value.copy(fill.position);

    // stars
    velocity *= 0.92;
    spinAcc += dt * 0.012 * rig.spinSpeed + velocity * 0.00045;
    starUniforms.uTime.value = elapsed;
    starUniforms.uSpin.value = spinAcc;
    starUniforms.uOpacity.value = rig.starOpacity;
    starUniforms.uFocus.value = camera.position.distanceTo(heartGroup.position);
    dustUniforms.uSpin.value = spinAcc * 2.5;
    dustUniforms.uFocus.value = starUniforms.uFocus.value;

    // petals hover in front of the camera wherever it goes
    petals.position.set(camera.position.x, camera.position.y, camera.position.z - 8);
    petalUniforms.uOpacity.value = rig.petals;

    // corridor
    corridor.visible = rig.arch > 0.002;
    if (corridor.visible) {
      archMat.opacity = rig.arch * 0.75;
      archMatFaint.opacity = rig.arch * 0.28;
      floorMat.opacity = rig.arch * 0.22;
      for (let i = 0; i < keystones.length; i++) keystones[i].material.opacity = rig.arch * rig.archGlow * (0.55 + 0.45 * Math.sin(elapsed * 1.3 + i));
    }

    renderer.toneMappingExposure = rig.exposure;
    renderer.render(scene, camera);

    if (!perfDone) {
      perfFrames++;
      perfTime += dt;
      if (perfFrames === 90) {
        const avg = perfTime / perfFrames;
        if (avg > 1 / 40 && dpr > 1) {
          dpr = Math.max(1, dpr - 0.5);
          renderer.setPixelRatio(dpr);
          starUniforms.uPixelRatio.value = dpr;
          width = 0; resize();
        }
        perfDone = true;
      }
    }
  }

  function start() {
    if (running) return;
    running = true;
    clock.getDelta();
    renderer.setAnimationLoop(frame);
  }
  function stop() {
    running = false;
    renderer.setAnimationLoop(null);
  }

  const onVisibility = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVisibility);

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    stop();
    document.documentElement.classList.add('no-webgl');
  });

  function dispose() {
    stop();
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    });
    scene.environment?.dispose();
    renderer.dispose();
  }

  return {
    rig,
    uniforms: { stars: starUniforms, dust: dustUniforms, heart: heartUniforms },
    setVelocity(v) { velocity = v; },
    start,
    stop,
    dispose,
    renderOnce: frame,
    get aspect() { return aspect; },
  };
}
