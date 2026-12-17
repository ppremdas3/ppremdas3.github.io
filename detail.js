/* Section detail pages: reveal entries as they scroll into view. */
(() => {
  const els = document.querySelectorAll(".on-scroll");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
  );
  els.forEach((el, i) => {
    el.style.transitionDelay = `${Math.min(i, 3) * 60}ms`;
    io.observe(el);
  });
})();

/* On narrow screens the section tabs scroll sideways: keep the current one in view. */
(() => {
  const tabs = document.querySelector(".dp-tabs");
  const current = tabs && tabs.querySelector('[aria-current="page"]');
  if (!current || tabs.scrollWidth <= tabs.clientWidth) return;
  tabs.scrollLeft = current.offsetLeft - (tabs.clientWidth - current.offsetWidth) / 2;
})();

/* Show the scroll-edge fade under the top bar only once content passes beneath it. */
(() => {
  const root = document.documentElement;
  const update = () => root.classList.toggle("is-scrolled", window.scrollY > 4);
  window.addEventListener("scroll", update, { passive: true });
  update();
})();

/* "View more" on project cards: relabel the toggle while it is open */
document.querySelectorAll('.dp-more').forEach((d) => {
  const label = d.querySelector('.dp-more__label');
  if (!label) return;
  d.addEventListener('toggle', () => { label.textContent = d.open ? 'View less' : 'View more'; });
});
