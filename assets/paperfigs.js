// The paper's figures, animated as in the tweet videos. Layers come from the paper's own plotting scripts (assets/paper/).
(async function () {
  const figs = document.querySelectorAll(".pfig[data-fig]");
  if (!figs.length) return;
  const M = await (await fetch("assets/paper/figs.json?v=1797400009")).json();
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => (x = clamp(x), x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const pct = (v) => (v * 100).toFixed(3) + "%";
  function stage(parent, ar) {
    const s = document.createElement("div"); s.className = "pf-stage"; s.style.aspectRatio = ar; parent.appendChild(s); return s;
  }
  function img(s, name) {
    const i = new Image(); i.src = `assets/paper/${name}.png`; i.alt = ""; i.draggable = false; i.style.opacity = 0; s.appendChild(i); return i;
  }
  function cover(s) { const d = document.createElement("div"); d.className = "pf-cover"; s.appendChild(d); return d; }
  // white cover over [x0,y0,x1,y1] (figure units w x h) that shrinks rightwards as k goes 0 -> 1
  function sweep(c, [x0, y0, x1, y1], w, h, k) {
    const left = x0 + (x1 - x0) * k;
    Object.assign(c.style, { left: pct(left / w), top: pct(y0 / h), width: `calc(${pct(Math.max(0, x1 - left) / w)} + 2px)`, height: pct((y1 - y0) / h) });
  }

  const BUILD = {
    // Figure 1: frame, all models together, then the optimal-outcome curve draws in
    f1: (root) => {
      const s = stage(root, M.f1.ar), base = img(s, "f1_base"), pts = img(s, "f1_pts"), max = img(s, "f1_max");
      return [2500, (t) => {
        base.style.opacity = ease(t / 300);
        pts.style.opacity = ease((t - 400) / 500);
        const w = ease((t - 1300) / 1000);
        max.style.opacity = w > 0 ? 1 : 0; max.style.clipPath = `inset(0 ${pct(1 - w)} 0 0)`;
      }];
    },
    // Figure 5 (asymmetric pairs): same build as Figure 1
    f5: (root) => {
      const s = stage(root, M.f5.ar), base = img(s, "f5_base"), pts = img(s, "f5_pts"), max = img(s, "f5_max");
      return [2500, (t) => {
        base.style.opacity = ease(t / 300);
        pts.style.opacity = ease((t - 400) / 500);
        const w = ease((t - 1300) / 1000);
        max.style.opacity = w > 0 ? 1 : 0; max.style.clipPath = `inset(0 ${pct(1 - w)} 0 0)`;
      }];
    },
    // Figure 7: bars rise from the baseline
    f7: (root) => {
      const s = stage(root, M.f7.ar), base = img(s, "f7_base"), bars = img(s, "f7_bars"), b = M.f7.base;
      return [1700, (t) => {
        base.style.opacity = ease(t / 300);
        const k = ease((t - 500) / 1000);
        bars.style.opacity = k > 0 ? 1 : 0;
        bars.style.clipPath = `inset(${pct(b * (1 - k))} 0 ${pct(1 - b)} 0)`;
      }];
    },
    // Figure 8: discounts, then budget utilization, each swept in left to right
    f8: (root) => {
      const row = document.createElement("div"); row.className = "pf-row"; root.appendChild(row);
      const parts = ["disc", "budget"].map((k) => {
        const c = M.f8[k], col = document.createElement("div");
        col.style.flex = c.w; row.appendChild(col);
        const s = stage(col, c.w / c.h), im = img(s, `f8_${k}`), cv = cover(s);
        return { c, im, cv };
      });
      return [3100, (t) => parts.forEach(({ c, im, cv }) => {
        im.style.opacity = ease(t / 300);
        sweep(cv, c.area, c.w, c.h, ease((t - c.t0) / 1100));
      })];
    },
    // Figure 10: each model's dot slides from multi-agent to User Coordination, drawing its line
    f10: (root) => {
      const s = stage(root, M.f10.ar), base = img(s, "f10_base");
      const lines = M.f10.rows.map((r) => img(s, `f10_line${r.i}`)), hollow = img(s, "f10_hollow");
      const R = M.f10.rows.map((r, j) => ({ r, line: lines[j], dot: img(s, `f10_dot${r.i}`), lab: img(s, `f10_lab${r.i}`) }));
      return [3800, (t) => {
        base.style.opacity = hollow.style.opacity = ease(t / 400);
        for (const { r, line, dot, lab } of R) {
          const a = 700 + r.i * 250, k = ease((t - a) / 1100), x = r.mx + (r.cx - r.mx) * k;
          dot.style.opacity = clamp((t - a) / 150);
          dot.style.transform = `translateX(${pct(x - r.cx)})`;
          line.style.opacity = k > 0 ? 1 : 0;
          line.style.clipPath = `inset(0 ${pct(1 - r.mx)} 0 ${pct(x)})`;
          lab.style.opacity = ease((t - a - 950) / 300);
        }
      }];
    },
    // Figures 9 and 11: change bars grow out from zero, then the values and coordination rates appear
    f9: (root) => coordFig(root, "f9"),
    f11: (root) => coordFig(root, "f11"),
  };
  function coordFig(root, f) {
      const C = M[f];
      const key = new Image(); key.src = "assets/paper/f11_key.png"; key.alt = ""; key.className = "pf-key"; root.appendChild(key);
      const s = stage(root, C.ar), base = img(s, `${f}_base`), bars = img(s, `${f}_bars`), vals = img(s, `${f}_vals`), dots = img(s, `${f}_dots`);
      bars.style.transformOrigin = `${pct(C.zero)} 50%`;
      return [2800, (t) => {
        base.style.opacity = key.style.opacity = ease(t / 400);
        const k = ease((t - 600) / 1100);
        bars.style.opacity = k > 0 ? 1 : 0; bars.style.transform = `scaleX(${k.toFixed(4)})`;
        vals.style.opacity = ease((t - 1500) / 500);
        const d = ease((t - 1700) / 900);
        dots.style.opacity = clamp((t - 1700) / 150); dots.style.transform = `translateX(${pct(C.shift * (1 - d))})`;
      }];
  }
  Object.assign(BUILD, {
    // Figure 12: each panel revealed from cheap to expensive
    f12: (root) => {
      const c = M.f12, s = stage(root, c.w / c.h), im = img(s, "f12"), cvs = c.areas.map(() => cover(s));
      return [5800, (t) => {
        im.style.opacity = ease(t / 300);
        c.areas.forEach(([x0, y0, x1, y1, t0], i) => sweep(cvs[i], [x0, y0, x1, y1], c.w, c.h, ease((t - t0) / 2400)));
      }];
    },
  });
  figs.forEach((root) => {
    const b = BUILD[root.dataset.fig];
    if (!b) return;
    const [dur, draw] = b(root);
    window.animPlayer(root, dur, () => draw, 0.5, [[0, ""]], true);   // half speed, stops on the last frame
  });
})();
