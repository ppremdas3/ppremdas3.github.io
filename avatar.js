/* ==========================================================
   A stylised 3D figure of Pranav, built from simple shapes with Three.js:
   curly black hair, beard and smile, dark-brown quarter-zip polo with a
   silver chain, light-wash jeans and white sneakers.
   - Contact: he stands beside the form and points at it.
   - Hero: a little version sits on the portrait's shoulder and says hi.
   ========================================================== */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const lerp = THREE.MathUtils.lerp;
const easeOutBack = (x) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);

function boot(fn, el) {
  try {
    fn();
  } catch (err) {
    console.warn("3D figure unavailable:", err);
    el.classList.add("is-unavailable");
  }
}

const contactStage = document.getElementById("contact-stage");
const heroBuddy = document.getElementById("hero-buddy");

/* ---------- Shared helpers ---------- */
const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...opts });

const mesh = (geo, material, parent, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) => {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.scale.set(...scale);
  parent.add(m);
  return m;
};
const group = (parent, pos = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(...pos);
  parent.add(g);
  return g;
};

/* Renderer + scene with soft studio light and the site's blue rim lights */
function makeScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  /* ---------- Lights: warm key, blue rim to match the site ---------- */
  scene.add(new THREE.HemisphereLight(0xd1e8e2, 0x12201d, 0.55));
  const key = new THREE.DirectionalLight(0xfff1e0, 1.6);
  key.position.set(2.5, 3.5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x4fb3aa, 2.4);
  rim.position.set(-3, 2.5, -3);
  scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0xffcb9a, 1.2);
  rim2.position.set(3, 1.5, -2.5);
  scene.add(rim2);

  return { renderer, scene };
}

/* The figure itself. pointing: give the left hand a pointing finger. */
function buildFigure(scene, pointing) {
  const M = {
    skin: mat(0x8a5a3e, { roughness: 0.6 }),
    skinDark: mat(0x7a4d33, { roughness: 0.6 }),
    hair: mat(0x15100d, { roughness: 0.9 }),
    beard: mat(0x1a1310, { roughness: 0.95 }),
    sweater: mat(0x3a2318, { roughness: 0.95 }),
    sweaterRib: mat(0x2f1c13, { roughness: 1 }),
    jeans: mat(0x86a7c6, { roughness: 1, envMapIntensity: 0.45 }),
    jeansSeam: mat(0x7393b3, { roughness: 1, envMapIntensity: 0.45 }),
    shoe: mat(0xe9e9e6, { roughness: 0.6, envMapIntensity: 0.6 }),
    sole: mat(0xdadad6, { roughness: 0.7 }),
    silver: mat(0xdfe3e8, { metalness: 1, roughness: 0.22 }),
    eyeWhite: mat(0xf4efe8, { roughness: 0.3 }),
    pupil: mat(0x120c09, { roughness: 0.2 }),
    teeth: mat(0xfbf7f0, { roughness: 0.35 }),
    lip: mat(0x6b3a2a, { roughness: 0.6 }),
  };

  /* ---------- Figure ---------- */
  const root = group(scene);
  const body = group(root); // sways / breathes

  // Legs (straight-leg light-wash jeans) and sneakers
  const legs = [];
  for (const side of [-1, 1]) {
    const hip = group(body, [0.105 * side, 0.95, 0]);
    mesh(new THREE.CapsuleGeometry(0.088, 0.36, 6, 16), M.jeans, hip, [0, -0.225, 0]);
    const knee = group(hip, [0, -0.45, 0]);
    mesh(new THREE.CapsuleGeometry(0.085, 0.36, 6, 16), M.jeans, knee, [0, -0.2, 0]);
    // hem
    mesh(new THREE.CylinderGeometry(0.084, 0.086, 0.03, 18), M.jeansSeam, knee, [0, -0.4, 0]);
    // sneaker
    const shoe = group(knee, [0, -0.455, 0.045]);
    mesh(new THREE.CapsuleGeometry(0.062, 0.15, 6, 16), M.shoe, shoe, [0, 0, 0], [Math.PI / 2, 0, 0], [1.05, 1, 0.75]);
    mesh(new THREE.CapsuleGeometry(0.066, 0.15, 6, 16), M.sole, shoe, [0, -0.028, 0], [Math.PI / 2, 0, 0], [1.1, 1.04, 0.32]);
    legs.push({ hip, knee });
  }

  // Waist / seat of the jeans
  mesh(new THREE.CylinderGeometry(0.192, 0.188, 0.16, 24), M.jeans, body, [0, 0.95, 0], [0, 0, 0], [1, 1, 0.66]);

  // Torso: lathe profile for a fitted knit polo
  const torso = group(body, [0, 1.0, 0]);
  const profile = [
    [0.0, 0.0], [0.205, 0.0], [0.212, 0.06], [0.205, 0.2], [0.218, 0.36],
    [0.226, 0.45], [0.2, 0.51], [0.13, 0.55], [0.07, 0.565], [0.0, 0.57],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  mesh(new THREE.LatheGeometry(profile, 32), M.sweater, torso, [0, 0, 0], [0, 0, 0], [1, 1, 0.68]);
  // ribbed hem
  mesh(new THREE.CylinderGeometry(0.212, 0.207, 0.06, 32, 1, true), M.sweaterRib, torso, [0, 0.03, 0], [0, 0, 0], [1, 1, 0.69]);

  // Neck, collar, zipper and chain
  mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.12, 16), M.skin, torso, [0, 0.585, 0]);
  mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 24), M.sweater, torso, [0, 0.565, 0], [Math.PI / 2, 0, 0], [1, 0.85, 1]);
  for (const side of [-1, 1]) {
    // folded polo collar points
    mesh(new THREE.BoxGeometry(0.075, 0.05, 0.012), M.sweater, torso, [0.045 * side, 0.535, 0.105], [-0.35, 0, 0.55 * side]);
  }
  // open placket: a little skin "V" and the zipper
  mesh(new THREE.ConeGeometry(0.03, 0.09, 3), M.skin, torso, [0, 0.515, 0.12], [Math.PI, 0, 0], [1, 1, 0.25]);
  mesh(new THREE.BoxGeometry(0.007, 0.12, 0.008), M.silver, torso, [0, 0.43, 0.149], [-0.12, 0, 0]);
  mesh(new THREE.BoxGeometry(0.012, 0.032, 0.008), M.silver, torso, [0.008, 0.375, 0.152]);
  const chain = mesh(new THREE.TorusGeometry(0.074, 0.007, 8, 40), M.silver, torso, [0, 0.54, 0.03], [1.3, 0, 0], [1, 1.35, 1]);
  chain.renderOrder = 1;

  // Head
  const head = group(torso, [0, 0.605, 0]);
  const skull = new THREE.Group();
  skull.position.set(0, 0.15, 0);
  head.add(skull);
  const S = [0.92, 1.12, 1.0]; // head ellipsoid scale
  const R = 0.135;
  mesh(new THREE.SphereGeometry(R, 32, 24), M.skin, skull, [0, 0, 0], [0, 0, 0], S);
  // ears + earring
  for (const side of [-1, 1]) {
    mesh(new THREE.SphereGeometry(0.03, 12, 10), M.skin, skull, [0.123 * side, -0.005, -0.005], [0, 0, 0], [0.45, 1, 0.75]);
  }
  mesh(new THREE.SphereGeometry(0.007, 8, 6), M.silver, skull, [0.128, -0.035, 0.005]);
  // beard (lower front of the head) + moustache
  // jaw + chin (below the nose), sideburns up to the ears, and a moustache
  mesh(
    new THREE.SphereGeometry(R * 1.035, 32, 18, Math.PI / 2 - 1.5, 3.0, 1.84, Math.PI - 1.84 - 0.1),
    M.beard, skull, [0, -0.004, 0.003], [0, 0, 0], S
  );
  for (const side of [-1, 1]) {
    const c = Math.PI / 2 + side * 1.32; // just in front of the ear
    mesh(
      new THREE.SphereGeometry(R * 1.03, 10, 10, c - 0.22, 0.44, 1.4, 0.5),
      M.beard, skull, [0, -0.002, 0], [0, 0, 0], S
    );
  }
  mesh(new THREE.CapsuleGeometry(0.011, 0.06, 4, 8), M.beard, skull, [0, -0.042, 0.131], [0, 0, Math.PI / 2], [1, 1, 0.8]);
  // big smile: teeth in a semicircle, framed by a lip line
  const smile = group(skull, [0, -0.062, 0.128]);
  mesh(new THREE.CircleGeometry(0.036, 24, Math.PI, Math.PI), M.teeth, smile, [0, 0.012, 0.006], [-0.15, 0, 0], [1, 0.62, 1]);
  mesh(new THREE.TorusGeometry(0.036, 0.0045, 6, 24, Math.PI), M.lip, smile, [0, 0.012, 0.004], [-0.15, 0, Math.PI], [1, 0.62, 1]);
  // nose
  mesh(new THREE.SphereGeometry(0.022, 14, 12), M.skinDark, skull, [0, -0.005, 0.133], [0, 0, 0], [0.9, 1.25, 0.9]);
  // eyes (slightly squinted from smiling) and brows
  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = group(skull, [0.046 * side, 0.027, 0.112]);
    mesh(new THREE.SphereGeometry(0.019, 14, 10), M.eyeWhite, eye, [0, 0, 0], [0, 0, 0], [1, 0.62, 0.55]);
    const pupil = mesh(new THREE.SphereGeometry(0.011, 12, 10), M.pupil, eye, [0, 0, 0.008], [0, 0, 0], [1, 0.9, 0.6]);
    mesh(new THREE.BoxGeometry(0.048, 0.011, 0.012), M.hair, skull, [0.048 * side, 0.062, 0.115], [0.15, -0.25 * side, -0.08 * side]);
    eyes.push({ eye, pupil });
  }
  // hair: a cap plus a crown of curls, fuller on top, short on the sides
  const hair = group(skull, [0, 0.008, -0.006]);
  hair.rotation.x = -0.38;
  mesh(new THREE.SphereGeometry(R * 1.05, 32, 16, 0, Math.PI * 2, 0, 1.28), M.hair, hair, [0, 0, 0], [0, 0, 0], S);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const curlGeo = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 70; i++) {
    const theta = Math.pow(rnd(), 0.8) * 1.05; // from the crown down
    const phi = rnd() * Math.PI * 2;
    const front = Math.max(0, Math.sin(phi)); // more volume at the front
    const lift = 1.06 + 0.1 * front * (1 - theta / 1.05) + rnd() * 0.04;
    const x = -Math.cos(phi) * Math.sin(theta) * R * S[0] * lift;
    const y = Math.cos(theta) * R * S[1] * lift;
    const z = Math.sin(phi) * Math.sin(theta) * R * S[2] * lift;
    const r = 0.026 + rnd() * 0.02 + front * 0.01;
    mesh(curlGeo, M.hair, hair, [x, y, z], [rnd() * 3, rnd() * 3, rnd() * 3], [r, r * 0.85, r]);
  }

  // Arms: [right (screen-left, relaxed), left (screen-right, pointing)]
  function makeArm(side, pointing) {
    const shoulder = group(torso, [0.228 * side, 0.475, 0]);
    mesh(new THREE.SphereGeometry(0.068, 16, 12), M.sweater, shoulder, [0, 0, 0]);
    mesh(new THREE.CapsuleGeometry(0.062, 0.2, 6, 14), M.sweater, shoulder, [0, -0.15, 0]);
    const elbow = group(shoulder, [0, -0.3, 0]);
    mesh(new THREE.CapsuleGeometry(0.054, 0.19, 6, 14), M.sweater, elbow, [0, -0.12, 0]);
    mesh(new THREE.CylinderGeometry(0.05, 0.047, 0.05, 16), M.sweaterRib, elbow, [0, -0.245, 0]);
    const hand = group(elbow, [0, -0.29, 0]);
    // palm: thin across the hand, facing the body (fingers curl toward -side)
    // wrist, tucked up into the cuff so there is no gap
    mesh(new THREE.CylinderGeometry(0.03, 0.028, 0.06, 14), M.skin, hand, [0, 0.012, 0], [0, 0, 0], [0.8, 1, 1]);
    mesh(new THREE.SphereGeometry(0.05, 18, 14), M.skin, hand, [0, -0.032, 0], [0, 0, 0], [0.5, 0.95, 0.88]);
    const fingers = [];
    const segGeo = (r, len) => new THREE.CapsuleGeometry(r, len, 4, 10);
    // index (front, by the thumb) to little finger
    const F = [
      { z: 0.022, l1: 0.026, l2: 0.02, r: 0.0095 },
      { z: 0.0075, l1: 0.029, l2: 0.022, r: 0.0098 },
      { z: -0.0075, l1: 0.027, l2: 0.021, r: 0.0094 },
      { z: -0.021, l1: 0.022, l2: 0.017, r: 0.0085 },
    ];
    F.forEach((f, i) => {
      const base = group(hand, [0, -0.068, f.z * 1.1]);
      base.rotation.x = (i - 1.5) * -0.06; // fan out slightly
      mesh(segGeo(f.r, f.l1), M.skin, base, [0, -f.l1 / 2 - f.r * 0.3, 0]);
      const tip = group(base, [0, -f.l1 - f.r * 0.6, 0]);
      mesh(segGeo(f.r * 0.92, f.l2), M.skin, tip, [0, -f.l2 / 2, 0]);
      fingers.push({ base, tip });
    });
    // thumb: from the front of the palm, angled forward and down
    const thumb = group(hand, [-0.006 * side, -0.022, 0.03]);
    thumb.rotation.set(-0.55, 0, -0.35 * side);
    mesh(segGeo(0.0105, 0.02), M.skin, thumb, [0, -0.014, 0]);
    const thumbTip = group(thumb, [0, -0.03, 0]);
    thumbTip.rotation.z = -0.3 * side;
    mesh(segGeo(0.0095, 0.016), M.skin, thumbTip, [0, -0.01, 0]);

    // curl: 0 = open hand, 1 = fist. pointing keeps the index finger straight.
    function setCurl(c, open = 0) {
      fingers.forEach(({ base, tip }, i) => {
        const straight = pointing && i === 0; // the pointing finger stays straight
        const k = straight ? 0 : pointing ? 1 : c;
        const rest = straight ? 0 : 1;
        base.rotation.z = -side * (0.15 * rest + k * 1.25) * (1 - open);
        tip.rotation.z = -side * (0.2 * rest + k * 1.45) * (1 - open);
      });
      thumbTip.rotation.z = -side * (0.3 + (pointing ? 0.6 : c * 0.4));
    }
    setCurl(0.3);
    hand.userData.setCurl = setCurl;
    return { shoulder, elbow, hand };
  }
  const relaxed = makeArm(-1, false);
  const pointer = makeArm(1, pointing);

  return { root, body, torso, head, legs, relaxed, pointer, eyes };
}

/* ==========================================================
   Contact: points at the form
   ========================================================== */
function initContact() {
  const stage = contactStage;
  const canvas = document.getElementById("avatar");
  const bubble = document.getElementById("avatar-bubble");
  const form = document.getElementById("contact-form");

  const { renderer, scene } = makeScene(canvas);
  // framed so the front edge of the floor rings stays inside the canvas
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 1.08, 4.6);
  camera.lookAt(0, 0.92, 0);

  const { root, body, torso, head, legs, relaxed, pointer, eyes } = buildFigure(scene, true);

  /* ---------- Platform ---------- */
  const shadowTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(0,0,0,0.55)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }), scene, [0, 0.002, 0], [-Math.PI / 2, 0, 0], [1.2, 1, 0.8]);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x1f8f8a, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const ring = mesh(new THREE.RingGeometry(0.62, 0.64, 64), ringMat, scene, [0, 0.003, 0], [-Math.PI / 2, 0, 0]);
  const ring2 = mesh(new THREE.RingGeometry(0.72, 0.725, 64, 1, 0, Math.PI * 1.4), new THREE.MeshBasicMaterial({ color: 0xffcb9a, transparent: true, opacity: 0.35, side: THREE.DoubleSide }), scene, [0, 0.004, 0], [-Math.PI / 2, 0, 0]);

  /* ---------- Pose state ---------- */
  const shoulderWorld = new THREE.Vector3();
  let aim = 1.35; // shoulder angle that points at the form
  let aimForward = 0;
  let faceYaw = 0.3; // body turns toward the form
  let intro = reduceMotion ? 1 : 0; // 0 = arm down, 1 = pointing
  let started = reduceMotion;
  let mode = "point"; // point | wave | cheer
  let modeT = 0;
  let lookAtForm = 0; // 0..1, while the visitor types
  const mouse = { x: 0, y: 0 };
  let drag = null;
  let spin = 0;
  let spinVel = 0;

  function computeAim() {
    // Point the shoulder at the centre of the form, in screen space.
    const sr = stage.getBoundingClientRect();
    const fr = form.getBoundingClientRect();
    pointer.shoulder.getWorldPosition(shoulderWorld);
    const p = shoulderWorld.clone().project(camera);
    const sx = sr.left + ((p.x + 1) / 2) * sr.width;
    const sy = sr.top + ((1 - p.y) / 2) * sr.height;
    const tx = fr.left + fr.width * 0.35;
    const ty = fr.top + Math.min(fr.height * 0.35, 160);
    const dx = tx - sx;
    const dy = ty - sy;
    const a = Math.atan2(dx, dy); // 0 = straight down, π/2 = straight out to the side
    const below = a < 1.0; // stacked layout: the form is under the figure
    // when the form is below, point diagonally down and forward so it still reads as pointing
    aim = below ? 0.95 : THREE.MathUtils.clamp(a, 0.95, 2.1);
    aimForward = below ? -0.75 : 0;
    const arrow = bubble && bubble.querySelector("span");
    if (arrow) arrow.innerHTML = below ? "&darr;" : "&rarr;";
    faceYaw = dx > 0 ? THREE.MathUtils.clamp(0.15 + 0.25 * (Math.abs(dx) / (Math.abs(dx) + Math.abs(dy) + 1)), 0.1, 0.4) : -0.3;
  }

  /* ---------- Size ---------- */
  function resize() {
    const { width, height } = stage.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // keep the whole figure in frame on narrow stages
    camera.position.z = width / height < 0.75 ? 5.4 : 4.6;
    camera.updateProjectionMatrix();
    computeAim();
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  /* ---------- Interaction ---------- */
  window.addEventListener("pointermove", (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  canvas.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, spin, moved: false, hist: [{ x: e.clientX, t: e.timeStamp }] };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 4) drag.moved = true;
    spin = drag.spin + dx * 0.012;
    drag.hist.push({ x: e.clientX, t: e.timeStamp });
    while (drag.hist.length > 2 && e.timeStamp - drag.hist[0].t > 100) drag.hist.shift();
  });
  canvas.addEventListener("pointerup", () => {
    if (drag && !drag.moved) setMode("wave"); // a tap says hi
    if (drag && drag.moved) {
      // hand the flick's speed to the spring so the spin carries on before settling
      const h = drag.hist;
      const pxPerMs = h.length > 1 ? (h[h.length - 1].x - h[0].x) / Math.max(1, h[h.length - 1].t - h[0].t) : 0;
      spinVel = pxPerMs * 0.012 * 16.7; // radians per frame
    }
    drag = null;
  });

  form.addEventListener("focusin", () => (lookAtForm = 1));
  form.addEventListener("focusout", () => setTimeout(() => {
    if (!form.contains(document.activeElement)) lookAtForm = 0;
  }, 0));
  window.addEventListener("contact:sent", () => setMode("cheer"));

  function setMode(m) {
    mode = m;
    modeT = 0;
  }

  window.addEventListener("scroll", () => { if (visible) computeAim(); }, { passive: true });

  /* ---------- Animation ---------- */
  const clock = new THREE.Clock();
  let visible = false;

  function pose(t, dt) {
    if (started && intro < 1) intro = Math.min(1, intro + dt / 1.1);
    const k = reduceMotion ? 1 : easeOutBack(intro);
    modeT += dt;
    if (mode !== "point" && modeT > 2.4) setMode("point");

    // idle life
    const breathe = reduceMotion ? 0 : Math.sin(t * 1.6);
    torso.scale.set(1, 1 + breathe * 0.008, 1 + breathe * 0.012);
    body.rotation.z = reduceMotion ? 0 : Math.sin(t * 0.7) * 0.012;
    body.position.y = reduceMotion ? 0 : Math.abs(Math.sin(t * 0.7)) * 0.004;

    // whole figure turns toward the form, plus any drag spin (springs back)
    if (!drag) {
      spinVel += (-spin) * 0.08;
      spinVel *= 0.75;
      spin += spinVel;
    }
    root.rotation.y = lerp(0, faceYaw, k) + spin;

    // legs: relaxed stance, weight on one hip
    legs[0].hip.rotation.z = -0.03;
    legs[1].hip.rotation.z = 0.05;
    legs[1].knee.rotation.x = 0.06;

    // relaxed arm (thumb hooked near the pocket, like the photos)
    let rZ = -0.16, rX = 0.05, rElbow = -0.35, rElbowZ = 0, rHandZ = 0;
    let pElbowZ = 0;
    // pointing arm
    const tap = reduceMotion ? 0 : Math.max(0, Math.sin(t * 2.4)) ** 6 * 0.12; // little "over here" jab
    let pZ = lerp(0.12, aim + Math.sin(t * 1.3) * 0.03, k);
    let pX = lerp(0.05, aimForward, k);
    let pElbow = lerp(-0.25, -0.08 - tap, k);

    if (mode === "wave") {
      const w = Math.min(1, modeT * 4) * Math.min(1, (2.4 - modeT) * 3);
      // upper arm out to the side, forearm bent up, hand waving beside the head
      const sway = Math.sin(modeT * 11);
      rZ = lerp(rZ, -1.25, w);
      rX = lerp(rX, -0.25, w);
      rElbow = lerp(rElbow, 0, w);
      rElbowZ = lerp(0, -1.75 + sway * 0.4, w);
      rHandZ = lerp(0, sway * 0.25, w);
    } else if (mode === "cheer") {
      const w = Math.min(1, modeT * 4) * Math.min(1, (2.4 - modeT) * 3);
      // both arms up in a "V", elbows slightly bent so the hands stay in frame
      rZ = lerp(rZ, -2.2, w);
      pZ = lerp(pZ, 2.2, w);
      rX = lerp(rX, -0.15, w);
      pX = lerp(pX, -0.15, w);
      rElbow = lerp(rElbow, 0, w);
      pElbow = lerp(pElbow, 0, w);
      rElbowZ = lerp(0, -0.45, w);
      pElbowZ = lerp(0, 0.45, w);
      body.position.y += Math.abs(Math.sin(modeT * 7)) * 0.06 * w;
    }

    relaxed.shoulder.rotation.set(rX, 0, rZ);
    relaxed.elbow.rotation.set(rElbow, 0, rElbowZ);
    relaxed.hand.rotation.set(0, lerp(0.4, 0, Math.min(1, Math.abs(rElbowZ))), rHandZ);
    pointer.shoulder.rotation.set(pX, 0, pZ);
    pointer.elbow.rotation.set(pElbow, 0, pElbowZ);
    pointer.hand.rotation.set(0, -1.2, 0); // palm down, finger forward

    // head: follows the cursor, or looks at the form while typing
    const wantYaw = lookAtForm ? 0.55 : THREE.MathUtils.clamp(mouse.x * 0.5, -0.45, 0.5) - root.rotation.y * 0.5;
    const wantPitch = lookAtForm ? 0.1 : THREE.MathUtils.clamp(mouse.y * 0.25, -0.15, 0.25);
    head.rotation.y = lerp(head.rotation.y, wantYaw, 0.08);
    head.rotation.x = lerp(head.rotation.x, wantPitch, 0.08);
    head.rotation.z = lerp(head.rotation.z, mode === "cheer" ? 0 : 0.08, 0.05); // the head tilt from the photos

    // blink every few seconds
    const blink = reduceMotion ? 1 : (t % 4.2 < 0.12 ? 0.1 : 1);
    eyes.forEach(({ eye }) => (eye.scale.y = blink));

    ring.rotation.z = t * 0.2;
    ring2.rotation.z = -t * 0.35;
    ringMat.opacity = 0.45 + Math.sin(t * 2) * 0.1;
  }

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    pose(t, dt);
    renderer.render(scene, camera);
    if (bubble) bubble.classList.toggle("is-on", intro >= 1 && mode === "point" && !lookAtForm);
    if (visible && !reduceMotion) requestAnimationFrame(frame);
  }

  const io = new IntersectionObserver(([entry]) => {
    const was = visible;
    visible = entry.isIntersecting;
    if (visible) {
      computeAim();
      if (!started) setTimeout(() => (started = true), 350);
      if (!was) {
        clock.getDelta();
        requestAnimationFrame(frame);
      }
    }
  }, { threshold: 0.2 });
  io.observe(stage);

  // reduced motion: draw the final pose once (and again on resize)
  if (reduceMotion) {
    new ResizeObserver(() => { pose(0, 0); renderer.render(scene, camera); }).observe(stage);
  }
}

/* ==========================================================
   Hero: a little Pranav sits on the portrait's shoulder and says hi
   ========================================================== */
function initHero() {
  const wrap = heroBuddy;
  const portrait = document.getElementById("portrait");
  const img = portrait.querySelector("#orb, img"); // the orb canvas (or a photo)
  const canvas = document.getElementById("hero-buddy-canvas");
  const hi = document.getElementById("hero-hi");

  // Top of the shoulder on the right of the photo (the top of the shirt), as a fraction of the image.
  // on the orb's glass shell, a little right of the top (shell radius is 0.404 of the canvas)
  const ANCHOR = img.id === "orb" ? { x: 0.712, y: 0.165 } : { x: 0.84, y: 0.838 };
  const SEAT = new THREE.Vector3(0, 0.862, 0.03); // underside of the jeans when seated
  const HEAD_TOP = new THREE.Vector3(0, 2.0, 0);

  const { renderer, scene } = makeScene(canvas);
  const camera = new THREE.PerspectiveCamera(26, 0.75, 0.1, 50);
  camera.position.set(0, 1.42, 4.05);
  camera.lookAt(0, 1.24, 0);

  const { root, body, torso, head, legs, relaxed, pointer, eyes } = buildFigure(scene, false);
  root.rotation.y = -0.22; // turned a little toward the text
  root.rotation.z = img.id === "orb" ? -0.2 : -0.07; // settle into the curve he sits on

  /* ---------- Size and placement on the shoulder ---------- */
  const v = new THREE.Vector3();
  const toPx = (p, w, h) => {
    v.copy(p).project(camera);
    return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
  };

  function place() {
    // displayed image box inside the figure (object-fit: contain)
    const bw = img.offsetWidth, bh = img.offsetHeight;
    if (!bw || !bh) return;
    const ratio = img.naturalWidth ? img.naturalWidth / img.naturalHeight : 1;
    let iw = bw, ih = bw / ratio;
    if (ih > bh) { ih = bh; iw = bh * ratio; }
    const ix = img.offsetLeft + (bw - iw) / 2;
    const iy = img.offsetTop + (bh - ih) / 2;

    const h = Math.round(iw * 0.29); // sized to the photo's width
    const w = Math.round(h * 0.75);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    root.updateMatrixWorld(true);

    const seat = toPx(SEAT.clone().applyEuler(root.rotation), w, h);
    wrap.style.width = w + "px";
    wrap.style.height = h + "px";
    wrap.style.left = Math.round(ix + iw * ANCHOR.x - seat.x) + "px";
    wrap.style.top = Math.round(iy + ih * ANCHOR.y - seat.y) + "px";

    const top = toPx(HEAD_TOP, w, h);
    // bubble up and to the right of his head, clear of the portrait
    hi.style.left = Math.round(top.x + w * 0.1) + "px";
    hi.style.top = Math.round(top.y + h * 0.04) + "px";
  }
  new ResizeObserver(place).observe(portrait);
  if (!img.complete) img.addEventListener("load", place, { once: true });
  place();

  /* ---------- Interaction ---------- */
  const mouse = { x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  let started = reduceMotion;
  let popT = reduceMotion ? 1 : 0; // 0..1 pop-in
  let waveT = reduceMotion ? 0.6 : -1; // seconds into the current wave, -1 = not waving
  let nextWave = 9;
  const WAVE = 2.6;
  const wave = () => { if (waveT < 0 || waveT > 0.8) { waveT = 0; hi.textContent = "Hi!"; } };

  // the orb under him bursting open: he hops, throws his hands up, and says so
  let joltT = -1; // seconds into the startle, -1 = calm
  const JOLT = 1.5;
  window.addEventListener("orb:burst", (e) => {
    if (reduceMotion || popT < 1) return;
    joltT = 0;
    waveT = -1;
    hi.textContent = e.detail.open ? "Whoa!" : "Phew.";
  });
  canvas.addEventListener("click", wave);

  /* ---------- Animation ---------- */
  function pose(t, dt) {
    if (started && popT < 1) {
      popT = Math.min(1, popT + dt / 0.6);
      if (popT === 1 && waveT < 0) waveT = 0; // say hi as soon as he lands
    }
    const k = reduceMotion ? 1 : easeOutBack(popT);
    root.scale.setScalar(Math.max(0.001, k));
    root.position.y = (1 - Math.min(1, popT)) * 0.25;

    if (!reduceMotion && popT >= 1) {
      if (waveT >= 0) {
        waveT += dt;
        if (waveT > WAVE) { waveT = -1; nextWave = t + 9; }
      } else if (t > nextWave) wave();
    }

    // sitting: thighs forward, shins hanging, feet swinging
    const swing = reduceMotion ? 0 : Math.sin(t * 2.2);
    legs[0].hip.rotation.set(-1.5, 0, -0.06);
    legs[1].hip.rotation.set(-1.5, 0, 0.06);
    legs[0].knee.rotation.x = 1.45 + swing * 0.18;
    legs[1].knee.rotation.x = 1.45 - swing * 0.18;

    const breathe = reduceMotion ? 0 : Math.sin(t * 1.6);
    torso.scale.set(1, 1 + breathe * 0.008, 1 + breathe * 0.012);
    body.rotation.x = -0.04;

    // resting arms: right hand on the knee, left hand propped beside him
    let rX = -0.75, rZ = -0.12, rElbow = -0.75, rElbowZ = 0, rHandZ = 0;
    if (waveT >= 0) {
      const w = Math.min(1, waveT * 4) * Math.min(1, (WAVE - waveT) * 3);
      const sway = reduceMotion ? 0 : Math.sin(waveT * 11);
      rX = lerp(rX, -0.25, w);
      rZ = lerp(rZ, -1.25, w);
      rElbow = lerp(rElbow, 0, w);
      rElbowZ = lerp(0, -1.75 + sway * 0.4, w);
      rHandZ = lerp(0, sway * 0.25, w);
    }
    // startled: a "whoa" — upper arms out, forearms up, palms out — he leans back and hops.
    // (hands stay around head height: his canvas is small and would cut off arms raised straight up)
    let jolt = 0;
    if (joltT >= 0) {
      joltT += dt;
      if (joltT > JOLT) joltT = -1;
      else {
        jolt = Math.min(1, joltT * 7) * Math.min(1, (JOLT - joltT) * 2.2);
        root.position.y += Math.sin(Math.min(1, joltT / 0.45) * Math.PI) * 0.12;
        body.rotation.x = -0.04 - 0.2 * jolt;
        rX = lerp(rX, -0.15, jolt);
        rZ = lerp(rZ, -1.2, jolt);
        rElbow = lerp(rElbow, 0, jolt);
        rElbowZ = lerp(rElbowZ, -1.5, jolt);
      }
    }
    relaxed.shoulder.rotation.set(rX, 0, rZ);
    relaxed.elbow.rotation.set(rElbow, 0, rElbowZ);
    const waving = Math.min(1, Math.abs(rElbowZ) / 1.75);
    // palm turns to face the visitor while waving, fingers open
    relaxed.hand.rotation.set(0, lerp(0.4, -1.45, waving), rHandZ);
    relaxed.hand.userData.setCurl(lerp(0.45, 0, waving), waving * 0.8);
    // left hand propped on the shoulder beside him, palm down
    // the left hand comes up in front of him (out to the side it would leave his canvas)
    pointer.shoulder.rotation.set(lerp(0.15, -1.45, jolt), 0, lerp(0.32, 0.45, jolt));
    pointer.elbow.rotation.set(lerp(-0.15, -1.15, jolt), 0, lerp(0.1, 0.15, jolt));
    pointer.hand.rotation.set(0, 0, 0);
    pointer.hand.userData.setCurl(lerp(0.35, 0, jolt), jolt * 0.8);
    if (jolt > 0) relaxed.hand.userData.setCurl(0, jolt * 0.8);

    // head follows the cursor, tilted like in the photos
    const wantYaw = THREE.MathUtils.clamp(mouse.x * 0.5, -0.5, 0.45) + 0.12;
    const wantPitch = THREE.MathUtils.clamp(mouse.y * 0.25, -0.15, 0.25);
    head.rotation.y = lerp(head.rotation.y, wantYaw, 0.08);
    head.rotation.x = lerp(head.rotation.x, wantPitch, 0.08);
    head.rotation.z = 0.08;

    const blink = reduceMotion ? 1 : (t % 4.6 < 0.12 ? 0.1 : 1);
    eyes.forEach(({ eye }) => (eye.scale.y = blink));
  }

  const clock = new THREE.Clock();
  let visible = false;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    pose(clock.elapsedTime, dt);
    renderer.render(scene, camera);
    hi.classList.toggle("is-on", (waveT >= 0 || joltT >= 0) && popT >= 1);
    if (visible && !reduceMotion) requestAnimationFrame(frame);
  }

  new IntersectionObserver(([entry]) => {
    const was = visible;
    visible = entry.isIntersecting;
    if (visible && !was) {
      if (!started) setTimeout(() => (started = true), 1100); // after the hero fades in
      clock.getDelta();
      requestAnimationFrame(frame);
    }
  }, { threshold: 0.1 }).observe(portrait);

  if (reduceMotion) {
    new ResizeObserver(() => { pose(0, 0); renderer.render(scene, camera); hi.classList.add("is-on"); }).observe(portrait);
  }
}

/* ---------- Start ---------- */
if (contactStage && document.getElementById("avatar") && document.getElementById("contact-form")) {
  boot(initContact, contactStage);
}
if (heroBuddy && document.getElementById("portrait")) {
  boot(initHero, heroBuddy);
}
