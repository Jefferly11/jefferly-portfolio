(function () {
  "use strict";

  const data = window.PORTFOLIO_DATA;
  if (!data) return;

  const htmlEl = document.documentElement;
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  function safeUrl(url) {
    if (typeof url !== "string") return "#";
    const trimmed = url.trim();
    if (
      trimmed.startsWith("https://") ||
      trimmed.startsWith("http://") ||
      trimmed.startsWith("mailto:") ||
      trimmed.startsWith("#") ||
      trimmed.startsWith("assets/")
    ) {
      return trimmed;
    }
    return "#";
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /* Motion Pause / Play Control (R-39) */
  const motionToggleBtn = document.getElementById("motion-toggle-btn");
  const motionIconPause = document.getElementById("motion-icon-pause");
  const motionIconPlay = document.getElementById("motion-icon-play");
  let motionPaused = reducedMotionQuery.matches;

  function applyMotionState(paused) {
    motionPaused = Boolean(paused);
    htmlEl.setAttribute("data-motion", motionPaused ? "paused" : "running");
    motionToggleBtn.setAttribute("aria-pressed", String(motionPaused));
    motionToggleBtn.setAttribute(
      "aria-label",
      motionPaused ? "Putar animasi gerak latar" : "Jeda animasi gerak latar"
    );
    motionIconPause.classList.toggle("hidden", motionPaused);
    motionIconPlay.classList.toggle("hidden", !motionPaused);
  }

  applyMotionState(motionPaused);
  motionToggleBtn.addEventListener("click", () => {
    applyMotionState(!motionPaused);
    if (typeof requestScrollMotion === "function") requestScrollMotion();
  });

  /* Theme Toggle */
  const themeToggleBtn = document.getElementById("theme-toggle-btn");
  const iconSun = document.getElementById("theme-icon-sun");
  const iconMoon = document.getElementById("theme-icon-moon");

  function applyTheme(theme) {
    const next = theme === "dark" ? "dark" : "light";
    htmlEl.setAttribute("data-theme", next);
    const isDark = next === "dark";
    themeToggleBtn.setAttribute("aria-pressed", String(isDark));
    themeToggleBtn.setAttribute(
      "aria-label",
      isDark ? "Ubah tema warna ke mode terang" : "Ubah tema warna ke mode gelap"
    );
    iconSun.classList.toggle("hidden", isDark);
    iconMoon.classList.toggle("hidden", !isDark);
    try {
      localStorage.setItem("jefferly-theme", next);
    } catch (_) {
      /* ignore storage errors */
    }
  }

  let initialTheme = "light";
  try {
    const saved = localStorage.getItem("jefferly-theme");
    if (saved === "dark" || saved === "light") initialTheme = saved;
  } catch (_) {
    /* ignore */
  }
  applyTheme(initialTheme);

  themeToggleBtn.addEventListener("click", () => {
    const current = htmlEl.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });

  /* Silky LERP Scroll Engine: Progress, Side Rail, Hero Parallax, SVG Draw & Text Reveal */
  const scrollProgressEl = document.getElementById("scroll-progress");
  const scrollRailFill = document.getElementById("scroll-rail-fill");
  const scrollRailCounter = document.getElementById("scroll-rail-counter");
  const sectionLinks = document.querySelectorAll(".desktop-nav a, .mobile-nav-list a");
  let currentSection;
  const railDots = Array.from(document.querySelectorAll("[data-rail-target]"));
  const heroAuraEl = document.querySelector(".hero-aura");
  const heroPortraitEl = document.querySelector(".hero-portrait-card");
  const heroFloatWrap = document.getElementById("hero-floating-tools");
  const parallaxOrbs = Array.from(document.querySelectorAll("[data-scroll-parallax]"));
  const drawPaths = Array.from(document.querySelectorAll("[data-scroll-draw]"));
  const processStageEl = document.querySelector(".process-stage");
  const footerWordmarkEl = document.getElementById("footer-wordmark");
  const aboutStatementEl = document.querySelector(".about-statement");
  const eduSectionEl = document.getElementById("pendidikan");
  const eduProgressFill = document.getElementById("edu-progress-fill");
  const eduMilestones = Array.from(document.querySelectorAll("[data-edu-step]"));
  const marqueeEl = document.getElementById("stack-marquee");
  let scrollWordSpans = [];
  let targetScrollY = window.scrollY;
  let smoothScrollY = window.scrollY;
  let prevSmoothY = window.scrollY;
  let marqueeVelocityOffset = 0;
  let scrollLoopActive = false;

  drawPaths.forEach((path) => {
    const len = path.getTotalLength ? path.getTotalLength() : 420;
    path.dataset.pathLen = String(len);
    path.style.strokeDasharray = String(len);
    path.style.strokeDashoffset = motionPaused ? "0" : String(len);
  });

  function renderScrollFrame() {
    const diff = targetScrollY - smoothScrollY;
    if (motionPaused || Math.abs(diff) < 0.35) {
      smoothScrollY = targetScrollY;
    } else {
      smoothScrollY += diff * 0.14;
    }

    const scrollY = smoothScrollY;
    const viewH = window.innerHeight || 800;
    const maxScroll = document.documentElement.scrollHeight - viewH;
    const progress = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;

    if (scrollProgressEl) {
      scrollProgressEl.style.transform = "scaleX(" + progress.toFixed(4) + ")";
    }
    if (scrollRailFill) {
      scrollRailFill.style.transform = "scaleY(" + progress.toFixed(4) + ")";
    }

    /* Active section indicator + counter on side scroll rail */
    let activeIdx = 0;
    railDots.forEach((dot, idx) => {
      const targetId = dot.dataset.railTarget;
      const section = document.getElementById(targetId);
      if (section) {
        const rect = section.getBoundingClientRect();
        if (rect.top <= viewH * 0.42) {
          activeIdx = idx;
        }
      }
    });
    railDots.forEach((dot, idx) => {
      dot.classList.toggle("is-active", idx === activeIdx);
    });
    const activeHash = railDots[activeIdx]?.hash;
    if (activeHash !== currentSection) {
      currentSection = activeHash;
      sectionLinks.forEach(link => {
        if (link.hash === activeHash) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }
    if (scrollRailCounter) {
      scrollRailCounter.textContent = "0" + (activeIdx + 1) + "/0" + railDots.length;
    }

    if (motionPaused) {
      if (heroAuraEl) heroAuraEl.style.transform = "";
      if (heroPortraitEl) heroPortraitEl.style.transform = "";
      if (heroFloatWrap) heroFloatWrap.style.transform = "";
      parallaxOrbs.forEach((orb) => {
        orb.style.transform = "";
      });
      drawPaths.forEach((path) => {
        path.style.strokeDashoffset = "0";
      });
      if (footerWordmarkEl) {
        footerWordmarkEl.style.transform = "";
        footerWordmarkEl.style.opacity = "";
      }
      if (eduProgressFill) eduProgressFill.style.transform = "scaleX(1)";
      eduMilestones.forEach((m) => m.classList.add("is-lit"));
      scrollWordSpans.forEach((s) => s.classList.add("is-lit"));
      if (processStageEl) {
        processStageEl.querySelectorAll(".process-card").forEach((c) => {
          c.style.transform = "";
        });
      }
      scrollLoopActive = false;
      return;
    }

    /* 1. Hero depth parallax (aura, portrait & floating tool medallions) */
    const heroClamped = Math.min(scrollY, 760);
    if (heroAuraEl) {
      heroAuraEl.style.transform =
        "translate3d(-50%, " + (heroClamped * 0.22).toFixed(1) + "px, 0) scale(" +
        (1 + heroClamped * 0.0003).toFixed(4) + ")";
    }
    if (heroPortraitEl && !heroPortraitEl.matches(":hover")) {
      heroPortraitEl.style.transform =
        "translate3d(0, " + (heroClamped * -0.065).toFixed(1) + "px, 0) scale(" +
        (1 - heroClamped * 0.00005).toFixed(4) + ")";
    }
    if (heroFloatWrap && window.innerWidth >= 900) {
      heroFloatWrap.style.transform =
        "translate3d(0, " + (heroClamped * -0.14).toFixed(1) + "px, 0)";
    }

    /* 2. Ambient section orbs parallax + rotation */
    parallaxOrbs.forEach((orb) => {
      const speed = parseFloat(orb.dataset.scrollParallax || "0.1");
      const rect = orb.parentElement.getBoundingClientRect();
      const offset = (rect.top - viewH * 0.5) * speed;
      const deg = (scrollY * speed * 0.16).toFixed(2);
      orb.style.transform =
        "translate3d(0, " + offset.toFixed(1) + "px, 0) rotate(" + deg + "deg)";
    });

    /* 3. Scroll-scrubbed SVG connector path draw & 3D card fan-out in Process section */
    if (processStageEl && drawPaths.length > 0) {
      const rect = processStageEl.getBoundingClientRect();
      const start = viewH * 0.92;
      const end = viewH * 0.28;
      const drawRatio = Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
      drawPaths.forEach((path) => {
        const len = parseFloat(path.dataset.pathLen || "420");
        path.style.strokeDashoffset = (len * (1 - drawRatio)).toFixed(2);
      });

      const pCards = processStageEl.querySelectorAll(".process-card");
      if (window.innerWidth >= 1024 && pCards.length === 3) {
        const inv = 1 - drawRatio;
        pCards[0].style.transform =
          "perspective(1000px) translate3d(" + (inv * 46).toFixed(1) + "px, " + (16 + inv * 32).toFixed(1) + "px, 0) rotate(" + (-1.4 - inv * 3.0).toFixed(2) + "deg) rotateY(" + (inv * 8).toFixed(2) + "deg)";
        pCards[1].style.transform =
          "perspective(1000px) translate3d(0, " + (-6 + inv * 24).toFixed(1) + "px, 0) scale(" + (0.94 + drawRatio * 0.06).toFixed(4) + ")";
        pCards[2].style.transform =
          "perspective(1000px) translate3d(" + (-inv * 46).toFixed(1) + "px, " + (16 + inv * 32).toFixed(1) + "px, 0) rotate(" + (1.4 + inv * 3.0).toFixed(2) + "deg) rotateY(" + (-inv * 8).toFixed(2) + "deg)";
      }
    }

    /* 4. Word-by-word scroll-scrubbed text reveal in About statement */
    if (aboutStatementEl && scrollWordSpans.length > 0) {
      const rect = aboutStatementEl.getBoundingClientRect();
      const start = viewH * 0.88;
      const end = viewH * 0.28;
      const wordRatio = Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
      const litCount = Math.round(wordRatio * scrollWordSpans.length);
      scrollWordSpans.forEach((span, idx) => {
        span.classList.toggle("is-lit", idx < litCount);
      });
    }

    /* 5. Education horizontal timeline scrub */
    if (eduSectionEl && eduProgressFill) {
      const rect = eduSectionEl.getBoundingClientRect();
      const start = viewH * 0.86;
      const end = viewH * 0.24;
      const eduRatio = Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
      eduProgressFill.style.transform = "scaleX(" + eduRatio.toFixed(4) + ")";
      eduMilestones.forEach((node, idx) => {
        const threshold = idx === 0 ? 0.05 : idx === 1 ? 0.45 : 0.82;
        node.classList.toggle("is-lit", eduRatio >= threshold);
      });
    }

    /* 6. Silky velocity-coupled marquee shift */
    const velocity = smoothScrollY - prevSmoothY;
    prevSmoothY = smoothScrollY;
    if (marqueeEl) {
      marqueeVelocityOffset = marqueeVelocityOffset * 0.92 - velocity * 0.22;
      marqueeVelocityOffset = Math.max(-55, Math.min(55, marqueeVelocityOffset));
      marqueeEl.style.marginLeft = marqueeVelocityOffset.toFixed(1) + "px";
    }

    /* 7. Footer oversized wordmark kinetic glide */
    if (footerWordmarkEl) {
      const rect = footerWordmarkEl.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (viewH - rect.top) / (viewH * 0.55)));
      const yShift = (1 - ratio) * 34;
      const scaleVal = 0.92 + ratio * 0.08;
      footerWordmarkEl.style.transform =
        "translate3d(0, " + yShift.toFixed(1) + "px, 0) scale(" + scaleVal.toFixed(4) + ")";
      footerWordmarkEl.style.opacity = (0.28 + ratio * 0.72).toFixed(3);
    }

    if (Math.abs(targetScrollY - smoothScrollY) >= 0.35 || Math.abs(marqueeVelocityOffset) > 0.25) {
      window.requestAnimationFrame(renderScrollFrame);
    } else {
      scrollLoopActive = false;
    }
  }

  function runScrollMotion() {
    targetScrollY = window.scrollY;
    renderScrollFrame();
  }

  function requestScrollMotion() {
    targetScrollY = window.scrollY;
    if (!scrollLoopActive) {
      scrollLoopActive = true;
      window.requestAnimationFrame(renderScrollFrame);
    }
  }

  window.addEventListener("scroll", requestScrollMotion, { passive: true });
  window.addEventListener("resize", requestScrollMotion, { passive: true });
  runScrollMotion();

  /* Interactive Hero Node-Graph Motion Canvas */
  const canvas = document.getElementById("hero-motion-canvas");
  const heroSection = canvas ? canvas.closest(".hero-section") : null;
  if (canvas && heroSection && canvas.getContext) {
    const ctx = canvas.getContext("2d");
    const pointer = { x: -9999, y: -9999, active: false };
    let nodes = [];
    let width = 0;
    let height = 0;

    function buildNodes() {
      const count = width < 640 ? 22 : 42;
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: 1.8 + Math.random() * 1.8
      }));
    }

    function resizeCanvas() {
      const rect = heroSection.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildNodes();
      drawFrame(false);
    }

    function drawFrame(stepPhysics) {
      ctx.clearRect(0, 0, width, height);
      const isDark = htmlEl.getAttribute("data-theme") === "dark";
      const nodeColor = isDark ? "rgba(96, 165, 250, 0.55)" : "rgba(29, 78, 216, 0.34)";
      const lineRGB = isDark ? "96, 165, 250" : "29, 78, 216";

      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        if (stepPhysics) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0 || n.x > width) n.vx *= -1;
          if (n.y < 0 || n.y > height) n.vy *= -1;

          if (pointer.active) {
            const dx = pointer.x - n.x;
            const dy = pointer.y - n.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 170 && dist > 1) {
              n.x += (dx / dist) * 0.35;
              n.y += (dy / dist) * 0.35;
            }
          }
        }

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = nodeColor;
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j += 1) {
          const other = nodes[j];
          const dist = Math.hypot(n.x - other.x, n.y - other.y);
          if (dist < 145) {
            const alpha = (1 - dist / 145) * (isDark ? 0.24 : 0.16);
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(other.x, other.y);
            ctx.strokeStyle = "rgba(" + lineRGB + ", " + alpha.toFixed(3) + ")";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        if (pointer.active) {
          const pDist = Math.hypot(n.x - pointer.x, n.y - pointer.y);
          if (pDist < 175) {
            const pAlpha = (1 - pDist / 175) * (isDark ? 0.42 : 0.28);
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = "rgba(" + lineRGB + ", " + pAlpha.toFixed(3) + ")";
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }
      }
    }

    function tick() {
      if (!motionPaused) {
        drawFrame(true);
      }
      window.requestAnimationFrame(tick);
    }

    heroSection.addEventListener("pointermove", (event) => {
      const rect = heroSection.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active = true;
    });

    heroSection.addEventListener("pointerleave", () => {
      pointer.active = false;
    });

    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();
    window.requestAnimationFrame(tick);
  }

  /* Subtle 3D Pointer Tilt */
  function attachTilt(element) {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    element.addEventListener("pointermove", (event) => {
      if (motionPaused) return;
      const rect = element.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      const rx = (-py * 4.5).toFixed(2);
      const ry = (px * 4.5).toFixed(2);
      element.style.transform =
        "perspective(900px) rotateX(" + rx + "deg) rotateY(" + ry + "deg)";
    });
    element.addEventListener("pointerleave", () => {
      element.style.transform = "";
    });
  }
  document.querySelectorAll("[data-tilt]").forEach(attachTilt);

  /* Scroll Reveal & Staggered Card Observer */
  let staggerObserver = null;
  if ("IntersectionObserver" in window && !reducedMotionQuery.matches) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    document.querySelectorAll(".reveal-item").forEach((node) => revealObserver.observe(node));

    staggerObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            staggerObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
  } else {
    document.querySelectorAll(".reveal-item").forEach((node) => node.classList.add("is-visible"));
  }

  function registerStaggerCards(container) {
    if (!container) return;
    const cards = Array.from(container.children);
    cards.forEach((card, idx) => {
      card.classList.add("stagger-card");
      card.style.setProperty("--stagger-delay", Math.min(idx % 3, 2) * 75 + "ms");
      if (staggerObserver && !motionPaused) {
        staggerObserver.observe(card);
      } else {
        card.classList.add("is-visible");
      }
    });
  }

  /* Mobile Drawer */
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const mobileDrawer = document.getElementById("mobile-drawer");
  const closeDrawerBtn = document.getElementById("close-drawer-btn");

  function setDrawerOpen(open) {
    mobileDrawer.hidden = !open;
    mobileMenuBtn.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
    if (open) {
      closeDrawerBtn.focus();
    } else {
      mobileMenuBtn.focus();
    }
  }

  mobileMenuBtn.addEventListener("click", () => setDrawerOpen(true));
  closeDrawerBtn.addEventListener("click", () => setDrawerOpen(false));
  mobileDrawer.querySelectorAll("[data-close-drawer]").forEach((node) => {
    node.addEventListener("click", () => setDrawerOpen(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !mobileDrawer.hidden) {
      setDrawerOpen(false);
    }
  });

  /* Populate Profile Copy + Word-by-Word Scroll Reveal Spans */
  document.getElementById("hero-status-text").textContent = data.profile.status;
  document.getElementById("hero-location-text").textContent =
    data.profile.university + " · " + data.profile.location;
  document.getElementById("hero-tagline").textContent = data.profile.tagline;

  function populateScrollWords(container, text) {
    container.replaceChildren();
    const words = text.split(/\s+/).filter(Boolean);
    words.forEach((word, idx) => {
      const span = el("span", motionPaused ? "scroll-word is-lit" : "scroll-word", word);
      container.appendChild(span);
      if (idx < words.length - 1) {
        container.appendChild(document.createTextNode(" "));
      }
      scrollWordSpans.push(span);
    });
  }

  scrollWordSpans = [];
  populateScrollWords(document.getElementById("about-primary"), data.profile.aboutPrimary);
  document.getElementById("about-primary").appendChild(document.createTextNode(" "));
  populateScrollWords(document.getElementById("about-secondary"), data.profile.aboutSecondary);
  runScrollMotion();

  /* Hero Interactive IT Role Switcher */
  const roleTablist = document.getElementById("role-tablist");
  const roleFocusText = document.getElementById("role-focus-text");
  const roleActionLink = document.getElementById("role-action-link");

  function selectRole(roleId) {
    const role = data.roles.find((item) => item.id === roleId) || data.roles[0];
    roleTablist.querySelectorAll("[role='tab']").forEach((btn) => {
      const selected = btn.dataset.roleId === role.id;
      btn.setAttribute("aria-selected", String(selected));
      btn.tabIndex = selected ? 0 : -1;
    });
    roleFocusText.textContent = role.focus;
    roleActionLink.textContent = role.actionLabel;
    roleActionLink.setAttribute("href", safeUrl(role.targetSection));
  }

  data.roles.forEach((role, idx) => {
    const btn = el("button", "role-tab-btn");
    btn.type = "button";
    btn.role = "tab";
    btn.dataset.roleId = role.id;
    btn.setAttribute("aria-selected", String(idx === 0));
    btn.tabIndex = idx === 0 ? 0 : -1;

    btn.appendChild(el("span", "role-tab-index", role.index));
    btn.appendChild(el("span", "", role.title));

    btn.addEventListener("click", () => selectRole(role.id));
    btn.addEventListener("keydown", (event) => {
      const tabs = Array.from(roleTablist.querySelectorAll("[role='tab']"));
      const currentIdx = tabs.indexOf(btn);
      if (event.key === "ArrowRight") {
        event.preventDefault();
        const next = tabs[(currentIdx + 1) % tabs.length];
        next.focus();
        selectRole(next.dataset.roleId);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        const prev = tabs[(currentIdx - 1 + tabs.length) % tabs.length];
        prev.focus();
        selectRole(prev.dataset.roleId);
      }
    });

    roleTablist.appendChild(btn);
  });
  selectRole(data.roles[0].id);

  /* Interactive Skill Chips & Proficiency Inspector */
  const skillChipsWrap = document.getElementById("skill-chips");
  const skillDetailCat = document.getElementById("skill-detail-cat");
  const skillDetailName = document.getElementById("skill-detail-name");
  const skillDetailLevel = document.getElementById("skill-detail-level");
  const skillDetailBar = document.getElementById("skill-detail-bar");
  const skillDetailBarWrap = document.getElementById("skill-detail-bar-wrap");
  const skillDetailNote = document.getElementById("skill-detail-note");

  function selectSkill(skillName) {
    const skill = data.skills.find((item) => item.name === skillName) || data.skills[0];
    skillChipsWrap.querySelectorAll("button").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.skillName === skill.name));
    });
    skillDetailCat.textContent = skill.category;
    skillDetailName.textContent = skill.name;
    skillDetailLevel.textContent = skill.level + "%";
    skillDetailBar.style.width = skill.level + "%";
    skillDetailBarWrap.setAttribute("aria-valuenow", String(skill.level));
    skillDetailNote.textContent = skill.note;
  }

  data.skills.forEach((skill, idx) => {
    const btn = el("button", "skill-chip-btn");
    btn.type = "button";
    btn.dataset.skillName = skill.name;
    btn.setAttribute("aria-pressed", String(idx === 0));
    btn.appendChild(el("span", "", skill.name));
    btn.appendChild(el("span", "skill-chip-level", skill.level + "%"));
    btn.addEventListener("click", () => selectSkill(skill.name));
    skillChipsWrap.appendChild(btn);
  });
  selectSkill(data.skills[0].name);

  /* AI & Design Tools Filterable Grid */
  const toolsGrid = document.getElementById("tools-grid");
  const toolFilters = document.getElementById("tool-filters");
  let activeToolFilter = "all";

  function renderTools(filterValue) {
    activeToolFilter = filterValue;
    toolFilters.querySelectorAll("button").forEach((btn) => {
      const isActive = btn.dataset.toolFilter === filterValue;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    const filtered =
      filterValue === "all"
        ? data.tools
        : data.tools.filter((tool) => tool.group === filterValue);

    toolsGrid.replaceChildren();

    filtered.forEach((tool) => {
      const card = el("article", "tool-card");
      const head = el("div", "tool-card-head");

      if (tool.icon) {
        const iconBox = el("div", "tool-icon-box");
        const img = document.createElement("img");
        img.src = tool.icon;
        img.alt = "Logo " + tool.name;
        img.width = 32;
        img.height = 32;
        img.loading = "lazy";
        iconBox.appendChild(img);
        head.appendChild(iconBox);
      }

      const titleCol = document.createElement("div");
      titleCol.appendChild(el("span", "tool-group-tag", tool.group.toUpperCase()));
      titleCol.appendChild(el("h4", "tool-name", tool.name));
      head.appendChild(titleCol);

      card.appendChild(head);
      card.appendChild(el("p", "tool-use", tool.use));
      toolsGrid.appendChild(card);
    });
    registerStaggerCards(toolsGrid);
  }

  /* Floating Tool Badges on Desktop Hero */
  const heroFloatingTools = document.getElementById("hero-floating-tools");
  if (heroFloatingTools && Array.isArray(data.tools)) {
    data.tools.forEach((tool, idx) => {
      const badge = el("a", "hero-float-badge hero-float-pos-" + idx);
      badge.href = "#tools-heading";
      badge.setAttribute("aria-label", "Lihat detail tool " + tool.name);

      const iconWrap = el("span", "hero-float-icon-wrap");
      const img = document.createElement("img");
      img.src = tool.icon;
      img.alt = "";
      img.width = 24;
      img.height = 24;
      iconWrap.appendChild(img);

      badge.appendChild(iconWrap);
      badge.appendChild(el("span", "", tool.name));
      heroFloatingTools.appendChild(badge);
    });
  }

  if (toolsGrid && toolFilters && Array.isArray(data.tools)) {
    toolFilters.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => renderTools(btn.dataset.toolFilter));
    });
    renderTools(activeToolFilter);
  }

  /* Process Section */
  const processGrid = document.getElementById("process-grid");
  data.process.forEach((item, idx) => {
    const card = el("article", idx === 1 ? "process-card is-elevated" : "process-card");
    card.appendChild(el("span", "process-step-num", item.step));
    card.appendChild(el("h3", "process-card-title", item.title));
    card.appendChild(el("p", "process-card-body", item.summary));
    processGrid.appendChild(card);
  });
  registerStaggerCards(processGrid);

  /* Media Lightbox Modal (Certificates & Organization Photos) */
  const mediaDialog = document.getElementById("media-dialog");
  const closeMediaDialogBtn = document.getElementById("close-media-dialog");
  const mediaDialogMeta = document.getElementById("media-dialog-meta");
  const mediaDialogTitle = document.getElementById("media-dialog-title");
  const mediaDialogImg = document.getElementById("media-dialog-img");
  const mediaDialogNav = document.getElementById("media-dialog-nav");
  const mediaPrevBtn = document.getElementById("media-prev-btn");
  const mediaNextBtn = document.getElementById("media-next-btn");
  const mediaCounter = document.getElementById("media-counter");
  const mediaPdfLink = document.getElementById("media-pdf-link");

  let lightboxItems = [];
  let lightboxIndex = 0;

  function renderLightboxItem() {
    const item = lightboxItems[lightboxIndex];
    if (!item) return;
    mediaDialogMeta.textContent = item.meta;
    mediaDialogTitle.textContent = item.title;
    mediaDialogImg.src = item.src;
    mediaDialogImg.alt = item.alt;

    const hasMultiple = lightboxItems.length > 1;
    mediaDialogNav.classList.toggle("hidden", !hasMultiple);
    if (hasMultiple) {
      mediaCounter.textContent = lightboxIndex + 1 + " / " + lightboxItems.length;
    }

    if (item.pdfUrl) {
      mediaPdfLink.classList.remove("hidden");
      mediaPdfLink.href = safeUrl(item.pdfUrl);
    } else {
      mediaPdfLink.classList.add("hidden");
    }
  }

  function openMediaLightbox(items, startIndex) {
    lightboxItems = items;
    lightboxIndex = startIndex || 0;
    renderLightboxItem();
    mediaDialog.showModal();
  }

  mediaPrevBtn.addEventListener("click", () => {
    if (lightboxItems.length < 2) return;
    lightboxIndex = (lightboxIndex - 1 + lightboxItems.length) % lightboxItems.length;
    renderLightboxItem();
  });

  mediaNextBtn.addEventListener("click", () => {
    if (lightboxItems.length < 2) return;
    lightboxIndex = (lightboxIndex + 1) % lightboxItems.length;
    renderLightboxItem();
  });

  closeMediaDialogBtn.addEventListener("click", () => mediaDialog.close());
  mediaDialog.addEventListener("click", (event) => {
    if (event.target === mediaDialog) mediaDialog.close();
  });

  /* Projects + Filter + Detail Modal */
  const projectsContainer = document.getElementById("projects-container");
  const projectFilters = document.getElementById("project-filters");
  const projectDialog = document.getElementById("project-dialog");
  const closeProjectDialogBtn = document.getElementById("close-project-dialog");
  const projectDialogImg = document.getElementById("project-dialog-img");
  let activeFilter = "all";

  function openProjectModal(project) {
    document.getElementById("project-dialog-meta").textContent =
      project.type.toUpperCase() + "  ·  " + project.year + "  ·  " + (project.domain || "");
    document.getElementById("project-dialog-title").textContent = project.title;

    if (project.image) {
      projectDialogImg.classList.remove("hidden");
      projectDialogImg.src = project.image;
      projectDialogImg.alt = project.imageAlt;
    } else {
      projectDialogImg.classList.add("hidden");
    }

    document.getElementById("project-dialog-desc").textContent = project.details;

    const tagsWrap = document.getElementById("project-dialog-tags");
    tagsWrap.replaceChildren();
    project.tags.forEach((tag) => {
      tagsWrap.appendChild(el("span", "tech-tag", tag));
    });

    const liveAnchor = document.getElementById("project-dialog-live");
    liveAnchor.href = safeUrl(project.liveUrl);
    liveAnchor.textContent = project.liveLabel || "Buka Proyek";

    const repoAnchor = document.getElementById("project-dialog-repo");
    if (project.repoUrl) {
      repoAnchor.classList.remove("hidden");
      repoAnchor.href = safeUrl(project.repoUrl);
      repoAnchor.textContent = project.repoLabel || "GitHub";
    } else {
      repoAnchor.classList.add("hidden");
    }

    projectDialog.showModal();
  }

  closeProjectDialogBtn.addEventListener("click", () => projectDialog.close());
  projectDialog.addEventListener("click", (event) => {
    if (event.target === projectDialog) projectDialog.close();
  });

  const projectSearch = document.getElementById("project-search");
  const projectResultCount = document.getElementById("project-result-count");

  function renderProjects(filterValue) {
    activeFilter = filterValue;
    projectFilters.querySelectorAll("button").forEach((btn) => {
      const isActive = btn.dataset.filter === filterValue;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    const filtered =
      filterValue === "all"
        ? data.projects
        : data.projects.filter((project) => project.type === filterValue);

    const query = projectSearch.value.trim().toLocaleLowerCase("id");
    const matches = filtered.filter((project) =>
      [project.title, project.type, project.summary, ...(project.tags || [])]
        .join(" ").toLocaleLowerCase("id").includes(query)
    );
    projectResultCount.textContent = matches.length + " karya ditampilkan";
    projectsContainer.replaceChildren();
    if (!matches.length) {
      const empty = el("p", "project-empty", "Karya tidak ditemukan. Coba kata kunci atau kategori lain.");
      projectsContainer.appendChild(empty);
    }

    matches.forEach((project) => {
      const card = el("article", "project-card");
      attachTilt(card);

      if (project.image) {
        const thumbWrap = el("div", "project-thumb-wrap");
        const img = document.createElement("img");
        img.className = "project-thumb-img";
        img.src = project.image;
        img.alt = project.imageAlt;
        img.width = 800;
        img.height = 450;
        img.loading = "lazy";
        thumbWrap.appendChild(img);
        card.appendChild(thumbWrap);
      } else {
        const liveCover = el("div", "project-live-cover");
        liveCover.appendChild(el("span", "project-domain-pill", project.domain));
        liveCover.appendChild(el("p", "project-cover-title", project.title));
        card.appendChild(liveCover);
      }

      const info = el("div", "project-info");
      info.appendChild(
        el("div", "project-meta-row", project.type.toUpperCase() + "  ·  " + project.year)
      );
      info.appendChild(el("h3", "project-title", project.title));
      info.appendChild(el("p", "project-summary", project.summary));

      const tagsWrap = el("div", "tag-row");
      project.tags.forEach((tag) => tagsWrap.appendChild(el("span", "tech-tag", tag)));
      info.appendChild(tagsWrap);

      const actions = el("div", "project-actions");
      const liveLink = el("a", "pill-btn pill-btn-dark", project.liveLabel || "Buka Proyek");
      liveLink.href = safeUrl(project.liveUrl);
      liveLink.target = "_blank";
      liveLink.rel = "noopener noreferrer";

      const detailBtn = el("button", "pill-btn pill-btn-outline", "Lihat Detail");
      detailBtn.type = "button";
      detailBtn.addEventListener("click", () => openProjectModal(project));

      actions.appendChild(liveLink);
      actions.appendChild(detailBtn);
      info.appendChild(actions);

      card.appendChild(info);
      projectsContainer.appendChild(card);
    });
    registerStaggerCards(projectsContainer);
  }

  projectFilters.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => renderProjects(btn.dataset.filter));
  });
  projectSearch.addEventListener("input", () => renderProjects(activeFilter));
  renderProjects(activeFilter);

  /* Certificates Section (18 Certificates + Category Filters + Show More) */
  const certsContainer = document.getElementById("certs-container");
  const certFilters = document.getElementById("cert-filters");
  const certsMoreWrap = document.getElementById("certs-more-wrap");
  const certsToggleAllBtn = document.getElementById("certs-toggle-all-btn");
  let activeCertFilter = "all";
  let showAllCerts = false;

  function renderCertificates() {
    certFilters.querySelectorAll("button").forEach((btn) => {
      const isActive = btn.dataset.certFilter === activeCertFilter;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    const filtered =
      activeCertFilter === "all"
        ? data.certificates
        : data.certificates.filter((cert) => cert.category === activeCertFilter);

    const visibleList =
      activeCertFilter === "all" && !showAllCerts ? filtered.slice(0, 6) : filtered;

    const lightboxSet = filtered.map((cert) => ({
      src: cert.image,
      alt: cert.imageAlt,
      title: cert.title,
      meta: cert.issuer + "  ·  " + cert.date,
      pdfUrl: cert.pdfUrl || ""
    }));

    certsContainer.replaceChildren();

    visibleList.forEach((cert, idx) => {
      const card = el("article", "cert-card");
      attachTilt(card);

      const thumbBtn = el("button", "cert-thumb-btn");
      thumbBtn.type = "button";
      thumbBtn.setAttribute("aria-label", "Perbesar sertifikat " + cert.title);
      const img = document.createElement("img");
      img.className = "cert-thumb-img";
      img.src = cert.image;
      img.alt = cert.imageAlt;
      img.width = 640;
      img.height = 480;
      img.loading = "lazy";
      thumbBtn.appendChild(img);
      thumbBtn.addEventListener("click", () => openMediaLightbox(lightboxSet, idx));

      const body = el("div", "cert-body");
      const meta = el("div", "cert-meta");
      meta.appendChild(el("span", "", cert.category.toUpperCase()));
      meta.appendChild(el("span", "", cert.date));
      body.appendChild(meta);
      body.appendChild(el("h3", "cert-title", cert.title));
      body.appendChild(el("p", "cert-issuer", cert.issuer));

      const actions = el("div", "cert-actions");
      const viewBtn = el("button", "pill-btn pill-btn-outline", "Lihat Sertifikat");
      viewBtn.type = "button";
      viewBtn.addEventListener("click", () => openMediaLightbox(lightboxSet, idx));
      actions.appendChild(viewBtn);

      if (cert.pdfUrl) {
        const pdfLink = el("a", "pill-btn pill-btn-outline", "PDF");
        pdfLink.href = safeUrl(cert.pdfUrl);
        pdfLink.target = "_blank";
        pdfLink.rel = "noopener noreferrer";
        actions.appendChild(pdfLink);
      }

      card.appendChild(thumbBtn);
      card.appendChild(body);
      card.appendChild(actions);
      certsContainer.appendChild(card);
    });
    registerStaggerCards(certsContainer);

    if (activeCertFilter === "all" && filtered.length > 6) {
      certsMoreWrap.classList.remove("hidden");
      certsToggleAllBtn.textContent = showAllCerts
        ? "Ringkas Tampilan (6 Sertifikat)"
        : "Tampilkan Semua Sertifikat (" + filtered.length + ")";
    } else {
      certsMoreWrap.classList.add("hidden");
    }
  }

  certFilters.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCertFilter = btn.dataset.certFilter;
      renderCertificates();
    });
  });

  certsToggleAllBtn.addEventListener("click", () => {
    showAllCerts = !showAllCerts;
    renderCertificates();
  });

  renderCertificates();

  /* Education Timeline */
  const eduTimeline = document.getElementById("edu-timeline");
  data.education.forEach((edu, idx) => {
    const card = el("article", idx === 0 ? "edu-card is-current" : "edu-card");
    const topRow = el("div", "edu-period-row");
    topRow.appendChild(el("span", "", edu.period));
    topRow.appendChild(el("span", "", edu.location));
    card.appendChild(topRow);
    card.appendChild(el("h3", "edu-institution", edu.institution));
    card.appendChild(el("p", "edu-level", edu.level));
    card.appendChild(el("p", "edu-detail", edu.detail));
    eduTimeline.appendChild(card);
  });
  registerStaggerCards(eduTimeline);

  /* Social Links (Org Column & Footer) */
  const orgSocials = document.getElementById("org-socials");
  const footerSocials = document.getElementById("footer-socials");

  data.profile.socials.forEach((social) => {
    const chip = el("a", "social-chip", social.label);
    chip.href = safeUrl(social.url);
    chip.target = "_blank";
    chip.rel = "noopener noreferrer";
    orgSocials.appendChild(chip);

    const fLink = el("a", "", social.label);
    fLink.href = safeUrl(social.url);
    fLink.target = "_blank";
    fLink.rel = "noopener noreferrer";
    footerSocials.appendChild(fLink);
  });

  /* Organization Accordion with Real Photo Galleries */
  const orgList = document.getElementById("org-list");

  function createChevronSvg() {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("org-chevron");
    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", "M6 9l6 6 6-6");
    svg.appendChild(path);
    return svg;
  }

  data.organizations.forEach((org, idx) => {
    const item = el("div", "org-item");
    const panelId = "org-panel-" + org.id;

    const trigger = el("button", "org-trigger");
    trigger.type = "button";
    trigger.setAttribute("aria-expanded", String(idx === 0));
    trigger.setAttribute("aria-controls", panelId);

    trigger.appendChild(el("span", "org-role-title", org.role));
    trigger.appendChild(el("span", "org-name-wrap", org.name));
    trigger.appendChild(el("span", "org-period", org.period));
    trigger.appendChild(createChevronSvg());

    const panel = el("div", "org-panel");
    panel.id = panelId;
    panel.hidden = idx !== 0;

    panel.appendChild(el("p", "org-summary", org.summary));
    const ul = el("ul", "org-highlights");
    org.highlights.forEach((point) => ul.appendChild(el("li", "", point)));
    panel.appendChild(ul);

    if (Array.isArray(org.photos) && org.photos.length > 0) {
      const gallery = el("div", "org-gallery");
      const orgLightboxItems = org.photos.map((photo, pIdx) => ({
        src: photo.src,
        alt: photo.alt,
        title: org.role + " (" + org.name + ")",
        meta: "Dokumentasi " + (pIdx + 1) + "  ·  " + org.period,
        pdfUrl: ""
      }));

      org.photos.forEach((photo, pIdx) => {
        const photoBtn = el("button", "org-photo-btn");
        photoBtn.type = "button";
        photoBtn.setAttribute("aria-label", "Perbesar " + photo.alt);
        const img = document.createElement("img");
        img.src = photo.src;
        img.alt = photo.alt;
        img.width = 400;
        img.height = 250;
        img.loading = "lazy";
        photoBtn.appendChild(img);
        photoBtn.addEventListener("click", () =>
          openMediaLightbox(orgLightboxItems, pIdx)
        );
        gallery.appendChild(photoBtn);
      });
      panel.appendChild(gallery);
    }

    trigger.addEventListener("click", () => {
      const expanded = trigger.getAttribute("aria-expanded") === "true";
      trigger.setAttribute("aria-expanded", String(!expanded));
      panel.hidden = expanded;
    });

    item.appendChild(trigger);
    item.appendChild(panel);
    orgList.appendChild(item);
  });

  /* Copy Email */
  const copyEmailBtn = document.getElementById("copy-email-btn");
  const copyFeedback = document.getElementById("copy-feedback");

  async function copyEmailAddress() {
    try {
      await navigator.clipboard.writeText(data.profile.email);
      copyFeedback.textContent = "Alamat email disalin: " + data.profile.email;
    } catch (_) {
      copyFeedback.textContent = "Email: " + data.profile.email;
    }
  }

  copyEmailBtn.addEventListener("click", copyEmailAddress);

  /* Contact Form Validation & Mailto Handoff */
  const contactForm = document.getElementById("contact-form");
  const nameInput = document.getElementById("sender-name");
  const topicInput = document.getElementById("sender-topic");
  const messageInput = document.getElementById("sender-message");
  const errorName = document.getElementById("error-name");
  const errorMessage = document.getElementById("error-message");
  const formStatus = document.getElementById("form-status");

  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    errorName.textContent = "";
    errorMessage.textContent = "";
    formStatus.textContent = "";

    const senderName = nameInput.value.trim();
    const senderMessage = messageInput.value.trim();
    let valid = true;

    if (senderName.length < 2) {
      errorName.textContent = "Isi nama minimal 2 karakter.";
      valid = false;
    }
    if (senderMessage.length < 10) {
      errorMessage.textContent = "Tuliskan pesan singkat minimal 10 karakter.";
      valid = false;
    }

    if (!valid) {
      if (senderName.length < 2) nameInput.focus();
      else messageInput.focus();
      return;
    }

    const subject = encodeURIComponent(
      "[" + topicInput.value + "] Pesan dari " + senderName
    );
    const body = encodeURIComponent(
      "Halo Jefferly,\n\nNama: " +
        senderName +
        "\nTopik: " +
        topicInput.value +
        "\n\n" +
        senderMessage
    );

    const mailtoHref =
      "mailto:" + data.profile.email + "?subject=" + subject + "&body=" + body;
    formStatus.textContent = "Membuka aplikasi email dengan draf pesan...";
    window.location.href = mailtoHref;
  });

  /* Ctrl+K Quick Command Palette */
  const commandDialog = document.getElementById("command-dialog");
  const openCommandBtn = document.getElementById("open-command-btn");
  const closeCommandBtn = document.getElementById("close-command-dialog");
  const commandSearch = document.getElementById("command-search");
  const commandList = document.getElementById("command-list");

  const commands = [
    {
      title: "Lompat ke 9 Karya Pilihan",
      meta: "#karya",
      run: () => {
        window.location.hash = "#karya";
      }
    },
    {
      title: "Lompat ke 18 Sertifikat & Penghargaan",
      meta: "#sertifikat",
      run: () => {
        window.location.hash = "#sertifikat";
      }
    },
    {
      title: "Lompat ke Riwayat Pendidikan (UK Maranatha & SMA Terang Bangsa)",
      meta: "#pendidikan",
      run: () => {
        window.location.hash = "#pendidikan";
      }
    },
    {
      title: "Lompat ke Pengalaman Organisasi",
      meta: "#organisasi",
      run: () => {
        window.location.hash = "#organisasi";
      }
    },
    ...data.projects.map((project) => ({
      title: "Buka " + project.title,
      meta: project.type,
      run: () => {
        window.open(safeUrl(project.liveUrl), "_blank", "noopener,noreferrer");
      }
    })),
    {
      title: "Chat Langsung via WhatsApp (085117565241)",
      meta: "WhatsApp",
      run: () => {
        window.open("https://wa.me/6285117565241", "_blank", "noopener,noreferrer");
      }
    },
    {
      title: "Buka Profil GitHub (@Jefferly11)",
      meta: "GitHub",
      run: () => {
        window.open("https://github.com/Jefferly11", "_blank", "noopener,noreferrer");
      }
    },
    {
      title: "Buka Profil LinkedIn",
      meta: "LinkedIn",
      run: () => {
        window.open(
          "https://www.linkedin.com/in/jefferly-mathew-miharja-848177326/",
          "_blank",
          "noopener,noreferrer"
        );
      }
    },
    {
      title: "Salin Alamat Email",
      meta: data.profile.email,
      run: () => {
        copyEmailAddress();
        window.location.hash = "#kontak";
      }
    },
    {
      title: "Ganti Tema Terang / Gelap",
      meta: "Tema",
      run: () => {
        const current = htmlEl.getAttribute("data-theme");
        applyTheme(current === "dark" ? "light" : "dark");
      }
    }
  ];

  function renderCommands(query) {
    const q = query.trim().toLowerCase();
    const matches = commands.filter(
      (cmd) =>
        cmd.title.toLowerCase().includes(q) || cmd.meta.toLowerCase().includes(q)
    );

    commandList.replaceChildren();

    if (matches.length === 0) {
      const li = el(
        "li",
        "command-empty",
        'Tidak ada tindakan yang cocok dengan "' + query + '".'
      );
      commandList.appendChild(li);
      return;
    }

    matches.forEach((cmd) => {
      const li = document.createElement("li");
      const btn = el("button", "command-item-btn");
      btn.type = "button";
      btn.appendChild(el("span", "command-item-title", cmd.title));
      btn.appendChild(el("span", "command-item-meta", cmd.meta));
      btn.addEventListener("click", () => {
        commandDialog.close();
        cmd.run();
      });
      li.appendChild(btn);
      commandList.appendChild(li);
    });
  }

  function openCommandPalette() {
    commandSearch.value = "";
    renderCommands("");
    commandDialog.showModal();
    commandSearch.focus();
  }

  openCommandBtn.addEventListener("click", openCommandPalette);
  closeCommandBtn.addEventListener("click", () => commandDialog.close());
  commandDialog.addEventListener("click", (event) => {
    if (event.target === commandDialog) commandDialog.close();
  });
  commandSearch.addEventListener("input", () => renderCommands(commandSearch.value));

  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (commandDialog.open) commandDialog.close();
      else openCommandPalette();
    }
  });
})();
