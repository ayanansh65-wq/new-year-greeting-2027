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

  /* ---------- Toast ---------- */
  const toastEl = $("#toast");
  let toastTimer = null;
  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove("is-visible"), 3400);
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

  /* ---------- Greeting studio ---------- */
  const THEMES = ["midnight", "champagne", "rose"];
  const FRIENDS = {
    kartik: "Kartik",
    anshuman: "Anshuman",
    ankit: "Ankit",
    all: "Kartik, Anshuman & Ankit"
  };
  const FALLBACK_FROM = "A friend";
  const DEFAULT_MESSAGE = "May 2027 bring you laughter that lasts, dreams that come true, and moments worth remembering.";
  const toInputs = $$('input[name="to"]');
  const fromInput = $("#fromInput");
  const messageInput = $("#messageInput");
  const messageCount = $("#messageCount");
  const greetForm = $("#greetForm");
  const themeInputs = $$('input[name="theme"]');
  const greetCards = $$("[data-greet-card]");
  const previewLink = $("#previewLink");
  const copyBtn = $("#copyBtn");
  const copyLabel = $("#copyLabel");
  const shareBtn = $("#shareBtn");
  const state = {
    to: (toInputs.find((input) => input.checked) || {}).value || "all",
    from: fromInput ? fromInput.value : "",
    message: messageInput ? messageInput.value : DEFAULT_MESSAGE,
    theme: (themeInputs.find((input) => input.checked) || {}).value || "midnight"
  };

  const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

  function cleanName(value) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, 24);
  }

  function cleanMessage(value) {
    return String(value == null ? "" : value)
      .replace(/\r\n?/g, "\n")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
      .slice(0, 180);
  }

  function getGreetValues() {
    const to = hasOwn(FRIENDS, state.to) ? state.to : "all";
    const theme = THEMES.includes(state.theme) ? state.theme : "midnight";
    return {
      to,
      toName: FRIENDS[to],
      from: cleanName(state.from) || FALLBACK_FROM,
      message: cleanMessage(state.message) || DEFAULT_MESSAGE,
      theme
    };
  }

  function buildGreetUrl() {
    const values = getGreetValues();
    const url = new URL(window.location.href);
    url.hash = "";
    url.search = "";
    const params = new URLSearchParams();
    params.set("greet", "1");
    params.set("to", values.to);
    const from = cleanName(state.from);
    if (from) params.set("from", from);
    params.set("message", values.message);
    params.set("theme", values.theme);
    url.search = params.toString();
    return url.toString();
  }

  function renderGreet() {
    const values = getGreetValues();
    $$('[data-bind="to"]').forEach((el) => { el.textContent = values.toName; });
    $$('[data-bind="message"]').forEach((el) => { el.textContent = values.message; });
    $$('[data-bind="from"]').forEach((el) => { el.textContent = values.from; });
    greetCards.forEach((card) => {
      THEMES.forEach((theme) => card.classList.remove(`theme-${theme}`));
      card.classList.add(`theme-${values.theme}`);
    });
    if (messageCount) messageCount.textContent = `${messageInput ? messageInput.value.length : values.message.length} / 180`;
    if (previewLink) previewLink.href = buildGreetUrl();
  }

  function syncControls() {
    if (fromInput) fromInput.value = state.from;
    if (messageInput) messageInput.value = state.message;
    toInputs.forEach((input) => { input.checked = input.value === state.to; });
    themeInputs.forEach((input) => { input.checked = input.value === state.theme; });
  }

  function readGreetFromUrl() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("greet") !== "1") return false;
    const toRaw = params.get("to") || "all";
    const themeRaw = params.get("theme") || "midnight";
    state.to = hasOwn(FRIENDS, toRaw) ? toRaw : "all";
    state.theme = THEMES.includes(themeRaw) ? themeRaw : "midnight";
    state.from = cleanName(params.get("from") || "");
    state.message = cleanMessage(params.get("message") || "") || DEFAULT_MESSAGE;
    return true;
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        /* Fall through to the legacy copy path. */
      }
    }
    const previous = document.activeElement;
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.cssText = "position:fixed;top:0;left:-9999px;opacity:0;";
    document.body.appendChild(helper);
    helper.focus();
    helper.select();
    helper.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (error) {
      ok = false;
    }
    helper.remove();
    if (previous && typeof previous.focus === "function") previous.focus({ preventScroll: true });
    return ok;
  }

  function initGreet() {
    if (!greetForm || !messageInput) return;

    toInputs.forEach((input) => {
      input.addEventListener("change", () => {
        if (input.checked) {
          state.to = input.value;
          renderGreet();
        }
      });
    });
    if (fromInput) {
      fromInput.addEventListener("input", () => {
        state.from = fromInput.value;
        renderGreet();
      });
    }
    messageInput.addEventListener("input", () => {
      state.message = messageInput.value;
      renderGreet();
    });
    themeInputs.forEach((input) => {
      input.addEventListener("change", () => {
        if (input.checked) {
          state.theme = input.value;
          renderGreet();
        }
      });
    });
    greetForm.addEventListener("submit", (event) => event.preventDefault());

    let copyTimer = null;
    if (copyBtn && copyLabel) {
      copyBtn.addEventListener("click", async () => {
        const ok = await copyText(buildGreetUrl());
        if (!ok) {
          toast("Could not copy the link. Try the Share button.");
          return;
        }
        copyBtn.classList.add("is-copied");
        copyLabel.textContent = "Link copied!";
        window.clearTimeout(copyTimer);
        copyTimer = window.setTimeout(() => {
          copyBtn.classList.remove("is-copied");
          copyLabel.textContent = "Copy greeting link";
        }, 2400);
        toast("Greeting link copied. Send it to your friend.");
      });
    }

    if (shareBtn) {
      shareBtn.addEventListener("click", async () => {
        const values = getGreetValues();
        const url = buildGreetUrl();
        const text = `A New Year greeting for ${values.toName}, from ${values.from}. Open the card:`;
        if (typeof navigator.share === "function") {
          try {
            await navigator.share({ title: "A New Year greeting for you", text, url });
            return;
          } catch (error) {
            if (error && error.name === "AbortError") return;
          }
        }
        const ok = await copyText(url);
        toast(ok
          ? "Sharing is not available here. The greeting link was copied instead."
          : "Could not share the greeting. Try Copy greeting link.");
      });
    }

    renderGreet();
  }

  /* ---------- Full-screen greeting ---------- */
  const gate = $("#greetGate");
  const gateClose = $("#gateClose");
  const newYearBtn = $("#newYearBtn");
  const ownBtn = $("#ownBtn");
  const pageRegions = [$("#siteHeader"), $("#main"), $(".site-footer"), $(".skip-link")].filter(Boolean);
  let gateOpen = false;
  let lastFocused = null;

  function openGate() {
    if (!gate) return;
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    gateOpen = true;
    gate.inert = false;
    gate.classList.add("is-open");
    gate.setAttribute("aria-hidden", "false");
    document.body.classList.add("gate-open");
    pageRegions.forEach((region) => { region.inert = true; });
    window.setTimeout(() => {
      if (gateClose) gateClose.focus({ preventScroll: true });
      fireConfetti();
    }, 160);
  }

  function closeGate({ restoreFocus = true } = {}) {
    if (!gate || !gateOpen) return;
    gateOpen = false;
    gate.classList.remove("is-open");
    gate.setAttribute("aria-hidden", "true");
    gate.inert = true;
    document.body.classList.remove("gate-open");
    pageRegions.forEach((region) => { region.inert = false; });
    const url = new URL(window.location.href);
    let changed = false;
    ["greet", "to", "from", "message", "theme"].forEach((key) => {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        changed = true;
      }
    });
    if (changed) window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    if (restoreFocus && lastFocused && document.contains(lastFocused)) lastFocused.focus({ preventScroll: true });
  }

  function initGate() {
    if (!gate) return;
    gate.inert = true;

    const focusable = () => $$('button, a[href], [tabindex]:not([tabindex="-1"])', gate)
      .filter((el) => !el.disabled && el.getClientRects().length > 0);

    gate.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeGate();
        return;
      }
      if (event.key !== "Tab") return;
      const list = focusable();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (event.shiftKey && (document.activeElement === first || !gate.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    if (gateClose) gateClose.addEventListener("click", () => closeGate());
    if (newYearBtn) {
      newYearBtn.addEventListener("click", () => {
        closeGate({ restoreFocus: false });
        window.scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" });
      });
    }
    if (ownBtn) {
      ownBtn.addEventListener("click", () => {
        closeGate({ restoreFocus: false });
        const studioSection = $("#greet");
        if (studioSection) studioSection.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
        const firstTo = toInputs.find((input) => input.checked) || toInputs[0];
        if (firstTo) window.setTimeout(() => firstTo.focus({ preventScroll: true }), reduceMotion.matches ? 0 : 350);
      });
    }
  }

  /* ---------- Confetti ---------- */
  const confettiCanvas = $("#confetti");
  const CONFETTI_COLORS = ["#f4c56d", "#ffe7b3", "#ff8b6a", "#f7efe0", "#8ed9c6", "#d8a7ff"];
  let confettiParticles = [];
  let confettiRaf = null;

  function fireConfetti() {
    if (!confettiCanvas || reduceMotion.matches) return;
    const ctx = confettiCanvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    confettiCanvas.width = Math.floor(width * dpr);
    confettiCanvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    confettiParticles = [];

    const count = width < 600 ? 90 : 150;
    for (let i = 0; i < count; i++) {
      const rand = Math.random;
      const base = {
        w: 5 + rand() * 6,
        h: 8 + rand() * 8,
        rot: rand() * Math.PI * 2,
        color: CONFETTI_COLORS[Math.floor(rand() * CONFETTI_COLORS.length)],
        life: 1,
        round: rand() > 0.73,
        seed: rand() * 1000
      };
      if (i < count * 0.58) {
        confettiParticles.push({
          ...base,
          x: rand() * width,
          y: -20 - rand() * height * 0.32,
          vx: (rand() - 0.5) * 1.8,
          vy: 1.5 + rand() * 2.8,
          g: 0.022,
          vr: (rand() - 0.5) * 0.16,
          decay: 0.0028,
          sway: rand() * 0.7 + 0.3
        });
      } else {
        confettiParticles.push({
          ...base,
          x: width * 0.5 + (rand() - 0.5) * width * 0.24,
          y: height * 0.26 + (rand() - 0.5) * 50,
          vx: (rand() - 0.5) * 13,
          vy: -rand() * 10 - 2,
          g: 0.22 + rand() * 0.1,
          vr: (rand() - 0.5) * 0.24,
          decay: 0.0042,
          sway: 0
        });
      }
    }
    if (!confettiRaf) confettiRaf = window.requestAnimationFrame(confettiTick);
  }

  function confettiTick(now) {
    if (!confettiCanvas) return;
    const ctx = confettiCanvas.getContext("2d");
    if (!ctx) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    ctx.clearRect(0, 0, width, height);

    for (let i = confettiParticles.length - 1; i >= 0; i--) {
      const p = confettiParticles[i];
      p.vy += p.g;
      if (p.sway) p.vx += Math.sin(now * 0.002 + p.seed) * p.sway * 0.012;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life -= p.decay;
      if (p.life <= 0 || p.y > height + 50) confettiParticles.splice(i, 1);
    }

    for (const p of confettiParticles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2.2));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const flutter = p.h * Math.abs(Math.cos(p.rot + p.seed)) + 2;
        ctx.fillRect(-p.w / 2, -flutter / 2, p.w, flutter);
      }
      ctx.restore();
    }

    if (confettiParticles.length) {
      confettiRaf = window.requestAnimationFrame(confettiTick);
    } else {
      confettiRaf = null;
      ctx.clearRect(0, 0, width, height);
    }
  }

  /* ---------- Start ---------- */
  initGreet();
  const openedFromLink = readGreetFromUrl();
  if (openedFromLink) {
    syncControls();
    renderGreet();
  }
  initGate();
  if (openedFromLink) openGate();

  initStarfield();
  initReveal();
})();
