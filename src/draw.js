/* ---------- drawings ---------- */
const FONT = '"Anton","Impact","Haettenschweiler","Arial Narrow","Noto Sans Thai","Thonburi",sans-serif', isDark = (h) => new THREE.Color(h).getHSL({}).l < 0.35;
/** Draws a logo to fit a box, centred on x, y. */
function stamp(g, logo, x, y, w, h) {
  const k = Math.min(w / logo.width, h / logo.height); g.drawImage(logo, x - (logo.width * k) / 2, y - (logo.height * k) / 2, logo.width * k, logo.height * k);
}
function word(g, c, { text, colour, logo }) {
  const on = isDark(colour) ? "#f5f3ee" : "#111214";
  if (logo) stamp(g, logo, c.width / 2, 330, c.width * 0.84, 560);
  else if (text.trim()) {
    const s = document.createElement("canvas"); s.width = c.width; s.height = 420; const q = s.getContext("2d");
    q.font = `900 330px ${FONT}`; q.textAlign = "center"; q.textBaseline = "middle"; q.lineJoin = "round";
    const fit = Math.min(1.9, (c.width * 0.86) / Math.max(1, q.measureText(text).width));
    q.translate(s.width / 2, 222); q.scale(fit, 1); q.strokeStyle = on; q.lineWidth = 26; q.strokeText(text, 0, 0); q.fillStyle = colour; q.fillText(text, 0, 0);
    const long = Math.min(1, (q.measureText(text).width * fit) / (c.width * 0.86));
    // the classic fight-shorts arch: letters grow towards the ends
    for (let x = 0; x < c.width; x += 2) { const k = Math.abs(x / c.width - 0.5) * 2, tall = 560 * (0.8 + 0.55 * k * k * long); g.drawImage(s, x, 0, 2, 420, x, 70 - 60 * k * k * long, 2, tall); }
  }
}
function badge(g, c, { text, colour: ink, logo }) {
  g.save(); g.translate(384, 384);
  if (logo) stamp(g, logo, 0, 0, 640, 640);
  else if (text) {
    g.strokeStyle = g.fillStyle = ink; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, 350, 0, 7); g.stroke(); g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 215, 0, 7); g.stroke();
    g.font = `900 92px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
    for (const [w, down] of [[text, false], ["MUAY THAI", true]]) { const ch = Array.from(w), step = Math.min(0.27, 2.6 / ch.length); ch.forEach((l, i) => { const a = (i - (ch.length - 1) / 2) * step; g.save(); g.rotate(down ? -a : a); g.translate(0, down ? 282 : -282); g.fillText(l, 0, 0); g.restore(); }); }
    g.font = `900 190px ${FONT}`; g.fillText(Array.from(text)[0], 0, 12);
  }
  g.restore();
}
function label(g, c, { text: w, colour: ink, logo }) {
  const square = w && logo && logo.width < logo.height * 1.8; // squarish logos sit beside the name
  if (w || logo) {
    g.fillStyle = "#111214"; g.fillRect(24, 20, 976, 400); g.strokeStyle = ink; g.lineWidth = 12; g.strokeRect(46, 42, 932, 356);
    if (square) stamp(g, logo, 230, 220, 290, 290);
    else if (logo) stamp(g, logo, 512, w ? 150 : 220, 840, w ? 165 : 290);
    if (w) { const big = square ? 150 : logo ? 105 : 220, room = square ? 510 : 840; g.fillStyle = ink; g.font = `900 ${big}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.save(); g.translate(square ? 675 : 512, logo && !square ? 318 : 230); g.scale(Math.min(1.5, room / g.measureText(w).width), 1); g.fillText(w, 0, 0); g.restore(); }
  }
}
/** Tops: a picture, words, or both (words sit under the picture), sized and moved by the sliders. */
function freeform(g, c, { text, colour, logo, size, x, y }) {
  const S = c.width, w = S * 0.86 * size, words = text.trim(), px = 300; g.save(); g.translate(S * (0.5 + x), S * (0.5 - y));
  g.font = `900 ${px}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
  const lw = logo ? logo.width : 0, lh = logo ? logo.height : 0, k = logo ? Math.min(w / lw, w / lh) : 0, high = lh * k;
  const tk = words ? Math.min((w * (logo ? 0.8 : 1)) / g.measureText(words).width, (w * (logo ? 0.16 : 0.42)) / px) : 0, th = px * tk * 0.86, gap = logo && words ? w * 0.05 : 0, top = -(high + gap + th) / 2;
  if (logo) stamp(g, logo, 0, top + high / 2, w, w);
  if (words) { g.fillStyle = colour; g.translate(0, top + high + gap + th / 2); g.scale(tk, tk); g.fillText(words, 0, px * 0.04); }
  g.restore();
}
const SHORT_ART = { words: [2048, 900, word], backWords: [2048, 900, word], badge: [768, 768, badge], label: [1024, 440, label] };
