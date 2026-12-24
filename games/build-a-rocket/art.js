// All sprites and scenery share a low-resolution pixel grid.
let c, W, H;
const ink = "#192144",
  steel = "#526387",
  light = "#9cbbd5",
  white = "#fff9e9",
  gold = "#ffbf28";
const palettes = [
  ["#ff5541", "#bb2840", "#ff9970"],
  ["#ffad26", "#cb5027", "#fff271"],
  ["#22ccaa", "#147387", "#98ffcf"],
  ["#4296ff", "#3546b9", "#94faff"],
  ["#bf76ff", "#6336aa", "#fbbdff"],
  ["#fc66ac", "#aa277f", "#ffcddc"],
  ["#93ee30", "#458050", "#fff88d"],
  ["#ffe74b", "#e58828", "#fff"],
];
function box(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function disc(x, y, r, color) {
  for (let i = -r; i <= r; i++) {
    let a = Math.round(Math.sqrt(r * r - i * i));
    box(x - a, y + i, 2 * a + 1, 1, color);
  }
}
function line(x, y, u, v, size, color) {
  let n = Math.max(1, Math.ceil(Math.hypot(u - x, v - y)));
  for (let i = 0; i <= n; i++)
    box(x + ((u - x) * i) / n, y + ((v - y) * i) / n, size, size, color);
}
function metal(x, y, w, h, p = [white, light, "#fff"]) {
  box(x - 1, y - 1, w + 2, h + 2, ink);
  box(x, y, w, h, p[0]);
  box(x + w - Math.ceil(w * 0.25), y, Math.ceil(w * 0.25), h, p[1]);
  box(x + 1, y, 1, h, p[2]);
}
function cone(y, p) {
  for (let i = 0; i < 21; i++) {
    let a = Math.min(9, 1 + Math.floor(i * 0.48));
    box(-a - 1, y + i, 2 * a + 3, 1, ink);
    if (i) {
      box(-a, y + i, 2 * a + 1, 1, p[0]);
      box(a - Math.floor(a / 3), y + i, 1 + Math.floor(a / 3), 1, p[1]);
      box(-a + 1, y + i, 1, 1, p[2]);
    }
  }
}
function bell(y, p) {
  metal(-8, y, 17, 4, p);
  for (let i = 0; i < 8; i++)
    metal(-5 - (i >> 1), y + 5 + i, 11 + 2 * (i >> 1), 1, [
      "#646889",
      "#343d64",
      light,
    ]);
  metal(-9, y + 12, 19, 2, [steel, "#373456", light]);
  box(-7, y + 14, 15, 1, "#ff8636");
}
function fin(y, p) {
  for (let i = 0; i < 17; i++) {
    let w = Math.min(10, 2 + (i >> 1));
    box(0, y + i, w + 1, 2, ink);
    box(0, y + i, w, 1, i > 12 ? p[1] : p[0]);
    box(w - 1, y + i, 1, 1, p[2]);
  }
}
function pod(y, p) {
  metal(-4, y, 9, 19);
  metal(-4, y + 5, 9, 5, p);
  metal(-3, y + 20, 7, 3, [steel, ink, light]);
  for (let i = 0; i < 6; i++)
    metal(-(i >> 1) - 1, y - 6 + i, 3 + 2 * (i >> 1), 1, p);
}
function tank(y, p) {
  metal(-9, y, 19, 15);
  metal(-9, y + 2, 19, 3, p);
  for (let i = 0; i < 3; i++) box(-5 + i * 2, y + 9, 1, 3, steel);
}
function rocket(b, t, fire = false, boost = false, panic = false) {
  let y = -42 - 16 * b.tanks;
  if (fire) flame(0, 0, 7, t);
  for (let side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.translate(9, -29);
    fin(0, palettes[b.lv[2]]);
    for (let i = 0; i < b.pods; i++) {
      c.save();
      let h = 12 - i * 13;
      c.translate(8 + Math.floor(i / 2) * 10, h);
      pod(-23, palettes[b.lv[3]]);
      if (boost) flame(0, 1, 4, t);
      c.restore();
    }
    c.restore();
  }
  bell(-15, palettes[b.lv[0]]);
  for (let i = 0; i < b.tanks; i++) tank(-31 - i * 16, palettes[b.lv[1]]);
  metal(-10, y, 21, 26);
  cone(y - 21, palettes[b.lv[4]]);
  metal(-10, y + 1, 21, 3, palettes[b.lv[4]]);
  disc(0, y + 14, 8, ink);
  disc(0, y + 14, 7, steel);
  disc(0, y + 14, 6, ink);
  disc(0, y + 14, 5, "#177ab5");
  disc(-1, y + 13, 4, "#33dafa");
  box(-3, y + 10, 3, 2, white);
  box(-4, y + 12, 1, 2, white);
  for (let i of [-2, 2]) box(i, y + 14, 1, panic ? 3 : 2, ink);
  if (panic) box(-1, y + 17, 3, 1, ink);
  if (b.chute) metal(10, y + 3, 4, 13, [gold, "#d06b37", white]);
  if (b.cargo) metal(-6, -30, 13, 12, ["#ca8441", "#82432c", gold]);
}
function flame(x, y, r, t) {
  for (let i = 0; i < r * 4 + Math.sin(t * 46) * 4; i++) {
    let w = Math.max(0, Math.round(r - i / 4 + Math.random()));
    box(x - w, y + i, w * 2 + 1, 1, "#ff5426");
    if (w > 1) box(x - w + 2, y + i, w * 2 - 3, 1, gold);
    if (w > 3) box(x - w + 4, y + i, w * 2 - 7, 1, white);
  }
}
function coin(x, y) {
  disc(x, y, 6, "#773c2b");
  disc(x, y, 5, "#ee8913");
  disc(x, y - 1, 4, "#ffe949");
  box(x - 1, y - 3, 2, 6, "#e59411");
  box(x - 3, y - 4, 3, 1, white);
}
function icon(i, lv = 0) {
  let canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  let old = c;
  c = canvas.getContext("2d");
  c.translate(16, 16);
  let p = palettes[lv];
  switch (i) {
    case 0:
      bell(-10, p);
      flame(0, 5, 4, 0);
      break;
    case 1:
      tank(-8, p);
      metal(-6, -12, 13, 3);
      metal(-6, 8, 13, 3);
      break;
    case 2:
      for (let s of [-1, 1]) {
        c.save();
        c.scale(s, 1);
        c.translate(2, -9);
        fin(0, p);
        c.restore();
      }
      break;
    case 3:
      pod(-9, p);
      break;
    case 4:
      cone(-12, p);
      metal(-9, 9, 19, 2);
      break;
    case 5:
      c.scale(2, 2);
      coin(0, 0);
      break;
    case 6:
      metal(-6, -10, 13, 13, [gold, "#e58220", white]);
      for (let s of [-1, 1]) {
        box(7 * s - 1, -9, 3, 3, gold);
        box(10 * s - 1, -9, 2, 7, gold);
        box(8 * s - 1, -3, 3, 2, gold);
      }
      box(-2, 4, 5, 5, gold);
      box(-6, 9, 13, 2, gold);
      break;
    case 7:
      c.rotate(0.7);
      metal(-5, -7, 11, 18);
      cone(-22, p);
      box(-3, -4, 7, 6, ink);
      box(-2, -3, 4, 4, "#1cd5ff");
      box(-9, 5, 3, 8, p[0]);
      box(7, 5, 3, 8, p[0]);
      box(-2, 12, 5, 4, gold);
      break;
  }
  c = old;
  return (
    canvas.outerHTML.replace("<canvas", "<canvas") &&
    '<img alt="" src="' + canvas.toDataURL() + '">'
  );
}
function cloud(x, y, k) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(k, k);
  for (let [offset, color] of [
    [4, "#ffceb5"],
    [2, "#ffe7c8"],
    [0, "#fff9df"],
  ]) {
    for (let [dx, r] of [
      [0, 5],
      [10, 10],
      [20, 8],
      [31, 15],
      [45, 9],
      [57, 4],
    ]) {
      for (let j = 0; j < r; j += 2) {
        let a = Math.round(Math.sqrt(r * r - j * j));
        box(dx - a, offset - j, a * 2, 2, color);
      }
    }
    box(-10, offset, 82, 2, color);
  }
  c.restore();
}
function randomAt(n) {
  let s = Math.sin(n * 125.7 + 29) * 4321;
  return s - Math.floor(s);
}
function scene(t, h, base, distance = 0) {
  let fade = Math.min(1, Math.log10(1 + distance) / 5, h / 270),
    ground = H - 22 + Math.min(H, h * 2);
  let grad = c.createLinearGradient(0, 0, 0, H);
  let colors = [
    ["#459ff7", "#8ee7ff", "#ffecb2"],
    ["#252058", "#725aae", "#ffab94"],
    ["#a54164", "#ff9770", "#ffe49e"],
    ["#342057", "#995fcc", "#ffc084"],
  ][base];
  colors.forEach((v, i) => grad.addColorStop(i * 0.5, v));
  box(0, 0, W, H, grad);
  c.globalAlpha = fade;
  box(0, 0, W, H, "#101436");
  c.globalAlpha = 1;
  for (let i = 1; i < 90; i++) {
    let x = randomAt(i) * W,
      y = (randomAt(-i) * H + h * 0.008) % H;
    box(x, y, 1, 1, white);
    if (i % 13 === 0 && Math.sin(t * 3 + i) > 0.2) {
      box(x - 1, y, 3, 1, white);
      box(x, y - 1, 1, 3, white);
    }
  }
  if (fade > 0.15 && distance >= 1e9) {
    let x = W * 0.76,
      y = H * 0.34;
    disc(x, y, 26, "#923452");
    disc(x - 2, y - 2, 24, "#ff9058");
    for (let i = -16; i <= 14; i += 8)
      box(x - 17 + Math.sin(i) * 4, y + i, 34, 4, "#d3534d");
    if (distance >= 1e11) line(x - 42, y + 10, x + 42, y - 12, 4, "#ffda92");
  } else if (fade > 0.15) {
    let x = W * 0.76,
      y = H * 0.32;
    disc(x, y, 24, "#9695de");
    disc(x - 3, y - 3, 21, "#d2dcff");
    for (let i = 0; i < 5; i++)
      disc(
        x - 15 + randomAt(i) * 24,
        y - 15 + randomAt(i + 12) * 23,
        2 + (i % 3),
        "#a3afe3",
      );
  }
  c.globalAlpha = 1 - fade;
  for (let i = 0; i < Math.ceil(W / 100) + 2; i++)
    cloud(
      ((i * 137 + t * 2) % (W + 110)) - 90,
      ((i * 57 + H * 0.28 + h * 0.32) % (H + 50)) - 15,
      i % 2 ? 1 : 0.65,
    );
  for (let x = -60; x < W + 100; x += 61)
    cloud(x, ground - 40 + Math.sin(x) * 7, 1.4);
  c.globalAlpha = 1;
  if (ground > H + 110) return;
  for (let i = 0; i < 3; i++) {
    let color = base
      ? ["#b079a6", "#755580", "#443660"][i]
      : ["#84b9da", "#518cb6", "#296885"][i];
    for (let x = 0; x < W; x += 2) {
      let y =
        ground -
        50 +
        i * 15 +
        Math.abs(((x + i * 47) % 100) - 50) * 0.45 +
        Math.sin(x / 23) * 10 +
        Math.sin(x / 6) * 2;
      box(x, y, 2, 100, color);
      if (i === 2 && !base) {
        let a = randomAt(x) * 13;
        for (let j = 0; j < a; j += 2)
          box(x - j / 3, y - a + j, 1 + j * 0.7, 3, color);
      }
    }
  }
  for (let x = 0; x < W; x += 3) {
    let y = ground - 5 - randomAt(x) * 6;
    box(x, y, 3, 30, base ? steel : "#12455b");
    if (!base) box(x, y, 3, 2, "#399180");
  }
  box(0, ground, W, 40, ink);
  box(0, ground, W, 4, base ? light : "#65cf64");
  box(0, ground + 5, W, 2, base ? steel : "#397364");
  c.save();
  c.translate(Math.floor(W / 2), Math.round(ground));
  // Service tower with lattice bracing, signal light and cable.
  let X = -Math.min(67, Math.floor(W * 0.34));
  for (let i = 0; i < 5; i++) {
    let y = -21 * (i + 1);
    line(X, y, X + 18, y + 18, 3, steel);
    line(X + 18, y, X, y + 18, 3, steel);
    metal(X - 2, y, 25, 2, [steel, ink, light]);
  }
  for (let x of [X, X + 18])
    for (let i = 0; i < 5; i++)
      metal(x, -105 + 21 * i, 4, 20, i % 2 ? undefined : palettes[0]);
  metal(X - 4, -109, 30, 4, [steel, ink, light]);
  line(X + 6, -110, X + 6, -124, 2, ink);
  disc(X + 7, -125, 2, Math.sin(t * 5) > 0 ? "#ff3535" : gold);
  for (let y of [-88, -53]) {
    metal(X - 3, y, -X - 14, 4, [steel, ink, light]);
    for (let x = X; x < -20; x += 6) box(x, y - 6, 1, 6, steel);
    box(X - 3, y - 6, -X - 14, 1, steel);
  }
  let a = -X + 13;
  box(a, -56, 2, 56, ink);
  disc(a + 1, -56, 2, gold);
  for (let i = 0; i < 22; i++)
    box(
      a + 2 + i,
      -53 + i * 0.22 + Math.sin(i * 0.24 - t * 6) * 1.5,
      1,
      9 - i * 0.23,
      i % 10 < 5 ? "#ff563b" : white,
    );
  for (let s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    metal(34, -12, 16, 14, [steel, ink, light]);
    box(37, -10, 10, 2, gold);
    c.restore();
  }
  metal(-37, -13, 75, 15, [steel, ink, light]);
  box(-36, -10, 73, 7, ink);
  for (let x = -32; x < 34; x += 10) line(x, -9, x - 4, -5, 4, gold);
  metal(-41, -17, 83, 4, [light, steel, white]);
  c.restore();
}
