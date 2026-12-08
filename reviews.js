(() => {
  const D = window.STORE_DATA;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shortName = n => n.replace(/\s*\(.*?\)\s*/g, " ").trim();

  const items = {};
  D.products.forEach(p => { items[p.id] = { name: shortName(p.name), href: `index.html#product/${p.id}` }; });
  D.bundles.forEach(b => { items[b.id] = { name: b.name, href: "index.html#kits" }; });

  // ?preview shows obviously fake placeholder cards so the layout can be judged before real reviews exist.
  // placeholder preview only works on this computer, never on the public site
  const isLocal = ["localhost", "127.0.0.1", ""].includes(location.hostname);
  const preview = isLocal && new URLSearchParams(location.search).has("preview");
  const placeholder = (productId, rating, daysAgo, long, verified = true) => ({
    productId, rating, verified,
    title: "Placeholder title",
    body: long
      ? "Placeholder text. A real customer review goes here, in their own words. This longer sample shows how a review wraps across several lines and how the card grows to fit it without the layout breaking."
      : "Placeholder text. A real customer review goes here.",
    name: "Customer name",
    date: new Date(Date.now() - daysAgo * 864e5).toISOString().slice(0, 10)
  });
  const reviews = preview
    ? [placeholder("packing-cubes", 5, 2, true), placeholder("wash-bag", 4, 5, false), placeholder("pack-light-kit", 5, 9, true),
       placeholder("silicone-bottles", 3, 12, true, false), placeholder("door-lock", 5, 20, false), placeholder("packing-cubes", 2, 31, true)]
    : (window.REVIEWS || []).filter(r => items[r.productId] && r.rating >= 1 && r.rating <= 5 && r.body);
  if (preview) $("#previewBanner").hidden = false;

  /* stars: whole and partial, drawn with one clipped overlay so 4.3 shows 4.3 */
  const starRow = (value, size = 18) => {
    const star = '<path d="M12 2.6l2.9 6.1 6.6.8-4.9 4.5 1.3 6.5L12 17.3 6.1 20.5l1.3-6.5L2.5 9.5l6.6-.8z"/>';
    const row = cls => `<svg class="${cls}" viewBox="0 0 120 24" width="${size * 5}" height="${size}" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<g transform="translate(${i * 24} 0)">${star}</g>`).join("")}</svg>`;
    return `<span class="stars" style="--pct:${(value / 5) * 100}%">${row("s-empty")}${row("s-full")}</span>`;
  };

  /* summary */
  const sum = list => {
    const n = list.length;
    const avg = n ? list.reduce((s, r) => s + r.rating, 0) / n : 0;
    const dist = [5, 4, 3, 2, 1].map(k => [k, list.filter(r => r.rating === k).length]);
    return { n, avg, dist };
  };
  function renderSummary(list) {
    const { n, avg, dist } = sum(list);
    const el = $("#rvSummary");
    if (!n) {
      el.innerHTML = `<div class="rv-score"><span class="rv-avg">No reviews yet</span><span class="rv-count">Reviews appear here once customers have their orders.</span></div>`;
      return;
    }
    el.innerHTML = `
      <div class="rv-score">
        <span class="rv-avg">${avg.toFixed(1)}</span>
        ${starRow(avg, 20)}
        <span class="rv-count">${n} review${n === 1 ? "" : "s"}</span>
        <span class="sr">Average ${avg.toFixed(1)} out of 5 from ${n} reviews</span>
      </div>
      <ul class="rv-dist" aria-label="Ratings breakdown">
        ${dist.map(([k, c]) => `<li><span>${k} star${k === 1 ? "" : "s"}</span><span class="bar"><span style="width:${n ? (c / n) * 100 : 0}%"></span></span><span class="num">${c}</span></li>`).join("")}
      </ul>`;
  }

  /* filters: only products that actually have reviews, plus All */
  let filter = new URLSearchParams(location.search).get("product") || "all";
  function renderFilters() {
    const ids = [...new Set(reviews.map(r => r.productId))];
    if (!ids.includes(filter)) filter = "all";
    const chip = (id, label) => `<button class="chip${filter === id ? " is-on" : ""}" data-f="${id}" aria-pressed="${filter === id}">${esc(label)}</button>`;
    $("#rvFilters").innerHTML = ids.length > 1 ? chip("all", "All products") + ids.map(id => chip(id, items[id].name)).join("") : "";
  }

  function renderList() {
    const sort = $("#rvSort").value;
    let list = reviews.filter(r => filter === "all" || r.productId === filter);
    list = list.slice().sort((a, b) =>
      sort === "high" ? b.rating - a.rating || b.date.localeCompare(a.date)
      : sort === "low" ? a.rating - b.rating || b.date.localeCompare(a.date)
      : b.date.localeCompare(a.date));
    renderSummary(filter === "all" ? reviews : list);
    $(".rv-tools").hidden = reviews.length === 0;

    if (!reviews.length) {
      $("#rvList").innerHTML = `
        <div class="rv-empty">
          <p class="rv-empty-title">Be one of the first to review us</p>
          <p>We've only just opened, so there's nothing here yet. Once your order arrives we'll email you a link to say what you think.</p>
          <a class="btn btn-primary" href="index.html#kits">Shop the kits</a>
        </div>`;
      return;
    }
    const fmt = d => new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    $("#rvList").innerHTML = list.map(r => `
      <article class="rv-card">
        <header class="rv-card-head">
          ${starRow(r.rating, 16)}<span class="sr">${r.rating} out of 5</span>
          <time datetime="${esc(r.date)}">${fmt(r.date)}</time>
        </header>
        ${r.title ? `<h3>${esc(r.title)}</h3>` : ""}
        <p>${esc(r.body)}</p>
        ${r.photo ? `<img class="rv-photo" src="${esc(r.photo)}" alt="Photo from ${esc(r.name)}" loading="lazy">` : ""}
        <footer class="rv-card-foot">
          <span class="rv-name">${esc(r.name)}</span>
          ${r.verified ? `<span class="rv-verified"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 10 17 19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Verified purchase</span>` : ""}
          <a class="rv-product" href="${items[r.productId].href}">${esc(items[r.productId].name)}</a>
        </footer>
      </article>`).join("");
  }

  $("#rvFilters").addEventListener("click", e => {
    const b = e.target.closest("[data-f]");
    if (!b) return;
    filter = b.dataset.f;
    renderFilters(); renderList();
  });
  $("#rvSort").addEventListener("change", renderList);

  // bag count from the shared bag
  try {
    const bag = JSON.parse(localStorage.getItem("clc-bag-v1")) || [];
    const n = bag.reduce((s, l) => s + (l.qty || 0), 0);
    const c = $("#bagCount");
    c.textContent = n; c.classList.toggle("has", n > 0);
    $(".bag-btn").setAttribute("aria-label", `Open bag, ${n} item${n === 1 ? "" : "s"}`);
  } catch {}

  document.body.classList.add("past-hero"); // no hero on this page: keep the plane away from the text
  const sky = $("#sky");
  if (sky && sky.pauseAnimations && matchMedia("(prefers-reduced-motion: reduce)").matches) { sky.pauseAnimations(); document.body.classList.add("is-paused"); }

  $("#year").textContent = new Date().getFullYear();
  renderFilters();
  renderList();
})();
