// Carry Light Co. — live visitor signal for the owner's dashboard (/live/).
// Sends only: a random ID for this tab, the page or product being viewed, what is in the bag,
// where the visit came from (Facebook / Instagram / Google / Direct / Other) and the device type.
// No names, emails, addresses or payment details. Skipped for Do Not Track, bots and the owner.
(function () {
  var DB = "https://carry-light-live-default-rtdb.firebaseio.com";
  var realTrack = window.track || function () {};
  try {
    if (navigator.doNotTrack === "1" || navigator.webdriver || localStorage.getItem("clc-live-off")) return;
    if (/bot|crawl|spider|preview|headless|lighthouse/i.test(navigator.userAgent)) return;
  } catch (e) { return; }

  function store(s, k, make) { try { var v = s.getItem(k); if (!v) { v = String(make()); s.setItem(k, v); } return v; } catch (e) { return String(make()); } }
  var sid = store(sessionStorage, "clc-live-sid", function () { return Math.random().toString(16).slice(2, 10) + Math.random().toString(16).slice(2, 6); });
  var started = +store(sessionStorage, "clc-live-start", Date.now);
  var source = store(sessionStorage, "clc-live-src", function () {
    var q = location.search.toLowerCase(), r = (document.referrer || "").toLowerCase();
    var hit = function (w) { return q.indexOf("utm_source=" + w) > -1 || new RegExp("//[^/]*" + w).test(r); };
    if (hit("instagram") || hit("ig")) return "Instagram";
    if (hit("facebook") || hit("fb") || q.indexOf("fbclid=") > -1) return "Facebook";
    if (hit("google")) return "Google";
    if (hit("tiktok")) return "TikTok";
    if (!r || r.indexOf(location.host) > -1) return "Direct";
    return "Other";
  });
  var device = /ipad|tablet/i.test(navigator.userAgent) ? "Tablet" : /mobi|iphone|android/i.test(navigator.userAgent) ? "Phone" : "Computer";
  var day = function () { try { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } };

  function send(method, path, body) {
    try { fetch(DB + "/" + path + ".json", { method: method, body: body === undefined ? undefined : JSON.stringify(body), keepalive: true }).catch(function () {}); } catch (e) {}
  }
  var bump = function (path) { send("PUT", "days/" + day() + "/" + path, { ".sv": { increment: 1 } }); };
  var event = function (e) { e.t = { ".sv": "timestamp" }; e.sid = sid; send("POST", "events", e); };

  // Count each browser once a day for "visitors", "viewed a product" and "added to bag".
  function oncePerDay(flag) {
    try {
      var d = day(), s = JSON.parse(localStorage.getItem("clc-live-day") || "{}");
      if (s.d !== d) s = { d: d };
      if (s[flag]) return false;
      s[flag] = 1; localStorage.setItem("clc-live-day", JSON.stringify(s)); return true;
    } catch (e) { return false; }
  }

  function page() {
    var m = location.hash.match(/^#product\/([\w-]{1,24})$/);
    if (m) return m[1];
    return /reviews\.html/.test(location.pathname) ? "reviews" : "home";
  }
  function bag() {
    var out = {}, n = 0;
    try { (JSON.parse(localStorage.getItem("clc-bag-v1")) || []).forEach(function (l) { if (l && /^[\w-]{1,24}$/.test(l.id) && l.qty >= 1 && n++ < 12) out[l.id] = Math.min(99, Math.floor(l.qty)); }); } catch (e) {}
    return out;
  }

  var last = "", lastMinute = 0;
  function beat(force) {
    if (document.visibilityState !== "visible") return;
    var state = { page: page(), bag: bag() }, key = JSON.stringify(state);
    if (!force && key === last) return;
    last = key;
    var body = { t: { ".sv": "timestamp" }, started: started, page: state.page, source: source, device: device };
    if (Object.keys(state.bag).length) body.bag = state.bag;
    send("PUT", "live/" + sid, body);
    var m = Math.floor(Date.now() / 60000);
    if (m !== lastMinute) { lastMinute = m; send("PUT", "minutes/" + m + "/" + sid, true); }
  }

  if (oncePerDay("visit")) { bump("visitors"); bump("sources/" + source); event({ kind: "join", source: source }); }
  beat(true);
  setInterval(function () { beat(false); }, 2000);    // page or bag changed
  setInterval(function () { beat(true); }, 20000);    // still here
  addEventListener("pageshow", function () { beat(true); });
  document.addEventListener("visibilitychange", function () { beat(true); });
  addEventListener("pagehide", function () { send("DELETE", "live/" + sid); });

  // The site already reports these to the Meta pixel through window.track; listen in on the same calls.
  window.track = function (name, data) {
    try {
      var id = data && data.content_ids && data.content_ids[0];
      if (name === "ViewContent" && id) { bump("products/" + id + "/views"); if (oncePerDay("viewed")) bump("viewed"); }
      else if (name === "AddToCart" && id) { bump("products/" + id + "/adds"); if (oncePerDay("added")) bump("added"); event({ kind: "add", pid: id }); }
      else if (name === "InitiateCheckout") { bump("checkouts"); event({ kind: "checkout", value: +(data && data.value) || 0 }); }
    } catch (e) {}
    return realTrack.apply(this, arguments);
  };
})();
