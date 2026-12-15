// Benchmark-design animations: provider inventory, users and tasks, supply, user reward, budget curve, MAX sweep.
// Each loops while on screen; ?wt=<ms> pins every animation at one moment (for screenshots).
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const clamp01 = (x) => Math.min(Math.max(x, 0), 1);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const C = { ink: "#181825", text: "#2c2c38", muted: "#666674", line: "#e7e5ee", soft: "#f7f6fb", max: "var(--accent)",
    tint: "var(--accent-soft)", user: "var(--accent-tint)", provider: "#FFE9D6", bot: "#34343B", bad: "#B4233C" };

  function el(p, tag, a, text) {
    const e = document.createElementNS(NS, tag);
    for (const k in a) e.setAttribute(k, a[k]);
    if (text !== undefined) e.textContent = text;
    p.appendChild(e);
    return e;
  }
  function kf(frames, t) {
    if (t <= frames[0][0]) return frames[0][1];
    for (let i = 0; i < frames.length - 1; i++) {
      const [t0, v0] = frames[i], [t1, v1] = frames[i + 1];
      if (t <= t1) {
        const e = ease(clamp01((t - t0) / (t1 - t0 || 1)));
        return Array.isArray(v0) ? v0.map((a, j) => a + (v1[j] - a) * e) : v0 + (v1 - v0) * e;
      }
    }
    return frames[frames.length - 1][1];
  }
  const fade = (t, a, d = 400) => clamp01((t - a) / d);                 // 0 -> 1 from time a
  const show = (node, o) => { node.setAttribute("opacity", o.toFixed(3)); node.style.display = o < 0.005 ? "none" : ""; };
  const txt = (p, x, y, s, a = {}) => el(p, "text", { x, y, "font-size": 13, fill: C.text, "font-family": "var(--sans)", ...a }, s);

  const player = (...a) => window.animPlayer(...a);   // assets/anim-player.js
  function robot(g, x, y, fill, s = 1) {
    const r = el(g, "g", { transform: `translate(${x} ${y}) scale(${s})` });
    el(r, "line", { x1: 0, y1: -13, x2: 0, y2: -18, stroke: C.bot, "stroke-width": 2, "stroke-linecap": "round" });
    el(r, "circle", { cx: 0, cy: -19.5, r: 2.4, fill: C.bot });
    el(r, "rect", { x: -14, y: -13, width: 28, height: 24, rx: 7, fill, stroke: C.bot, "stroke-width": 2 });
    el(r, "circle", { cx: -5.5, cy: -3, r: 2.3, fill: C.bot });
    el(r, "circle", { cx: 5.5, cy: -3, r: 2.3, fill: C.bot });
    el(r, "path", { d: "M-5 4 Q0 8 5 4", fill: "none", stroke: C.bot, "stroke-width": 1.8, "stroke-linecap": "round" });
    return r;
  }
  function card(g, x, y, w, h, a = {}) {
    return el(g, "rect", { x, y, width: w, height: h, rx: 10, fill: "#fff", stroke: C.line, "stroke-width": 1.5, ...a });
  }

  // ---------------------------------------------------------------- 1. data generation: the paper's figure, revealed in its reverse-C order
  // database -> provider inventory -> reference itinerary -> sampled users (assets/datagen.svg is the paper's SVG)
  const inv = document.querySelector(".d-anim.inventory");
  if (inv) fetch("assets/datagen.svg?v=1794507726").then((r) => r.text()).then((src) => {
    const holder = inv.querySelector("svg");
    const doc = new DOMParser().parseFromString(src, "image/svg+xml").documentElement;
    doc.removeAttribute("width"); doc.removeAttribute("height");
    doc.setAttribute("aria-label", "Data generation: BTS DB1B fares build the provider inventory; a reference itinerary is sampled; users are sampled around it.");
    holder.replaceWith(doc);
    const $ = (id) => doc.querySelector(`:scope > [id="${id}"]`) || doc.querySelector(`:scope > g [id="${id}"]`);   // skip same-named icons in <defs>
    const NSX = "http://www.w3.org/2000/svg";
    // a box "builds": its frame is drawn as a line, then its contents fade in
    const box = (g) => {
      const frame = g.querySelector(':scope > rect[id$="-frame"]') || g.querySelector(":scope > rect");
      frame.setAttribute("pathLength", "1"); frame.setAttribute("stroke-dasharray", "1 1");
      const fill = frame.getAttribute("fill");
      const kids = [...g.children].filter((c) => c !== frame && !/^user-\d$/.test(c.id));
      return (t, t0, out) => {
        const d = ease(fade(t, t0, 600));
        frame.setAttribute("stroke-dashoffset", (1 - d).toFixed(3));
        frame.setAttribute("fill-opacity", ease(fade(t, t0 + 300, 400)).toFixed(3));
        const c = ease(fade(t, t0 + 400, 400));
        kids.forEach((k) => k.setAttribute("opacity", c.toFixed(3)));
        g.setAttribute("opacity", out.toFixed(3));
      };
    };
    // an arrow draws, with a dot travelling along it; its arrowhead appears when it arrives
    const dotLayer = document.createElementNS(NSX, "g"); doc.appendChild(dotLayer);
    const arrow = (ln) => {
      ln.setAttribute("pathLength", "1"); ln.setAttribute("stroke-dasharray", "1 1");
      const mk = ln.getAttribute("marker-end");
      const [x1, y1, x2, y2] = ["x1", "y1", "x2", "y2"].map((k) => +ln.getAttribute(k));
      const dot = document.createElementNS(NSX, "circle");
      dot.setAttribute("r", 11); dot.setAttribute("fill", "var(--accent)"); dotLayer.appendChild(dot);
      return (t, t0, dur, out) => {
        const k = ease(fade(t, t0, dur));
        ln.setAttribute("stroke-dashoffset", (1 - k).toFixed(3));
        ln.setAttribute("opacity", out.toFixed(3));
        if (mk) { if (k > 0.98) ln.setAttribute("marker-end", mk); else ln.removeAttribute("marker-end"); }
        dot.setAttribute("cx", (x1 + (x2 - x1) * k).toFixed(1)); dot.setAttribute("cy", (y1 + (y2 - y1) * k).toFixed(1));
        dot.setAttribute("opacity", (k > 0.001 && k < 0.999 ? 1 : 0) * out);
      };
    };
    // fares and seat counts count up
    const counters = [...$("catalog").querySelectorAll("text")].filter((x) => /^\$\d|^\d+ seats$/.test(x.textContent.trim()))
      .map((x) => { const v = +x.textContent.replace(/[^\d]/g, ""), f = x.textContent; return (k) => (x.textContent = f.replace(/\d+/, Math.round(v * k))); });
    // map routes draw from the origin; airport markers pop in as routes land
    const routes = [...$("itinerary").querySelectorAll("path.js-line")].map((p) => {
      const L = p.getTotalLength ? p.getTotalLength() : 600; p.style.strokeDasharray = `${L} ${L}`; return { p, L };
    });
    const points = [...$("itinerary").querySelectorAll("path.point")];
    const users = ["user-1", "user-2", "user-3"].map((id) => {
      const g = $(id), bar = g.querySelector('rect[id^="budget-target"]'), W = +bar.getAttribute("width");
      return { build: box(g), bar, W, g };
    });
    // the inventory is a deck of itineraries: cards fan out behind the front one, and a count runs up to 1,746
    const cat = $("catalog"), cf = cat.querySelector("#catalog-frame");
    const deck = [2, 1].map((k) => {
      const r = cf.cloneNode(); r.removeAttribute("id"); r.setAttribute("fill", "#F3F3F3");
      doc.insertBefore(r, cat); return { r, k };
    });
    const cnt = document.createElementNS(NSX, "text");
    Object.entries({ x: 2130, y: 117, "font-size": 28, fill: "#555555", "text-anchor": "end" }).forEach(([a, v]) => cnt.setAttribute(a, v));
    cat.appendChild(cnt);
    $("catalog-to-itinerary").setAttribute("y1", 515);       // start below the deck
    const B = { db: box($("database")), cat: box(cat), it: box($("itinerary")), us: box($("users")) };
    const A1 = arrow($("database-to-catalog")), A2 = arrow($("catalog-to-itinerary"));
    const br = [...$("sample-branches").children].map(arrow);
    const D = 14500, OUT = 13300;
    player(inv, D, () => (t) => {
      const out = 1 - fade(t, OUT, 700);
      B.db(t, 0, out);
      A1(t, 900, 700, out);
      B.cat(t, 1500, out);
      const ck = ease(fade(t, 2000, 900)); counters.forEach((f) => f(ck));
      const fan = ease(fade(t, 1900, 700));
      deck.forEach(({ r, k }) => { r.setAttribute("transform", `translate(${12 * k * fan} ${12 * k * fan})`); r.setAttribute("opacity", (fan * out).toFixed(3)); });
      cnt.textContent = `${Math.round(1746 * ck).toLocaleString("en-US")} itineraries`;
      A2(t, 3000, 500, out);
      B.it(t, 3500, out);
      routes.forEach(({ p, L }, i) => p.style.strokeDashoffset = (L * (1 - ease(fade(t, 4200 + (i % 14) * 90, 900)))).toFixed(1));
      points.forEach((q, i) => q.style.opacity = fade(t, 4900 + (i % 14) * 90, 300).toFixed(2));
      br[0](t, 6000, 350, out); br[1](t, 6300, 450, out);
      B.us(t, 6100, out);
      users.forEach((u, i) => {
        const t0 = 6700 + i * 900;
        br[2 + i](t, t0, 350, out);
        u.build(t, t0 + 300, 1);
        u.bar.setAttribute("width", (u.W * ease(fade(t, t0 + 800, 700))).toFixed(1));
      });
      dotLayer.setAttribute("opacity", out.toFixed(3));
    }, 0.65, [[0, "Flight database"], [1500, "Provider inventory"], [3000, "Itinerary"], [6000, "Users"]]);
  });

  // ---------------------------------------------------------------- 2. users: the paper's Figure 3 (hidden profile -> inbox), built region by region
  const usr = document.querySelector(".d-anim.users");
  if (usr) player(usr, 10000, (svg) => {
    const W = 525.985, H = 317.8;                       // figure size in PDF points; regions below are in the same units
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "The paper's Figure 3: the user agent never sees the user's profile; it has to infer hard and soft constraints from the user's emails.");
    const R = { prof: [0, 0, 224, 278], arrow: [224, 128, 256, 150], inbox: [256, 0, 526, 278],
                e1: [263, 34, 516, 121], e2: [263, 129, 516, 182], e3: [263, 191, 516, 259], legend: [96, 284, 410, 316],
                hard: [117, 171, 146, 196], soft: [117, 206, 197, 231] };
    const defs = el(svg, "defs", {});
    const f = el(defs, "filter", { id: "f3glow", x: "-30%", y: "-60%", width: "160%", height: "220%" });
    el(f, "feGaussianBlur", { stdDeviation: 3.5 });
    let n = 0;
    const layer = ([x0, y0, x1, y1]) => {               // a piece of the figure, clipped to its region
      const id = `f3clip${n++}`, cp = el(defs, "clipPath", { id });
      const r = el(cp, "rect", { x: x0, y: y0, width: x1 - x0, height: y1 - y0 });
      const g = el(svg, "g", { "clip-path": `url(#${id})`, opacity: 0 });
      el(g, "image", { href: "assets/paper/fig3.png", x: 0, y: 0, width: W, height: H });
      return { g, r };
    };
    const cover = ([x0, y0, x1, y1]) => el(svg, "rect", { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: "#fff" });
    const glow = ([x0, y0, x1, y1], c) => {
      const g = el(svg, "g", { opacity: 0 });
      el(g, "rect", { x: x0 - 3, y: y0 - 3, width: x1 - x0 + 6, height: y1 - y0 + 6, rx: 5, fill: "none", stroke: c, "stroke-width": 5, filter: "url(#f3glow)" });
      el(g, "rect", { x: x0 - 3, y: y0 - 3, width: x1 - x0 + 6, height: y1 - y0 + 6, rx: 5, fill: "none", stroke: c, "stroke-width": 1.6 });
      return g;
    };
    const Ly = { prof: layer(R.prof), arrow: layer(R.arrow), inbox: layer(R.inbox), legend: layer(R.legend) };
    const Cv = { e1: cover(R.e1), e2: cover(R.e2), e3: cover(R.e3) };
    const soft = "rgba(201,138,26,.75)", hard = "rgba(63,61,143,.7)";
    const G = { soft: glow(R.soft, soft), hard: glow(R.hard, hard), e2: glow([267, 152, 512, 176], soft), e3: glow([267, 214, 470, 236], hard) };
    const ease = (x) => (x = clamp01(x), x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const pulse = (t, a) => Math.sin(Math.PI * clamp01((t - a) / 1800));
    return (t) => {
      Ly.prof.g.setAttribute("opacity", ease(t / 600));
      const aw = ease((t - 900) / 500);
      Ly.arrow.g.setAttribute("opacity", aw > 0 ? 1 : 0);
      Ly.arrow.r.setAttribute("width", (R.arrow[2] - R.arrow[0]) * aw);
      Ly.inbox.g.setAttribute("opacity", ease((t - 1300) / 500));
      [["e1", 2000], ["e2", 3600], ["e3", 5600]].forEach(([k, a]) => Cv[k].setAttribute("opacity", 1 - ease((t - a) / 500)));
      G.soft.setAttribute("opacity", pulse(t, 4100)); G.e2.setAttribute("opacity", pulse(t, 4100));
      G.hard.setAttribute("opacity", pulse(t, 6100)); G.e3.setAttribute("opacity", pulse(t, 6100));
      Ly.legend.g.setAttribute("opacity", ease((t - 8200) / 500));
    };
  });

  // ---------------------------------------------------------------- 6. MAX: sweeping lambda traces the reference (12 s)
  const mx = document.querySelector(".d-anim.maxsweep");
  if (mx) fetch("assets/chart-data.json?v=1794497701").then((r) => r.json()).then((data) => {
    const pts = data.max.scarce.slice().sort((a, b) => a.lam - b.lam);
    const dots = data.points.filter((p) => p.supply === "scarce" && p.sym);
    player(mx, 12000, (svg) => {
      const g = el(svg, "g", {});
      const M = { l: 64, r: 24, t: 20, b: 52 }, W = 640, H = 400;
      const X = (v) => M.l + v * (W - M.l - M.r), Y = (v) => H - M.b - v * (H - M.t - M.b);
      for (let v = 0; v <= 1.0001; v += 0.2) {
        el(g, "line", { x1: X(v), x2: X(v), y1: Y(0), y2: Y(1), stroke: "#f0eff5" });
        el(g, "line", { x1: X(0), x2: X(1), y1: Y(v), y2: Y(v), stroke: "#f0eff5" });
        txt(g, X(v), Y(0) + 20, v.toFixed(1), { "text-anchor": "middle", "font-size": 12, fill: C.muted });
        txt(g, X(0) - 10, Y(v) + 4, v.toFixed(1), { "text-anchor": "end", "font-size": 12, fill: C.muted });
      }
      el(g, "line", { x1: X(0), x2: X(1), y1: Y(0), y2: Y(0), stroke: C.ink, "stroke-width": 1.2 });
      el(g, "line", { x1: X(0), x2: X(0), y1: Y(0), y2: Y(1), stroke: C.ink, "stroke-width": 1.2 });
      txt(g, (X(0) + X(1)) / 2, H - 10, "Provider reward", { "text-anchor": "middle", "font-weight": 600, fill: C.ink, "font-size": 14 });
      txt(g, 18, (Y(0) + Y(1)) / 2, "User reward", { "text-anchor": "middle", "font-weight": 600, fill: C.ink, "font-size": 14, transform: `rotate(-90 18 ${(Y(0) + Y(1)) / 2})` });
      const models = el(g, "g", {});
      const FAM = { OpenAI: "#10A37F", Google: "#4285F4", Anthropic: "#D97757" };
      dots.forEach((p) => el(models, "circle", { cx: X(p.p), cy: Y(p.u), r: 6, fill: FAM[p.fam], stroke: "#fff", "stroke-width": 1.5 }));
      const iso = el(g, "line", { stroke: C.max, "stroke-width": 1.6, "stroke-dasharray": "2 5", "stroke-linecap": "round" });
      const path = el(g, "path", { fill: "none", stroke: C.max, "stroke-width": 2.6, "stroke-dasharray": "7 6" });
      const marks = pts.map((p) => el(g, "circle", { cx: X(p.p), cy: Y(p.u), r: 5.5, fill: C.max, stroke: "#fff", "stroke-width": 1.5 }));
      const clip = el(el(g, "defs", {}), "clipPath", { id: "maxclip" });
      el(clip, "rect", { x: X(0), y: Y(1), width: X(1) - X(0), height: Y(0) - Y(1) });
      iso.setAttribute("clip-path", "url(#maxclip)");
      const lam = txt(g, X(0) + 14, Y(0) - 16, "", { "font-size": 15, "font-weight": 700, fill: C.max, "font-family": "var(--mono)" });
      const STEP = 1000, T0 = 500;
      return (t) => {
        const k = clamp01((t - T0) / (STEP * pts.length)) * pts.length, i = Math.min(Math.floor(k), pts.length - 1);
        marks.forEach((m, j) => show(m, fade(t, T0 + j * STEP + 300, 250) * (1 - fade(t, 11500))));
        const shown = pts.filter((_, j) => t > T0 + j * STEP + 300);
        path.setAttribute("d", shown.length > 1 ? "M" + shown.map((p) => `${X(p.p).toFixed(1)} ${Y(p.u).toFixed(1)}`).join(" L") : "");
        path.setAttribute("opacity", (1 - fade(t, 11500)).toFixed(2));
        const sweeping = t > T0 && t < T0 + STEP * pts.length + 600;
        if (sweeping) {
          const p = pts[i], l = p.lam, d = [l, -(1 - l)], n = Math.hypot(...d) || 1, s = 0.42;
          iso.setAttribute("x1", X(p.p - d[0] / n * s)); iso.setAttribute("y1", Y(p.u - d[1] / n * s));
          iso.setAttribute("x2", X(p.p + d[0] / n * s)); iso.setAttribute("y2", Y(p.u + d[1] / n * s));
          iso.setAttribute("opacity", 0.9);
          lam.textContent = `λ = ${l.toFixed(1)}`; lam.setAttribute("opacity", 1);
        } else { iso.setAttribute("opacity", 0); lam.setAttribute("opacity", 0); }
        show(models, fade(t, T0 + STEP * pts.length + 900, 600) * (1 - fade(t, 11500)));
      };
    });
  });
})();
