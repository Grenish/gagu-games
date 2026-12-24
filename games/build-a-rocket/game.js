const $ = (id) => document.getElementById(id),
  sky = $("sky"),
  panel = $("panel"),
  dock = $("dock"),
  goal = $("goal");
c = sky.getContext("2d");
const key = "gagu.rocket.v1",
  starter = () => ({
    lv: [0, 0, 0, 0, 0],
    pods: 0,
    tanks: 1,
    chute: false,
    cargo: false,
  });
let s = {
  cash: 50,
  b: starter(),
  owned: [0, 0, 0, 0, 0],
  lab: [0, 0, 0],
  best: 0,
  base: 0,
  stars: 0,
  plans: [],
  runs: [],
  won: [],
};
try {
  Object.assign(s, JSON.parse(localStorage.getItem(key)));
} catch {}
let b = s.b,
  f = null,
  keys = {},
  timer,
  phase = "build",
  t = 0;
const names = ["Engine", "Fuel", "Fins", "Boosters", "Nose"],
  tiers = [
    "Backyard",
    "Garage",
    "Industrial",
    "Orbital",
    "Ion",
    "Fusion",
    "Alien",
    "Warp",
  ];
const bases = ["Earth", "Moon", "Mars", "Titan"],
  gates = [0, 384400000, 55000000000, 1400000000000],
  end = 15000000000000;
const marks = [
  100,
  500,
  1000,
  5000,
  10000,
  100000,
  1000000,
  ...gates.slice(1),
  end,
];
const fmt = (n) => Math.floor(n).toLocaleString("en-US"),
  cash = (n) => "$" + fmt(n);
function dist(n) {
  for (let [v, u] of [
    [1e12, "B km"],
    [1e9, "M km"],
    [1000, "km"],
  ])
    if (n >= v) return +(n / v).toFixed(2) + " " + u;
  return fmt(n) + " m";
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    notify("Storage unavailable");
  }
}
function notify(msg) {
  clearTimeout(timer);
  $("notice").textContent = msg;
  timer = setTimeout(() => ($("notice").textContent = ""), 1250);
}
function btn(label, action, cls = "", disabled = false) {
  return (
    '<button class="' +
    cls +
    '" onclick="' +
    action +
    '" ' +
    (disabled ? "disabled" : "") +
    ">" +
    label +
    "</button>"
  );
}
function row(a, z) {
  return '<div class="row"><span>' + a + "</span>" + z + "</div>";
}
function modal(title, html, close = "panel.close()") {
  panel.innerHTML = "<h2>" + title + "</h2>" + btn("×", close, "close") + html;
  if (!panel.open) panel.showModal();
}
function cost(i) {
  return Math.round([50, 40, 25, 45, 30][i] * 2.25 ** s.owned[i]);
}
function weight(r) {
  return 7 + 3 * r.tanks + 1.3 * r.pods + Number(r.chute) + 3 * Number(r.cargo);
}
function power(r) {
  return 155 * 1.55 ** r.lv[0] * (1 + 0.1 * s.stars);
}
function capacity(r) {
  return (3.6 + 1.45 * r.lv[1]) * (1 + 0.1 * s.lab[0]);
}
function build() {
  notify("");
  panel.close();
  phase = "build";
  f = null;
  keys = {};
  save();
  $("wallet").innerHTML =
    '<div class="badge">' +
    icon(5) +
    cash(s.cash) +
    '</div><div class="badge">' +
    icon(6) +
    dist(s.best) +
    "</div>";
  $("nav").innerHTML = [
    [
      "Hangar",
      "hangar",
      "M2 9L12 2L22 9V22H18V11H6V22H2ZM8 13H16V16H8ZM8 18H16V22H8Z",
    ],
    [
      "Research",
      "lab",
      "M8 2H16V5H15V10L22 21H2L9 10V5H8ZM11 5V11L9 14H15L13 11V5Z",
    ],
    [
      "Missions & records",
      "missions",
      "M2 3H22V10L17 15H14V18H18V22H6V18H10V15H7L2 10ZM5 6V9L7 11V6ZM17 6V11L19 9V6Z",
    ],
    [
      "How to play",
      "help",
      "M5 8Q5 2 12 2Q19 2 19 8Q19 11 14 14V16H10V12Q15 9 15 8Q15 5 12 5Q9 5 9 8ZM10 18H14V22H10Z",
    ],
  ]
    .map(
      ([label, fn, path]) =>
        '<button title="' +
        label +
        '" aria-label="' +
        label +
        '" onclick="' +
        fn +
        '()"><svg viewBox="0 0 24 24"><path d="' +
        path +
        '"/></svg></button>',
    )
    .join("");
  sound.mount();
  let next = marks.find((m) => m > s.best);
  goal.textContent =
    bases[s.base] +
    "  •  " +
    (next ? "Reach " + dist(next) : "Universe complete!");
  dock.className = "build";
  dock.innerHTML =
    names
      .map((n, i) =>
        btn(
          icon(i, b.lv[i]) +
            "<small>L" +
            (b.lv[i] + 1) +
            "</small>" +
            n +
            '<span class="price">' +
            (s.owned[i] < 7 ? cash(cost(i)) : "MAX") +
            "</span>",
          "shop(" + i + ")",
          "part",
        ),
      )
      .join("") + btn(icon(7) + "LAUNCH", "arm()", "primary launch");
}
function shop(i) {
  let n = s.owned[i],
    price = cost(i);
  modal(
    names[i],
    "<p>" +
      [
        "More thrust for heavier builds.",
        "Longer burns per tank.",
        "Less wobble and more impact resistance.",
        "Adds a booster pair. Fit more pairs in the hangar.",
        "Streamlined tip reduces drag.",
      ][i] +
      "</p>" +
      Array.from({ length: Math.min(n + 2, 8) }, (_, j) =>
        row(
          icon(i, j) + tiers[j],
          btn(
            j > n ? cash(price) : j === b.lv[i] ? "Fitted" : "Fit",
            "fit(" + i + "," + j + ")",
            j > n ? "primary" : "",
            j > n && price > s.cash,
          ),
        ),
      ).join("") +
      "<p>Balance  <b>" +
      cash(s.cash) +
      "</b></p>" +
      btn("Open hangar", "hangar()"),
  );
}
function fit(i, j) {
  if (j > s.owned[i]) {
    if (s.cash < cost(i)) return;
    s.cash -= cost(i);
    s.owned[i] = j;
  }
  sound.play("upgrade");
  b.lv[i] = j;
  if (i === 3) b.pods = Math.max(1, b.pods);
  build();
}
function adjust(k, d) {
  sound.play("click", 0.32, 0.72);
  b[k] += d;
  hangar();
}
function hangar() {
  build();
  let html =
    '<canvas class="preview" id="preview" width="220" height="150"></canvas><p>' +
    weight(b).toFixed(1) +
    " kg • " +
    fmt(power(b)) +
    " N • " +
    (capacity(b) * b.tanks).toFixed(1) +
    " s fuel</p>";
  for (let [k, label, min, max, i] of [
    ["tanks", "Tanks", 1, 1 + Math.min(3, s.owned[1]), 1],
    ["pods", "Booster pairs", 0, Math.min(4, s.owned[3]), 3],
  ]) {
    html += row(
      '<span class="drag" id="' +
        k +
        '">' +
        icon(i, b.lv[i]) +
        "</span> " +
        label +
        " × " +
        b[k],
      btn("−", "adjust('" + k + "',-1)", "", b[k] <= min) +
        btn("+", "adjust('" + k + "',1)", "", b[k] >= max),
    );
  }
  for (let k of ["chute", "cargo"])
    html += row(
      k === "chute" ? "Parachute (+20% pay)" : "Cargo (+35% pay)",
      btn(b[k] ? "Remove" : "Attach", "b." + k + "=!b." + k + ";hangar()"),
    );
  modal(
    "Hangar",
    html +
      "<p>Drag parts onto the rocket or use +. Upgrade fuel and boosters for more slots.</p>" +
      btn("Blueprints", "plans()") +
      btn("Done", "build()", "primary"),
  );
  let old = c;
  c = $("preview").getContext("2d");
  c.translate(110, 142);
  rocket(b, t);
  c = old;
  for (let k of ["tanks", "pods"]) {
    let el = $(k);
    el.ondragstart = () => false;
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    el.onpointermove = (e) => {
      if (el.hasPointerCapture(e.pointerId)) {
        let r = el.parentElement.getBoundingClientRect();
        el.style.transform =
          "translate(" +
          (e.clientX - r.x - 12) +
          "px," +
          (e.clientY - r.y - 12) +
          "px)";
        el.style.display = "inline-block";
      }
    };
    el.onpointerup = (e) => {
      el.style.transform = "";
      if (document.elementFromPoint(e.clientX, e.clientY) === $("preview"))
        el.parentElement.parentElement.lastElementChild.click();
    };
  }
}
function plans() {
  modal(
    "Blueprints",
    '<div class="row"><input maxlength="24" placeholder="Rocket name" id="title">' +
      btn("Save", "recordPlan()", "primary", s.plans.length >= 8) +
      "</div>" +
      s.plans
        .map((p, i) =>
          row(
            '<span id="plan' + i + '"></span>',
            btn("Load", "s.b=b=structuredClone(s.plans[" + i + "].b);build()") +
              btn("×", "s.plans.splice(" + i + ",1);save();plans()"),
          ),
        )
        .join(""),
  );
  s.plans.forEach((p, i) => ($("plan" + i).textContent = p.name));
}
function recordPlan() {
  s.plans.push({
    name: $("title").value || "Ship " + (s.plans.length + 1),
    b: structuredClone(b),
  });
  save();
  plans();
}
function lab() {
  modal(
    "Research",
    "<p>Permanent bonuses • " +
      cash(s.cash) +
      "</p>" +
      ["Fuel efficiency", "Flight earnings", "Hull strength"]
        .map((n, i) =>
          row(
            n + " +" + s.lab[i] * (i === 2 ? 1 : 10) + (i === 2 ? " HP" : "%"),
            btn(
              s.lab[i] >= 5 ? "Max" : cash(120 * 3 ** s.lab[i]),
              "research(" + i + ")",
              "primary",
              s.lab[i] >= 5 || s.cash < 120 * 3 ** s.lab[i],
            ),
          ),
        )
        .join("") +
      "<h3>Universe " +
      (s.stars + 1) +
      "</h3><p>Escape at " +
      dist(end) +
      " to restart with research and +10% thrust. Parts, plans and cash reset.</p>" +
      btn("Enter new universe", "prestige()", "", s.best < end),
  );
}
function research(i) {
  sound.play("upgrade");
  s.cash -= 120 * 3 ** s.lab[i]++;
  build();
  lab();
}
function prestige() {
  Object.assign(s, {
    stars: s.stars + 1,
    base: 0,
    best: 0,
    cash: 50,
    owned: [0, 0, 0, 0, 0],
    plans: [],
    won: [],
  });
  s.b = b = starter();
  build();
}
const challenges = [
  "Perfect ignition",
  "Collect 3 coins in one flight",
  "Reach 1 km without boosters",
  "Carry cargo to space (100 km)",
  "Land safely after 5 km",
];
function missions() {
  modal(
    "Mission log",
    "<h3>Launch sites</h3>" +
      bases
        .map((n, i) =>
          row(
            n,
            btn(
              i === s.base
                ? "Active"
                : s.best >= gates[i]
                  ? "Select"
                  : dist(gates[i]),
              "s.base=" + i + ";build()",
              "",
              s.best < gates[i],
            ),
          ),
        )
        .join("") +
      "<h3>Challenges</h3>" +
      challenges
        .map((a, i) => row(a, s.won.includes(i) ? "✓" : cash(100 * (i + 1))))
        .join("") +
      "<h3>Local top flights</h3>" +
      s.runs
        .map((r, i) =>
          row(i + 1 + ". " + dist(r.h), r.speed + " m/s • " + r.time + "s"),
        )
        .join("") +
      "<h3>Milestones</h3>" +
      marks.map((m) => row(dist(m), s.best >= m ? "✓" : "—")).join(""),
  );
}
function help() {
  modal(
    "Flight school",
    "<p>Buy upgrades below the pad. Open the hangar to add tanks, boosters, cargo and a parachute.</p><p>Launch and ignite in the green zone. Hold ↑ or W for full thrust. Steer with ← → or A / D. Press B to boost and S to drop an empty tank.</p><p>Grab coins and green fuel cans. Dodge rocks. After your peak, a fitted parachute opens automatically.</p><p>Each flight pays for upgrades. The trophy opens challenges and new launch sites. Distances are compressed.</p>" +
      btn("Ready", "build()", "primary"),
  );
}
let needle,
  start,
  objects = [],
  sparks = [];
function arm() {
  phase = "arm";
  start = t;
  needle = 0;
  goal.textContent = "Ignite in the green!";
  dock.className = "fly";
  dock.innerHTML =
    btn("Back", "build()") +
    '<div style="width:48%" id="meter"><div id="needle"></div></div>' +
    btn("Ignite", "ignite()", "primary");
}
function ignite() {
  let perfect = Math.abs(needle - 0.5) <= 0.08;
  phase = "fly";
  sound.play("launch", 0.44, perfect ? 1.1 : 1);
  objects = [];
  sparks = [];
  keys = {};
  f = {
    r: structuredClone(b),
    x: 0,
    vx: 0,
    h: 0,
    v: perfect ? 12 : 4,
    peak: 0,
    time: 0,
    speed: 0,
    coins: 0,
    hp: 2 + b.lv[2] + s.lab[2],
    fuel: capacity(b) * b.tanks,
    boost: 0,
    charges: b.pods,
    perfect,
    scroll: 0,
    spawn: 45,
    angle: 0,
    fall: 0,
    ended: 0,
    record: false,
  };
  $("nav").innerHTML = btn("Ⅱ", "pauseGame()");
  sound.mount();
  $("wallet").innerHTML =
    '<div class="badge" id="height"></div><div class="badge" id="health"></div>';
  dock.innerHTML =
    '<button data-key="left">◀</button><button data-key="right">▶</button>' +
    btn("Stage", "stage()") +
    '<button id="boost" onclick="boost()">Boost</button><button class="primary" data-key="gas">Thrust</button>';
  for (let el of dock.querySelectorAll("[data-key]")) {
    el.ondragstart = () => false;
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      keys[el.dataset.key] = true;
    };
    el.onlostpointercapture = () => (keys[el.dataset.key] = false);
  }
  notify(perfect ? "Perfect ignition!" : "Hold thrust ↑");
}
function stage() {
  if (phase !== "fly" || f.fall) return;
  if (f.r.tanks <= 1 || f.fuel > capacity(b) * (f.r.tanks - 1))
    return notify("No empty tank");
  f.r.tanks--;
  burst(10);
  sound.play("click", 0.48, 0.56);
  notify("Tank dropped!");
}
function boost() {
  if (phase === "fly" && f.charges && !f.fall) {
    sound.play("launch", 0.36, 1.48);
    f.charges--;
    f.boost += 1.5;
  }
}
function pauseGame() {
  if (phase !== "fly" || panel.open) return;
  keys = {};
  modal(
    "Paused",
    btn("Resume", "panel.close()", "primary") + btn("Abort flight", "build()"),
  );
}
function burst(n) {
  for (let i = 0; i < n; i++)
    sparks.push({
      x: f.x,
      y: 0,
      dx: Math.random() * 100 - 50,
      dy: Math.random() * 110 - 65,
      life: 0.4 + Math.random() * 0.6,
      color: [gold, white, "#ff6633", steel][i % 4],
    });
}
// Map the short physics simulation onto astronomical distances.
function altitude(h) {
  return Math.floor(gates[s.base] + 450 * Math.expm1(h / 450));
}
function update(dt) {
  let r = f.r;
  f.time += dt;
  if (f.fall) {
    f.fall += dt;
    if (f.fall > 1.6) finish();
    return;
  }
  let steer = Number(!!keys.right) - Number(!!keys.left);
  f.angle =
    steer * 0.38 +
    (Math.sin(f.time * 2.8) * (0.15 + 0.09 * (r.tanks - 1))) / (1 + r.lv[2]);
  f.vx += (f.angle * 250 - f.vx) * dt * 5;
  let bound = W / 2 - 21;
  f.x = Math.max(-bound, Math.min(bound, f.x + f.vx * dt));
  let burn = keys.gas ? 1 : 0.76;
  f.boost = Math.max(0, f.boost - dt);
  let thrust =
    (f.fuel > 0 ? power(r) * burn : 0) + (f.boost ? 180 * 1.65 ** r.lv[3] : 0);
  f.fuel = Math.max(0, f.fuel - dt * (keys.gas ? 1 : 0.92));
  let drag = 0.19 / (1 + 0.55 * r.lv[4]);
  f.v +=
    ((thrust * Math.cos(f.angle)) / weight(r) -
      [9.8, 3, 5, 4][s.base] -
      (thrust ? drag : 0.55) * f.v) *
    dt;
  f.h = Math.max(0, f.h + f.v * dt);
  f.peak = Math.max(f.peak, f.h);
  f.speed = Math.max(f.speed, f.v);
  let speed = Math.min(110, 14 + f.v * 1.35),
    step = speed * dt;
  f.scroll += step;
  f.spawn -= step;
  if (f.spawn <= 0) {
    f.spawn = 55 + Math.random() * 50;
    let p = Math.random();
    objects.push({
      x: Math.max(-bound, Math.min(bound, f.x + Math.random() * 140 - 70)),
      y: -8,
      type: p < 0.28 ? "rock" : p < 0.45 ? "fuel" : "coin",
    });
  }
  for (let o of objects) {
    o.y += step;
    if (Math.abs(o.x - f.x) < 13 && Math.abs(o.y - H * 0.58) < 20) {
      o.y = H + 30;
      if (o.type === "rock") {
        f.hp--;
        f.v *= 0.78;
        burst(14);
        if (f.hp) sound.play("crash", 0.2, 1.7);
        notify("Hull hit!");
      } else if (o.type === "coin") {
        sound.play("coin", 0.36);
        f.coins++;
        notify("+1 coin");
      } else {
        f.fuel = Math.min(r.tanks * capacity(r), f.fuel + 1.6);
        sound.play("upgrade", 0.22, 1.45);
        notify("+ Fuel");
      }
    }
  }
  objects = objects.filter((o) => o.y < H + 10);
  let h = altitude(f.h);
  let checkpoint = marks.filter((m) => m <= h && m > gates[s.base]).pop();
  if (checkpoint && checkpoint !== f.checkpoint) {
    f.checkpoint = checkpoint;
    notify(
      (bases[gates.indexOf(checkpoint)] || dist(checkpoint)) + " reached!",
    );
    burst(20);
  }
  if (!f.record && s.best > 0 && h > s.best) {
    sound.play("upgrade", 0.3, 1.15);
    f.record = true;
    notify("New record!");
    burst(30);
  }
  if (f.v <= 0 || !f.hp || h >= end) {
    f.fall = dt;
    f.safe = r.chute && f.hp > 0;
    f.escape = h >= end;
    if (!f.safe && !f.escape) {
      sound.play("crash", 0.34);
      burst(75);
    } else sound.play("upgrade", 0.32, 0.85);
    notify(
      f.escape
        ? "Solar system escaped!"
        : f.safe
          ? "Chute deployed!"
          : !f.hp
            ? "Hull breached!"
            : "Out of lift!",
    );
  }
  $("height").textContent = dist(h);
  $("health").textContent = "♥ " + f.hp + "  •  $ × " + f.coins;
  goal.innerHTML =
    "Fuel " +
    f.fuel.toFixed(1) +
    " s • " +
    fmt(f.speed) +
    ' m/s<progress max="' +
    r.tanks * capacity(r) +
    '" value="' +
    f.fuel +
    '"></progress>';
  $("boost").textContent = "Boost ×" + f.charges;
  dock.children[2].disabled =
    r.tanks < 2 || f.fuel > capacity(r) * (r.tanks - 1);
  $("boost").disabled = !f.charges;
}
function finish() {
  phase = "result";
  notify("");
  let h = altitude(f.peak),
    old = s.best,
    local = h - gates[s.base];
  let bonus = 0,
    events = [];
  marks.forEach((m, i) => {
    if (old < m && h >= m) {
      bonus += 50 * (i + 1);
      events.push(
        bases[gates.indexOf(m)]
          ? bases[gates.indexOf(m)] + " unlocked"
          : "Reached " + dist(m),
      );
    }
  });
  [
    f.perfect,
    f.coins >= 3,
    local >= 1000 && !b.pods,
    b.cargo && local >= 1e5,
    f.safe && local >= 5000,
  ].forEach((ok, i) => {
    if (ok && !s.won.includes(i)) {
      s.won.push(i);
      bonus += 100 * (i + 1);
      events.push(challenges[i]);
    }
  });
  let pay = Math.round(
    (18 + f.peak * 0.48 + f.coins * 16) *
      (1 + 0.1 * s.lab[1] + 0.35 * b.cargo + 0.2 * !!f.safe + 0.25 * s.base),
  );
  s.cash += pay + bonus;
  s.best = Math.max(h, old);
  s.runs.push({ h, speed: fmt(f.speed), time: (f.time - f.fall).toFixed(1) });
  s.runs.sort((a, b) => b.h - a.h);
  s.runs.length = Math.min(5, s.runs.length);
  save();
  if (parent !== window)
    parent.postMessage({ type: "gagu:score", score: s.best }, location.origin);
  modal(
    f.escape ? "Universe cleared!" : h > old ? "New record!" : "Flight report",
    "<h3>" +
      dist(h) +
      "</h3><p>" +
      (f.escape
        ? "Next universe available in research"
        : f.safe
          ? "Soft landing"
          : !f.hp
            ? "Too many rocks"
            : "Gravity wins again") +
      "</p>" +
      row("Previous best", dist(old)) +
      row("Top speed", fmt(f.speed) + " m/s") +
      row("Flight time", (f.time - f.fall).toFixed(1) + " s") +
      row("Flight + " + f.coins + " coins", cash(pay)) +
      events.map((e) => "<div>★ " + e + "</div>").join("") +
      row("Bonuses", cash(bonus)) +
      "<h3>Earned " +
      cash(pay + bonus) +
      "</h3>" +
      btn("Build", "build()", "primary") +
      btn("Retry", "build();arm()"),
    "build()",
  );
}
panel.oncancel = (e) => {
  if (phase === "result") {
    e.preventDefault();
    build();
  }
};
onblur = () => {
  keys = {};
  pauseGame();
};
const bindings = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "gas",
  KeyW: "gas",
};
onkeydown = (e) => {
  if (panel.open) return;
  if (e.code === "Space" || bindings[e.code]) e.preventDefault();
  if (e.repeat) return;
  if (e.code === "Space") {
    if (phase === "build") arm();
    else if (phase === "arm") ignite();
  }
  if (phase !== "fly") return;
  if (bindings[e.code]) keys[bindings[e.code]] = true;
  if (e.code === "KeyB") boost();
  if (e.code === "KeyS") stage();
  if (e.code === "Escape") pauseGame();
};
onkeyup = (e) => (keys[bindings[e.code]] = false);
function drawFlight(dt) {
  let y = H * 0.58,
    x = W / 2 + f.x;
  if (s.best > gates[s.base] && !f.record) {
    let diff = 450 * Math.log1p((s.best - gates[s.base]) / 450) - f.h;
    let marker = y - diff * Math.min(2, 110 / Math.max(1, f.v));
    if (marker > 0) for (let i = 0; i < W; i += 10) box(i, marker, 6, 2, gold);
  }
  for (let o of objects) {
    let a = W / 2 + o.x;
    if (o.type === "coin") coin(a, o.y);
    else if (o.type === "fuel") {
      metal(a - 5, o.y - 6, 11, 12, palettes[2]);
      box(a - 3, o.y, 7, 2, white);
      box(a - 1, o.y - 2, 2, 6, white);
    } else {
      disc(a, o.y, 8, ink);
      disc(a, o.y, 7, "#946056");
      disc(a - 1, o.y - 2, 5, "#cb9278");
      disc(a + 2, o.y, 2, "#734554");
    }
  }
  if (!f.fall || f.safe || f.escape) {
    c.save();
    c.translate(x, y + Math.min(f.fall * 25, 40));
    c.rotate(f.angle);
    let scale = Math.min(0.62, 55 / (63 + 16 * f.r.tanks));
    c.translate(0, scale * (32 + 8 * f.r.tanks));
    drawShip(
      f.r,
      scale,
      !f.fall && f.fuel > 0,
      f.boost > 0 && !f.fall,
      !f.fuel,
    );
    if (f.safe) {
      c.scale(scale, scale);
      let a = -90 - 16 * f.r.tanks;
      for (let i = -30; i <= 30; i += 15) line(0, a + 38, i, a, 2, white);
      for (let i = -30; i <= 30; i++)
        box(
          i,
          a - Math.sqrt(900 - i * i) * 0.6,
          1,
          Math.sqrt(900 - i * i) * 0.6 + 1,
          i % 16 < 8 ? "#ff5343" : white,
        );
    }
    c.restore();
  }
  if (f.fall && !f.safe && !f.escape) {
    for (let i = 0; i < 4; i++) {
      let a = f.fall;
      c.save();
      c.translate(
        x + (i - 1.5) * a * 32,
        y + 65 * a * a - 48 * a + (i - 2) * 12,
      );
      c.rotate(a * (i - 1.6) * 4);
      c.scale(0.75, 0.75);
      let p = palettes[f.r.lv[i]];
      if (i === 0) bell(0, p);
      if (i === 1) tank(0, p);
      if (i === 2) fin(0, p);
      if (i === 3) cone(0, palettes[f.r.lv[4]]);
      c.restore();
    }
  }
  for (let p of sparks) {
    p.x += p.dx * dt;
    p.y += p.dy * dt;
    p.dy += 130 * dt;
    p.life -= dt;
    box(W / 2 + p.x, y + p.y, 4, 4, p.color);
  }
  sparks = sparks.filter((p) => p.life > 0);
}
// Rasterize the ship once at native pixel resolution before rotation.
const sprite = document.createElement("canvas");
sprite.width = 96;
sprite.height = 176;
function drawShip(r, scale, fire, boosting, panic) {
  let old = c;
  c = sprite.getContext("2d");
  c.setTransform(1, 0, 0, 1, 48, 136);
  c.clearRect(-48, -136, 96, 176);
  rocket(r, t, fire, boosting, panic);
  c = old;
  c.imageSmoothingEnabled = false;
  c.drawImage(sprite, -48 * scale, -136 * scale, 96 * scale, 176 * scale);
}
let last = 0;
function frame(ms) {
  let dt = Math.min(0.04, (ms - last) / 1000);
  last = ms;
  if (panel.open) dt = 0;
  t += dt;
  let height = Math.max(
    200,
    Math.round((155 * sky.clientHeight) / sky.clientWidth),
  );
  let width = Math.round((height * sky.clientWidth) / sky.clientHeight);
  if (width !== W || height !== H) {
    sky.width = W = width;
    sky.height = H = height;
  }
  if (phase === "arm") {
    needle = 0.5 - 0.5 * Math.cos((t - start) * 4);
    $("needle").style.left = needle * 99 + "%";
  }
  if (phase === "fly" && dt) update(dt);
  const powered = phase === "fly" && !panel.open && !f.fall;
  sound.engine(!powered ? 0 : f.boost ? 3 : !f.fuel ? 0 : keys.gas ? 2 : 1);
  scene(t, f ? f.scroll : 0, s.base, f ? altitude(f.h) : 0);
  if (f) drawFlight(dt);
  else {
    c.save();
    c.translate(Math.floor(W / 2), H - 39);
    let scale = Math.min(
      1.52,
      (H - (W < 330 ? 100 : 87)) / (63 + b.tanks * 16),
    );
    drawShip(b, scale, false, false, false);
    c.restore();
  }
  requestAnimationFrame(frame);
}
build();
requestAnimationFrame(frame);
