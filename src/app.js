/* ---------- what can be changed on each product ---------- */
const spot = (label, look, text = "", colour = "#17181a", more = {}) => ({ label, look, text, colour, logo: null, size: 0.5, x: 0, y: 0.12, ...more });
const topSpots = (ink, front = {}) => ({ front: spot("Front", 0, "YOUR BRAND", ink, { size: 0.5, y: 0.2, ...front }), backPrint: spot("Back", Math.PI, "", ink, { size: 0.75, y: 0.06 }), leftPrint: spot("Left sleeve", 1.35, "", ink, { size: 0.45, y: 0 }), rightPrint: spot("Right sleeve", -1.35, "", ink, { size: 0.45, y: 0 }) });
const PRODUCTS = {
  tee: { name: "Classic T-Shirt", tab: "T-Shirt", build: () => buildTop("tee"), centre: -0.26, far: 6.5, parts: { body: "Body", leftSleeve: "Left sleeve", rightSleeve: "Right sleeve", trim: "Collar" }, base: "#efeee9", spots: topSpots("#17181a") },
  sweat: { name: "Sweatshirt", tab: "Sweatshirt", build: () => buildTop("sweat"), centre: -0.2, far: 6.5, parts: { body: "Body", leftSleeve: "Left sleeve", rightSleeve: "Right sleeve", trim: "Collar", ribs: "Cuffs and hem" }, base: "#1f3b30", spots: topSpots("#ffffff") },
  hoodie: { name: "Heavyweight Hoodie", tab: "Hoodie", build: () => buildTop("hoodie"), centre: 0.34, far: 8.3, parts: { body: "Body", hood: "Hood", leftSleeve: "Left sleeve", rightSleeve: "Right sleeve", pocket: "Pocket", ribs: "Cuffs and hem", trim: "Hood edge", cords: "Cords" }, base: "#17181a", own: { cords: "#ffffff" }, spots: topSpots("#ffffff", { size: 0.5, y: -0.02 }) },
  shorts: { name: "Fight Shorts", tab: "Fight Shorts", build: buildShorts, centre: 0, far: 8.6, shiny: true, parts: { leftLeg: "Left leg", rightLeg: "Right leg", back: "Back", sides: "Side panels", band: "Waistband", trim: "Trim" }, base: "#111214", own: { trim: "#c9a227", sides: "#ba2025" },
    spots: { words: spot("Front", 0, "MUAY THAI", "#f5f3ee"), backWords: spot("Back", Math.PI, "", "#f5f3ee"), badge: spot("Sides", Math.PI / 2, "YOUR GYM", "#f5f3ee"), label: spot("Waistband", 0, "YOUR BRAND", "#e3c04a") } },
};
const COLOURS = [["#17181a", "Black"], ["#ffffff", "White"], ["#efeee9", "Off white"], ["#b9bcc0", "Ash grey"], ["#4b4f55", "Charcoal"], ["#1f2a44", "Navy"], ["#1f3b30", "Racing green"], ["#a9c0dd", "Sky blue"], ["#8f9a7d", "Sage"], ["#7a5c45", "Brown"], ["#e58ba3", "Pink"], ["#ba2025", "Red"]];
const framed = (() => { try { return self.self !== self.top; } catch { return true; } })(), inShop = framed && new URLSearchParams(location.search).has("embed");
const fresh = (k) => { const P = PRODUCTS[k]; const s = structuredClone(P.spots); if (inShop) for (const x of Object.values(s)) x.text = ""; // nobody should order our example words
  return { c: Object.fromEntries(Object.keys(P.parts).map((p) => [p, P.own?.[p] || P.base])), s, shiny: Boolean(P.shiny) }; };
const design = Object.fromEntries(Object.keys(PRODUCTS).map((k) => [k, fresh(k)]));
let garments = Object.keys(PRODUCTS), now = "tee", part = "all", place = "front";

/* ---------- scene ---------- */
const $ = (id) => document.getElementById(id), stage = $("stage"), canvas = $("view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.38;
for (const [c, i, ...p] of [["#ffffff", 2.1, 5, 4.5, 4], ["#ffffff", 0.5, -5, 1, 5], ["#ffffff", 1.9, -5, 4, -5]]) { const l = new THREE.DirectionalLight(c, i); l.position.set(...p); scene.add(l); }
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, enablePan: false, minPolarAngle: 0.7, maxPolarAngle: 2.1, autoRotateSpeed: 1.3 });
const texture = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const RIB = texture(32, 2, (g) => { for (let i = 0; i < 32; i++) { const v = Math.round(128 + 127 * Math.sin((i / 32) * 2 * Math.PI)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i, 0, 1, 2); } });
const KNIT = texture(256, 256, (g) => { const d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = 118 + ((hash(i, 3, 7) * 40) | 0) + ((i >> 2) % 4 < 2 ? 8 : 0); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); });

const made = {};
function make(k) {
  if (made[k]) return made[k];
  const P = PRODUCTS[k], built = P.build(), group = new THREE.Group(), mats = {}, art = {}, top = k !== "shorts"; group.position.y = -P.centre;
  const mat = (name, rib) => (mats[name + (rib ? "~" : "")] ||= new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, sheenRoughness: 0.4, roughness: 0.93, bumpMap: top ? (rib ? RIB : KNIT) : null, bumpScale: rib ? 1.8 : 0.5 }));
  for (const x of built.pieces) { const m = new THREE.Mesh(x.geometry, mat(x.part, x.rib)); m.userData.part = x.part === "seam" ? "pocket" : x.part; group.add(m); }
  for (const x of built.prints) {
    const [w, h, draw] = SHORT_ART[x.spot] || [1536, 1536, freeform];
    const a = (art[x.spot] ||= (() => { const c = document.createElement("canvas"); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, t, draw, m: new THREE.MeshPhysicalMaterial({ map: t, transparent: true, alphaTest: 0.04, depthWrite: false, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }) }; })());
    const m = new THREE.Mesh(x.geometry, a.m); m.userData.spot = x.spot; m.renderOrder = 2; group.add(m);
  }
  return (made[k] = { group, mats, art });
}
let need = true, flash = 0, aim = null;
function paint(only) {
  const { mats, art } = make(now), d = design[now];
  for (const key in mats) {
    const name = key.replace("~", ""), m = mats[key], seam = name === "seam"; m.color.set(d.c[seam ? "pocket" : name]); if (seam) isDark(d.c.pocket) ? m.color.lerp(new THREE.Color("#ffffff"), 0.07) : m.color.multiplyScalar(0.55);
    if (now === "shorts") { const matte = !d.shiny || name === "sides" || name === "band"; m.roughness = matte ? 0.9 : 0.4; m.clearcoat = matte ? 0 : 0.12; m.clearcoatRoughness = 0.5; }
    m.sheen = 0.1; m.sheenColor.copy(m.color).lerp(new THREE.Color("#ffffff"), 0.12);
  }
  for (const k in art) if (!only || only === k) { const a = art[k], g = a.c.getContext("2d"); g.clearRect(0, 0, a.c.width, a.c.height); a.draw(g, a.c, { ...d.s[k], text: d.s[k].text.trim() }); a.t.needsUpdate = true; }
  need = true;
}

/* ---------- controls ---------- */
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const chip = (label, on, go) => { const b = el("button", { type: "button", textContent: label, onclick: go }); b.setAttribute("aria-pressed", on); return b; };
const dots = (box, value, go) => box.replaceChildren(...COLOURS.map(([c, name]) => { const b = el("button", { type: "button", title: name, ariaLabel: name, onclick: () => go(c) }); b.style.setProperty("--c", c); b.setAttribute("aria-pressed", c === value); return b; }));
const colourOf = () => design[now].c[part === "all" ? Object.keys(PRODUCTS[now].parts)[0] : part];
function setColour(c) { const d = design[now]; if (part === "all") for (const p in d.c) { if (p !== "cords") d.c[p] = c; } else d.c[part] = c;
  // words left in plain black or white stay readable when the cloth behind them changes
  if (d.c.body && (part === "all" || part === "body")) for (const k of ["front", "backPrint"]) flip(d.s[k], c); if (d.c.body) for (const [k, p] of [["leftPrint", "leftSleeve"], ["rightPrint", "rightSleeve"]]) if (part === "all" || part === p) flip(d.s[k], c);
  paint();
}
const flip = (s, cloth) => { if (["#17181a", "#ffffff"].includes(s.colour)) s.colour = isDark(cloth) ? "#ffffff" : "#17181a"; };
function show() {
  const P = PRODUCTS[now], d = design[now], s = d.s[place];
  $("tabs").replaceChildren(...garments.map((k) => chip(PRODUCTS[k].tab, k === now, () => open(k))));
  $("name").textContent = P.name;
  $("parts").replaceChildren(...[["all", "Whole garment"], ...Object.entries(P.parts)].map(([k, l]) => chip(l, k === part, () => { part = k; flash = 1; show(); })));
  dots($("colours"), colourOf(), (c) => { setColour(c); show(); }); $("any").value = colourOf(); $("colourname").textContent = COLOURS.find(([c]) => c === colourOf())?.[1] || "Custom";
  $("places").replaceChildren(...Object.entries(d.s).map(([k, x]) => chip(x.label, k === place, () => { place = k; aim = x.look; show(); })));
  $("text").value = s.text; $("text").maxLength = now === "shorts" ? 14 : 22; dots($("inks"), s.colour, (c) => { s.colour = c; paint(place); show(); }); $("ink").value = s.colour;
  $("clear").hidden = !s.logo; $("upmsg").textContent = "";
  $("move").hidden = now === "shorts" || !(s.logo || s.text.trim()); for (const k of ["size", "x", "y"]) $(k).value = s[k]; $("shinyrow").hidden = !P.shiny; $("shiny").checked = d.shiny;
}
function frame() { const w = stage.clientWidth, h = stage.clientHeight; camera.aspect = w / h; camera.updateProjectionMatrix(); const far = PRODUCTS[now].far * Math.max(1, 1.12 / camera.aspect); controls.minDistance = far * 0.55; controls.maxDistance = far * 1.3; camera.position.setLength(far); need = true; }
function open(k) {
  $("wait").hidden = Boolean(made[k]);
  const go = () => { if (made[now]) scene.remove(made[now].group); now = k; part = "all"; place = Object.keys(design[k].s)[0]; scene.add(make(k).group); paint(); show(); frame(); aim = 0.3; $("wait").hidden = true; };
  made[k] ? go() : setTimeout(go, 40); // lets "Loading" show first
}
$("any").oninput = (e) => { setColour(e.target.value); $("colourname").textContent = "Custom"; }; $("ink").oninput = (e) => { design[now].s[place].colour = e.target.value; paint(place); };
$("any").onchange = $("ink").onchange = show;
$("text").oninput = (e) => { const s = design[now].s[place], had = $("move").hidden; s.text = now === "shorts" ? e.target.value.toUpperCase() : e.target.value; if (now === "shorts" && place !== "label") s.logo = null; paint(place); if (had !== !(s.logo || s.text.trim())) $("move").hidden = now === "shorts" || !(s.logo || s.text.trim()); $("clear").hidden = !s.logo; };
for (const k of ["size", "x", "y"]) $(k).oninput = (e) => { design[now].s[place][k] = Number(e.target.value); paint(place); };
$("shiny").onchange = (e) => { design[now].shiny = e.target.checked; paint(); };
function setLogo(s, logo, file = null) { s.file = file; if (!s.logo && logo && s.text === "YOUR BRAND" && now !== "shorts") s.text = ""; s.logo = logo; paint(); show(); }
$("file").onchange = (e) => { const f = e.target.files[0], s = design[now].s[place]; e.target.value = ""; if (!f) return; if (f.size > 19e6) { $("upmsg").textContent = "That picture is too big. Use one under 19 MB."; return; } const r = new FileReader(); r.onload = () => { const i = new Image(); i.onload = () => setLogo(s, i, f); i.onerror = () => { $("upmsg").textContent = "Couldn't open that picture. Try a PNG or JPG."; }; i.src = r.result; }; r.readAsDataURL(f); };
$("clear").onclick = () => setLogo(design[now].s[place], null);
$("reset").onclick = () => { design[now] = fresh(now); part = "all"; paint(); show(); };
$("save").hidden = framed; // a page shown inside another can't start a download
/** A picture of the design as it stands, or from a set angle. */
function picture(angle, type = "image/png") {
  const from = camera.position.clone(), turn = camera.quaternion.clone();
  if (angle !== undefined) { camera.position.setFromSphericalCoords(PRODUCTS[now].far * Math.max(1, 1.12 / camera.aspect), 1.46, angle); camera.lookAt(0, 0, 0); }
  renderer.render(scene, camera); const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height;
  const g = c.getContext("2d"); g.fillStyle = "#f5f5f5"; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas, 0, 0);
  camera.position.copy(from); camera.quaternion.copy(turn); need = true;
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), type, 0.9));
}
$("save").onclick = async () => { const a = el("a", { href: URL.createObjectURL(await picture()), download: `${PRODUCTS[now].tab.toLowerCase().replace(/ /g, "-")}.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };

let down = null; const ray = new THREE.Raycaster();
canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; aim = null; controls.autoRotate = false; });
canvas.addEventListener("pointerup", (e) => {
  if (!down || !made[now] || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
  // the clear area around a print lets the tap through to the cloth
  const hit = ray.intersectObjects(made[now].group.children).find((h) => { const k = h.object.userData.spot; if (!k) return true; const { c } = made[now].art[k], x = h.uv.x * c.width, y = (1 - h.uv.y) * c.height; return x >= 0 && y >= 0 && x < c.width && y < c.height && c.getContext("2d").getImageData(x, y, 1, 1).data[3] > 90; });
  if (!hit) return; const u = hit.object.userData; if (u.spot) place = u.spot; else part = u.part; flash = 1; show();
});
new ResizeObserver(() => { renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(stage.clientWidth, stage.clientHeight, false); frame(); }).observe(stage);
controls.addEventListener("change", () => { need = true; });
controls.autoRotate = false;
function tick() {
  requestAnimationFrame(tick);
  if (aim !== null) { const s = new THREE.Spherical().setFromVector3(camera.position); let d = aim - s.theta; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < 0.01) aim = null; else { s.theta += d * 0.12; s.phi += (1.46 - s.phi) * 0.12; camera.position.setFromSpherical(s); } }
  controls.update();
  if (flash > 0 && made[now]) { flash = Math.max(0, flash - 0.05); for (const k in made[now].mats) { const m = made[now].mats[k]; m.emissive.set("#ffffff"); m.emissiveIntensity = part === "all" || part === k.replace("~", "") ? flash * 0.16 : 0; } need = true; }
  if (need) { need = false; renderer.render(scene, camera); }
}
document.fonts?.load('900 100px "Anton"').then(() => made[now] && paint()).catch(() => {});
const begin = (d) => { camera.position.set(2.2, 0.8, 7); tick(); open(PRODUCTS[d?.now] ? d.now : "tee"); };
if (inShop) shopMode(); else begin();

/* ---------- inside a shop: the shop's page sends sizes and prices, this page sends the finished design ---------- */
function shopMode() {
  let shop = null, items = [], started = false, busy = false;
  $("save").hidden = true; document.body.classList.add("shop");
  const tell = (m) => parent.postMessage(m, shop || "*"), item = () => items.find((v) => String(v.id) === $("size-pick").value) || null;
  const start = (list) => { if (started) return; started = true; const ok = (list || []).filter((k) => PRODUCTS[k]); if (ok.length) garments = ok; if (garments.length === 1) document.body.classList.add("one"); begin({ now: garments[0] }); };
  const price = () => { const v = item(); $("price").textContent = v?.price || ""; $("add").disabled = busy || !v?.available; $("add").textContent = busy ? "Adding" : v && !v.available ? "Sold out" : "Add to cart"; };
  const say = (text, bad) => { $("said").textContent = text; $("said").classList.toggle("bad", Boolean(bad)); };
  addEventListener("message", (e) => {
    if (e.source !== parent) return; const m = e.data || {};
    if (m.type === "designer:start") { shop ||= e.origin; start(m.garments); }
    else if (e.origin !== shop) return;
    else if (m.type === "designer:product") {
      items = m.variants; $("choose").textContent = m.choose; const pick = $("size-pick");
      pick.replaceChildren(...items.map((v) => el("option", { value: v.id, textContent: v.available ? v.title : `${v.title} (sold out)` }))); const first = items.find((v) => v.available); if (first) pick.value = first.id;
      $("pickrow").hidden = items.length < 2; $("buy").hidden = false; price();
    }
    else if (m.type === "designer:added") { busy = false; price(); say("Added to your cart."); $("tocart").hidden = false; }
    else if (m.type === "designer:failed") { busy = false; price(); say(m.message, true); }
  });
  $("size-pick").onchange = price; $("tocart").onclick = () => tell({ type: "designer:cart" });
  $("add").onclick = async () => {
    if (busy || !item()) return; busy = true; price(); say(""); $("tocart").hidden = true;
    try {
      const P = PRODUCTS[now], d = design[now], id = item().id, name = (c) => { const n = COLOURS.find(([x]) => x === c)?.[1]; return n ? `${n} (${c})` : c; }, away = (n) => `${n > 0 ? "+" : ""}${Math.round(n * 100)}%`;
      const parts = Object.entries(P.parts), same = parts.every(([p]) => d.c[p] === d.c[parts[0][0]]);
      const props = [["Garment", P.name], ["Colours", same ? name(d.c[parts[0][0]]) : parts.map(([p, l]) => `${l}: ${name(d.c[p])}`).join(", ")]], files = []; if (P.shiny) props.push(["Fabric", d.shiny ? "Shiny satin" : "Matt"]);
      for (const s of Object.values(d.s)) {
        const words = s.text.trim(); if (!words && !s.logo) continue;
        props.push([s.label, [words && `"${words}" in ${name(s.colour)}`, s.logo && "graphic", now !== "shorts" && `size ${Math.round(s.size * 100)}%, across ${away(s.x)}, up ${away(s.y)}`].filter(Boolean).join(", ")]);
        if (s.file) files.push([`${s.label} graphic`, s.file, s.file.name]);
      }
      files.push(["Picture front", await picture(0.3, "image/jpeg"), "front.jpg"], ["Picture back", await picture(Math.PI + 0.3, "image/jpeg"), "back.jpg"]);
      // plain bytes: browsers can refuse to upload a file object that came from another site's frame
      tell({ type: "designer:add", id, props, files: await Promise.all(files.map(async ([k, b, n]) => [k, await b.arrayBuffer(), n, b.type])) });
    } catch { busy = false; price(); say("Couldn't get your design ready. Please try again.", true); }
  };
  tell({ type: "designer:ready" }); setTimeout(() => start(), 4000);
}
window.__cl = { design, open, paint, show, get now() { return now; }, ready: (k) => Boolean(made[k]) && now === k, look: (t, p = 1.46) => { aim = null; const r = camera.position.length(); camera.position.setFromSphericalCoords(r, p, t); controls.update(); renderer.render(scene, camera); } };
