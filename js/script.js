/* =========================================================
   Ali Kasrawy — Portfolio scripts
   ========================================================= */
(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Theme: Telegram-style circular reveal ---------- */
  const themeBtn = $("#themeBtn");
  const metaTheme = $('meta[name="theme-color"]');

  function applyTheme(theme) {
    root.dataset.theme = theme;
    try { localStorage.setItem("theme", theme); } catch (e) { /* storage blocked */ }
    if (metaTheme) metaTheme.setAttribute("content", theme === "light" ? "#f6f7fb" : "#0a0d14");
    themeBtn.setAttribute("aria-label", theme === "light" ? "Switch to dark mode" : "Switch to light mode");
  }

  /*
   * Like Telegram:
   *   → dark : the dark theme bursts OUT of the button and spreads over the page
   *   → light: the dark theme gets SUCKED back INTO the button
   * Uses View Transitions when the browser has them (real page in both layers),
   * and a full-screen overlay everywhere else, so the effect works in every browser.
   */
  const OUT_MS = 1400, IN_MS = 1500;
  const OUT_EASE = "cubic-bezier(.45, .05, .25, 1)"; // eases in gently, glides out smoothly
  // Same calm feel going back: no rush at the end, it slows down as it reaches the icon
  const IN_EASE = "cubic-bezier(.3, .05, .25, 1)";
  let switching = false;

  themeBtn.addEventListener("click", () => {
    if (switching) return;
    const next = root.dataset.theme === "light" ? "dark" : "light";
    const toDark = next === "dark";

    // Always use the centre of the icon, so it really comes out of / goes into the button
    const rect = themeBtn.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 20;
    const small = `circle(0px at ${x}px ${y}px)`;
    const big = `circle(${radius}px at ${x}px ${y}px)`;
    const frames = { clipPath: toDark ? [small, big] : [big, small] };
    const timing = { duration: toDark ? OUT_MS : IN_MS, easing: toDark ? OUT_EASE : IN_EASE };

    // Icon reaction
    themeBtn.animate(
      [{ transform: "scale(1)" }, { transform: "scale(.8) rotate(-30deg)" }, { transform: "scale(1)" }],
      { duration: 500, easing: "cubic-bezier(.34, 1.56, .64, 1)" }
    );

    // Tab in the background: just switch
    if (document.hidden) { applyTheme(next); return; }

    switching = true;
    const done = () => { switching = false; root.classList.remove("vt-reverse"); };

    // 1) Modern browsers: View Transitions
    if (document.startViewTransition) {
      root.classList.toggle("vt-reverse", !toDark);
      let applied = false;
      const vt = document.startViewTransition(() => { applied = true; applyTheme(next); });
      vt.ready.then(() => {
        root.animate(frames, {
          ...timing,
          pseudoElement: toDark ? "::view-transition-new(root)" : "::view-transition-old(root)",
        });
      }).catch(() => {});
      vt.finished.finally(done);
      // Safety net: if the browser stalls, never leave the button stuck
      setTimeout(() => {
        if (!applied) { try { vt.skipTransition(); } catch (e) {} applyTheme(next); }
        if (switching) done();
      }, (toDark ? OUT_MS : IN_MS) + 600);
      return;
    }

    // 2) Fallback: a dark overlay that grows out of / shrinks into the icon
    const overlay = document.createElement("div");
    overlay.className = "theme-overlay";
    document.body.appendChild(overlay);
    if (!toDark) applyTheme("light");          // light page waits underneath
    const anim = overlay.animate(frames, { ...timing, fill: "forwards" });
    anim.onfinish = () => {
      if (toDark) applyTheme("dark");
      requestAnimationFrame(() => { overlay.remove(); done(); });
    };
  });
  applyTheme(root.dataset.theme || "dark");

  /* ---------- Mobile menu ---------- */
  const links = $("#links");
  const menuBtn = $("#menuBtn");
  menuBtn.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", open);
  });
  $$("a", links).forEach((a) => a.addEventListener("click", () => {
    links.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
  }));

  /* ---------- Typing effect ---------- */
  const typed = $("#typed");
  const words = ["mobile apps", "Android apps", "iOS apps", "beautiful UIs", "e-commerce apps"];
  if (typed && !reduceMotion) {
    let w = 0, i = words[0].length, deleting = true;
    const tick = () => {
      const word = words[w];
      typed.textContent = word.slice(0, i);
      let delay = deleting ? 45 : 95;
      if (deleting && i === 0) { deleting = false; w = (w + 1) % words.length; delay = 350; }
      else if (!deleting && i === words[w].length) { deleting = true; delay = 1900; }
      i += deleting ? -1 : 1;
      if (!deleting && i > words[w].length) i = words[w].length;
      setTimeout(tick, delay);
    };
    setTimeout(tick, 2200);
  }

  /* ---------- Scroll: progress bar, nav border, back-to-top ---------- */
  const progress = $(".progress");
  const nav = $("nav");
  const toTop = $(".to-top");
  let ticking = false;
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? scrollY / max : 0;
    progress.style.transform = `scaleX(${p})`;
    nav.classList.toggle("scrolled", scrollY > 10);
    toTop.classList.toggle("show", scrollY > 700);
    ticking = false;
  };
  addEventListener("scroll", () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();
  toTop.addEventListener("click", () => scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));

  /* ---------- Active nav link ---------- */
  const navLinks = $$(".links a");
  const sections = navLinks.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id));
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------- Reveal on scroll (with stagger) ---------- */
  $$("[data-stagger]").forEach((group) => {
    [...group.children].forEach((child, idx) => {
      child.classList.add("reveal");
      child.style.setProperty("--d", `${idx * 0.08}s`);
    });
  });
  const revealEls = $$(".reveal, .timeline");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        el.classList.add("in");
        io.unobserve(el);
        // Once revealed, hand the element back to its own hover transitions
        el.addEventListener("transitionend", function done(ev) {
          if (ev.target !== el || ev.propertyName !== "opacity") return;
          el.classList.remove("reveal");
          el.style.removeProperty("--d");
          el.removeEventListener("transitionend", done);
        });
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  /* ---------- Count-up numbers ---------- */
  const counters = $$("[data-count]");
  const runCounter = (el) => {
    const target = +el.dataset.count;
    const suffix = el.dataset.suffix || "";
    if (reduceMotion) { el.textContent = target + suffix; return; }
    const start = performance.now();
    const dur = 1400;
    const step = (now) => {
      const t = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ("IntersectionObserver" in window) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { runCounter(en.target); co.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach((c) => co.observe(c));
  } else {
    counters.forEach(runCounter);
  }

  /* ---------- Project filters ---------- */
  const filters = $$(".filter");
  const projects = $$(".project");
  filters.forEach((btn) => btn.addEventListener("click", () => {
    filters.forEach((b) => { b.classList.remove("active"); b.setAttribute("aria-selected", "false"); });
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");
    const f = btn.dataset.f;
    projects.forEach((p, idx) => {
      const show = f === "all" || p.dataset.cat.split(" ").includes(f);
      p.classList.toggle("hide", !show);
      p.classList.remove("pop");
      if (show && !reduceMotion) {
        void p.offsetWidth; // restart animation
        p.style.animationDelay = `${(idx % 4) * 0.06}s`;
        p.classList.add("pop", "in");
      }
    });
  }));

  /* ---------- Pointer effects (desktop only) ---------- */
  if (finePointer && !reduceMotion) {
    // Soft glow that follows the cursor
    const glow = $(".cursor-glow");
    let gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy;
    addEventListener("pointermove", (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    const loop = () => {
      gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12;
      glow.style.left = gx + "px"; glow.style.top = gy + "px";
      requestAnimationFrame(loop);
    };
    loop();

    // Spotlight inside cards
    $$(".card, .project").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - r.left}px`);
        card.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    });

    // 3D tilt on project cards
    $$(".project").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${-py * 6}deg) rotateY(${px * 6}deg) translateY(-6px)`;
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });

    // Tilt on profile photo
    const photo = $(".photo");
    const photoCard = $(".photo-card");
    if (photo && photoCard) {
      photoCard.addEventListener("pointermove", (e) => {
        const r = photoCard.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        photo.style.transform = `rotateX(${-py * 12}deg) rotateY(${px * 12}deg)`;
      });
      photoCard.addEventListener("pointerleave", () => { photo.style.transform = ""; });
    }
  }

  /* ---------- Footer year ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
})();
