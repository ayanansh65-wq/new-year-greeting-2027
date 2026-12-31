(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Header and mobile navigation ---------- */
  const header = $("#siteHeader");
  const navToggle = $("#navToggle");
  const navLinks = $("#navLinks");
  const navShell = $(".nav-shell");

  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 24);
  }
  function closeNav() {
    if (!navToggle || !navLinks) return;
    navLinks.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
  }

  if (header) {
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
  if (navToggle && navLinks && navShell) {
    navToggle.addEventListener("click", (event) => {
      event.stopPropagation();
      const open = !navLinks.classList.contains("is-open");
      navLinks.classList.toggle("is-open", open);
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    navLinks.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeNav();
    });
    document.addEventListener("click", (event) => {
      if (navLinks.classList.contains("is-open") && !navShell.contains(event.target)) closeNav();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && navLinks.classList.contains("is-open")) {
        closeNav();
        navToggle.focus();
      }
    });
    const desktop = window.matchMedia("(min-width: 901px)");
    const syncNav = () => { if (desktop.matches) closeNav(); };
    if (desktop.addEventListener) desktop.addEventListener("change", syncNav);
  }

  /* ---------- Countdown to New Year 2027 ---------- */
  const target = new Date(2027, 0, 1, 0, 0, 0, 0);
  const cd = {
    days: $("#cdDays"),
    hours: $("#cdHours"),
    mins: $("#cdMins"),
    secs: $("#cdSecs"),
    label: $("#countdownLabel")
  };
  const pad2 = (value) => String(Math.max(0, value)).padStart(2, "0");
  let countdownTimer = null;

  function updateCountdown() {
    if (!cd.days || !cd.hours || !cd.mins || !cd.secs) return;
    const total = Math.floor((target.getTime() - Date.now()) / 1000);
    if (total <= 0) {
      cd.days.textContent = "00";
      cd.hours.textContent = "00";
      cd.mins.textContent = "00";
      cd.secs.textContent = "00";
      if (cd.label) cd.label.textContent = "Happy New Year!";
      if (countdownTimer) {
        window.clearInterval(countdownTimer);
        countdownTimer = null;
      }
      return;
    }
    cd.days.textContent = pad2(Math.floor(total / 86400));
    cd.hours.textContent = pad2(Math.floor((total % 86400) / 3600));
    cd.mins.textContent = pad2(Math.floor((total % 3600) / 60));
    cd.secs.textContent = pad2(total % 60);
  }
  updateCountdown();
  if (Date.now() < target.getTime()) countdownTimer = window.setInterval(updateCountdown, 1000);

  /* ---------- Starfield ---------- */
  function initStarfield() {
    const canvas = $("#starfield");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let stars = [];
    let raf = null;
    let shooting = null;
    let nextShoot = performance.now() + 2600;

    function buildStars() {
      const count = Math.min(170, Math.max(55, Math.floor((width * height) / 11000)));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.25 + 0.25,
        alpha: Math.random() * 0.55 + 0.2,
        speed: Math.random() * 0.9 + 0.25,
        phase: Math.random() * Math.PI * 2,
        warm: Math.random() > 0.72
      }));
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStars();
      if (reduceMotion.matches) draw(performance.now(), false);
    }

    function draw(now, animate = true) {
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = 1;

      for (const star of stars) {
        const twinkle = animate ? (Math.sin(now * 0.0007 * star.speed + star.phase) + 1) / 2 : 0.6;
        ctx.globalAlpha = star.alpha * (0.35 + twinkle * 0.65);
        ctx.fillStyle = star.warm ? "#f2cf98" : "#edf0ff";
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!animate) return;

      if (!shooting && now > nextShoot) {
        shooting = {
          x: width * (0.15 + Math.random() * 0.7),
          y: height * (0.05 + Math.random() * 0.3),
          vx: 8 + Math.random() * 4,
          vy: 3 + Math.random() * 2,
          life: 1
        };
        nextShoot = now + 3800 + Math.random() * 4600;
      }
      if (shooting) {
        const tail = shooting.life * 11;
        const gradient = ctx.createLinearGradient(shooting.x, shooting.y, shooting.x - shooting.vx * tail, shooting.y - shooting.vy * tail);
        gradient.addColorStop(0, `rgba(255, 236, 197, ${Math.max(0, shooting.life) * 0.85})`);
        gradient.addColorStop(1, "rgba(255, 236, 197, 0)");
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(shooting.x, shooting.y);
        ctx.lineTo(shooting.x - shooting.vx * tail, shooting.y - shooting.vy * tail);
        ctx.stroke();
        shooting.x += shooting.vx;
        shooting.y += shooting.vy;
        shooting.life -= 0.016;
        if (shooting.life <= 0 || shooting.x > width + 80) shooting = null;
      }
      raf = window.requestAnimationFrame(draw);
    }

    function start() {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = null;
      }
      if (reduceMotion.matches) {
        draw(performance.now(), false);
        return;
      }
      shooting = null;
      raf = window.requestAnimationFrame(draw);
    }

    resize();
    start();

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    });
    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener("change", () => {
        if (reduceMotion.matches) start();
      });
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (raf) {
          window.cancelAnimationFrame(raf);
          raf = null;
        }
      } else if (!raf) {
        start();
      }
    });
  }

  /* ---------- Scroll reveal ---------- */
  function initReveal() {
    const items = $$("[data-reveal]");
    if (!("IntersectionObserver" in window) || reduceMotion.matches) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    items.forEach((item) => observer.observe(item));
  }

  initStarfield();
  initReveal();
})();
