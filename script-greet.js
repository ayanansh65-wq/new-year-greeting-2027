(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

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
  const toCustom = $("#toCustom");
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
    custom: "",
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
    const custom = cleanName(state.custom);
    const to = custom ? "custom" : hasOwn(FRIENDS, state.to) ? state.to : "all";
    const theme = THEMES.includes(state.theme) ? state.theme : "midnight";
    return {
      to,
      toName: custom || FRIENDS[to],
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
    params.set("to", values.to === "custom" ? values.toName : values.to);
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
    if (toCustom) toCustom.value = state.custom;
    toInputs.forEach((input) => { input.checked = !state.custom && input.value === state.to; });
    themeInputs.forEach((input) => { input.checked = input.value === state.theme; });
  }

  function readGreetFromUrl() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("greet") !== "1") return false;
    const toRaw = params.get("to") || "all";
    const themeRaw = params.get("theme") || "midnight";
    if (hasOwn(FRIENDS, toRaw)) {
      state.to = toRaw;
      state.custom = "";
    } else {
      const customName = cleanName(toRaw);
      state.to = customName ? "custom" : "all";
      state.custom = customName;
    }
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
          state.custom = "";
          if (toCustom) toCustom.value = "";
          renderGreet();
        }
      });
    });
    if (toCustom) {
      toCustom.addEventListener("input", () => {
        state.custom = toCustom.value;
        toInputs.forEach((input) => { input.checked = !cleanName(state.custom) && input.value === state.to; });
        renderGreet();
      });
    }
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
})();
