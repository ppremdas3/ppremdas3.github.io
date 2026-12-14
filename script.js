/* ==========================================================
   Hero: particle network, rotating title, entrance reveal
   ========================================================== */
(() => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Particle network ---------- */
  const canvas = document.getElementById("particles");
  const ctx = canvas.getContext("2d");
  const hero = canvas.parentElement;

  const config = {
    density: 9000,          // px² per particle (lower = more particles)
    maxParticles: 140,
    linkDistance: 140,
    mouseRadius: 180,
    speed: 0.35,
    color: "77, 163, 255",  // electric blue (rgb)
  };

  let particles = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  const mouse = { x: null, y: null };
  const portraitImg = document.querySelector("#portrait img");

  class Particle {
    constructor() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.vx = (Math.random() - 0.5) * config.speed * 2;
      this.vy = (Math.random() - 0.5) * config.speed * 2;
      this.r = Math.random() * 1.8 + 0.6;
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;

      // Wrap around edges
      if (this.x < -10) this.x = width + 10;
      if (this.x > width + 10) this.x = -10;
      if (this.y < -10) this.y = height + 10;
      if (this.y > height + 10) this.y = -10;

      // Gentle push away from cursor
      if (mouse.x !== null) {
        const dx = this.x - mouse.x;
        const dy = this.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < config.mouseRadius && dist > 0) {
          const force = (1 - dist / config.mouseRadius) * 1.2;
          this.x += (dx / dist) * force;
          this.y += (dy / dist) * force;
        }
      }
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${config.color}, 0.85)`;
      ctx.fill();
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = hero.clientWidth;
    height = hero.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(config.maxParticles, Math.floor((width * height) / config.density));
    particles = Array.from({ length: count }, () => new Particle());
  }

  function drawLinks() {
    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];
      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < config.linkDistance) {
          const alpha = (1 - dist / config.linkDistance) * 0.35;
          ctx.strokeStyle = `rgba(${config.color}, ${alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      // Brighter links to the cursor
      if (mouse.x !== null) {
        const dist = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (dist < config.mouseRadius) {
          ctx.strokeStyle = `rgba(34, 211, 238, ${(1 - dist / config.mouseRadius) * 0.5})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
    }
  }

  let rafId = null;
  function animate() {
    ctx.clearRect(0, 0, width, height);
    particles.forEach((p) => {
      p.update();
      p.draw();
    });
    drawLinks();
    rafId = requestAnimationFrame(animate);
  }

  function renderStatic() {
    ctx.clearRect(0, 0, width, height);
    particles.forEach((p) => p.draw());
    drawLinks();
  }

  hero.addEventListener("mousemove", (e) => {
    const rect = hero.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;

    // Subtle portrait parallax
    if (!prefersReducedMotion && portraitImg) {
      const nx = (mouse.x / rect.width - 0.5) * 2;
      const ny = (mouse.y / rect.height - 0.5) * 2;
      portraitImg.style.setProperty("--px", `${nx * -8}px`);
      portraitImg.style.setProperty("--py", `${ny * -6}px`);
    }
  });
  hero.addEventListener("mouseleave", () => {
    mouse.x = mouse.y = null;
  });

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize();
      if (prefersReducedMotion) renderStatic();
    }, 150);
  });

  // Pause animation when the tab is hidden to save battery
  document.addEventListener("visibilitychange", () => {
    if (prefersReducedMotion) return;
    if (document.hidden) {
      cancelAnimationFrame(rafId);
    } else {
      rafId = requestAnimationFrame(animate);
    }
  });

  resize();
  if (prefersReducedMotion) {
    renderStatic();
  } else {
    animate();
  }

  /* ---------- Rotating title ---------- */
  const rotator = document.getElementById("rotator");
  const roles = ["Deep Learning", "Computer Vision", "Signal Processing", "Medical Imaging"];
  let roleIndex = 0;

  if (!prefersReducedMotion) {
    setInterval(() => {
      rotator.classList.add("is-leaving");
      setTimeout(() => {
        roleIndex = (roleIndex + 1) % roles.length;
        rotator.textContent = roles[roleIndex];
        rotator.classList.remove("is-leaving");
      }, 350);
    }, 2600);
  }

  /* ---------- Staggered entrance ---------- */
  document.querySelectorAll(".reveal").forEach((el, i) => {
    setTimeout(() => el.classList.add("is-visible"), 150 + i * 120);
  });
})();

/* ==========================================================
   About + Skills: scroll reveal, stat count-up, skills marquee
   ========================================================== */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Toolkit data ----------
     role:    one-line summary shown on the card
     use:     how the tool is used (shown in the detail view)
     related: projects, labs or roles from the existing portfolio
     level:   3 = Expert, 2 = Advanced, 1 = Proficient */
  const categories = [
    { id: "all",     label: "All" },
    { id: "ml",      label: "ML & AI" },
    { id: "imaging", label: "Imaging & Signals" },
    { id: "lang",    label: "Languages" },
    { id: "tools",   label: "Data & Tools" },
  ];

  const tools = [
    // ML & AI
    { id: "pytorch", name: "PyTorch", icon: "pytorch", cat: "ml", level: 3,
      role: "Main framework for training deep and time-series models.",
      use: "Training deep and time-series models on fluorescence lifetime data for intraoperative cancer detection.",
      related: ["Intraoperative cancer detection with TRFS, Cedars-Sinai"] },
    { id: "dl", name: "Deep Learning", glyph: "dl", cat: "ml", level: 3,
      role: "The core method across my imaging and spectroscopy work.",
      use: "CNNs, U-Nets and recurrent models for medical imaging and biosignal tasks.",
      related: ["Computer-aided diagnosis of brain tumors", "Breast cancer classification", "TRFS tissue classification, Cedars-Sinai"] },
    { id: "ts", name: "Time-Series Modeling", glyph: "ts", cat: "ml", level: 3,
      role: "Modeling fluorescence decay signals to classify tissue.",
      use: "Modeling TRFS decay signals to classify tissue in real time during surgery.",
      related: ["Intraoperative cancer detection with TRFS, Cedars-Sinai"] },
    { id: "sklearn", name: "scikit-learn", icon: "scikitlearn", cat: "ml", level: 3,
      role: "Baselines and evaluation for clinical models.",
      use: "Baselines, feature pipelines and rigorous evaluation on clinical datasets.",
      related: ["Clinical decision support research, Cedars-Sinai"] },
    { id: "tf", name: "TensorFlow / Keras", icon: "tensorflow", cat: "ml", level: 2,
      role: "Medical image classification models.",
      use: "Image classifiers for brain tumor diagnosis and breast cancer classification.",
      related: ["Computer-aided diagnosis of brain tumors", "Breast cancer classification"] },
    { id: "llm", name: "Transformers & LLMs", icon: "huggingface", cat: "ml", level: 1,
      role: "Attention-based sequence models, built from first principles.",
      use: "Built a GPT-style language model from scratch and apply attention models to sequences.",
      related: ["Shakespearean GPT"] },

    // Imaging & Signals
    { id: "mi", name: "Medical Imaging", glyph: "mi", cat: "imaging", level: 3,
      role: "The domain at the center of my research.",
      use: "Ultrasound, fluorescence spectroscopy and MRI data across research labs and the clinic.",
      related: ["Intraoperative imaging, Cedars-Sinai", "Cell trafficking using super-resolution ultrasound", "Paper on ultrasound imaging of macrophages, Nature Communications", "Biomedical Imaging Lab, BMS College of Engineering"] },
    { id: "dsp", name: "Signal Processing", glyph: "dsp", cat: "imaging", level: 3,
      role: "Filtering, denoising and feature extraction from raw signals.",
      use: "Filtering, denoising and feature extraction for spectroscopy and sensor signals, including at Analog Devices.",
      related: ["Signal Processing and ML internship, Analog Devices", "TRFS signal pipelines, Cedars-Sinai"] },
    { id: "cv", name: "Computer Vision", glyph: "cv", cat: "imaging", level: 2,
      role: "Detection, denoising and motion estimation.",
      use: "Object detection, image denoising and optical flow estimation in demanding conditions.",
      related: ["Object detection and image denoising in demanding environments", "USCA optical flow estimation"] },
    { id: "opencv", name: "OpenCV", icon: "opencv", cat: "imaging", level: 2,
      role: "Classical image processing and preprocessing.",
      use: "Image preprocessing, augmentation and classical vision pipelines.",
      related: [] },

    // Languages
    { id: "python", name: "Python", icon: "python", cat: "lang", level: 3,
      role: "Main language for research, data and model code.",
      use: "My main language for research code, data pipelines and model training.",
      related: [] },
    { id: "matlab", name: "MATLAB", mono: "M", cat: "lang", level: 3,
      role: "Signal and image processing prototypes.",
      use: "Signal and image processing prototypes and ultrasound research code.",
      related: ["Ultrasound Biophysics and Bioengineering Lab, Georgia Tech"] },
    { id: "sql", name: "SQL", glyph: "sql", cat: "lang", level: 1,
      role: "Querying clinical and experimental data.",
      use: "Querying and joining clinical and experimental datasets.",
      related: [] },
    { id: "cpp", name: "C++", icon: "cplusplus", cat: "lang", level: 1,
      role: "Performance-critical processing code.",
      use: "Performance-critical processing code and embedded prototypes.",
      related: [] },

    // Data & Tools
    { id: "numpy", name: "NumPy & pandas", icon: "numpy", cat: "tools", level: 3,
      role: "Numerical computing and data wrangling.",
      use: "The data wrangling and numerical backbone behind every project.",
      related: [] },
    { id: "git", name: "Git & GitHub", icon: "git", cat: "tools", level: 2,
      role: "Version control for research codebases.",
      use: "Version control and collaboration on research codebases.",
      related: [] },
    { id: "linux", name: "Linux", icon: "linux", cat: "tools", level: 2,
      role: "Day-to-day environment for research servers.",
      use: "Running and monitoring training jobs on Linux GPU servers.",
      related: [] },
    { id: "cuda", name: "CUDA", icon: "nvidia", cat: "tools", level: 1,
      role: "GPU acceleration for model training.",
      use: "Running GPU-accelerated training and inference for deep learning models.",
      related: [] },
    { id: "docker", name: "Docker", icon: "docker", cat: "tools", level: 1,
      role: "Reproducible research environments.",
      use: "Reproducible environments for training and deploying models.",
      related: [] },
  ];

  const levelName = { 3: "Expert", 2: "Advanced", 1: "Proficient" };
  const catLabel = Object.fromEntries(categories.map((c) => [c.id, c.label]));
  const byId = Object.fromEntries(tools.map((t) => [t.id, t]));

  /* ---------- Icons ----------
     Brand logos: Simple Icons (CC0), stored in assets/icons.
     Concepts without a logo get a simple line glyph. */
  const glyphs = {
    dl: '<circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 6.8l3.2 4M7 17.2l3.2-4M13.8 11.2L17 6.8M13.8 12.8l3.2 4.4"/>',
    ts: '<path d="M3 3v18h18"/><path d="M6 15l4-5 3 3 6-7"/>',
    mi: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>',
    dsp: '<path d="M2 12c1.7-5 3.3-5 5 0s3.3 5 5 0 3.3-5 5 0 3.3 5 5 0"/>',
    cv: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    sql: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.5"/><path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13"/><path d="M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5"/>',
  };

  function iconHTML(t) {
    if (t.icon) {
      return `<img src="assets/icons/${t.icon}.svg" alt="" width="28" height="28" decoding="async"
                   onerror="this.replaceWith(Object.assign(document.createElement('b'),{textContent:'${t.name[0]}'}))" />`;
    }
    if (t.glyph) {
      return `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[t.glyph]}</svg>`;
    }
    return `<b>${t.mono}</b>`;
  }

  const indexEl = document.querySelector(".skills__index");
  const marquee = document.getElementById("skills-marquee");
  const panel = document.getElementById("skill-panel");
  const panelCard = panel.querySelector(".skill-panel__card");

  /* ---------- Left: category index ---------- */
  categories
    .filter((c) => c.id !== "all")
    .forEach((c) => {
      const list = tools.filter((t) => t.cat === c.id);
      const group = document.createElement("div");
      group.className = "skills__group";
      group.innerHTML = `
        <h3 class="skills__group-title">${c.label}<span>${list.length}</span></h3>
        <ul>${list
          .map((t) => `<li><button type="button" class="skills__link" data-id="${t.id}" aria-controls="skill-panel" aria-expanded="false">${t.name}</button></li>`)
          .join("")}</ul>`;
      indexEl.appendChild(group);
    });

  /* ---------- Right: marquee rows (flow left → right) ---------- */
  // Mix categories within each row so every row reads as varied
  const order = ["pytorch", "python", "mi", "git", "dl", "matlab", "dsp", "linux", "ts", "opencv",
                 "sql", "cuda", "sklearn", "cv", "cpp", "numpy", "tf", "llm", "docker"];
  const rows = [order.slice(0, 4), order.slice(4, 8), order.slice(8, 12), order.slice(12, 16), order.slice(16)];
  const durations = [58, 72, 64, 80, 68]; // seconds per loop, varied for depth

  function pillHTML(t, clone) {
    const a11y = clone
      ? 'tabindex="-1" aria-hidden="true"'
      : `aria-controls="skill-panel" aria-expanded="false" aria-label="${t.name}, ${levelName[t.level]}. Show details."`;
    return `<button type="button" class="pill" data-id="${t.id}" ${a11y}>
              <span class="pill__name">${t.name}</span>
              <span class="pill__icon">${iconHTML(t)}</span>
            </button>`;
  }

  let activeId = null;

  function buildMarquee() {
    marquee.innerHTML = "";
    const width = marquee.clientWidth || window.innerWidth;
    rows.forEach((ids, r) => {
      const row = document.createElement("div");
      row.className = "marquee__row";
      row.dataset.row = r;
      const track = document.createElement("div");
      track.className = "marquee__track";
      track.style.setProperty("--dur", `${durations[r]}s`);

      // group A: the accessible set (+ visual repeats until it is wider than the row)
      const groupA = document.createElement("div");
      groupA.className = "marquee__group";
      groupA.innerHTML = ids.map((id) => pillHTML(byId[id], false)).join("");
      track.appendChild(groupA);
      row.appendChild(track);
      marquee.appendChild(row);

      const setWidth = groupA.scrollWidth;
      const repeats = reduceMotion ? 0 : Math.max(0, Math.ceil(width / setWidth));
      for (let i = 0; i < repeats; i++) {
        groupA.insertAdjacentHTML("beforeend", ids.map((id) => pillHTML(byId[id], true)).join(""));
      }
      // group B: exact copy of A so the -50% → 0 loop is seamless
      if (!reduceMotion) {
        const groupB = groupA.cloneNode(true);
        groupB.setAttribute("aria-hidden", "true");
        groupB.querySelectorAll(".pill").forEach((p) => {
          p.tabIndex = -1;
          p.setAttribute("aria-hidden", "true");
          p.removeAttribute("aria-controls");
          p.removeAttribute("aria-expanded");
          p.removeAttribute("aria-label");
        });
        track.appendChild(groupB);
      }
    });
    syncActive();
  }

  /* ---------- Detail panel ---------- */
  function renderPanel(t) {
    const related = t.related.length
      ? `<div class="skill-panel__block"><h4>Related work</h4><ul>${t.related.map((r) => `<li>${r}</li>`).join("")}</ul></div>`
      : "";
    panelCard.innerHTML = `
      <div class="skill-panel__head">
        <span class="pill__icon pill__icon--lg">${iconHTML(t)}</span>
        <div>
          <p class="skill-panel__meta">${catLabel[t.cat]} · <span class="lvl-text lvl-text--${t.level}">${levelName[t.level]}</span></p>
          <h3 class="skill-panel__title">${t.name}</h3>
        </div>
        <button type="button" class="skill-panel__close" aria-label="Close details">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
      </div>
      <p class="skill-panel__role">${t.role}</p>
      <div class="skill-panel__body">
        <div class="skill-panel__block"><h4>How I use it</h4><p>${t.use}</p></div>
        ${related}
      </div>`;
  }

  function syncActive() {
    document.querySelectorAll(".pill, .skills__link").forEach((el) => {
      const on = el.dataset.id === activeId;
      el.classList.toggle("is-active", on);
      if (el.hasAttribute("aria-expanded")) el.setAttribute("aria-expanded", String(on));
    });
    // pause only the row holding the active skill, so it stays in view
    marquee.querySelectorAll(".marquee__row").forEach((row) => {
      row.classList.toggle("is-paused", !!activeId && !!row.querySelector(`.pill[data-id="${activeId}"]`));
    });
  }

  function openSkill(id, source) {
    if (activeId === id) return closeSkill();
    const swapping = activeId !== null;
    activeId = id;
    const show = () => {
      renderPanel(byId[id]);
      panel.classList.add("is-open");
      panel.classList.remove("is-swapping");
    };
    show();
    if (swapping && !reduceMotion) {
      // quick cross-fade of the new content, with no wait before it appears
      const card = panel.querySelector(".skill-panel__card");
      card && card.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
    }
    syncActive();
    // on small screens bring the panel into view
    if (window.matchMedia("(max-width: 900px)").matches && source !== "key") {
      setTimeout(() => panel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" }), reduceMotion ? 0 : 560);
    }
  }

  function closeSkill() {
    const id = activeId;
    activeId = null;
    panel.classList.remove("is-open");
    syncActive();
    // return focus to the control that opened it
    const back = document.querySelector(`.pill[data-id="${id}"]:not([tabindex="-1"])`);
    if (back && panel.contains(document.activeElement)) back.focus({ preventScroll: true });
  }

  marquee.addEventListener("click", (e) => {
    const pill = e.target.closest(".pill");
    if (pill) openSkill(pill.dataset.id, e.detail === 0 ? "key" : "pointer");
  });
  indexEl.addEventListener("click", (e) => {
    const link = e.target.closest(".skills__link");
    if (link) openSkill(link.dataset.id, e.detail === 0 ? "key" : "pointer");
  });
  panel.addEventListener("click", (e) => {
    if (e.target.closest(".skill-panel__close")) closeSkill();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && activeId) closeSkill();
  });

  // Hovering a name in the index highlights its pill(s) in the marquee
  indexEl.addEventListener("pointerover", (e) => {
    const link = e.target.closest(".skills__link");
    marquee.querySelectorAll(".pill.is-linked").forEach((p) => p.classList.remove("is-linked"));
    if (link) marquee.querySelectorAll(`.pill[data-id="${link.dataset.id}"]`).forEach((p) => p.classList.add("is-linked"));
  });
  indexEl.addEventListener("pointerleave", () => {
    marquee.querySelectorAll(".pill.is-linked").forEach((p) => p.classList.remove("is-linked"));
  });

  buildMarquee();
  let lastWidth = window.innerWidth;
  let resizeTimer;
  window.addEventListener("resize", () => {
    if (window.innerWidth === lastWidth) return; // ignore mobile URL-bar height changes
    lastWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(buildMarquee, 200);
  });
  document.fonts?.ready.then(buildMarquee);

  /* ---------- Count-up for About stats ---------- */
  function countUp(el) {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    if (reduceMotion) {
      el.textContent = target.toFixed(decimals);
      return;
    }
    const start = performance.now();
    const dur = 1400;
    const tick = (now) => {
      const t = Math.min((now - start) / dur, 1);
      el.textContent = (target * (1 - Math.pow(1 - t, 3))).toFixed(decimals);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- Scroll reveal ---------- */
  const revealEls = document.querySelectorAll(".on-scroll");
  revealEls.forEach((el) => {
    const siblings = [...el.parentElement.querySelectorAll(":scope > .on-scroll")];
    el.style.setProperty("--delay", `${siblings.indexOf(el) * 0.1}s`);
  });

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        entry.target.querySelectorAll("[data-count]").forEach(countUp);
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
  );
  revealEls.forEach((el) => io.observe(el));
})();

/* ==========================================================
   About: business-card deck
   Tapping (or clicking) a card brings it to the front; the rest keep
   their relative order. Tapping the front card opens its section page.
   Buttons, arrow keys and swipe step through.
   ========================================================== */
(() => {
  const deck = document.getElementById("about-deck");
  if (!deck) return;

  const stage = deck.querySelector(".deck__stage");
  const cards = [...deck.querySelectorAll(".dcard")];
  const counter = deck.querySelector(".deck__current");
  let order = cards.map((_, i) => i); // front → back

  function render() {
    order.forEach((cardIndex, depth) => {
      const card = cards[cardIndex];
      card.style.setProperty("--d", depth);
      card.classList.toggle("is-front", depth === 0);
      const go = card.querySelector(".dcard__go");
      if (go) go.tabIndex = depth === 0 ? 0 : -1;
      if (depth === 0) card.setAttribute("aria-current", "true");
      else card.removeAttribute("aria-current");
    });
    counter.textContent = String(order[0] + 1).padStart(2, "0");
  }

  function bringToFront(i) {
    if (order[0] === i) return;
    order = [i, ...order.filter((x) => x !== i)];
    render();
  }

  function step(dir) {
    order = dir > 0 ? [...order.slice(1), order[0]] : [order[order.length - 1], ...order.slice(0, -1)];
    render();
  }

  /* ---------- Click / tap and keyboard focus ---------- */
  // A tap on a card behind brings it forward; a tap on the card that was
  // already in front opens its section page. "Was in front" is read on
  // pointerdown, before focus (which also brings a card forward) runs.
  let dragEndedAt = -1e9; // a drag must not also count as a tap
  let downOnFront = false;
  stage.addEventListener("pointerdown", (e) => {
    const card = e.target.closest(".dcard");
    downOnFront = !!card && card.classList.contains("is-front");
  }, true);

  function open(card) {
    if (card.dataset.href) window.location.href = card.dataset.href;
  }

  stage.addEventListener("click", (e) => {
    if (performance.now() - dragEndedAt < 350) {
      e.preventDefault();
      return;
    }
    const card = e.target.closest(".dcard");
    if (!card) return;
    if (e.target.closest(".dcard__go")) return; // real link: let it navigate
    if (downOnFront || e.detail === 0) open(card);
    else bringToFront(cards.indexOf(card));
  });

  cards.forEach((card, i) => {
    card.addEventListener("focus", () => bringToFront(i));
    card.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target === card) {
        e.preventDefault();
        open(card);
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        step(1);
        cards[order[0]].focus({ preventScroll: true });
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        step(-1);
        cards[order[0]].focus({ preventScroll: true });
      }
    });
  });

  deck.querySelectorAll(".deck__btn").forEach((btn) =>
    btn.addEventListener("click", () => step(Number(btn.dataset.dir)))
  );

  /* ---------- Drag the front card (finger, pen or mouse) ----------
     The card follows the pointer 1:1 from the moment it is grabbed. On
     release, its velocity is projected forward (like a scroll deceleration)
     to decide whether it flips to the next card or settles back, and the
     settle starts from wherever it was let go, so it can be grabbed again
     mid-flight. */
  const project = (v, d = 0.99) => (v / 1000) * d / (1 - d); // px/s → px still to travel
  const rubberband = (over, dim, k = 0.55) => (over * dim * k) / (dim + k * Math.abs(over));
  let drag = null;

  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest(".dcard__go")) return;
    const card = cards[order[0]];
    if (!card.contains(e.target)) return;
    drag = { card, id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, axis: null, hist: [] };
  });

  stage.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    if (!drag.axis) {
      if (Math.hypot(dx, dy) < 10) return; // small dead zone before choosing a direction
      drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (drag.axis === "y") { drag = null; return; } // vertical: let the page scroll
      try { stage.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ }
      drag.card.classList.add("is-dragging");
      stage.classList.add("is-pulling");
    }
    drag.dx = dx;
    drag.hist.push({ x: e.clientX, t: e.timeStamp });
    while (drag.hist.length > 2 && e.timeStamp - drag.hist[0].t > 100) drag.hist.shift();
    // past ~60% of the card the pull softens instead of stopping dead
    const w = drag.card.offsetWidth;
    const lim = w * 0.6;
    const shown = Math.abs(dx) <= lim ? dx : Math.sign(dx) * (lim + rubberband(Math.abs(dx) - lim, w));
    drag.card.style.transform = `translate3d(${shown}px, 0, 0) rotate(${shown * 0.025}deg)`;
    // pulling toward the next card lifts the stack behind it, in step with the drag
    const pull = dx < 0 ? Math.min(1, -dx / (w * 0.9)) : 0;
    stage.style.setProperty("--pull", pull.toFixed(3));
  });

  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.axis) return; // it was a tap
    dragEndedAt = performance.now();
    const h = d.hist;
    const v = h.length > 1 ? ((h[h.length - 1].x - h[0].x) / Math.max(1, h[h.length - 1].t - h[0].t)) * 1000 : 0;
    const landing = d.dx + project(v);
    d.card.classList.remove("is-dragging");
    d.card.style.transform = ""; // settle from where it was released
    // the cards behind settle from their lifted positions too
    stage.classList.remove("is-pulling");
    stage.style.removeProperty("--pull");
    if (Math.abs(landing) > d.card.offsetWidth * 0.35) step(landing < 0 ? 1 : -1);
  }
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  render();
})();

/* ==========================================================
   Contact form
   There is no server behind this static site, so "Send" opens the
   visitor's email app with the message already filled in.
   ========================================================== */
(() => {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const status = document.getElementById("contact-status");
  const TO = "ppremdas.work@gmail.com";
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  // validate each field inline once the visitor has left it
  const fieldOk = (el) => {
    const v = el.value.trim();
    if (el.name === "email") return emailOk(v);
    if (el.name === "name" || el.name === "message") return v.length > 0;
    return true;
  };
  const mark = (el) => {
    const bad = !fieldOk(el);
    el.closest(".field")?.classList.toggle("is-invalid", bad);
    el.setAttribute("aria-invalid", String(bad));
  };
  form.addEventListener("focusout", (e) => {
    const el = e.target;
    if (el.name && el.value.trim() !== "") { el.dataset.touched = "1"; mark(el); }
  });
  form.addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.touched) mark(el);
    else el.closest(".field")?.classList.remove("is-invalid");
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    Object.keys(data).forEach((k) => (data[k] = String(data[k]).trim()));

    const bad = [];
    if (!data.name) bad.push("name");
    if (!emailOk(data.email)) bad.push("email");
    if (!data.message) bad.push("message");
    form.querySelectorAll(".field").forEach((f) => f.classList.remove("is-invalid"));
    if (bad.length) {
      bad.forEach((n) => form.elements[n].closest(".field").classList.add("is-invalid"));
      form.elements[bad[0]].focus();
      status.className = "contact__status is-error";
      status.textContent = "Please add your name, a valid email and a message.";
      return;
    }

    const subject = `Portfolio contact from ${data.name}`;
    const body = [
      data.message,
      "",
      "—",
      `Name: ${data.name}`,
      `Email: ${data.email}`,
      data.phone ? `Phone: ${data.phone}` : null,
    ].filter((l) => l !== null).join("\n");
    window.location.href = `mailto:${TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    status.className = "contact__status is-ok";
    status.textContent = "Thanks for reaching out! Your email app should open with the message ready to send.";
    form.reset();
    window.dispatchEvent(new CustomEvent("contact:sent"));
  });
})();

/* ==========================================================
   Floating nav: show where you are
   ========================================================== */
(() => {
  const links = [...document.querySelectorAll(".site-nav a[data-section]")];
  if (!links.length) return;
  const byId = Object.fromEntries(links.map((a) => [a.dataset.section, a]));
  const visible = new Map();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => visible.set(en.target.id, en.intersectionRatio));
    let best = null, ratio = 0;
    visible.forEach((r, id) => { if (r > ratio) { ratio = r; best = id; } });
    links.forEach((a) => a.toggleAttribute("aria-current", false));
    if (best && byId[best] && ratio > 0.15) byId[best].setAttribute("aria-current", "true");
  }, { threshold: [0, 0.15, 0.3, 0.5, 0.75, 1] });
  ["home", "about", "skills", "contact"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) io.observe(el);
  });
})();
