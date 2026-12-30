import { software } from "./software.js";
import "./style.css";
import { generate, dist } from "./labyrinth.js";
import { renderer } from "./render.js";
const $ = (id) => document.getElementById(id),
  show = (id, yes) => ($(id).hidden = !yes),
  html = (id, s) => {
    if ($(id).innerHTML !== s) $(id).innerHTML = s;
  };
const get = (k, d = 0) => {
  try {
    return Number(localStorage.getItem("egen-" + k) ?? d);
  } catch {
    return d;
  }
};
const set = (k, v) => {
  try {
    localStorage.setItem("egen-" + k, v);
  } catch {}
};
let best = get("depth"),
  sensitivity = get("look", 22),
  sound = get("sound", 1),
  painted = get("art", 1),
  ctx,
  view,
  p,
  f,
  mode = "home",
  keys = {},
  time = 0,
  last = 0,
  toast = 0,
  edge = 0;
const pad = (n) => String(n).padStart(2, "0");
const record = () => html("record", best ? pad(best) : "—");
record();
function tone(base, end, sec = 0.18, volume = 0.044, type = "sine") {
  if (!sound) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") ctx.resume();
    let a = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime;
    a.type = type;
    a.frequency.setValueAtTime(base, t);
    a.frequency.exponentialRampToValueAtTime(end, t + sec);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + sec);
    a.connect(gain).connect(ctx.destination);
    a.start();
    a.stop(t + sec);
  } catch {}
}
const toggle = () => {
  sound = 1 - sound;
  set("sound", sound);
  soundIcon();
  tone(390, 820);
};
function soundIcon() {
  $("waves").setAttribute(
    "d",
    sound ? "M16 8Q20 12 16 16M19 5Q26 12 19 19" : "M16 9L22 15M16 15L22 9",
  );
}
soundIcon();
$("audio").onclick = toggle;
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    alert("Use your browser’s fullscreen shortcut (F11).");
  }
};
for (let i = 0; i < 54; i++)
  $("dust").insertAdjacentHTML(
    "beforeend",
    '<b style="left:' +
      Math.random() * 100 +
      "%;top:" +
      Math.random() * 125 +
      "%;animation-delay:-" +
      Math.random() * 10 +
      's"></b>',
  );
function menu(state, name, body, actions) {
  mode = state;
  keys = {};
  edge = 0;
  $("world").style.cursor = "auto";
  if (document.pointerLockElement) document.exitPointerLock?.();
  show("modal", true);
  show("tools", false);
  html(
    "panel",
    '<svg viewBox="0 0 100 66"><use href="#eye"/></svg><h3>' +
      name +
      "</h3>" +
      body,
  );
  for (let [label, fn, primary] of actions) {
    let b = document.createElement("button");
    b.textContent = label;
    b.disabled = !fn;
    if (primary) b.className = "primary";
    b.onclick = () => {
      tone(310, 155);
      fn();
    };
    $("panel").append(b);
  }
  $("panel").scrollTop = 0;
}
function home() {
  mode = "home";
  show("hud", false);
  $("world").style.cursor = "auto";
  show("home", true);
  show("tools", true);
  show("modal", false);
  record();
}
const rows = (a) =>
  a
    .map(
      ([x, y]) => '<div class="line">' + x + "<small>" + y + "</small></div>",
    )
    .join("");
function guide() {
  menu(
    "guide",
    "Field Guide",
    "<p>Descend as far as you can. Find the golden double chevron and press E. Death ends your run.</p>" +
      rows([
        ["Move · Sprint · Jump", "WASD · Shift · Space"],
        ["Look · Turn", "Mouse · ← →"],
        ["Attack · Dodge", "Left click / F · Right click"],
        ["Open the Eye · Interact", "Q · E"],
        ["Weapon · Pack · Pause", "1 / 2 · Tab · Esc"],
      ]) +
      "<p>Hold attack to strike a creature in front of you, or slip past. Q reveals a gold trail and red traps for five seconds. Each use costs 10 pure essence or 8 maximum HP.</p><p>Walk to the glowing chest on floor 2 and press E to take Shinki. Every fifth floor offers a blessing, trade and purification. Hunt a guardian on floor 4 to learn the Hōhin recipe.</p><small>Desktop · Keyboard and mouse</small>",
    [["Return", p && $("home").hidden ? pause : home, true]],
  );
}
function settings() {
  menu(
    "settings",
    "Settings",
    '<label>Mouse sensitivity<input id="look" type="range" min="6" max="60" value="' +
      sensitivity +
      '"></label><label>Sound effects<input type="checkbox" id="snd" ' +
      (sound ? "checked" : "") +
      '></label><label>Painted enemy sprites<input type="checkbox" id="painted" ' +
      (painted ? "checked" : "") +
      "></label>",
    [["Done", p && $("home").hidden ? pause : home, true]],
  );
  $("look").oninput = (e) => {
    sensitivity = +e.target.value;
    set("look", sensitivity);
  };
  $("snd").onchange = toggle;
  $("painted").onchange = () => {
    painted = 1 - painted;
    set("art", painted);
    if (p) p.painted = painted;
  };
}
$("guide").onclick = guide;
$("settings").onclick = settings;
// Native pointer lock is only allowed from a trusted input event.
// Sandboxed frames can deny it. In that case edge turning permits full rotations.
let captured = false,
  requesting = false,
  freeLook = false;
function denied() {
  requesting = false;
  if (mode === "play" && !document.pointerLockElement) {
    freeLook = true;
    html(
      "mouseNote",
      "Mouse unlocked · Click to retry or move to an edge to turn",
    );
  }
}
function capture() {
  if (document.pointerLockElement || requesting) return;
  if (!$("world").requestPointerLock) return denied();
  requesting = true;
  try {
    const result = $("world").requestPointerLock();
    window.setTimeout?.(() => {
      if (requesting && !document.pointerLockElement) denied();
    }, 1200);
    result?.catch(denied);
  } catch {
    denied();
  }
}
document.onpointerlockerror = denied;
function resume() {
  keys = {};
  mode = "play";
  $("world").style.cursor = "none";
  edge = 0;
  freeLook = false;
  requesting = false;
  captured = false;
  html("mouseNote", "");
  show("modal", false);
  show("tools", false);
  capture();
}
function pause() {
  menu("pause", "Paused", "<em>Floor " + pad(f.n) + " · " + f.name + "</em>", [
    ["Resume", resume, true],
    ["Field guide", guide],
    ["Settings", settings],
    [
      "End expedition",
      () =>
        menu(
          "confirm",
          "Return to dust?",
          "<p>Your current expedition will end.</p>",
          [
            ["Keep playing", resume],
            [
              "End expedition",
              () => death("You surrendered to the labyrinth."),
            ],
          ],
        ),
    ],
  ]);
}
function notify(msg, d = 3) {
  html("alert", msg);
  toast = d;
}
function start() {
  tone(125, 38, 1.5, 0.12);
  try {
    view ??= $("world").getContext("webgl2")
      ? renderer($("world"))
      : software($("world"));
  } catch (err) {
    menu(
      "error",
      "WebGL unavailable",
      "<p>Use a desktop browser with hardware acceleration enabled. Restart your browser after changing the setting.</p>",
      [["Back", home]],
    );
    console.error(err);
    return;
  }
  p = {
    painted,
    hp: 100,
    max: 100,
    cap: 100,
    raw: 0,
    pure: 0,
    shade: 0,
    deep: 1,
    kills: 0,
    imp: 0,
    errands: new Set(),
    uses: 0,
    seed: Math.floor(Math.random() * 1e8),
    cleared: new Set(),
    gifts: new Set(),
    blessings: [],
    regen: 0,
    power: 1,
    speed: 1,
    armor: 0,
    price: 10,
    duration: 5,
    step: 0,
    elapsed: 0,
    swing: 0,
    cool: 0,
    dodge: 0,
    hit: 0,
    combat: 0,
  };
  show("home", false);
  show("hud", true);
  resume();
  enter(1);
}
$("play").onclick = start;
const names = ["Hollow", "Briar imp", "Ash eater", "The Keeper"];
function initEnemy(e) {
  e.hp = e.max = Math.round([36, 25, 48, 180][e.type] * (1 + f.n * 0.055));
  e.delay = 0.85;
  e.flash = 0;
}
function enter(n) {
  f = generate(p.seed, n);
  if (!f.safe && p.shinki) f.stations = [];
  Object.assign(p, f.spawn, {
    yaw: 0,
    pitch: 0,
    y: 0,
    vy: 0,
    eye: 0,
    reverse: 0,
    lock: null,
    deep: Math.max(p.deep, n),
    swing: 0,
  });
  if (p.deep > best) {
    best = p.deep;
    set("depth", best);
  }
  for (let e of f.enemies) initEnemy(e);
  view.build(f);
  tone(145, 43, 0.8, 0.09);
  html(
    "floor",
    "<small>FLOOR " +
      pad(n) +
      (p.cleared.has(n) ? " · CLEARED" : "") +
      "</small><br>" +
      f.name,
  );
  let msg =
    n === 1
      ? "Find the golden descent  ·  Q reveals the path for 8 max HP"
      : f.safe
        ? "Sanctuary  ·  Approach a stall to interact"
        : p.cleared.has(n)
          ? "Only shades remain"
          : n % 5 === 4
            ? "A Keeper guards the vessel recipe"
            : "Find the golden descent";
  if (!f.safe && !p.shinki && n >= 2)
    msg = "A sealed chest lies ahead · Press E beside it";
  notify(msg, 5);
  hud();
  view.draw(f, p, time);
  if (f.safe && !p.gifts.has(n)) blessing();
}
const gifts = [
  ["Vitality · Heal 1% per second out of combat", () => (p.regen += 0.01)],
  ["Swift foot · Move 12% faster", () => (p.speed += 0.12)],
  ["Bloodlust · Deal 20% more damage", () => (p.power += 0.2)],
  [
    "Constitution · Gain 20 maximum HP",
    () => {
      p.hp += 20;
      p.max += 20;
      p.cap += 20;
    },
  ],
  ["Patience · Extend sight by 1 second", () => p.duration++],
  ["Iron skin · Reduce damage by 8%", () => (p.armor += 0.08)],
  [
    "Insight · Spend 1 less pure essence",
    () => (p.price = Math.max(2, p.price - 1)),
  ],
];
function blessing() {
  let pool = gifts.filter((_, i) => i !== 6 || p.price > 2),
    options = [];
  while (options.length < 3)
    options.push(pool.splice(Math.floor(f.r() * pool.length), 1)[0]);
  menu(
    "bless",
    "Sanctuary " + pad(f.n),
    "<p>Choose one blessing for the rest of this expedition.</p><em>" +
      (f.n === 5
        ? "“You remember descending. Do you remember entering?”"
        : f.n === 10
          ? "“Something below us wanted to see.”"
          : "“The walls breathe in time with you.”") +
      "</em>",
    options.map(([title, fn]) => [
      title,
      () => {
        p.gifts.add(f.n);
        p.blessings.push(title.split(" ·")[0]);
        fn();
        resume();
        notify(
          "Jade · Shrine   /   Red · Arms   /   Gold · Monk   /   Violet · Travel",
          7,
        );
      },
    ]),
  );
}
function stats() {
  return rows([
    ["Health", Math.ceil(p.hp) + " / " + p.max + "  (cap " + p.cap + ")"],
    ["Corrupted", p.raw + " / " + (p.awake ? 400 : 150)],
    ["Pure", p.pure + " / " + (p.awake ? 150 : 50)],
    ["Shade", p.shade + " / " + (p.awake ? 150 : 50)],
  ]);
}
function shrine() {
  const here = nearby();
  if (!here || !f.safe) return resume();
  const shop = here.kind === "market";
  const buy = (label, cost, fn) => [
    label + " · " + cost + " corrupted",
    p.raw >= cost
      ? () => {
          p.raw -= cost;
          p.imp = Math.min(p.imp, p.raw);
          fn();
          shrine();
        }
      : null,
  ];
  let actions = [
    ["Return to haven", resume, true],
    buy("Purify 10 essence", 10, () => (p.pure += 10)),
  ];
  if (p.pure + 10 > (p.awake ? 150 : 50)) actions.pop();
  if (p.max < p.cap)
    actions.push([
      "Restore 8 max HP · 5 pure",
      p.pure >= 5
        ? () => {
            p.pure -= 5;
            p.max = Math.min(p.cap, p.max + 8);
            shrine();
          }
        : null,
    ]);
  if (p.hp < p.max)
    actions.push(
      buy("Heal 35 HP", 10, () => (p.hp = Math.min(p.max, p.hp + 35))),
    );
  if (!p.awake) actions.push(["Forge Hōhin", forge]);
  if (!shop) return menu("shrine", "Purification shrine", stats(), actions);
  actions = [["Leave stall", resume, true]];
  if (!p.pistol)
    actions.push(buy("Revolver", 35, () => (p.pistol = p.gun = true)));
  if (!p.plate)
    actions.push(
      buy("Plate · 20% protection", 25, () => {
        p.plate = true;
        p.armor += 0.2;
      }),
    );
  if (!p.blade) actions.push(buy("Tempered sword", 20, () => (p.blade = true)));

  if (!p.shadeMail)
    actions.push([
      "Shade mail · Resist traps · 20 shade",
      p.shade >= 20
        ? () => {
            p.shade -= 20;
            p.shadeMail = true;
            shrine();
          }
        : null,
    ]);
  menu(
    "shrine",
    "Arms merchant",
    stats() + (actions.length === 1 ? "<p>You own every item here.</p>" : ""),
    actions,
  );
}
function monk() {
  menu(
    "monk",
    "The blind monk",
    "<p><em>“The roots are moving again. Bring me sixteen measures of unpurified briar imp essence. I can draw the thorns from your blood.”</em></p><p>Restore 40 health and receive 10 pure essence. Once per haven. Trade and purification spend other essence first.</p>" +
      rows([["Briar imp essence", p.imp + " / 16"]]),
    [
      [
        "Deliver essence",
        p.imp >= 16 && p.pure + 10 <= (p.awake ? 150 : 50)
          ? () => {
              p.imp -= 16;
              p.raw -= 16;
              p.errands.add(f.n);
              p.hp = Math.min(p.max, p.hp + 40);
              p.pure += 10;
              resume();
              notify("Briar essence delivered · Restored vitality and 10 pure");
            }
          : null,
      ],
      ["Return", resume],
    ],
  );
}
function forge() {
  menu(
    "forge",
    "Hōhin",
    stats() +
      "<p>" +
      (p.recipe
        ? "The Keeper left a pattern in your palm."
        : "Defeat a Keeper on an uncleared floor ending in 4 or 9.") +
      "<br>Requires Shinki, the Keeper’s heart, 30 shade, 40 pure and 75 corrupted essence. Revisit cleared floors for shade.</p>",
    [
      [
        "Craft vessel",
        p.shinki && p.recipe && p.shade >= 30 && p.raw >= 75 && p.pure >= 40
          ? () => {
              p.shade -= 30;
              p.raw -= 75;
              p.imp = Math.min(p.imp, p.raw);
              p.pure -= 40;
              p.awake = true;
              tone(95, 700, 2);
              menu(
                "truth",
                "Butsugen",
                "<p>Every statue turns toward you. Above the stone, something opens its eye.</p><em>“I gave you eyes because I wished to see myself. Come home.”</em>",
                [["Open your eyes", resume, true]],
              );
            }
          : null,
      ],
      ["Back", shrine],
    ],
  );
}
function travel() {
  menu(
    "travel",
    "Travel",
    "<p>Travel to an attuned sanctuary or retrace the last four floors to harvest shade. The golden descent still leads forward.</p>",
    [
      ["Back", resume],
      ...[...p.gifts]
        .filter((n) => n !== f.n)
        .concat([1, 2, 3, 4].map((i) => f.n - i))
        .map((n) => [
          "Floor " + pad(n) + (n % 5 ? " · Shades" : " · Haven"),
          () => {
            resume();
            enter(n);
          },
        ]),
    ],
  );
}
function pack() {
  menu(
    "pack",
    p.awake ? "Hōhin" : p.shinki ? "Shinki" : "Unbound",
    stats() +
      rows([
        [
          "Weapon",
          p.gun ? "Revolver" : p.blade ? "Tempered sword" : "Rusty sword",
        ],
        ["Protection", Math.round(Math.min(0.8, p.armor) * 100) + "%"],
        ["Shade mail", p.shadeMail ? "Equipped · trap resist" : "None"],
        ["Keeper recipe", p.recipe ? "Known" : "Unknown"],
      ]) +
      "<p>" +
      (p.blessings.join(" · ") || "No blessings yet") +
      "</p>",
    [["Return", resume, true]],
  );
}
function death(cause) {
  tone(110, 25, 1.8, 0.12);
  menu(
    "dead",
    "The eye closes",
    "<em>" +
      cause +
      "</em><p></p>" +
      rows([
        ["Deepest floor", pad(p.deep)],
        ["Personal best", pad(best)],
        [
          "Time survived",
          Math.floor(p.elapsed / 60) + "m " + Math.floor(p.elapsed % 60) + "s",
        ],
        ["Slain", p.kills],
        ["Divine sight", p.uses + " uses"],
      ]),
    [
      ["Descend again", start, true],
      ["Main menu", home],
    ],
  );
}
function eye() {
  if (f.safe) return notify("Sight rests in the sanctuary", 1.2);
  if (p.eye > 0) return notify("Eye already open · No additional cost", 1.15);
  if (p.shinki && p.pure >= p.price) {
    p.pure -= p.price;
    p.lastCost = "−" + p.price + " pure";
  } else if (p.max > 8) {
    p.max -= 8;
    p.hp = Math.min(p.max, p.hp);
    p.lastCost = "−8 max HP";
  } else return notify("Not enough life to sacrifice");
  notify(p.lastCost, 1.4);
  p.uses++;
  p.eye = p.duration;
  tone(230, 820, 1, 0.035);
}
function hurt(d, cause) {
  if (p.hit > 0 || p.dodge > 1.05 || mode !== "play") return;
  p.hp -= Math.ceil(d * (1 - Math.min(0.8, p.armor)));
  p.hit = 0.48;
  p.combat = 6;
  tone(100, 26, 0.32, 0.11, "triangle");
  if (p.hp <= 0) death(cause);
}
function target() {
  let best = null,
    val = -Infinity;
  for (let e of f.enemies) {
    const d = dist(p, e),
      dot =
        d < 0.55
          ? 1
          : ((e.x - p.x) * Math.sin(p.yaw) - (e.z - p.z) * Math.cos(p.yaw)) /
            (d || 1);
    if (d > (p.gun ? 19 : 3.3) || dot < 0.34 || !f.visible(p, e)) continue;
    if (dot - d * 0.027 > val) {
      best = e;
      val = dot - d * 0.027;
    }
  }
  return best;
}
function attack(e) {
  p.cool = p.gun ? 0.56 : 0.42;
  p.swing = 1;
  tone(p.gun ? 190 : 390, 40, 0.16, 0.055, "triangle");
  if (!e) return;
  p.combat = 5;
  e.hp -= (p.gun ? 34 : p.blade ? 32 : 21) * p.power;
  e.flash = 0.2;
  if (e.hp > 0) return;
  e.mesh?.removeFromParent();
  f.enemies.splice(f.enemies.indexOf(e), 1);
  p.kills++;
  let shade = p.cleared.has(f.n) || e.summon,
    amount = [10, 8, 14, 35][e.type];
  if (!shade && e.type === 1 && p.shinki)
    p.imp += Math.min(amount, Math.max(0, (p.awake ? 400 : 150) - p.raw));
  if (shade) p.shade = Math.min(p.awake ? 150 : 50, p.shade + amount);
  else if (p.shinki) p.raw = Math.min(p.awake ? 400 : 150, p.raw + amount);
  if (e.type === 3 && !shade) {
    p.recipe = true;
    notify("Keeper’s heart  ·  Hōhin recipe learned");
  } else
    notify(
      shade
        ? "Shade harvested"
        : p.shinki
          ? "Corrupted essence harvested"
          : "No vessel  ·  Essence lost",
      1.1,
    );
  if (p.lock && !f.enemies.some((v) => v.summon)) {
    p.lock = null;
    notify("The seal breaks");
  }
}
function trip(t) {
  t.used = true;
  tone(180, 32, 0.58, 0.09, "sawtooth");
  if (t.type === 0) {
    notify("Spikes");
    hurt(p.shadeMail ? 7 : 17, "Caught on hidden spikes.");
  }
  if (t.type === 1) {
    p.reverse = 9;
    notify("Reversal array  ·  Controls shifted");
  }
  if (t.type === 2) {
    p.lock = t;
    notify("Slaughter array  ·  Kill the three shades");
    for (let i = 0; i < 3; i++) {
      let e = {
        x: t.x + Math.cos(i * 2.094) * 1.56,
        z: t.z + Math.sin(i * 2.094) * 1.56,
        type: 1,
        summon: true,
      };
      initEnemy(e);
      view.spawn(e);
      f.enemies.push(e);
    }
  }
  if (t.type === 3) {
    notify("False descent  ·  The labyrinth deceives you");
    hurt(p.shadeMail ? 5 : 12, "Lost to a false descent.");
  }
  if (t.type === 4) {
    Object.assign(p, f.spawn);
    p.yaw += Math.PI;
    notify("Bewildering array  ·  Back where you began");
  }
}
function nearby() {
  return f.stations.find((s) => dist(s, p) < (s.kind === "relic" ? 2.6 : 3.3));
}
function interact() {
  if (p.lock) return notify("Break the seal first");
  const obj = nearby();
  if (obj) {
    switch (obj.kind) {
      case "relic":
        p.shinki = true;
        p.pure = 20;
        obj.open = true;
        if (obj.mesh) obj.mesh.visible = false;
        f.stations = [];
        tone(315, 1200, 0.65);
        return notify("Shinki recovered · +20 pure · Two charges of sight", 4);
      case "monk":
        return p.errands.has(f.n) ? notify("The monk bows in thanks") : monk();
      case "travel":
        return travel();
      default:
        return shrine();
    }
  }
  if (dist(p, f.exit) < 2.55) {
    p.cleared.add(f.n);
    enter(f.n + 1);
  } else
    notify(
      f.safe ? "Walk up to a stall" : "Seek the golden double chevron",
      1.6,
    );
}
function move(o, x, z) {
  function blocked(x, z) {
    if (f.solid(x, z)) return true;
    if (o !== p) return false;
    return f.stations.some(
      (s) =>
        Math.abs(x - s.x) < (s.kind === "relic" ? 1 : 1.9) &&
        Math.abs(z - s.z) < (s.kind === "relic" ? 0.75 : 1.25),
    );
  }
  if (!blocked(o.x + x, o.z)) o.x += x;
  if (!blocked(o.x, o.z + z)) o.z += z;
}
const held = (k) => (keys[k] ? 1 : 0);
function tick(dt) {
  p.elapsed += dt;
  toast -= dt;
  if (toast <= 0) html("alert", "");
  for (let k of ["eye", "cool", "dodge", "hit", "combat", "reverse"])
    p[k] = Math.max(0, p[k] - dt);
  if (p.combat === 0 && p.regen)
    p.hp = Math.min(p.max, p.hp + p.max * dt * p.regen);
  p.swing = Math.max(0, p.swing - dt * 3.7);
  let delta = dt * (p.eye ? (p.awake ? 0.5 : 0.7) : 1);
  time += delta;
  if (freeLook) p.yaw += edge * dt * 2.9;
  p.yaw += (held("ArrowRight") - held("ArrowLeft")) * dt * 2.22;
  let a = held("KeyW") - held("KeyS"),
    b = held("KeyD") - held("KeyA");
  if (p.reverse) [a, b] = [-b, a];
  let dodge = p.dodge > 1.05;
  if (dodge && !a && !b) a = -1;
  const speed =
    ((dodge ? 13 : keys.ShiftLeft ? 6.6 : 4.2) * Math.min(2, p.speed) * dt) /
    Math.max(1, Math.hypot(a, b));
  let prev = { x: p.x, z: p.z },
    sin = Math.sin(p.yaw),
    cos = Math.cos(p.yaw);
  move(p, (sin * a + cos * b) * speed, (-cos * a + sin * b) * speed);
  if (p.lock && dist(p, p.lock) > 2.8) Object.assign(p, prev);
  p.step += dist(prev, p) * 2;
  p.vy -= 18 * dt;
  p.y = Math.max(0, p.y + p.vy * dt);
  if (!p.y) p.vy = 0;
  if (held(p.reverse ? "Space" : "Mouse") || keys.KeyF) {
    if (!p.cool) attack(target());
  }
  if (!p.lock)
    for (let t of f.traps)
      if (!t.used && dist(p, t) < 1.18 && p.y < 0.45) {
        trip(t);
        break;
      }
  if (mode !== "play") return;
  for (let e of f.enemies) {
    if (mode !== "play") break;
    let d = dist(p, e);
    e.flash -= dt;
    if (d > 12 && !e.summon) continue;
    if (!f.visible(p, e)) continue;
    let reach = e.type === 3 ? 2 : 1.24;
    if (d < 0.97 && d > 0.001) {
      const push = (0.97 - d) / d;
      move(e, (e.x - p.x) * push, (e.z - p.z) * push);
    }
    if (d > reach) {
      const stride =
        ((e.type === 1 ? 2.55 : 1.72) *
          Math.min(1.8, 1 + f.n * 0.015) *
          delta) /
        d;
      if (e.flash <= 0) move(e, (p.x - e.x) * stride, (p.z - e.z) * stride);
    } else {
      e.delay -= delta;
      if (e.delay <= 0) {
        e.delay = 1.28;
        hurt(
          [12, 8, 16, 25][e.type] + f.n * 0.45,
          "Slain by " + names[e.type] + ".",
        );
      }
    }
  }
}
function hud() {
  const active = p.eye > 0,
    e = target(),
    near = dist(p, f.exit) < 2.55;
  const hpKey = [Math.ceil(p.hp), p.max, p.cap].join("-");
  if ($("life").dataset.hp !== hpKey) {
    $("life").dataset.hp = hpKey;
    html(
      "life",
      "<small>VITALITY</small>　" +
        Math.max(0, Math.ceil(p.hp)) +
        " / " +
        p.max +
        '<div id="bar"><div style="width:' +
        Math.max(0, Math.ceil((p.hp / p.cap) * 100)) +
        '%"></div></div>',
    );
  }
  html(
    "vessel",
    p.shinki
      ? (p.awake ? "Hōhin" : "Shinki") +
          "<br><small>" +
          p.raw +
          " corrupted · " +
          p.pure +
          " pure</small>"
      : "",
  );
  html("target", e ? names[e.type] + " · " + Math.ceil(e.hp) + " HP" : "");
  html(
    "weapon",
    (p.gun ? "REVOLVER" : p.blade ? "TEMPERED SWORD" : "RUSTY SWORD") +
      "<br><small>Tab · Pack</small>",
  );
  const stall = nearby();
  html(
    "prompt",
    stall
      ? "E　" + stall.label
      : p.lock
        ? "Slay the bound shades"
        : near
          ? "E　 Descend to floor " + pad(f.n + 1)
          : f.safe
            ? "Approach a stall · E to interact"
            : p.reverse
              ? "Reversed " +
                Math.ceil(p.reverse) +
                "s · A forward / D back / W right / S left · Space attack · Click jump"
              : p.elapsed < 9
                ? "WASD move　·　Mouse look　·　Hold click to attack　·　E descend"
                : "",
  );
  let hint = "";
  if (active) {
    let to = f.route(p)[1] || f.exit,
      angle = Math.atan2(to.x - p.x, p.z - to.z) - p.yaw;
    hint =
      ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"][
        ((Math.round((angle * 4) / Math.PI) % 8) + 8) % 8
      ] +
      " " +
      Math.max(0.1, p.eye).toFixed(1) +
      "s · " +
      p.lastCost;
  }
  html(
    "vision",
    f.safe
      ? "Safe ground"
      : "[Q] " +
          (p.awake ? "BUTSUGEN" : "EGEN") +
          " · " +
          (hint || (p.pure >= p.price ? p.price + " pure" : "8 max HP")),
  );
  $("world").style.filter = active
    ? "saturate(.72) contrast(1.18) brightness(1.26)"
    : "";
  $("vignette").style.boxShadow = p.hit
    ? "inset 0 0 140px #f12222"
    : active
      ? "inset 0 0 92px #ffcb57aa"
      : "";
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (mode !== "play") return;
  for (let rem = dt; rem > 0 && mode === "play"; rem -= 0.035)
    tick(Math.min(0.035, rem));
  if (mode === "play") {
    view.draw(f, p, time);
    hud();
  }
}
requestAnimationFrame(frame);
function jump() {
  if (!p.y) p.vy = 6.3;
}
window.onkeydown = (e) => {
  if (e.code === "Escape") {
    if (mode === "play") pause();
    else if (
      ["pause", "pack", "shrine", "monk", "forge", "travel"].includes(mode)
    )
      resume();
    else if (["guide", "settings"].includes(mode)) $("panel").lastChild.click();
    return;
  }
  if (mode !== "play") {
    if (mode === "pack" && e.code === "Tab") {
      e.preventDefault();
      resume();
    }
    return;
  }
  if (["Space", "Tab", "ArrowLeft", "ArrowRight"].includes(e.code))
    e.preventDefault();
  keys[e.code] = true;
  if (e.repeat) return;
  switch (e.code) {
    case "KeyE":
      interact();
      break;
    case "KeyQ":
      eye();
      break;
    case "Space":
      if (!p.reverse) jump();
      break;
    case "Tab":
      pack();
      break;
    case "Digit1":
      p.gun = false;
      break;
    case "Digit2":
      if (p.pistol) p.gun = true;
      break;
  }
};
window.onkeyup = (e) => (keys[e.code] = false);
window.onblur = () => {
  if (mode === "play") pause();
};
document.onpointerlockchange = () => {
  requesting = false;
  if (document.pointerLockElement) {
    if (mode !== "play") {
      document.exitPointerLock();
      return;
    }
    captured = true;
    freeLook = false;
    edge = 0;
    html("mouseNote", "");
  } else if (mode === "play" && captured) {
    captured = false;
    pause();
  }
};
$("world").oncontextmenu = (e) => e.preventDefault();
$("world").onmousedown = (e) => {
  if (mode !== "play") return;
  if (!document.pointerLockElement) capture();
  if (e.button === 0) {
    keys.Mouse = true;
    if (p.reverse) jump();
  }
  if (e.button === 2 && !p.dodge) p.dodge = 1.25;
};
window.onmouseup = () => {
  keys.Mouse = false;
};
$("world").onmouseleave = () => {
  if (document.pointerLockElement) return;
  edge = 0;
  keys.Mouse = false;
};
window.onmousemove = (e) => {
  if (mode !== "play") return;
  if (!document.pointerLockElement) {
    if (!freeLook) return;
    const u = e.clientX / innerWidth;
    edge = u < 0.1 ? -(1 - u * 10) : u > 0.9 ? (u - 0.9) * 10 : 0;
  }
  if (Math.abs(e.movementX) > 500 || Math.abs(e.movementY) > 500) return;
  p.yaw += e.movementX * sensitivity * 0.0001;
  p.pitch = Math.max(
    -1.27,
    Math.min(1.27, p.pitch - e.movementY * sensitivity * 0.0001),
  );
};
