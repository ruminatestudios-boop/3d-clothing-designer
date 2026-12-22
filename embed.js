/* Clothing designer for Shopify. Paste into a Custom Liquid section:
   <script src="https://YOUR-SITE/designer/embed.js" data-product="product-handle" data-garment="tee"></script>
   Both settings are optional on a product page. Sizes, price and cart are the shop's own. */
(() => {
  const tag = document.currentScript; if (!tag) return;
  const page = new URL("./", tag.src).href, origin = new URL(page).origin, shop = window.Shopify || {}, root = shop.routes?.root || "/";
  const handle = (tag.dataset.product || decodeURIComponent(location.pathname.match(/\/products\/([^/?#]+)/)?.[1] || "")).trim();
  const guess = (h) => (/hood/i.test(h) ? "hoodie" : /sweat|crew|jumper/i.test(h) ? "sweat" : /shorts/i.test(h) ? "shorts" : /tee|t-?shirt/i.test(h) ? "tee" : "");
  const garments = (tag.dataset.garment || guess(handle)).split(",").map((g) => g.trim().toLowerCase()).filter(Boolean);

  const frame = document.createElement("iframe");
  frame.src = `${page}?embed=1`; frame.title = "Design your own"; frame.style.cssText = "display:block;width:100%;border:0;background:#fff";
  const fit = () => { frame.style.height = `${frame.clientWidth > 860 ? 760 : Math.min(820, Math.max(560, Math.round(innerHeight * 0.88)))}px`; };
  tag.after(frame); fit(); new ResizeObserver(fit).observe(frame);
  const tell = (m) => frame.contentWindow?.postMessage(m, origin);

  const money = (cents) => { try { return new Intl.NumberFormat(shop.locale || undefined, { style: "currency", currency: shop.currency?.active }).format(cents / 100); } catch { return (cents / 100).toFixed(2); } };
  const product = handle ? fetch(`${root}products/${encodeURIComponent(handle)}.js`).then((r) => { if (!r.ok) throw new Error(`no product called "${handle}"`); return r.json(); }).catch((e) => { console.warn("Clothing designer: the Add to cart button is off,", e.message); return null; }) : Promise.resolve(null);

  async function add({ id, props, files }) {
    const p = await product; if (!p?.variants.some((v) => v.id === id)) throw new Error("That size isn't available.");
    const form = new FormData(); form.append("id", id); form.append("quantity", "1");
    for (const [k, v] of props) form.append(`properties[${k}]`, v);
    for (const [k, bytes, name, type] of files) form.append(`properties[${k}]`, new Blob([bytes], { type }), name);
    const r = await fetch(`${root}cart/add.js`, { method: "POST", headers: { Accept: "application/json" }, body: form }), line = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(line.description || line.message || "Couldn't add it to the cart. Please try again.");
    // Shopify can add the item even when an upload fails, and an order without its artwork can't be made
    if (files.some(([k]) => !/^(https?:)?\/\//.test(line.properties?.[k] || ""))) {
      const undo = line.key && await fetch(`${root}cart/change.js`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: line.key, quantity: 0 }) }).catch(() => null);
      throw new Error(undo?.ok ? "Your artwork didn't upload, so nothing was added. Please try again." : "Your artwork didn't upload. Please remove the item from your cart and try again.");
    }
    document.dispatchEvent(new CustomEvent("clothing-designer:added", { detail: line }));
  }

  addEventListener("message", async (e) => {
    if (e.source !== frame.contentWindow || e.origin !== origin) return; const m = e.data || {};
    if (m.type === "designer:ready") {
      tell({ type: "designer:start", garments }); const p = await product;
      if (p) tell({ type: "designer:product", choose: p.options?.length === 1 ? p.options[0].name || "Size" : "Choose", variants: p.variants.map((v) => ({ id: v.id, title: v.title, price: money(v.price), available: v.available })) });
    } else if (m.type === "designer:add") {
      try { await add(m); tell({ type: "designer:added" }); } catch (err) { tell({ type: "designer:failed", message: err instanceof TypeError ? "Couldn't reach the shop. Please try again." : err.message }); }
    } else if (m.type === "designer:cart") location.href = `${root}cart`;
  });
})();
