// Carry Light Co. — checkout + tracking settings.
// The website stays yours; Shopify only runs checkout, payments and orders (works on any Shopify plan, incl. Starter).
//
// 1. shopifyDomain: your store's myshopify address, e.g. "carry-light-co.myshopify.com" (no https://).
// 2. variants: each product's Shopify *variant* ID (a long number). After importing products_import.csv,
//    open a product in Shopify Admin and copy the number at the end of the URL when you click its variant,
//    or ask Claude to fill these in automatically.
// 3. metaPixelId: from Meta Events Manager (optional, but needed to optimise ads for purchases).
//
// Until shopifyDomain AND every variant in the bag are filled in, the checkout button stays switched off.
window.SHOP_CONFIG = {
  shopifyDomain: "5mruzp-s7.myshopify.com",
  metaPixelId: "1948522159861246",
  variants: {
    "packing-cubes": "58524512977079",
    "dopp-kit": "58524511928503",
    "door-lock": "58524512911543",
    "tech-pouch": "58524512616631",
    "silicone-bottles": "58524512452791",
    "laundry-bag": "58524513271991",
    "luggage-scale": "58524511240375",
    "cup-holder": "58524511764663",
    "add-a-bag-strap": "58524511305911",
    "clothesline": "58524511142071"
  }
};

// Meta Pixel: loads only when an ID is set. window.track(event, data) is a no-op otherwise.
(function () {
  const id = window.SHOP_CONFIG.metaPixelId;
  window.track = function () {};
  if (!id) return;
  !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0;
    t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  window.fbq('init', id);
  window.fbq('track', 'PageView');
  window.track = function (event, data) { try { window.fbq('track', event, data || {}); } catch (e) {} };
})();
