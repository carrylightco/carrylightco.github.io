(() => {
  const D = window.STORE_DATA;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const money = n => "$" + n.toFixed(2);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Local images (product shots live in img/). Extra angles where we have them.
  const imagesFor = id => [1, 2, 3].map(i => `img/${id}${i > 1 ? "-" + i : ""}.webp`);
  // Every photo fills its frame edge to edge (square shots, so nothing important is cropped).
  const cls = () => ' class="full"';
  const P = Object.fromEntries(D.products.map(p => [p.id, { ...p, images: imagesFor(p.id) }]));
  const lookup = id => P[id];
  const pairOf = id => P[(D.pairs || {})[id]];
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
    window.track && window.track("AddToCart", { content_ids: [id], content_type: "product", value: lookup(id).price * qty, currency: "USD" });
  }
  function setQty(id, qty) {
    bag = qty <= 0 ? bag.filter(l => l.id !== id) : bag.map(l => (l.id === id ? { ...l, qty } : l));
    save(); renderBag();
  }

  // Suggest the natural partner of something already in the bag.
  function bagSuggestion() {
    for (const l of bag) {
      const p = pairOf(l.id);
      if (p && !bag.some(x => x.id === p.id)) return p;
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
      body.innerHTML = `<div class="empty"><p>Your bag is empty</p><p>Start with whatever goes wrong most on your trips.</p><a class="btn btn-primary" href="#fixes" data-close>Find your fix</a></div>`;
      foot.innerHTML = "";
      return;
    }
    body.innerHTML = bag.map(l => {
      const item = lookup(l.id);
      const img = item.images[0];
      return `<div class="line">
        <div class="line-img"><img src="${img}"${cls(img)} alt="" loading="lazy"></div>
        <div>
          <h3>${item.name}</h3>
          <div class="meta">${money(item.price)} each</div>
          <div class="qty" role="group" aria-label="Quantity for ${item.name}">
            <button data-qty="${l.id}" data-d="-1" aria-label="Remove one">&minus;</button>
            <span>${l.qty}</span>
            <button data-qty="${l.id}" data-d="1" aria-label="Add one">+</button>
          </div>
        </div>
        <div class="price">${money(item.price * l.qty)}</div>
      </div>`;
    }).join("");

    const s = bagSuggestion();
    const upsell = s
      ? `<div class="upsell"><span>Goes well with it: the ${shortName(s).toLowerCase()}, ${money(s.price)}.</span><button data-add="${s.id}">Add</button></div>`
      : "";
    const goal = D.freeShippingAt || 35, left = goal - total();
    const ship = `<div class="ship-bar${left <= 0 ? " is-done" : ""}">
        <p>${left > 0 ? `You're <strong>${money(left)}</strong> away from free shipping.` : "Your order ships free."}</p>
        <div class="ship-track" role="progressbar" aria-label="Progress to free shipping" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(goal, total()).toFixed(2)}"><span style="width:${Math.min(100, total() / goal * 100).toFixed(1)}%"></span></div>
      </div>`;
    foot.innerHTML = `${ship}${upsell}
      <div class="sum"><span>Subtotal</span><span class="num">${money(total())}</span></div>
      <p class="note">Shipping and tax are worked out at checkout.</p>
      ${checkoutUrl() ? `<a class="btn btn-primary" id="checkoutBtn" href="${checkoutUrl()}">Check out securely</a>` : `<button class="btn" disabled>Checkout opens at launch</button>`}`;
  }

  // Shopify cart permalink: https://<store>.myshopify.com/cart/<variantId>:<qty>,... sends the whole bag straight to Shopify checkout.
  function checkoutUrl() {
    const cfg = window.SHOP_CONFIG || {};
    if (!cfg.shopifyDomain || !bag.length) return "";
    const parts = bag.map(l => [(cfg.variants || {})[l.id], l.qty]);
    if (parts.some(([v]) => !v)) return "";   // a product isn't mapped yet: keep checkout off rather than drop it from the order
    return `https://${cfg.shopifyDomain.replace(/^https?:\/\//, "").replace(/\/$/, "")}/cart/${parts.map(([v, q]) => `${v}:${q}`).join(",")}?ref=carry-light-site`;
  }

  /* ---------------- Problem picker ---------------- */
  const picks = [
    ["packing-cubes", "My suitcase won't close"],
    ["silicone-bottles", "My shampoo leaked again"],
    ["luggage-scale", "I paid an overweight bag fee"],
    ["dopp-kit", "My toiletries are everywhere"],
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
    const pair = pairOf(id);
    $("#psKit").innerHTML = pair
      ? `<span>Goes well with the <strong>${shortName(pair).toLowerCase()}</strong>.</span>
         <button data-add="${pair.id}">Add it too, ${money(pair.price)}</button>`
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

  /* ---------------- Product grid ---------------- */
  $("#productGrid").innerHTML = D.products.map(p => {
    const item = P[p.id];
    const trips = Object.keys(D.trips || {}).filter(t => D.trips[t].includes(p.id));
    return `<article class="card" data-kind="${p.price < 15 ? "addon" : "main"}" data-trips="${trips.join(" ")}">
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
    $$("#productGrid .card").forEach(card => {
      card.hidden = !(f === "all" || card.dataset.kind === f || card.dataset.trips.split(" ").includes(f));
    });
  }));

  /* ---------------- Product dialog ---------------- */
  const pdp = $("#pdp");
  // Short silent demo loop (cut from our AI-generated ad footage), labelled as such; photos show the real product.
  const videoTag = (src, p) => `<figure class="pdp-video">
      <video src="${src}.mp4" poster="${src}.jpg" muted loop playsinline preload="metadata" ${reduceMotion ? "controls" : "autoplay"} aria-label="${shortName(p)} in use"></video>
      <figcaption>Demo clip, AI-generated. The photos show the actual product.</figcaption>
    </figure>`;
  function openProduct(id) {
    const p = P[id];
    const pair = pairOf(id);
    const vid = `media/demo/${id}`;
    const related = [...new Set(Object.values(D.trips || {}).filter(list => list.includes(id)).flat())]
      .filter(x => x !== id && x !== (pair && pair.id)).slice(0, 3).map(x => P[x]);
    $("#pdpBody").innerHTML = `
      <div class="pdp-gallery">
        <div class="pdp-main" id="pdpMain">${videoTag(vid, p)}</div>
        <div class="thumbs" role="group" aria-label="Product video and photos">
          <button data-video="${vid}" aria-label="Video of it in use" aria-current="true"><img src="${vid}.jpg" alt=""><span class="play" aria-hidden="true"></span></button>
          ${p.images.map((src, i) =>
          `<button data-thumb="${src}" aria-label="Photo ${i + 1}" aria-current="false"><img src="${src}"${cls(src)} alt=""></button>`).join("")}
        </div>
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
        <ul class="pdp-trust" aria-label="Shipping and returns">
          <li>Free US shipping over $${D.freeShippingAt || 35}, otherwise $4.99</li>
          <li>Arrives in 8&ndash;18 business days, with tracking</li>
          <li>30-day returns. <a href="https://${(window.SHOP_CONFIG || {}).shopifyDomain}/policies/refund-policy" target="_blank" rel="noopener">Read the policy</a></li>
          <li>Secure checkout by Shopify</li>
        </ul>
        ${pair ? `<div class="pdp-kit">
          <strong>Goes well with it</strong>
          <p>${pair.name}: ${pair.problem.charAt(0).toLowerCase() + pair.problem.slice(1)}</p>
          <div class="kit-row"><div class="kit-price"><span class="price">${money(pair.price)}</span></div>
          <button class="btn btn-quiet" data-add="${pair.id}">Add to bag</button></div>
        </div>` : ""}
        ${related.length ? `<div class="pdp-more">
          <strong>Also for this kind of trip</strong>
          <div class="more-row">${related.map(r => `<button class="more-card" data-open="${r.id}">
            <img src="${r.images[0]}" alt="" loading="lazy"><span>${shortName(r)}</span><span class="price">${money(r.price)}</span></button>`).join("")}</div>
        </div>` : ""}
      </div>`;
    if (!pdp.open) pdp.showModal();
    requestAnimationFrame(() => { const info = $(".pdp-info", pdp); if (info) info.scrollTop = 0; $("#pdpBody").scrollTop = 0; });
    window.track && window.track("ViewContent", { content_ids: [id], content_type: "product", value: p.price, currency: "USD" });
    if (location.hash !== "#product/" + id) history.replaceState(null, "", "#product/" + id);
  }
  pdp.addEventListener("close", () => {
    $$("video", pdp).forEach(v => v.pause());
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
    if (e.target.closest("#checkoutBtn")) window.track && window.track("InitiateCheckout", { value: total(), currency: "USD", num_items: count() });
    const t = e.target.closest("[data-add],[data-open],[data-close],[data-qty],[data-thumb],[data-video]");
    if (!t) return;
    if (t.dataset.add) {
      add(t.dataset.add);
      // Show the bag straight away so the shopper sees the item and the checkout button.
      if (!drawer.open) drawer.showModal();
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
    } else if (t.dataset.thumb) {
      $("#pdpMain").innerHTML = `<img id="pdpImg" src="${t.dataset.thumb}" class="full" alt="${$("#pdpTitle").textContent}">`;
      $$(".thumbs button").forEach(b => b.setAttribute("aria-current", b === t));
    } else if (t.dataset.video) {
      const id = t.dataset.video.split("/").pop();
      $("#pdpMain").innerHTML = videoTag(t.dataset.video, P[id]);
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
    const past = scrollY > hero.offsetHeight * 0.6;
    document.body.classList.toggle("past-hero", past);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  $("#year").textContent = new Date().getFullYear();
  renderBag();
  fromHash();
})();
