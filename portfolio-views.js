(() => {
  const grid = document.getElementById("projects-container");
  const buttons = [...document.querySelectorAll("[data-work-view]")];
  const search = document.getElementById("project-search");
  const filters = document.getElementById("tech-quick-filters");
  if (!grid || !search || !filters) return;
  function setView(view) {
    grid.classList.toggle("work-list-view", view === "list");
    buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.workView === view)));
    try { localStorage.setItem("portfolio-work-view", view); } catch {}
  }
  let saved = "grid";
  try { saved = localStorage.getItem("portfolio-work-view") || "grid"; } catch {}
  setView(saved === "list" ? "list" : "grid");
  buttons.forEach((button) => button.addEventListener("click", () => setView(button.dataset.workView)));

  const counts = new Map();
  for (const project of window.PORTFOLIO_DATA?.projects || []) {
    for (const tag of project.tags || []) counts.set(tag, (counts.get(tag) || 0) + 1);
  }
  const tags = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const label = document.createElement("span");
  label.className = "tech-filter-label";
  label.textContent = "Teknologi";
  filters.append(label);
  tags.forEach(([tag]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = tag;
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      search.value = search.value === tag ? "" : tag;
      search.dispatchEvent(new Event("input", { bubbles: true }));
    });
    filters.append(button);
  });
  search.addEventListener("input", () => {
    filters.querySelectorAll("button").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.textContent === search.value));
    });
  });
})();
