/* ==========================================================
   Hero orb: a geodesic sphere lit from the inside.
   - a glowing core (white-cyan hot spot, warm peach elsewhere)
     sits inside a shell of solid dark panels; light escapes
     through the seams between them
   - a cluster of thin panels glows peach where the core shines through
   - a thick, watery glass shell around it, brightest toward its rim,
     with beams of light passing through
   - leans toward the cursor; drag to spin it (it keeps the
     flick's speed and settles)
   - a click bursts it open: the tiles lift apart, the light floods out
     and four research areas orbit the core as links; click again to close.
     It announces each burst with an "orb:burst" event, so the hero's
     particles can ripple and the little figure can react
   Rendered on black and composited with mix-blend-mode: screen,
   so only light reaches the page.
   ========================================================== */
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const canvas = document.getElementById("orb");
if (canvas) {
  try { init(); } catch (err) { console.warn("Orb unavailable:", err); canvas.closest("figure")?.classList.add("orb-off"); }
}

function init() {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const figure = canvas.closest("figure");
  const hero = document.querySelector(".hero");

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 6.1);

  const tilt = new THREE.Group(); // leans toward the cursor
  const orb = new THREE.Group();  // spins
  tilt.add(orb);
  scene.add(tilt);

  // where the inner light is brightest, in view space (a little up and right of centre)
  const HOT_DIR = new THREE.Vector3(0.22, 0.05, 1).normalize();
  // a second, warmer glow inside, up and to the left: tiles light up peach as they pass in front of it
  const WARM_DIR = new THREE.Vector3(-0.55, 0.5, 0.67).normalize();

  /* ---------- Inner core: the light source ---------- */
  const coreMat = new THREE.ShaderMaterial({
    uniforms: { uHot: { value: HOT_DIR }, uPulse: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      void main() {
        vN = normalize(normalMatrix * normal); // view space
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uHot; uniform float uPulse;
      varying vec3 vN;
      void main() {
        float d = max(dot(normalize(vN), uHot), 0.0);
        vec3 peach = vec3(1.0, 0.62, 0.36);
        vec3 hot = vec3(0.82, 1.0, 0.97);
        // warm everywhere, rising to a white-cyan blaze at the hot spot
        vec3 c = peach * (0.1 + 1.25 * pow(d, 3.0));
        c = mix(c, hot * 2.2, smoothstep(0.9, 0.998, d));
        c *= 1.0 + uPulse * 1.4;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.9, 64, 48), coreMat);
  tilt.add(core); // stays put while the panels turn over it

  /* ---------- Tiles: thick panels with seams between them ---------- */
  const ico = new THREE.IcosahedronGeometry(1, 2).toNonIndexed();
  const ip = ico.attributes.position;
  const GAP = 0.93;    // each tile shrinks toward its centre, leaving a seam
  const DEPTH = 0.92;  // how far in the tile's sides reach, toward the core
  const solid = [], walls = [], wallDepth = [];
  const solidC = [], solidR = [], wallC = [], wallR = []; // tile centre + random tumble, per vertex
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(), n = new THREE.Vector3();
  const shrink = (v) => v.clone().sub(m).multiplyScalar(GAP).add(m);
  for (let i = 0; i < ip.count; i += 3) {
    a.fromBufferAttribute(ip, i); b.fromBufferAttribute(ip, i + 1); c.fromBufferAttribute(ip, i + 2);
    m.copy(a).add(b).add(c).divideScalar(3);
    n.copy(m).normalize();
    const pa = shrink(a), pb = shrink(b), pc = shrink(c);
    const rnd = [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, Math.random()];
    // the tile's sides, which the core lights up through the seam
    for (const [p, q] of [[pa, pb], [pb, pc], [pc, pa]]) {
      const pi = p.clone().multiplyScalar(DEPTH), qi = q.clone().multiplyScalar(DEPTH);
      walls.push(p.x, p.y, p.z, pi.x, pi.y, pi.z, qi.x, qi.y, qi.z, p.x, p.y, p.z, qi.x, qi.y, qi.z, q.x, q.y, q.z);
      wallDepth.push(0, 1, 1, 0, 1, 0);
      for (let k = 0; k < 6; k++) { wallC.push(m.x, m.y, m.z); wallR.push(...rnd); }
    }
    solid.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z, pc.x, pc.y, pc.z);
    for (let k = 0; k < 3; k++) { solidC.push(m.x, m.y, m.z); solidR.push(...rnd); }
  }

  // how far open the orb is (0 shut, 1 open): each tile lifts off along its own
  // direction and tumbles a little about its centre
  const openU = { value: 0 };
  const OPEN_GLSL = /* glsl */ `
    uniform float uOpen;
    attribute vec3 aCentre;
    attribute vec4 aRand;
    vec3 openTile(vec3 p) {
      float k = uOpen;
      vec3 axis = normalize(aRand.xyz + vec3(0.001));
      float ang = k * (aRand.w - 0.5) * 1.6;
      vec3 q = p - aCentre;
      q = q * cos(ang) + cross(axis, q) * sin(ang) + axis * dot(axis, q) * (1.0 - cos(ang));
      return aCentre + q + normalize(aCentre) * k * (0.1 + aRand.w * 0.2);
    }`;

  // glossy dark faces that pick up reflections, so each facet catches the light differently
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const solidGeo = new THREE.BufferGeometry();
  solidGeo.setAttribute("position", new THREE.Float32BufferAttribute(solid, 3));
  solidGeo.computeVertexNormals();
  solidGeo.setAttribute("aCentre", new THREE.Float32BufferAttribute(solidC, 3));
  solidGeo.setAttribute("aRand", new THREE.Float32BufferAttribute(solidR, 4));
  const panelMat = new THREE.MeshStandardMaterial({
    color: 0x16231f, metalness: 0.9, roughness: 0.3, flatShading: true, envMap: env, envMapIntensity: 0.45,
  });
  orb.add(new THREE.Mesh(solidGeo, panelMat));

  // the inner warm glow shining through the tiles in front of it; it stays put in view, so
  // tiles brighten as they turn into it and darken as they leave (light from inside, not paint)
  const warmU = { value: WARM_DIR };
  panelMat.onBeforeCompile = (sh) => {
    sh.uniforms.uWarm = warmU;
    sh.uniforms.uPulse = coreMat.uniforms.uPulse;
    sh.uniforms.uOpen = openU;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\n" + OPEN_GLSL)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed = openTile(transformed);");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uWarm; uniform float uPulse;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        {
          // normal is this tile's facing, in view space
          float w = smoothstep(0.82, 0.985, dot(normal, uWarm));
          totalEmissiveRadiance += vec3(1.0, 0.6, 0.34) * w * w * 0.85 * (1.0 + uPulse);
        }`);
  };

  // tile sides: lit by the core, brightest deep in the seam, following the hot spot as they turn
  const wallGeo = new THREE.BufferGeometry();
  wallGeo.setAttribute("position", new THREE.Float32BufferAttribute(walls, 3));
  wallGeo.setAttribute("aDepth", new THREE.Float32BufferAttribute(wallDepth, 1));
  wallGeo.setAttribute("aCentre", new THREE.Float32BufferAttribute(wallC, 3));
  wallGeo.setAttribute("aRand", new THREE.Float32BufferAttribute(wallR, 4));
  const wallMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uHot: { value: HOT_DIR }, uPulse: coreMat.uniforms.uPulse, uOpen: openU },
    vertexShader: /* glsl */ `
      attribute float aDepth;
      varying float vD; varying vec3 vDir;
      ${OPEN_GLSL}
      void main() {
        vD = aDepth;
        vec4 mv = modelViewMatrix * vec4(openTile(position), 1.0);
        vec4 centre = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vDir = mv.xyz - centre.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uHot; uniform float uPulse;
      varying float vD; varying vec3 vDir;
      void main() {
        float d = max(dot(normalize(vDir), uHot), 0.0);
        vec3 peach = vec3(1.0, 0.62, 0.36);
        vec3 c = peach * (0.06 + 1.1 * pow(d, 3.0));
        c = mix(c, vec3(0.82, 1.0, 0.97) * 1.8, smoothstep(0.9, 0.998, d));
        c *= mix(0.12, 1.0, vD * vD) * (1.0 + uPulse * 1.4);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  orb.add(new THREE.Mesh(wallGeo, wallMat));

  // the room's light on the tiles: warm key from the upper left, teal rim from behind on the right
  scene.add(new THREE.AmbientLight(0x1f8f8a, 0.12));
  const warmLight = new THREE.DirectionalLight(0xffcb9a, 1.6);
  warmLight.position.set(-2.5, 2.2, 2.2);
  scene.add(warmLight);
  const rim = new THREE.DirectionalLight(0x7fcdbe, 2.2);
  rim.position.set(2.8, -1.2, -1.2);
  scene.add(rim);

  /* ---------- Thick glass shell ---------- */
  const R_OUT = 1.32, R_IN = 1.1;
  const shellMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uRatio: { value: R_IN / R_OUT },
      uHot: { value: HOT_DIR },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vP;
      void main() {
        vP = position;
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uPulse, uRatio; uniform vec3 uHot;
      varying vec3 vN; varying vec3 vP;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(17.1, 31.7, 47.3))) * 43758.5453); }
      float noise(vec3 p) {
        vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      float fbm(vec3 p) { return noise(p) * 0.5 + noise(p * 2.1) * 0.3 + noise(p * 4.3) * 0.2; }
      void main() {
        vec3 N = normalize(vN);
        float ndv = clamp(N.z, 0.0, 1.0);
        // how much glass the eye looks through: a shell is thickest just inside its rim
        float r = sqrt(1.0 - ndv * ndv);
        float inner = sqrt(max(uRatio * uRatio - r * r, 0.0));
        float path = clamp((ndv - inner) / sqrt(1.0 - uRatio * uRatio), 0.0, 1.0);
        // water-like ripples and bright caustic veins in the glass
        vec3 q = vP * 2.6 + vec3(0.0, uTime * 0.06, uTime * 0.04);
        float w = fbm(q + fbm(q * 1.3 + uTime * 0.05) * 1.6);
        float veins = pow(1.0 - abs(w * 2.0 - 1.0), 6.0);
        float body = path * (0.25 + 0.75 * w);
        float rimLine = smoothstep(0.93, 1.0, r) * (1.0 - smoothstep(0.995, 1.0, r)) * 0.6;
        // the core's light catches the inner face of the glass
        float lit = pow(max(dot(N, uHot), 0.0), 3.0) * 0.18;
        // the glass reads as a thick band at the rim; the middle stays clear
        float band = smoothstep(uRatio - 0.12, uRatio + 0.02, r);
        float clear = (1.0 - band) * path;
        vec3 glass = vec3(0.2, 0.42, 0.4);
        vec3 col = glass * band * (0.1 + 0.32 * w)
                 + vec3(0.6, 0.9, 0.86) * (veins * band * 0.12 + veins * clear * 0.02 + rimLine * 0.25)
                 + vec3(0.6, 0.9, 0.86) * lit * 0.15;
        col *= 1.0 + uPulse * 0.8;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  tilt.add(new THREE.Mesh(new THREE.SphereGeometry(R_OUT, 128, 96), shellMat));

  /* ---------- Beams: light escaping from the core ---------- */
  // each beam starts at the core, so the tiles hide its base and it bursts out of the seams
  const dotTex = makeDot();
  const beamMat = (color, strength) => new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uStrength: { value: strength } },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uStrength;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main() {
        float along = 1.0 - vUv.y;                                  // 1 at the core, 0 at the tip
        float across = pow(abs(dot(normalize(vN), normalize(vV))), 2.5); // soft edges
        float a = pow(along, 1.5) * across * uStrength;
        gl_FragColor = vec4(uColor * a, a);
      }`,
  });
  const BEAMS = [
    { dir: [0.95, 0.3, 0.5], len: 3.6, w: 0.055, col: 0x9fe6dc, s: 1.0 },
    { dir: [-0.9, -0.45, 0.45], len: 3.4, w: 0.05, col: 0x7fdcd0, s: 0.85 },
    { dir: [-0.3, 0.95, 0.4], len: 3.0, w: 0.035, col: 0xd1e8e2, s: 0.7 },
    { dir: [0.35, -0.95, 0.4], len: 2.8, w: 0.035, col: 0x4fb3aa, s: 0.7 },
    { dir: [0.8, 0.7, 0.7], len: 2.2, w: 0.09, col: 0x1f8f8a, s: 0.4 },
    { dir: [-0.85, 0.35, 0.6], len: 2.0, w: 0.025, col: 0xffcb9a, s: 0.5 },
  ];
  const UP = new THREE.Vector3(0, 1, 0);
  const beams = BEAMS.map((bm) => {
    const geo = new THREE.CylinderGeometry(bm.w, bm.w * 0.15, bm.len, 16, 1, true);
    geo.translate(0, bm.len / 2, 0); // base at the origin
    const mesh = new THREE.Mesh(geo, beamMat(bm.col, bm.s));
    mesh.quaternion.setFromUnitVectors(UP, new THREE.Vector3(...bm.dir).normalize());
    mesh.position.copy(HOT_DIR).multiplyScalar(0.9);
    mesh.userData = bm;
    tilt.add(mesh);
    return mesh;
  });
  // the blaze at the core, seen only through the seams around it
  const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: 0xe8fffb, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  flare.position.copy(HOT_DIR).multiplyScalar(0.88);
  flare.scale.setScalar(0.9);
  tilt.add(flare);

  /* ---------- Bloom ---------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const BLOOM = 0.7;
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), BLOOM, 0.35, 0.72);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  function resize() {
    const s = Math.max(1, canvas.clientWidth);
    renderer.setSize(s, s, false);
    composer.setSize(s, s);
    bloom.resolution.set(s, s);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  /* ---------- Interaction ---------- */
  const want = { x: 0, y: 0 };
  const BASE_SPIN = reduceMotion ? 0 : 0.0018;
  let spinV = BASE_SPIN, spinX = 0;
  let drag = null;
  let pulse = 0;

  /* ---------- Open / close ---------- */
  let isOpen = false;
  let openT = 0;      // 0..1 progress toward the target state
  let openFrom = 0;   // uOpen when the current move began
  const labels = buildLabels();
  const lp = new THREE.Vector3(); // scratch for placing them
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "button");
  canvas.setAttribute("aria-expanded", "false");
  canvas.setAttribute("aria-label", "Glowing geodesic sphere. Press to open it and explore research areas.");

  function setOpen(v) {
    if (v === isOpen) return;
    isOpen = v;
    openFrom = openU.value;
    openT = 0;
    pulse = 1;
    figure.classList.toggle("is-open", v);
    if (v) figure.classList.add("was-opened");
    canvas.setAttribute("aria-expanded", String(v));
    labels.forEach((l) => (l.el.tabIndex = v ? 0 : -1));
    const r = canvas.getBoundingClientRect();
    window.dispatchEvent(new CustomEvent("orb:burst", {
      detail: { open: v, x: r.left + r.width / 2, y: r.top + r.height / 2, radius: r.width * 0.4 },
    }));
    if (reduceMotion) { openU.value = v ? 1 : 0; frame(performance.now()); }
  }
  canvas.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(!isOpen); }
  });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen) setOpen(false); });

  const turn = (e) => {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.vx = dx * 0.006; drag.vy = dy * 0.006;
    orb.rotation.y += dx * 0.006;
    orb.rotation.x += dy * 0.006;
    drag.x = e.clientX; drag.y = e.clientY;
  };
  hero.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    want.x = (e.clientX / window.innerWidth - 0.5) * 0.5;
    want.y = (e.clientY / window.innerHeight - 0.5) * 0.4;
    if (drag) turn(e);
  });
  canvas.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, y: e.clientY, vx: 0, vy: 0, t: performance.now() };
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });
  canvas.addEventListener("pointermove", (e) => { if (drag && e.pointerType !== "mouse") turn(e); });
  const release = () => {
    if (!drag) return;
    if (Math.abs(drag.vx) + Math.abs(drag.vy) < 0.002 && performance.now() - drag.t < 350) setOpen(!isOpen); // a tap
    spinV = drag.vx; spinX = drag.vy; // keep the flick's speed, then settle
    drag = null;
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  /* ---------- Frame ---------- */
  const t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000;
    if (!drag) {
      spinV += (BASE_SPIN - spinV) * 0.02;
      spinX *= 0.94;
      orb.rotation.y += spinV;
      orb.rotation.x += spinX;
      orb.rotation.x *= 0.995;
    }
    tilt.rotation.y += (want.x - tilt.rotation.y) * 0.04;
    tilt.rotation.x += (want.y - tilt.rotation.x) * 0.04;
    pulse *= 0.94;
    if (!reduceMotion && openT < 1) {
      // opening overshoots a touch and settles (a spring-like ease); closing glides shut
      openT = Math.min(1, openT + (isOpen ? 1 / 55 : 1 / 42));
      const e = isOpen ? easeOutBack(openT) : 1 - Math.pow(1 - openT, 3);
      openU.value = openFrom + ((isOpen ? 1 : 0) - openFrom) * e;
    }
    const open = Math.max(0, openU.value);
    const breathe = 0.06 * Math.sin(t * 1.1);
    coreMat.uniforms.uPulse.value = pulse * 0.6 + breathe + open * 0.18;
    core.scale.setScalar(1 + open * 0.05);
    bloom.strength = BLOOM + open * 0.1;
    placeLabels(t, open);
    shellMat.uniforms.uTime.value = t;
    shellMat.uniforms.uPulse.value = pulse;
    beams.forEach((mesh, i) => {
      mesh.material.uniforms.uStrength.value = mesh.userData.s * (0.8 + 0.2 * Math.sin(t * 0.8 + i * 1.7)) * (1 + pulse + open * 0.5);
    });
    flare.scale.setScalar((0.9 + pulse * 0.6) * (1 + breathe));
    composer.render();
  }

  let raf = 0, visible = true;
  const loop = (now) => { frame(now); raf = requestAnimationFrame(loop); };
  const start = () => { if (!raf && !reduceMotion) raf = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible && !document.hidden ? start() : stop(); }).observe(canvas);
  document.addEventListener("visibilitychange", () => (document.hidden || !visible ? stop() : start()));

  if (reduceMotion) {
    orb.rotation.set(0.25, -0.5, 0);
    frame(performance.now());
    new ResizeObserver(() => frame(performance.now())).observe(canvas);
  } else start();
  figure.classList.add("orb-ready");

  /* ---------- Research areas that orbit the open core ---------- */
  function buildLabels() {
    const AREAS = [
      { title: "Fluorescence", line: "Spotting cancer mid-surgery from light signals · Cedars-Sinai", href: "experience.html#cedars-sinai" },
      { title: "Ultrasound", line: "Super-resolution imaging that tracks cells in tumors", href: "projects.html#ultrasound" },
      { title: "Deep learning", line: "Brain-tumor diagnosis with Mask R-CNN · 96.4% accuracy", href: "projects.html#brain-tumors" },
      { title: "Signal", line: "Cardiac-risk prediction from a one-minute biosignal", href: "experience.html#analog-devices" },
    ];
    const box = document.createElement("div");
    box.className = "orb__labels";
    figure.appendChild(box);
    return AREAS.map((a, i) => {
      const el = document.createElement("a");
      el.className = "orb__label";
      el.href = a.href;
      el.tabIndex = -1;
      el.innerHTML = `<span class="orb__label-dot" aria-hidden="true"></span><span class="orb__label-title"></span><span class="orb__label-line"></span>`;
      el.querySelector(".orb__label-title").textContent = a.title;
      el.querySelector(".orb__label-line").textContent = a.line;
      el.style.setProperty("--i", i);
      box.appendChild(el);
      return { el, phase: (i / AREAS.length) * Math.PI * 2 };
    });
  }

  function placeLabels(t, open) {
    if (open <= 0.001 && !isOpen) { labels.forEach((l) => (l.el.style.opacity = 0)); return; }
    const W = canvas.clientWidth, H = canvas.clientHeight;
    const narrow = W < 460;
    const R = narrow ? 1.18 : 1.6;
    tilt.updateMatrixWorld();
    labels.forEach((l, i) => {
      const a = l.phase + (reduceMotion ? 0 : t * 0.12);
      // a ring tipped toward the viewer, so labels pass in front of and behind the core
      lp.set(Math.cos(a) * R, Math.sin(a) * R * 0.32 + 0.08, Math.sin(a) * R * 0.9);
      lp.multiplyScalar(0.6 + 0.4 * Math.min(1, open)); // they ride out with the tiles
      lp.applyMatrix4(tilt.matrixWorld);
      const depth = lp.z; // toward the camera is positive
      lp.project(camera);
      const x = ((lp.x + 1) / 2) * W, y = ((1 - lp.y) / 2) * H;
      const front = THREE.MathUtils.clamp(0.5 + depth / (R * 1.6), 0, 1);
      const fade = Math.min(1, Math.max(0, open)) * (0.35 + 0.65 * front);
      l.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${(0.82 + 0.18 * front).toFixed(3)})`;
      l.el.style.opacity = fade.toFixed(3);
      l.el.style.zIndex = front > 0.5 ? 5 : 1;
      l.el.style.pointerEvents = isOpen && front > 0.35 ? "auto" : "none";
    });
  }

  function easeOutBack(x) {
    const c1 = 1.4, c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  /* ---------- Textures ---------- */
  function makeDot() {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 64;
    const g = cv.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.25, "rgba(255,255,255,0.6)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(cv);
  }

}
