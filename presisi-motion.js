(function () {
  "use strict";

  const htmlEl = document.documentElement;
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  function isMotionPaused() {
    return (
      reducedMotionQuery.matches ||
      htmlEl.getAttribute("data-motion") === "paused"
    );
  }

  /* 1. Morphing Floating Compact Header + Hero Scroll-Exit Lift */
  const headerEl = document.querySelector(".site-header");
  const heroHeadingEl = document.querySelector(".hero-heading-block");
  let ticking = false;

  function onScrollUpdate() {
    ticking = false;
    const y = window.scrollY || 0;

    if (headerEl) {
      headerEl.classList.toggle("is-compact", y > 56);
    }

    if (heroHeadingEl) {
      if (isMotionPaused()) {
        heroHeadingEl.style.transform = "";
        heroHeadingEl.style.opacity = "";
      } else {
        const clamped = Math.min(Math.max(y, 0), 520);
        const ratio = clamped / 520;
        const liftY = (-ratio * 46).toFixed(1);
        const fade = (1 - ratio * 0.72).toFixed(3);
        heroHeadingEl.style.transform = "translate3d(0, " + liftY + "px, 0)";
        heroHeadingEl.style.opacity = fade;
      }
    }
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScrollUpdate);
      }
    },
    { passive: true }
  );
  onScrollUpdate();

  /* 2. Split-Word Masked Reveal helper (safe DOM nodes, no innerHTML) */
  function splitWordsIntoMasks(element, baseDelayMs) {
    if (!element || element.dataset.presisiSplit === "true") return;
    const rawText = (element.textContent || "").trim();
    if (!rawText) return;

    element.dataset.presisiSplit = "true";
    element.classList.add("presisi-words-ready");
    const words = rawText.split(/\s+/);
    const frag = document.createDocumentFragment();

    words.forEach((word, idx) => {
      const mask = document.createElement("span");
      mask.className = "presisi-word-mask";
      const inner = document.createElement("span");
      inner.className = "presisi-word";
      inner.textContent = word;
      inner.style.setProperty("--word-delay", baseDelayMs + idx * 55 + "ms");
      mask.appendChild(inner);
      frag.appendChild(mask);
    });

    element.replaceChildren(frag);
  }

  /* 3. Reversible IntersectionObserver for Hidden -> Visible Scroll Choreography */
  const scrollObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (isMotionPaused()) {
          entry.target.classList.add("is-inview");
          return;
        }
        if (entry.isIntersecting) {
          entry.target.classList.add("is-inview");
        } else if (entry.boundingClientRect.top > window.innerHeight * 0.85) {
          /* Reset cleanly when scrolled back above so re-scrolling replays the reveal */
          entry.target.classList.remove("is-inview");
        }
      });
    },
    {
      threshold: 0.14,
      rootMargin: "0px 0px -6% 0px",
    }
  );

  /* 4. Inject 1px Animated Hairline Dividers at top of major sections */
  const sections = Array.from(document.querySelectorAll("main > section.section"));
  sections.forEach((sec) => {
    const container = sec.querySelector(":scope > .container");
    if (container && !container.querySelector(":scope > .presisi-hairline")) {
      const line = document.createElement("span");
      line.className = "presisi-hairline";
      line.setAttribute("aria-hidden", "true");
      container.insertBefore(line, container.firstChild);
      scrollObserver.observe(line);
    }
  });

  /* 5. Apply Split-Word Masked Reveal to Hero H1 (immediate) and all Section H2s */
  const heroSans = document.querySelector(".hero-title-sans");
  const heroSerif = document.querySelector(".hero-title-serif");
  if (heroSans) {
    splitWordsIntoMasks(heroSans, 40);
    requestAnimationFrame(() => heroSans.classList.add("is-inview"));
  }
  if (heroSerif) {
    splitWordsIntoMasks(heroSerif, 240);
    requestAnimationFrame(() => heroSerif.classList.add("is-inview"));
  }

  document.querySelectorAll(".section-title").forEach((title) => {
    splitWordsIntoMasks(title, 40);
    scrollObserver.observe(title);
  });

  /* 6. Apply Clip-Path Curtain + Inner Scale-Settle to dynamic project & cert thumbnails */
  function wireClipMedia(root) {
    const targets = root.querySelectorAll(
      ".project-thumb-wrap, .project-card-media, .cert-thumb-wrap, .org-photo-card"
    );
    targets.forEach((node) => {
      if (node.dataset.presisiClip === "true") return;
      node.dataset.presisiClip = "true";
      node.classList.add("presisi-clip-media");
      scrollObserver.observe(node);
    });
  }

  wireClipMedia(document);

  /* Observe dynamic grid re-renders (filters in projects / certs) */
  ["projects-grid", "certs-grid", "org-grid"].forEach((id) => {
    const grid = document.getElementById(id);
    if (!grid) return;
    const mo = new MutationObserver(() => {
      wireClipMedia(grid);
    });
    mo.observe(grid, { childList: true, subtree: true });
  });

  /* 7. Inject Architectural Precision Ruler SVG at bottom of Footer */
  const footerContainer = document.querySelector("footer .container");
  if (footerContainer && !footerContainer.querySelector(".presisi-ruler")) {
    const rulerWrap = document.createElement("div");
    rulerWrap.className = "presisi-ruler";
    rulerWrap.setAttribute("aria-hidden", "true");

    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 1200 14");
    svg.setAttribute("preserveAspectRatio", "none");

    const baseLine = document.createElementNS(ns, "line");
    baseLine.setAttribute("x1", "0");
    baseLine.setAttribute("y1", "13.5");
    baseLine.setAttribute("x2", "1200");
    baseLine.setAttribute("y2", "13.5");
    baseLine.setAttribute("stroke", "currentColor");
    baseLine.setAttribute("stroke-width", "1");
    svg.appendChild(baseLine);

    for (let i = 0; i <= 120; i += 1) {
      const x = i * 10;
      const isMajor = i % 10 === 0;
      const isMid = i % 5 === 0 && !isMajor;
      const tick = document.createElementNS(ns, "line");
      tick.setAttribute("x1", String(x));
      tick.setAttribute("y1", isMajor ? "1" : isMid ? "5" : "9");
      tick.setAttribute("x2", String(x));
      tick.setAttribute("y2", "13.5");
      tick.setAttribute("stroke", "currentColor");
      tick.setAttribute("stroke-width", isMajor ? "1.2" : "0.8");
      svg.appendChild(tick);
    }

    rulerWrap.appendChild(svg);
    footerContainer.appendChild(rulerWrap);
  }
})();
