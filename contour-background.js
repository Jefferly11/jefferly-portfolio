(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const sections = [...document.querySelectorAll(".hero-section, .section")];
  const states = sections.map((section, index) => {
    const canvas = document.createElement("canvas");
    canvas.className = "contour-background";
    canvas.setAttribute("aria-hidden", "true");
    section.prepend(canvas);
    const ctx = canvas.getContext("2d");
    const state = {
      section, canvas, ctx, index, width: 0, height: 0, visible: false,
      pointer: null, ripple: null, time: 0, last: 0
    };
    const resize = () => {
      const rect = section.getBoundingClientRect();
      state.width = rect.width;
      state.height = rect.height;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(state);
    };
    state.resize = resize;
    section.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const rect = section.getBoundingClientRect();
      state.pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }, { passive: true });
    section.addEventListener("pointerleave", () => { state.pointer = null; });
    section.addEventListener("click", (event) => {
      if (reduced.matches || document.documentElement.dataset.motion === "paused") return;
      const rect = section.getBoundingClientRect();
      state.ripple = { x: event.clientX - rect.left, y: event.clientY - rect.top, start: performance.now() };
    });
    return state;
  });

  function draw(s) {
    if (!s.ctx || !s.width || !s.height) return;
    const { ctx, width: w, height: h } = s;
    ctx.clearRect(0, 0, w, h);
    const dark = document.documentElement.dataset.theme === "dark";
    ctx.strokeStyle = dark ? "rgba(133,165,255,.19)" : "rgba(48,85,185,.15)";
    ctx.lineWidth = 1;
    const t = s.time * .00022;
    const spacing = w < 700 ? 25 : 22;
    for (let base = -80; base < h + 80; base += spacing) {
      ctx.beginPath();
      for (let x = 0; x <= w + 12; x += 12) {
        const phase = s.index * .8;
        let y = base + 22 * Math.sin(x / 145 + base / 120 + t + phase)
          + 13 * Math.sin(x / 73 - base / 170 - t * .7);
        if (s.pointer) {
          const dx = x - s.pointer.x;
          const dy = base - s.pointer.y;
          y += 52 * Math.exp(-(dx * dx + dy * dy) / 26000);
        }
        if (s.ripple) {
          const age = (performance.now() - s.ripple.start) / 1000;
          if (age < 2.2) {
            const distance = Math.hypot(x - s.ripple.x, base - s.ripple.y);
            const wave = distance - age * 170;
            y += 23 * Math.sin(wave / 15) * Math.exp(-wave * wave / 2400) * (1 - age / 2.2);
          } else {
            s.ripple = null;
          }
        }
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const s = states.find((item) => item.section === entry.target);
      if (s) s.visible = entry.isIntersecting;
    }
  });
  const resizer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const s = states.find((item) => item.section === entry.target);
      if (s) s.resize();
    }
  });
  states.forEach((s) => {
    observer.observe(s.section);
    resizer.observe(s.section);
  });
  function animate(now) {
    const paused = reduced.matches || document.documentElement.dataset.motion === "paused";
    for (const s of states) {
      if (!s.visible || now - s.last < 33) continue;
      if (!paused) s.time += Math.min(50, now - s.last);
      if (paused) { s.pointer = null; s.ripple = null; }
      s.last = now;
      draw(s);
    }
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
})();
