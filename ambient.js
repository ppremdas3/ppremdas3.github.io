/* ==========================================================
   Ambient layer for every page outside the hero:
   - a quiet particle field (same icy palette as the hero) that
     drifts in depth, stretches into streaks with scroll speed,
     reaches toward the cursor and shifts tint per section
   - film grain and a faint dot grid for texture
   - scroll-linked section entrances, a progress bar and a
     section rail on the home page
   ========================================================== */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  const body = document.body;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- Layers ---------- */
  const canvas = document.createElement("canvas");
  canvas.className = "ambient";
  canvas.setAttribute("aria-hidden", "true");
  const grain = document.createElement("div");
  grain.className = "grain";
  grain.setAttribute("aria-hidden", "true");
  const bar = document.createElement("div");
  bar.className = "scroll-bar";
  bar.setAttribute("aria-hidden", "true");
  const after = document.querySelector(".dp-bg");
  if (after) after.after(canvas, grain);
  else body.prepend(canvas, grain);
  body.append(bar);
  root.classList.add("has-ambient");

  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, dpr = 1;
  let parts = [];

  // tint per section (rgb), blended as you scroll between them
  const TINTS = {
    home: [127, 205, 190],
    about: [127, 205, 190],
    skills: [79, 179, 170],
    contact: [209, 232, 226],
    detail: [127, 205, 190],
  };
  const tint = [...TINTS.about];
  let tintTarget = TINTS.about;

  function seed() {
    const count = Math.min(95, Math.round((W * H) / 15000));
    parts = Array.from({ length: count }, () => {
      const z = 0.25 + Math.random() * 0.75; // depth: 1 = near
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        z,
        vx: (Math.random() - 0.5) * 0.12 * z,
        vy: (Math.random() - 0.5) * 0.12 * z,
        ox: 0, oy: 0, // cursor pull offset
        r: 0.6 + z * 1.3,
        tw: Math.random() * Math.PI * 2,
      };
    });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }

  /* ---------- Input ---------- */
  const mouse = { x: -9999, y: -9999, on: false };
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true;
  }, { passive: true });
  document.addEventListener("pointerleave", () => (mouse.on = false));

  let lastY = window.scrollY;
  let vel = 0; // smoothed scroll speed, px per frame

  /* ---------- Draw ---------- */
  const LINK = 120;
  function draw(t) {
    const y = window.scrollY;
    const dy = y - lastY;
    lastY = y;
    vel += (dy - vel) * 0.18;
    const speed = reduceMotion ? 0 : vel;

    for (let i = 0; i < 3; i++) tint[i] += (tintTarget[i] - tint[i]) * 0.04;
    const C = tint.map(Math.round).join(",");

    ctx.clearRect(0, 0, W, H);

    for (const p of parts) {
      if (!reduceMotion) {
        p.x += p.vx;
        // nearer particles move further with the scroll, for depth
        p.y += p.vy - dy * p.z * 0.35;
        if (p.x < -20) p.x += W + 40; else if (p.x > W + 20) p.x -= W + 40;
        if (p.y < -40) p.y += H + 80; else if (p.y > H + 40) p.y -= H + 80;
        // a gentle pull toward the cursor
        let tx = 0, ty = 0;
        if (mouse.on) {
          const ddx = mouse.x - p.x, ddy = mouse.y - p.y;
          const d = Math.hypot(ddx, ddy);
          if (d < 180) { const f = (1 - d / 180) * 14 * p.z; tx = (ddx / d) * f || 0; ty = (ddy / d) * f || 0; }
        }
        p.ox += (tx - p.ox) * 0.06;
        p.oy += (ty - p.oy) * 0.06;
      }
      p.sx = p.x + p.ox;
      p.sy = p.y + p.oy;
    }

    // links between neighbours
    ctx.lineWidth = 0.6;
    for (let i = 0; i < parts.length; i++) {
      const a = parts[i];
      for (let j = i + 1; j < parts.length; j++) {
        const b = parts[j];
        const ddx = a.sx - b.sx, ddy = a.sy - b.sy;
        if (Math.abs(ddx) > LINK || Math.abs(ddy) > LINK) continue;
        const d = Math.hypot(ddx, ddy);
        if (d > LINK) continue;
        ctx.strokeStyle = `rgba(${C},${(1 - d / LINK) * 0.18 * Math.min(a.z, b.z) * 1.4})`;
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
      }
      // reach toward the cursor
      if (mouse.on) {
        const d = Math.hypot(a.sx - mouse.x, a.sy - mouse.y);
        if (d < 170) {
          ctx.strokeStyle = `rgba(${C},${(1 - d / 170) * 0.28 * a.z})`;
          ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
    }

    // particles: dots at rest, streaks while scrolling fast
    ctx.lineCap = "round";
    for (const p of parts) {
      const glow = 0.45 + 0.35 * Math.sin(t * 0.0012 + p.tw);
      const a = (0.3 + 0.65 * p.z) * glow;
      const len = clamp(speed * p.z * 1.6, -60, 60);
      if (Math.abs(len) > 1.5) {
        ctx.strokeStyle = `rgba(${C},${a})`;
        ctx.lineWidth = p.r * 1.4;
        ctx.beginPath(); ctx.moveTo(p.sx, p.sy); ctx.lineTo(p.sx, p.sy + len); ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(${C},${a})`;
        ctx.beginPath(); ctx.arc(p.sx, p.sy, p.r, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  /* ---------- Scroll-linked sections ---------- */
  const sections = [...document.querySelectorAll("main > section[id], body > section[id]")];
  const fxSections = sections.filter((s) => s.classList.contains("section"));
  const hero = document.querySelector(".hero");
  const heroInner = hero && hero.querySelector(".hero__inner");
  const dpEntries = [...document.querySelectorAll(".dp-entry")];
  if (!reduceMotion && (fxSections.length || dpEntries.length)) root.classList.add("scrollfx");

  // section rail (home page only)
  let railLinks = [];
  if (sections.length > 2) {
    const rail = document.createElement("nav");
    rail.className = "rail";
    rail.setAttribute("aria-label", "Page sections");
    const names = { home: "Home", about: "About", skills: "Skills", contact: "Contact" };
    rail.innerHTML = `<span class="rail__track" aria-hidden="true"><span class="rail__fill"></span></span>` +
      sections.map((s) => `<a href="#${s.id}" class="rail__dot" data-id="${s.id}"><span class="rail__label">${names[s.id] || s.id}</span></a>`).join("");
    body.append(rail);
    railLinks = [...rail.querySelectorAll(".rail__dot")];
  }
  const railFill = document.querySelector(".rail__fill");

  function onScroll() {
    const vh = window.innerHeight;
    const max = Math.max(1, root.scrollHeight - vh);
    const prog = clamp(window.scrollY / max, 0, 1);
    bar.style.transform = `scaleX(${prog})`;
    if (railFill) railFill.style.transform = `scaleY(${prog})`;

    // which section holds the middle of the screen
    let current = sections.length ? sections[0].id : "detail";
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.top <= vh * 0.5 && r.bottom > vh * 0.5) current = s.id;
      if (s.classList.contains("section") && !reduceMotion) {
        // 0 when the section's top is at the bottom of the screen, 1 once it reaches 35% from the top
        const p = clamp((vh - r.top) / (vh * 0.65), 0, 1);
        s.style.setProperty("--in", p.toFixed(3));
      }
    }
    tintTarget = TINTS[current] || TINTS.detail;
    railLinks.forEach((a) => a.classList.toggle("is-on", a.dataset.id === current));

    if (heroInner && !reduceMotion) {
      const out = clamp(window.scrollY / (hero.offsetHeight * 0.85), 0, 1);
      hero.style.setProperty("--out", out.toFixed(3));
    }
    if (!reduceMotion) {
      for (const el of dpEntries) {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--in", clamp((vh - r.top) / (vh * 0.45), 0, 1).toFixed(3));
      }
    }
  }

  /* ---------- Loop ---------- */
  let raf = 0;
  const loop = (t) => {
    // the hero has its own field: skip drawing while it fills the screen
    if (!hero || hero.getBoundingClientRect().bottom < window.innerHeight) draw(t);
    else lastY = window.scrollY;
    raf = requestAnimationFrame(loop);
  };
  const start = () => { if (!raf && !reduceMotion) raf = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  window.addEventListener("scroll", () => {
    onScroll();
    if (reduceMotion) draw(0);
  }, { passive: true });
  let rt;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(() => { resize(); onScroll(); if (reduceMotion) draw(0); }, 150);
  });
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

  resize();
  onScroll();
  if (reduceMotion) draw(0);
  else start();
})();
