(() => {
  const D = window.STORE_DATA;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const money = n => "$" + n.toFixed(2);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Local images (product shots live in img/). Extra angles where we have them.
  const extra = { "packing-cubes": 3, "wash-bag": 3 };
  const imagesFor = id => {
    const n = extra[id] || 1;
    return Array.from({ length: n }, (_, i) => `img/${id}${i ? "-" + (i + 1) : ""}.webp`);
  };
  const FULL = new Set(["clothesline", "silicone-bottles", "wash-bag-3"]);
  // Studio shots already sit on the stage colour, so they must not be multiplied (that darkens them into a visible box).
  const STUDIO = /^img\/(packing-cubes|wash-bag)/;
  const cls = src => (FULL.has(src.replace(/^img\/|\.webp$/g, "")) ? ' class="full"' : STUDIO.test(src) ? ' class="studio"' : "");
  const P = Object.fromEntries(D.products.map(p => [p.id, { ...p, images: imagesFor(p.id) }]));
  const kits = D.bundles.map(b => {
    const parts = b.productIds.map(id => P[id]);
    const separate = +parts.reduce((s, p) => s + p.price, 0).toFixed(2);
    return { ...b, parts, separate, saving: +(separate - b.price).toFixed(2) };
  });
  const K = Object.fromEntries(kits.map(k => [k.id, k]));
  const lookup = id => P[id] || K[id];
  const shortName = p => p.name.replace(/\s*\(.*?\)\s*/g, " ").trim();

  const check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 10 17 19 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const closeIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  /* ---------------- Bag state ---------------- */
  const KEY = "clc-bag-v1";
  let bag = [];
  try { bag = JSON.parse(localStorage.getItem(KEY)) || []; } catch { bag = []; }
  bag = bag.filter(l => lookup(l.id));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch {} };
  const count = () => bag.reduce((s, l) => s + l.qty, 0);
  const total = () => bag.reduce((s, l) => s + lookup(l.id).price * l.qty, 0);

  function add(id, qty = 1) {
    const line = bag.find(l => l.id === id);
    line ? (line.qty += qty) : bag.push({ id, qty });
    save(); renderBag();
    const c = $("#bagCount");
    c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump");
    toast(`Added ${shortName(lookup(id))}`);
  }
  function setQty(id, qty) {
    bag = qty <= 0 ? bag.filter(l => l.id !== id) : bag.map(l => (l.id === id ? { ...l, qty } : l));
    save(); renderBag();
  }

  // If the bag holds every piece of a kit separately, offer the swap.
  function kitSuggestion() {
    for (const k of kits) {
      const have = k.productIds.filter(id => bag.some(l => l.id === id));
      if (have.length >= 2 && !bag.some(l => l.id === k.id)) {
        const missing = k.productIds.filter(id => !have.includes(id));
        return { k, have, missing };
      }
    }
    return null;
  }

  function renderBag() {
    const n = count();
    const c = $("#bagCount");
    c.textContent = n;
    c.classList.toggle("has", n > 0);
    $("#bagOpen").setAttribute("aria-label", `Open bag, ${n} item${n === 1 ? "" : "s"}`);

    const body = $("#bagItems"), foot = $("#bagFoot");
    if (!n) {
      body.innerHTML = `<div class="empty"><p>Your bag is empty</p><p>Start with a kit. They cost less than the pieces bought one by one.</p><a class="btn btn-primary" href="#kits" data-close>Shop the kits</a></div>`;
      foot.innerHTML = "";
      return;
    }
    body.innerHTML = bag.map(l => {
      const item = lookup(l.id);
      const img = item.parts ? item.parts[0].images[0] : item.images[0];
      return `<div class="line">
        <div class="line-img"><img src="${img}"${cls(img)} alt="" loading="lazy"></div>
        <div>
          <h3>${item.name}</h3>
          <div class="meta">${item.parts ? `${item.parts.length} pieces` : money(item.price) + " each"}</div>
          <div class="qty" role="group" aria-label="Quantity for ${item.name}">
            <button data-qty="${l.id}" data-d="-1" aria-label="Remove one">&minus;</button>
            <span>${l.qty}</span>
            <button data-qty="${l.id}" data-d="1" aria-label="Add one">+</button>
          </div>
        </div>
        <div class="price">${money(item.price * l.qty)}</div>
      </div>`;
    }).join("");

    const s = kitSuggestion();
    const upsell = s
      ? `<div class="upsell"><span>${s.missing.length ? `Add the ${s.missing.map(id => shortName(P[id]).toLowerCase()).join(" and ")} and` : "Swap these for"} the ${s.k.name}: ${money(s.k.price)}, saves ${money(s.k.saving)}.</span><button data-swap="${s.k.id}">Switch to kit</button></div>`
      : "";
    foot.innerHTML = `${upsell}
      <div class="sum"><span>Subtotal</span><span class="num">${money(total())}</span></div>
      <p class="note">Shipping and tax are worked out at checkout.</p>
      <button class="btn" disabled>Checkout opens at launch</button>`;
  }

  /* ---------------- Problem picker ---------------- */
  const picks = [
    ["packing-cubes", "My suitcase won't close"],
    ["silicone-bottles", "My shampoo leaked again"],
    ["luggage-scale", "I paid an overweight bag fee"],
    ["wash-bag", "I ran out of clean clothes"],
    ["tech-pouch", "My cables are a tangled mess"],
    ["door-lock", "I don't feel safe in my room"]
  ];
  const tabs = $("#pickerTabs");
  tabs.innerHTML = picks.map(([id, q], i) =>
    `<button class="pick" role="tab" id="pick-${id}" data-pick="${id}" aria-controls="pickerPanel" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">
      <span>${q}</span><span class="pick-price">${money(P[id].price)}</span></button>`).join("");

  const UP = "ABCDEFGHKLMNPRSTUVWXYZ", LO = "abcdefghklmnoprstuvwxyz";
  let flapRun = 0;
  function flapTo(el, final, animate = true) {
    el.setAttribute("aria-label", final);
    if (reduceMotion || !animate) { el.textContent = final; return; }
    const run = ++flapRun;
    const t0 = performance.now();
    const tick = () => {
      if (run !== flapRun) return;
      const t = performance.now() - t0;
      let out = "";
      for (let i = 0; i < final.length; i++) {
        const c = final[i];
        // time-based, so a throttled tab still lands on the real name within ~0.7s
        out += t >= 90 + i * 18 || c === " " || c === "-" ? c : (c === c.toUpperCase() ? UP : LO)[(Math.random() * 22) | 0];
      }
      el.textContent = out;
      if (out !== final) setTimeout(tick, 28);
    };
    tick();
  }

  function pick(id, focus, animate = true) {
    const p = P[id];
    $$(".pick", tabs).forEach(b => {
      const on = b.dataset.pick === id;
      b.setAttribute("aria-selected", on);
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    $("#pickerPanel").setAttribute("aria-labelledby", "pick-" + id);
    const img = $("#psImg");
    img.classList.add("swap");
    setTimeout(() => {
      img.src = p.images[0];
      img.className = (cls(p.images[0]).match(/"(.*)"/) || [, ""])[1];
      img.alt = shortName(p);
    }, reduceMotion ? 0 : 160);
    flapTo($("#psName"), shortName(p), animate);
    $("#psPrice").textContent = money(p.price);
    $("#psPoints").innerHTML = p.bullets.slice(0, 3).map(b => `<li>${check}<span>${b}</span></li>`).join("");
    $("#psAdd").dataset.add = id;
    $("#psAdd").setAttribute("aria-label", `Add ${shortName(p)} to bag, ${money(p.price)}`);
    $("#psMore").dataset.open = id;
    const kit = kits.find(k => k.productIds.includes(id));
    $("#psKit").innerHTML = kit
      ? `<span>Cheaper in the <strong>${kit.name}</strong>: save ${money(kit.saving)}.</span>
         <button data-add="${kit.id}">Add the kit, ${money(kit.price)}</button>`
      : "";
  }
  tabs.addEventListener("click", e => { const b = e.target.closest("[data-pick]"); if (b) pick(b.dataset.pick); });
  tabs.addEventListener("keydown", e => {
    const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    const all = $$(".pick", tabs);
    let i = all.findIndex(b => b.getAttribute("aria-selected") === "true");
    if (e.key in keys) i = (i + keys[e.key] + all.length) % all.length;
    else if (e.key === "Home") i = 0;
    else if (e.key === "End") i = all.length - 1;
    else return;
    e.preventDefault();
    pick(all[i].dataset.pick, true);
  });
  pick(picks[0][0], false, false);

  // Animated backgrounds (hero sky, flight routes): SMIL keeps running unless told,
  // so pause them for reduced motion and whenever their section is off screen.
  [["#sky", "body"]].forEach(([svgSel, secSel]) => {
    const svg = $(svgSel), sec = $(secSel);
    if (!svg || !svg.pauseAnimations) return;
    if (reduceMotion) { svg.pauseAnimations(); sec.classList.add("is-paused"); return; }
    // pause when the tab is hidden, to save battery
    document.addEventListener("visibilitychange", () => {
      document.hidden ? svg.pauseAnimations() : svg.unpauseAnimations();
      sec.classList.toggle("is-paused", document.hidden);
    });
  });

  /* ---------------- Kits ---------------- */
  const order = ["pack-light-kit", "safe-traveler-kit", "carry-on-kit", "organized-traveler-kit"];
  $("#kitGrid").innerHTML = order.map((id, i) => {
    const k = K[id];
    const featured = i === 0;
    return `<article class="kit${featured ? " featured" : ""}" aria-labelledby="k-${id}">
      <div class="kit-media n${k.parts.length}">${k.parts.map(p => `<div><img src="${p.images[0]}"${cls(p.images[0])} alt="${shortName(p)}" loading="lazy"></div>`).join("")}</div>
      <div class="kit-body">
        <h3 id="k-${id}">${k.name}</h3>
        <p class="blurb">${k.blurb}</p>
        <p class="contains">${k.parts.map(shortName).join(", ")}</p>
        <div class="kit-row">
          <div class="kit-price"><span class="price">${money(k.price)}</span><s aria-label="Separately ${money(k.separate)}">${money(k.separate)}</s><span class="save">Save ${money(k.saving)}</span></div>
          <button class="btn btn-primary" data-add="${id}">Add kit</button>
        </div>
      </div>
    </article>`;
  }).join("");

  /* ---------------- Product grid ---------------- */
  $("#productGrid").innerHTML = D.products.map(p => {
    const item = P[p.id];
    return `<article class="card" data-kind="${p.bundleOnly ? "addon" : "main"}">
      <button class="card-media" data-open="${p.id}" aria-label="View ${shortName(p)}">
        <img src="${item.images[0]}"${cls(item.images[0])} alt="" loading="lazy" width="600" height="600">
        ${p.bundleOnly ? '<span class="pill">Add-on</span>' : ""}
      </button>
      <div class="card-body">
        <h3>${shortName(p)}</h3>
        <p class="problem">${p.problem}</p>
        <div class="card-row">
          <span class="price">${money(p.price)}</span>
          <button class="add-sm" data-add="${p.id}" aria-label="Add ${shortName(p)} to bag">Add</button>
        </div>
      </div>
    </article>`;
  }).join("");

  $$(".chip").forEach(chip => chip.addEventListener("click", () => {
    const f = chip.dataset.filter;
    $$(".chip").forEach(c => { const on = c === chip; c.classList.toggle("is-on", on); c.setAttribute("aria-pressed", on); });
    $$("#productGrid .card").forEach(card => { card.hidden = f !== "all" && card.dataset.kind !== f; });
  }));

  /* ---------------- Product dialog ---------------- */
  const pdp = $("#pdp");
  function openProduct(id) {
    const p = P[id];
    const kit = kits.find(k => k.productIds.includes(id));
    $("#pdpBody").innerHTML = `
      <div class="pdp-gallery">
        <div class="pdp-main"><img id="pdpImg" src="${p.images[0]}"${cls(p.images[0])} alt="${shortName(p)}"></div>
        ${p.images.length > 1 ? `<div class="thumbs" role="group" aria-label="Product photos">${p.images.map((src, i) =>
          `<button data-thumb="${src}" aria-label="Photo ${i + 1}" aria-current="${i === 0}"><img src="${src}"${cls(src)} alt=""></button>`).join("")}</div>` : ""}
      </div>
      <div class="pdp-info">
        <button class="icon-btn" data-close aria-label="Close">${closeIcon}</button>
        <h2 id="pdpTitle">${p.name}</h2>
        <p class="pdp-problem">Fixes: ${p.problem.charAt(0).toLowerCase() + p.problem.slice(1)}</p>
        <div class="pdp-price">${money(p.price)}</div>
        ${(() => {
          const rs = (window.REVIEWS || []).filter(r => r.productId === id);
          if (!rs.length) return "";
          const avg = rs.reduce((t, r) => t + r.rating, 0) / rs.length;
          return `<a class="pdp-reviews" href="reviews.html?product=${id}">Rated ${avg.toFixed(1)} out of 5 from ${rs.length} review${rs.length === 1 ? "" : "s"}</a>`;
        })()}
        <ul>${p.bullets.map(b => `<li>${check}<span>${b}</span></li>`).join("")}</ul>
        <button class="btn btn-primary" data-add="${id}">Add to bag</button>
        ${kit ? `<div class="pdp-kit">
          <strong>Also in the ${kit.name}</strong>
          <p>${kit.parts.map(shortName).join(", ")}</p>
          <div class="kit-row"><div class="kit-price"><span class="price">${money(kit.price)}</span><span class="save">Save ${money(kit.saving)}</span></div>
          <button class="btn btn-quiet" data-add="${kit.id}">Add kit instead</button></div>
        </div>` : ""}
      </div>`;
    if (!pdp.open) pdp.showModal();
    if (location.hash !== "#product/" + id) history.replaceState(null, "", "#product/" + id);
  }
  pdp.addEventListener("close", () => {
    if (location.hash.startsWith("#product/")) history.replaceState(null, "", location.pathname + location.search);
  });
  const fromHash = () => {
    if (location.hash === "#bag") { history.replaceState(null, "", location.pathname + location.search); $("#bag").showModal(); return; }
    const m = location.hash.match(/^#product\/([\w-]+)$/);
    if (m && P[m[1]]) openProduct(m[1]);
  };
  addEventListener("hashchange", fromHash);

  /* ---------------- Toast ---------------- */
  let tt;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(tt);
    tt = setTimeout(() => t.classList.remove("show"), 2200);
  }

  /* ---------------- Events ---------------- */
  const drawer = $("#bag");
  $("#bagOpen").addEventListener("click", () => drawer.showModal());

  document.addEventListener("click", e => {
    const t = e.target.closest("[data-add],[data-open],[data-close],[data-qty],[data-swap],[data-thumb]");
    if (!t) return;
    if (t.dataset.add) {
      add(t.dataset.add);
      if (t.classList.contains("board-add") || t.classList.contains("add-sm")) {
        const label = t.textContent;
        t.classList.add("added"); t.textContent = "Added";
        setTimeout(() => { t.classList.remove("added"); t.textContent = label; }, 1400);
      }
    } else if (t.dataset.open) {
      openProduct(t.dataset.open);
    } else if (t.hasAttribute("data-close")) {
      t.closest("dialog")?.close();
    } else if (t.dataset.qty) {
      const l = bag.find(x => x.id === t.dataset.qty);
      setQty(t.dataset.qty, l.qty + +t.dataset.d);
    } else if (t.dataset.swap) {
      const k = K[t.dataset.swap];
      bag = bag.filter(l => !k.productIds.includes(l.id));
      bag.push({ id: k.id, qty: 1 });
      save(); renderBag(); toast(`Switched to the ${k.name}`);
    } else if (t.dataset.thumb) {
      const im = $("#pdpImg"); im.src = t.dataset.thumb; im.className = (cls(t.dataset.thumb).match(/"(.*)"/) || [, ""])[1];
      $$(".thumbs button").forEach(b => b.setAttribute("aria-current", b === t));
    }
  });

  // Click on the backdrop closes either dialog.
  [drawer, pdp].forEach(d => d.addEventListener("click", e => { if (e.target === d) d.close(); }));

  const top = $(".top");
  const hero = $(".hero");
  const onScroll = () => {
    top.classList.toggle("is-scrolled", scrollY > 8);
    // the plane only flies over the opening screen
    document.body.classList.toggle("past-hero", scrollY > hero.offsetHeight * 0.6);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  $("#year").textContent = new Date().getFullYear();
  renderBag();
  fromHash();
})();
