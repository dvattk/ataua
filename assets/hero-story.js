// Story text beside the hero animation, in step with its time (same lines as the tweet 1 video).
(function () {
  const fig = document.querySelector(".hero-anim .fig2-player"), story = document.querySelector(".hero-story");
  if (!fig || !story) return;
  // [start, end, [[lineStart, html], ...]] in ms, matching assets/intro-anim.json
  const BEATS = [
    [0, 9100, [[300, "Most agent benchmarks test <span class='k'>one agent at a time</span>."],
               [3000, "It talks to a <span class='p'>simulated provider</span> in a <span class='k'>fixed environment</span>."]]],
    [9400, 16600, [[9800, "But the web is becoming <span class='k'>agentic</span>."],
                   [11800, "<span class='u'>Users</span> and <span class='p'>providers</span> will each have <span class='k'>their own agent</span>, each with its own goal."]]],
    [16800, 28000, [[17200, "Now your agent's outcome depends on the <span class='p'>provider agents</span>, which want to <span class='k'>maximize their revenue</span>…"],
                    [21000, "…and on the <span class='u'>other user agents</span>, which <span class='k'>compete for the same limited seats</span>."]]],
    [28400, 1e9, [[29100, "Agents can even <span class='k'>coordinate</span> with their own side."],
                  [33000, "We built <span class='acc'>AτA</span> to study these agentic markets."]]],
  ];
  const clamp = (x) => Math.max(0, Math.min(1, x));
  let cur = -2;
  fig.addEventListener("fig-time", (e) => {
    const t = e.detail, i = BEATS.findIndex(([a, b]) => t >= a && t < b + 400);
    if (i !== cur) { cur = i; story.innerHTML = i < 0 ? "" : BEATS[i][2].map(([, h]) => `<p>${h}</p>`).join(""); }
    if (i < 0) return;
    const [, b, lines] = BEATS[i], out = clamp((t - b) / 400);
    [...story.children].forEach((p, j) => {
      const k = clamp((t - lines[j][0]) / 450);
      p.style.opacity = (k * (1 - out)).toFixed(3);
      p.style.transform = `translateY(${((1 - k) * 10).toFixed(1)}px)`;
    });
  });
})();
