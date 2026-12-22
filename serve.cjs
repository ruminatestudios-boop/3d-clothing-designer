// Local preview: the designer, its setup page, and a pretend shop using the one-line embed. Orders go nowhere.
const http = require("http"), fs = require("fs"), dir = __dirname + "/";
const files = { "/designer": "index.html", "/designer/": "index.html", "/designer/embed.js": "embed.js", "/designer/setup": "setup.html", "/designer/setup.html": "setup.html" };
const shop = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Pretend shop</title><body style="margin:0;font-family:Georgia,serif"><h1 style="padding:16px 24px;margin:0;font-size:24px">Pretend shop</h1><script>window.Shopify={routes:{root:"/"},currency:{active:"GBP"},locale:"en"}</script><script src="/designer/embed.js" data-product="custom-hoodie" data-garment="hoodie"></script>`;
http.createServer((q, r) => {
  const u = q.url.split("?")[0], send = (type, body) => { r.writeHead(200, { "content-type": type + "; charset=utf-8", "cache-control": "no-store" }); r.end(body); }, json = (o) => send("application/json", JSON.stringify(o));
  if (u === "/") { r.writeHead(302, { location: "/designer" }); return r.end(); }
  if (files[u]) return send(u.endsWith(".js") ? "text/javascript" : "text/html", fs.readFileSync(dir + files[u]));
  if (u === "/shop") return send("text/html", shop);
  if (u === "/cart") return send("text/html", "<p style='font:18px Georgia;padding:24px'>This is where the shop's cart would be. <a href='/shop'>Back</a></p>");
  if (u.startsWith("/products/")) return json({ options: [{ name: "Size" }], variants: ["S", "M", "L", "XL"].map((title, i) => ({ id: i + 1, title, price: 4500, available: true })) });
  if (u === "/cart/add.js") { const b = []; q.on("data", (d) => b.push(d)).on("end", async () => { const f = await new Response(Buffer.concat(b), { headers: { "content-type": q.headers["content-type"] } }).formData(), properties = {}; for (const [k, v] of f) properties[k.replace(/^properties\[|\]$/g, "")] = typeof v === "string" ? v : "//example.test/" + v.name; json({ key: "k", properties }); }); return; }
  r.writeHead(404); r.end("Not found");
}).listen(process.env.PORT || 4820, "127.0.0.1");
