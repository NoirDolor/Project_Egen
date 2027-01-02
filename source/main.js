import licenses from "./public/credits.txt?raw";
import { contact, fall, fadeCombat, landing } from "./impact.js";
import { contactSound } from "./soundscape.js";
import {
  physical,
  trigger,
  updateTraps,
  beginSeal,
  advanceSeal,
  confine,
  CAGE,
  namesOfTraps,
} from "./hazards.js";
import {
  moveFor,
  advanceShots,
  weapons,
  weaponFor,
  resolveHit,
  vitality,
  nextPulse,
  escalate,
  initFighter,
  stagger,
  fight,
} from "./combat.js";
import { foley, direction, creatureSound } from "./soundscape.js";
import hollowUrl from "./hollow.webp?inline";
import impUrl from "./imp.webp?inline";
import ashUrl from "./ash.webp?inline";
import keeperUrl from "./keeper.webp?inline";
import { software } from "./software.js";
import "./style.css";
import { random, generate, dist } from "./labyrinth.js";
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
let chosenSeed = "";
const mapCode = () => String(p.seed).padStart(8, "0");
let best = get("depth"),
  hints = get("hints", 1),
  sensitivity = get("look", 22),
  sound = get("sound", 1),
  quietEffects = get("quietEffects", 0),
  showWeapon = get("weapon", 1),
  ctx,
  view,
  p,
  f,
  mode = "home",
  keys = {},
  time = 0,
  last = 0,
  toast = 0;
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
// Filtered air, leaves, and cinders. No music playback or network audio.
let air;
function ambience() {
  if (!ctx) return;
  try {
    if (!air) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        gain = ctx.createGain();
      noise.buffer = buffer;
      noise.loop = true;
      filter.type = "bandpass";
      filter.Q.value = 0.74;
      gain.gain.value = 0;
      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.start();
      air = { filter, gain };
    }
    const active = sound && mode === "play" && f;
    air.gain.gain.setTargetAtTime(
      active ? [0.053, 0.023, 0.067, 0.034, 0.025][f.kind] : 0,
      ctx.currentTime,
      0.16,
    );
    if (active)
      air.filter.frequency.setTargetAtTime(
        [220, 1150, 114, 375, 182][f.kind],
        ctx.currentTime,
        0.31,
      );
  } catch {}
}
const toggle = () => {
  sound = 1 - sound;
  set("sound", sound);
  soundIcon();
  tone(390, 820);
  ambience();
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
  ambience();
  releaseMouse();
  $("home").inert = true;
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
  $("panel").setAttribute("tabindex", "-1");
  $("panel").focus?.({ preventScroll: true });
  $("panel").scrollTop = 0;
}
function home() {
  mode = "home";
  show("opening", false);
  show("hud", false);
  releaseMouse();
  $("home").inert = false;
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
function bestiary() {
  const notes = [
    "Found across all three regions. It circles before raking with both claws. Slip behind its outstretched arms.",
    "Native to the Fields of Glass. When it crouches, step sideways out of the two lines. The monk seeks its essence. A turquoise crest marks a Thornspitter. Sidestep its darts.",
    "Native to Cinder Hollow. Its fists send a quake through the floor. Jump as the fists fall, or escape the circle. The Kilncaller has a glowing red crown. Move behind cover before it fires.",
    "The first blow strikes the inner circle. Step inside for the second, or stay well clear. Hunt one on floor 4 for the Hōhin recipe.",
  ];
  menu(
    "bestiary",
    "Denizens",
    [hollowUrl, impUrl, ashUrl, keeperUrl]
      .map(
        (url, i) =>
          '<div class="entry"><img alt="" src="' +
          url +
          '"><div><em>' +
          names[i] +
          "</em><br>" +
          notes[i] +
          "</div></div>",
      )
      .join(""),
    [["Field guide", guide, true]],
  );
}
const backMenu = () => (p && $("home").hidden ? pause() : home());
function howTo() {
  menu(
    "learn",
    "How to play",
    "<p>Go as deep as you can in one life. Find the <em>gold double chevron</em> and press E beside it. Reach floor 5 for your first sanctuary. Death ends the run.</p>" +
      rows([
        ["Move · Look", keyboard ? "WASD · Arrows" : "WASD · Mouse"],
        [
          "Sprint · Jump · Dodge",
          keyboard ? "Shift · Space · X" : "Shift · Space · Right click",
        ],
        ["Auto-aim attack", keyboard ? "Hold F" : "Hold left click or F"],
        ["Sight · Interact", "Q · E"],
        ["Weapon · Pack · Pause", "1 / 2 · Tab · Esc"],
      ]) +
      "<p>Press <em>Q</em> for a gold path and red traps. Each use costs 8 maximum HP unless you have enough pure essence. The gold path can cross traps.</p><p>Slip past enemies or fight. Each native kill brings the next pulse 15 seconds closer. A pulse strengthens the floor.</p><small>Desktop browser · Keyboard and mouse<br>Allow mouse capture. Esc releases it.</small>",
    [["Return", backMenu, true]],
  );
}
function guide() {
  menu(
    "guide",
    "Field guide",
    '<div class="chapter"><em>The eye</em><p>Q reveals the descent for five seconds and slows the world. Look for seams and low wires. Jump before you touch them. Inside a Slaughter array, kill every shade to escape.</p>' +
      "<em>The vessel</em><p>From floor 2, open your eye and follow the Shinki bearing to a chest. Press E to take it. It holds two charges. Sight spends 10 pure essence when available, otherwise 8 maximum HP.</p>" +
      "<em>The hunt</em><p>Enemies drop corrupted essence once you carry Shinki. A pulse comes every 45 seconds, up to four per floor. Each native kill advances it by 15 seconds. Up to six kills count toward pressure on the next floors. Sanctuaries clear the hunt.</p>" +
      "<em>Stillwater Grove</em><p>Every fifth floor offers a permanent blessing for this run. Trade corrupted essence at the red stall or offer 10 at the jade shrine for 6–10 pure. Spend pure to reclaim lost maximum health. Seek the wandering monk and use the violet gate to revisit sanctuaries.</p>" +
      "<em>Beyond the grove</em><p>Keepers on floors ending in 4 or 9 guard a vessel recipe. Summoned shades and enemies on cleared floors yield shade for crafting. Amber marks warn of attacks. A braced enemy keeps swinging. Only a critical hit can kill a healthy enemy in one blow.</p></div>",
    [
      ["Denizens", bestiary],
      ["Return", backMenu, true],
    ],
  );
}
function credits() {
  menu(
    "credits",
    "Credits",
    '<em>EGEN · The Labyrinth Within</em><p>Created in ChatGPT for the Astra 6.3 Game Builders Challenge.</p><p>Original artwork and procedural environments<br>Three.js · Cinzel · EB Garamond · IBM Plex Mono</p><details><summary>Software &amp; font licences</summary><pre id="licenses"></pre></details><small>Version 1.0 · Desktop</small>',
    [["Main menu", home, true]],
  );
  $("licenses").textContent = licenses;
}
$("credits").onclick = credits;
$("learn").onclick = howTo;
function settings() {
  menu(
    "settings",
    "Settings",
    '<label>Mouse sensitivity<input id="look" type="range" min="6" max="60" value="' +
      sensitivity +
      '"></label><label>Sound effects<input type="checkbox" id="snd" ' +
      (sound ? "checked" : "") +
      '></label><label>Show weapon · V<input type="checkbox" id="weaponView" ' +
      (showWeapon ? "checked" : "") +
      '></label><label>Reduced combat effects<input type="checkbox" id="quietEffects" ' +
      (quietEffects ? "checked" : "") +
      "></label>" +
      '<label>First-time hints<input id="help" type="checkbox" ' +
      (hints ? "checked" : "") +
      "></label>" +
      ($("home").hidden
        ? ""
        : '<label>Map seed<input id="seed" type="text" maxlength="8" inputmode="numeric" autocomplete="off" placeholder="Random" value="' +
          chosenSeed +
          '"></label><p class="seedNote">Use up to eight digits to replay a layout. Clear for a random descent.</p>'),
    [["Done", p && $("home").hidden ? pause : home, true]],
  );
  if (!$("home").hidden)
    $("seed").oninput = (e) => {
      chosenSeed = e.target.value.replace(/[^0-9]/g, "").slice(0, 8);
      e.target.value = chosenSeed;
    };
  $("look").oninput = (e) => {
    sensitivity = +e.target.value;
    set("look", sensitivity);
  };
  $("help").onchange = (e) => {
    hints = +e.target.checked;
    set("hints", hints);
    lessons.clear();
  };
  $("snd").onchange = toggle;
  $("weaponView").onchange = toggleWeapon;
  $("quietEffects").onchange = (event) => {
    quietEffects = +event.target.checked;
    set("quietEffects", quietEffects);
    if (p) p.reduced = !!quietEffects;
  };
}
function toggleWeapon() {
  showWeapon = 1 - showWeapon;
  set("weapon", showWeapon);
  if (p) p.hideWeapon = !showWeapon;
}
$("guide").onclick = guide;
$("settings").onclick = settings;

// Gameplay and camera updates only run while this exact canvas owns pointer lock.
// Keep browser-owned cursor visibility, with no simulated lock or edge rotation.
const canvas = $("world");
const locked = () => document.pointerLockElement === canvas;
let attempt = 0;
function releaseMouse() {
  ++attempt;
  keys = {};
  html("mouseNote", "");
  if (locked()) document.exitPointerLock();
}
function lockFailed(ticket, reason) {
  if (ticket !== attempt || mode !== "acquiring" || locked()) return;
  const framed = window.self !== window.top;
  const help =
    (framed
      ? "Open this game in a separate tab or retry capture. "
      : "Your browser did not allow mouse capture. ") +
    "You can also play with arrow keys to look, WASD to move, F to attack and X to dodge.";
  menu("unlocked", "Mouse capture paused", "<p>" + help + "</p>", [
    ["Retry capture", resume, true],
    [
      "Play with keyboard",
      () => {
        keyboard = true;
        p.lesson = null;
        lessons.delete("move");
        lessons.delete("combat");
        resume();
      },
    ],
    ["Pause menu", pause],
  ]);
}
function confirmLock() {
  if (!locked() || mode !== "acquiring") return;
  mode = "play";
  last = performance.now();
  html("mouseNote", "");
  ambience();
}
let keyboard = false;
const inputReady = () => keyboard || locked();
function resume() {
  if (mode === "acquiring") return;
  keys = {};
  mode = "acquiring";
  const ticket = ++attempt;
  show("modal", false);
  show("tools", false);
  html("mouseNote", "Waiting for mouse capture…");
  canvas.focus?.({ preventScroll: true });
  if (keyboard) {
    mode = "play";
    last = performance.now();
    html("mouseNote", "Arrows look · F attack · X dodge · Esc pause");
    ambience();
    return;
  }
  if (locked()) {
    confirmLock();
    return;
  }
  if (typeof canvas.requestPointerLock !== "function") {
    lockFailed(ticket, {
      message: "Pointer lock is unavailable in this browser.",
    });
    return;
  }
  try {
    // Synchronous call from a trusted click. Older browsers return void.
    const request = canvas.requestPointerLock();
    if (request?.then)
      request.then(
        () => {
          if (ticket === attempt) confirmLock();
        },
        (error) => lockFailed(ticket, error),
      );
    if (locked()) confirmLock();
    window.setTimeout?.(() => {
      if (ticket !== attempt || mode !== "acquiring") return;
      if (locked()) confirmLock();
      else lockFailed(ticket);
    }, 5000);
  } catch (error) {
    lockFailed(ticket, error);
  }
}
document.onpointerlockerror = () => lockFailed(attempt);
document.onpointerlockchange = () => {
  if (locked()) {
    if (mode === "acquiring") confirmLock();
    else if (mode !== "play") document.exitPointerLock();
  } else if (mode === "play" && !keyboard) pause();
};
document.onvisibilitychange = () => {
  if (document.hidden && (mode === "play" || mode === "acquiring")) pause();
};
$("modal").onclick = (e) => {
  if (e.target === $("modal") && (mode === "pause" || mode === "unlocked"))
    resume();
};
canvas.onclick = () => {
  if (mode === "pause" || mode === "unlocked") resume();
};
function pause() {
  menu(
    "pause",
    "Paused",
    "<em>Floor " +
      pad(f.n) +
      " · " +
      f.name +
      "</em><br><small>Map seed " +
      mapCode() +
      "</small>",
    [
      [
        keyboard ? "Resume with keyboard" : "Resume & capture mouse",
        resume,
        true,
      ],
      ...(keyboard
        ? [
            [
              "Switch to mouse",
              () => {
                keyboard = false;
                resume();
              },
            ],
          ]
        : []),
      ["How to play", howTo],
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
    ],
  );
}
function notify(msg, d = 3) {
  html("alert", msg);
  toast = d;
}
let introduced = false,
  openingAt = 0,
  nextBeat = 0;
const lessons = new Set();
function prologue() {
  if (introduced) return start();
  mode = "intro";
  show("home", false);
  show("tools", false);
  show("opening", true);
  openingAt = performance.now();
  nextBeat = 0;
  tone(102, 31, 0.5, 0.12);
  $("awaken").focus?.({ preventScroll: true });
}
function awaken() {
  if (mode !== "intro") return;
  introduced = true;
  show("opening", false);
  start();
  if (
    !quietEffects &&
    !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  )
    for (const surface of [canvas, $("hud")])
      surface.animate?.(
        [
          { clipPath: "ellipse(54% 0% at center)" },
          { clipPath: "ellipse(92% 87% at center)" },
        ],
        { duration: 580, easing: "ease-out" },
      );
}
$("awaken").onclick = awaken;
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
    harvested: 0,
    previousBest: best,
    sanctuaries: new Set(),
    hunt: 0,
    hideWeapon: !showWeapon,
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
    seed:
      chosenSeed === "" ? Math.floor(Math.random() * 1e8) : Number(chosenSeed),
    awake: false,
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
  p.purifyRoll = random(Math.imul(p.seed, 2654435761) + 308713);
  p.roll = random(Math.imul(p.seed, 1580030173) + 71617);
  show("home", false);
  show("hud", true);
  resume();
  enter(1);
}
$("play").onclick = prologue;
const names = ["Hollow", "Briar imp", "Ash eater", "The Keeper"];
const enemyName = (e) =>
  e.ranged ? (e.type === 1 ? "Thornspitter" : "Kilncaller") : names[e.type];
function initEnemy(e) {
  e.hp = e.max = vitality(e, f);
  initFighter(e);
}
function enter(n) {
  f = generate(p.seed, n);
  if (f.safe) p.sanctuaries.add(n);
  if (f.safe) p.hunt = 0;
  if (!f.safe && !f.village) {
    f.age = p.hunt * 15;
    f.pressure = Math.floor(f.age / 45);
  }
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
    impact: 0,
    bursts: [],
    shots: [],
    contacts: [],
    harvests: [],
    fallen: [],
    landings: [],
    lastStrike: null,
    reduced: !!quietEffects,
    callIn: 3.7,
    lesson: null,
    echo: 0,
    floorTime: 0,
    pulseIn: 1.1,
    huntFlash: 0,
    discovery: false,
    incoming: null,
    swingSide: 1,
    hit: 0,
    damage: 0,
    swing: 0,
  });
  if (p.deep > best) {
    best = p.deep;
    set("depth", best);
  }
  for (let e of f.enemies) initEnemy(e);
  ambience();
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
        ? "Stillwater Grove  ·  Safe ground"
        : p.cleared.has(n)
          ? "Only shades remain"
          : n % 5 === 4
            ? "A Keeper guards the vessel recipe"
            : "Find the golden descent";
  if (f.village) {
    msg = "Bellfall  ·  A lamp still burns in the house on the left";
    if (p.letter) f.statues.at(-1).hidden = false;
  } else if (!f.safe && !p.shinki && n >= 2)
    msg = "Search the side paths for Shinki · Q reveals its bearing";
  if (n === 4 && !p.recipe)
    msg = "The Keeper guards a recipe · Defeating it is optional";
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
    options.push(pool.splice(Math.floor(f.blessingRoll() * pool.length), 1)[0]);
  menu(
    "bless",
    "Sanctuary " + pad(f.n),
    (f.n === 5
      ? "<p>Rest here. The jade shrine purifies essence and restores vitality. The red stall sells weapons. Approach either and press E.</p>"
      : "") +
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
        notify("Blessing received · " + title.split(" ·")[0], 2.5);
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
const purificationOdds = [45, 30, 16, 7, 2];
function purifyYield(u) {
  let cumulative = 0;
  for (const [i, chance] of purificationOdds.entries()) {
    cumulative += chance;
    if (u < cumulative / 100) return 6 + i;
  }
  return 10;
}
function shrine() {
  const here = nearby();
  if (!f.safe || !["shrine", "market"].includes(here?.kind)) return resume();
  hud();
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
  const room = (p.awake ? 150 : 50) - p.pure;
  const last = p.lastPurify;
  const result = last
    ? '<div class="yield">Last offering · +' +
      last.stored +
      " pure" +
      (last.rolled > last.stored
        ? " · " + (last.rolled - last.stored) + " overflow"
        : "") +
      "</div>"
    : '<div class="yield">Offer 10 corrupted essence</div>';
  const rates =
    '<div class="odds">' +
    purificationOdds
      .map((v, i) => "<span>" + (6 + i) + "<small>" + v + "%</small></span>")
      .join("") +
    "</div>";
  const note =
    room < 6
      ? "Make room for at least 6 pure."
      : room < 10
        ? "Only " + room + " fits. Excess pure will be lost."
        : "Pure essence per offering";
  let actions = [
    ["Return to haven", resume, true],
    room < 6
      ? ["Purify · Insufficient space", null]
      : buy("Purify for 6–10 pure", 10, () => {
          const rolled = purifyYield(p.purifyRoll()),
            stored = Math.min(rolled, room);
          p.lastPurify = { rolled, stored };
          p.pure += stored;
          tone(420 + stored * 32, 990, 0.4, 0.06);
        }),
  ];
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
  if (!shop)
    return menu(
      "shrine",
      "Purification shrine",
      stats() + result + "<small>" + note + "</small>" + rates,
      actions,
    );
  actions = [["Leave stall", resume, true]];
  for (const [i, owned] of [
    [1, p.blade],
    [2, p.pistol],
  ]) {
    if (owned) continue;
    const w = weapons[i];
    if (f.n < w.depth)
      actions.push([
        w.name + " · Floor " + w.depth + " · " + w.price + " corrupted",
        null,
      ]);
    else
      actions.push(
        buy(i === 1 ? "Temper sword" : w.name, w.price, () => {
          if (i === 1) {
            p.blade = true;
            p.gun = false;
          } else p.pistol = p.gun = true;
          p.swing = 0;
          p.impact = 0;
          p.lastStrike = null;
        }),
      );
  }
  if (!p.plate)
    actions.push(
      buy("Plate · 20% protection", 25, () => {
        p.plate = true;
        p.armor += 0.2;
      }),
    );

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
    rows([
      ["Corrupted essence", p.raw + " / " + (p.awake ? 400 : 150)],
      ...weapons.map((w) => [
        w.name,
        w.base + " damage · " + Math.round(100 * w.crit) + "% crit",
      ]),
    ]) +
      "<p>Only a critical hit can kill from full health. Tempering replaces your rusty blade.</p>" +
      (actions.length === 1 ? "<p>You own every item here.</p>" : ""),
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
                "<p>Every statue turns toward you. Open your sight beneath the sun in Fields of Glass.</p><em>“I gave you eyes because I wished to see myself. Come home.”</em>",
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
  if (!f.safe || nearby()?.kind !== "travel") return;
  const stops = [...p.gifts]
    .filter((n) => n !== f.n && n > 0 && n % 5 === 0 && n <= p.deep)
    .sort((a, b) => a - b);
  menu(
    "travel",
    "Waygate",
    stops.length
      ? "<p>Choose a sanctuary you have visited. Descend from there to revisit cleared floors for shade.</p>"
      : "<p>This is your first sanctuary. Reach floor 10 to link the two waygates.</p>",
    [
      ["Back", resume],
      ...stops.map((n) => [
        "Sanctuary " + pad(n),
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
        [
          "Base damage · Critical",
          weaponFor(p).base +
            " · " +
            Math.round(weaponFor(p).crit * 100) +
            "% ×2",
        ],
        ["Attack bonus", Math.round((p.power - 1) * 100) + "%"],
        [
          "Labyrinth",
          f.safe || f.village
            ? "Quiet"
            : "Pulse " +
              f.pressure +
              " / 4" +
              (f.pressure === 4
                ? ""
                : p.lock
                  ? " · Sealed"
                  : " · Next in " + Math.ceil(nextPulse(f) - f.age) + "s"),
        ],
        ["Hunt carried", p.hunt + " / 6 · clears at sanctuary"],
        ["Protection", Math.round(Math.min(0.8, p.armor) * 100) + "%"],
        ["Shade mail", p.shadeMail ? "Equipped · trap resist" : "None"],
        ["Keeper recipe", p.recipe ? "Known" : "Unknown"],
        ["Map seed", mapCode()],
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
    "<em>The labyrinth remembers you.</em><p>" +
      cause +
      "</p>" +
      '<div class="depthScore"><small>' +
      (p.deep > p.previousBest ? "New personal best" : "Deepest floor") +
      "</small><strong>" +
      pad(p.deep) +
      "</strong></div>" +
      rows([
        ["Personal best", pad(best)],
        [
          "Time survived",
          Math.floor(p.elapsed / 60) + "m " + Math.floor(p.elapsed % 60) + "s",
        ],
        ["Monsters slain", p.kills],
        ["Essence harvested", p.harvested],
        ["Sanctuaries found", p.sanctuaries.size],
        ["Divine sight", p.uses + (p.uses === 1 ? " use" : " uses")],
        ["Map seed", mapCode()],
      ]),
    [
      ["Descend again", () => start(), true],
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
  if (p.uses === 1 && !p.awake) {
    p.lesson = null;
    p.echo = 4.6;
    p.echoStep = 0;
  }

  p.eye = p.duration;
  tone(230, 820, 1, 0.035);
}
function hurt(d, cause, source) {
  if (p.hit > 0 || p.dodge > 1.05 || mode !== "play") return;
  p.hp -= Math.ceil(d * (1 - Math.min(0.8, p.armor)));
  p.incoming = source ? Math.atan2(source.x - p.x, p.z - source.z) : null;
  p.hit = 0.48;
  p.combat = 6;
  tone(100, 26, 0.32, 0.11, "triangle");
  if (p.hp <= 0) death(cause);
}
function target() {
  let best = null,
    val = -Infinity;
  for (let e of f.enemies) {
    if (e.arrival > 0.25) continue;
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
  if (e && e.hp <= 0) return;
  p.lastStrike = null;
  p.cool = weaponFor(p).cool;
  p.swing = 1;
  p.swingSide *= -1;
  if (sound)
    foley(
      ctx,
      p.gun ? 3800 : 2140,
      p.gun ? 115 : 540,
      p.gun ? 0.41 : 0.22,
      p.gun ? 0.46 : 0.14,
    );
  tone(p.gun ? 190 : 390, 40, 0.16, 0.055, "triangle");
  if (!e) return;
  p.combat = 5;
  const { damage, critical, guarded } = resolveHit(p, e, f, p.roll());
  p.critical = critical;
  p.guarded = guarded;
  if (critical) tone(1730, 620, 0.29, 0.045, "triangle");
  p.impact = 0.39;
  p.damage = Math.ceil(Math.min(damage, e.hp));
  e.hp -= damage;
  p.lethal = e.hp <= 0;
  tone(p.lethal ? 109 : 278, 46, 0.19, 0.075, "triangle");
  if (!p.gun) tone(1476, 380, 0.115, 0.021, "sine");
  const b = contact(p, e);
  b.critical = critical;
  if (!p.lethal) {
    const stopped = stagger(e, p, move);
    b.cancel = stopped && b.early;
    b.brace = !stopped && b.early;
    if (sound) contactSound(ctx, p, e, b);
    return;
  }
  // Scoring and the seal resolve on the killing blow. Only the pose remains.
  fall(p, e);
  f.enemies.splice(f.enemies.indexOf(e), 1);
  p.kills++;
  if (!e.summon && !e.reinforcement) {
    p.hunt = Math.min(6, p.hunt + 1);
    if (f.pressure < 4) {
      f.age += 15;
      p.huntFlash = 0.95;
    }
  }
  let shade = p.cleared.has(f.n) || e.summon,
    amount = [10, 8, 14, 35][e.type];
  const before = shade ? p.shade : p.raw;
  if (!shade && e.type === 1 && p.shinki)
    p.imp += Math.min(amount, Math.max(0, (p.awake ? 400 : 150) - p.raw));
  if (shade) p.shade = Math.min(p.awake ? 150 : 50, p.shade + amount);
  else if (p.shinki) p.raw = Math.min(p.awake ? 400 : 150, p.raw + amount);
  b.shade = !!shade;
  b.gain = Math.max(0, (shade ? p.shade : p.raw) - before);
  p.harvested += b.gain;
  if (b.gain) gather(b);
  if (sound) contactSound(ctx, p, e, b);
  if (e.type === 3 && !shade) {
    p.recipe = true;
    notify("Keeper’s heart  ·  Hōhin recipe learned");
  } else if (!b.gain)
    notify(
      shade
        ? "Shade storage full"
        : p.shinki
          ? "Vessel full"
          : "No vessel  ·  Essence lost",
      1.1,
    );
  if (
    p.lock &&
    p.lock.sent === p.lock.total &&
    !f.enemies.some((v) => v.summon)
  ) {
    p.lock = null;
    notify("The seal breaks");
  }
}
function trip(t) {
  trigger(t);
  if (physical(t)) {
    if (sound) foley(ctx, 3250, 660, 0.15, 0.32, direction(p, t));
    return;
  }
  tone(180, 32, 0.58, 0.09, "sawtooth");
  if (t.type === 1) {
    p.reverse = 9;
    notify("Reversal array  ·  Controls shifted");
  }
  if (t.type === 2) {
    p.lock = beginSeal(t, f.n);
    notify("Slaughter array  ·  Survive the summoning", 2.1);
    tone(79, 32, 1.12, 0.12);
  }
  if (t.type === 4) {
    Object.assign(p, f.spawn);

    notify("Bewildering array  ·  Back where you began");
  }
}
function spring(t, hit) {
  const spike = t.type === 0;
  tone(spike ? 955 : 114, spike ? 220 : 23, 0.35, 0.092, "triangle");
  if (sound)
    foley(
      ctx,
      spike ? 3870 : 1320,
      spike ? 580 : 78,
      0.51,
      0.37,
      direction(p, t),
    );
  burst(t, "dust");
  if (hit)
    hurt(
      spike ? (p.shadeMail ? 7 : 17) : p.shadeMail ? 5 : 12,
      spike ? "Caught on hidden spikes." : "Struck by a tripwire bolt.",
      t,
    );
}
function landmark() {
  if (p.lock) return;
  return f.relics.find(
    (o) =>
      dist(p, o) < o.range &&
      (o.id !== "pack" ||
        (!p.combat &&
          (o.x - p.x) * Math.sin(p.yaw) - (o.z - p.z) * Math.cos(p.yaw) >
            0.65 * dist(p, o))) &&
      (o.id === "dry" || f.visible(p, o)),
  );
}
function inspect(o) {
  if (o.id === "pack") {
    const lines = {
      1: [
        "I cast twelve bells for Bellfall. One for every child still in the village.",
        "Tonight, when I struck the last one, something under the stones struck back.",
        "A strip of blue wool marks the page.",
      ],
      2: [
        "My daughter asked me to bring her a piece of the sky.",
        "I climbed the tallest pine to break some off. There were fingerprints on the other side.",
        "The drawing of a small hand fits inside a much larger print.",
      ],
      3: [
        "I took the tongues out of every bell. The ringing kept my little girl awake.",
        "She slept at last. I lay beside her and counted thirteen notes.",
        "A wheel for a wooden horse is pressed into the binding.",
      ],
      8: [
        "She put her ear against my chest this morning. She said she could hear the village.",
        "I tried to tell her to run. All I could do was ring.",
        p.letter
          ? "You recognise the loose knot from the thirteenth statue."
          : "Blue wool, tied in a loose knot.",
      ],
    }[f.n];
    // A struck bell with inharmonic partials.
    for (const [hz, len, gain] of [
      [154, 2.4, 0.039],
      [308.6, 2.95, 0.049],
      [421.2, 1.09, 0.028],
      [793, 1.44, 0.013],
      [1443, 0.51, 0.008],
    ])
      tone(hz, hz * 0.996, len, gain);
    return menu(
      "journal",
      "The bellmaker",
      '<div class="parchment"><p>' +
        lines[0] +
        "</p><p>" +
        lines[1] +
        "</p><i>" +
        lines[2] +
        "</i></div>",
      [["Close journal", resume, true]],
    );
  }
  if (o.id === "dry") {
    if (sound) foley(ctx, 477, 91, 0.86, 0.2);
    return notify("The basin is split. Nothing here can be purified.", 3);
  }
  if (o.id === "toy") {
    tone(318, 178, 0.28, 0.053, "triangle");
    return notify(
      "One wheel is missing. A child has carved thirteen little eyes into the saddle.",
      4,
    );
  }
  if (!p.letter) {
    p.letter = true;
    f.statues.at(-1).hidden = false;
    if (sound) foley(ctx, 720, 64, 1.37, 0.21, 0.65);
  }
  menu(
    "letter",
    "A folded letter",
    '<div class="parchment"><p>We counted the statues again this morning.</p><p>There were twelve yesterday.<br>There are thirteen today.</p><p>Father hasn’t returned.</p><i>In the margin, a child has drawn a blue scarf.</i></div>',
    [["Fold the letter", resume, true]],
  );
}
function nearby() {
  return f.stations.find(
    (s) =>
      dist(s, p) < (s.kind === "relic" ? 2.6 : 3.3) ||
      (s.kind === "market" && Math.hypot(p.x - 28.62, p.z - 36.03) < 2.55),
  );
}
function witness() {
  if (dist(p, f.exit) < 2.55 || p.lock || p.combat) return;
  return f.statues.find((o) => {
    if (o.hidden) return false;
    const d = dist(p, o);
    return (
      d < 3.2 &&
      d > 0.8 &&
      (o.x - p.x) * Math.sin(p.yaw) - (o.z - p.z) * Math.cos(p.yaw) >
        0.67 * d &&
      f.visible(p, o)
    );
  });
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
  const item = landmark();
  if (item) return inspect(item);
  if (witness()) {
    if (witness().father)
      return notify("A blue scarf. The knot is still loose.", 3.6);
    tone(96, 39, 0.88, 0.085);
    if (sound) foley(ctx, 480, 98, 1.42, 0.21);
    return notify(
      p.awake
        ? "Its pulse stumbles when you hold your breath."
        : f.n === 1
          ? "The stone is warm beneath its blindfold."
          : f.n === 2
            ? "Pollen clings to the stone. Two wet streaks run down its face."
            : "A second heartbeat answers yours.",
      3.5,
    );
  }
  if (dist(p, f.exit) < 2.55) {
    p.cleared.add(f.n);
    enter(f.n + 1);
  } else
    notify(
      f.safe
        ? "Approach the shrine, merchant, monk or waygate"
        : "Seek the golden double chevron",
      1.6,
    );
}
function move(o, x, z) {
  function blocked(x, z) {
    if (f.solid(x, z)) return true;
    if (o !== p) return false;
    if (f.village) {
      if (
        Math.abs(z - 26) < 0.98 &&
        (Math.abs(x - 12) < 2.02 || Math.abs(x - 36) < 2.02)
      )
        return true;
      if (Math.abs(x - 11.7) < 0.88 && Math.abs(z - 36) < 1.4) return true;
      if (
        f.statues.some((a) => !a.hidden && Math.hypot(a.x - x, a.z - z) < 0.86)
      )
        return true;
    }
    if (
      f.safe &&
      (Math.hypot(x - 28.62, z - 36.03) < 0.91 ||
        f.trees.some(([u, v]) => Math.hypot(x - u, z - v) < 0.91))
    )
      return true;
    return f.stations.some((s) => {
      if (s.kind === "relic")
        return Math.abs(x - s.x) < 1 && Math.abs(z - s.z) < 0.75;
      if (s.kind === "market")
        return Math.abs(x - s.x) < 2.03 && Math.abs(z - s.z) < 1.41;
      return Math.hypot(x - s.x, z - s.z) < (s.kind === "monk" ? 0.9 : 1.53);
    });
  }
  if (!blocked(o.x + x, o.z)) o.x += x;
  if (!blocked(o.x, o.z + z)) o.z += z;
}
const held = (k) => (keys[k] ? 1 : 0);
function summon(e) {
  initEnemy(e);
  view.spawn(e);
  f.enemies.push(e);
  burst(e, "dust");
  if (sound) foley(ctx, 166, 710, 0.68, 0.16, direction(p, e), 3);
}
function tick(dt) {
  if (f.safe) {
    const monk = f.stations.find((s) => s.kind === "monk");
    if (dist(p, monk) > 3.65) monk.phase += dt * 0.39;
    monk.x = monk.home + 2.4 * Math.sin(monk.phase);
    monk.z = 23 + 0.84 * Math.sin(2 * monk.phase);
  }
  p.elapsed += dt;
  p.floorTime += dt;
  if (p.lesson) p.lesson.left -= dt;
  if (keyboard) {
    p.yaw += (held("ArrowRight") - held("ArrowLeft")) * dt * 2.38;
    p.pitch = Math.max(
      -1.27,
      Math.min(
        1.27,
        p.pitch + (held("ArrowUp") - held("ArrowDown")) * dt * 1.54,
      ),
    );
  }
  if (p.echo > 0) {
    p.echo = Math.max(0, p.echo - dt);
    if (p.echo <= [3.25, 2.98, 2.1, 1.83][p.echoStep]) {
      const answer = p.echoStep % 2;
      tone(
        answer ? 66 : 103,
        answer ? 23 : 40,
        answer ? 0.49 : 0.26,
        answer ? 0.105 : 0.072,
      );
      if (answer && sound)
        foley(ctx, 162, 36, 0.52, 0.26, p.echoStep === 1 ? -0.76 : 0.76, 1);
      if (p.echoStep === 1 && toast <= 0 && p.combat === 0)
        notify("Two hearts beat in the dark. Only one is yours.", 2.9);
      p.echoStep++;
    }
  }
  p.huntFlash = Math.max(0, p.huntFlash - dt);
  fadeCombat(p, dt);
  if (p.harvests.length) {
    for (const g of p.harvests) {
      if (g.age < 0.74 && g.age + dt >= 0.74) {
        tone(g.shade ? 710 : 520, g.shade ? 1440 : 1060, 0.36, 0.041);
        tone(1570, 2100, 0.24, 0.009);
      }
      g.age += dt;
    }
    p.harvests = p.harvests.filter((g) => g.age < 1.62);
  }
  for (const b of p.bursts) b.age += dt;
  p.bursts = p.bursts.filter((b) => b.age < b.life);
  breathe(dt);
  toast -= dt;
  if (toast <= 0) html("alert", "");
  for (let k of ["eye", "cool", "dodge", "hit", "combat", "reverse"])
    p[k] = Math.max(0, p[k] - dt);
  if (p.combat === 0 && p.regen)
    p.hp = Math.min(p.max, p.hp + p.max * dt * p.regen);
  p.swing = Math.max(0, p.swing - dt * 3.7);
  let delta = dt * (p.eye ? (p.awake ? 0.5 : 0.7) : 1);
  time += delta;
  p.impact = Math.max(0, p.impact - dt);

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
  if (p.lock) confine(p, p.lock, CAGE - 0.24);
  const lastFoot = Math.floor(p.step / 3.3);
  p.step += dist(prev, p) * 2;
  if (!p.y && lastFoot !== Math.floor(p.step / 3.3)) {
    tone(f.kind === 1 ? 77 : 133, 42, 0.095, 0.028, "triangle");
    if (sound) {
      const side = lastFoot % 2 ? 0.21 : -0.21;
      foley(ctx, [460, 1760, 840, 575, 315][f.kind], 142, 0.16, 0.095, side);
      foley(
        ctx,
        f.kind === 1 ? 3800 : 2450,
        860,
        f.kind === 1 ? 0.29 : 0.14,
        0.033,
        -side,
        1,
        0.047,
      );
    }
  }
  const wasAirborne = p.y > 0;
  p.vy -= 18 * dt;
  p.y = Math.max(0, p.y + p.vy * dt);
  if (!p.y) {
    if (wasAirborne && sound) foley(ctx, 410, 68, 0.29, 0.24);
    p.vy = 0;
  }
  if (held(p.reverse && !keyboard ? "Space" : "Mouse") || keys.KeyF) {
    if (!p.cool) attack(target());
  }
  updateTraps(f, p, delta, trip, spring, prev, (t) => {
    if (sound) foley(ctx, 3800, 690, 0.38, 0.29, direction(p, t), 2);
  });
  if (mode !== "play") return;
  advanceSeal(f, p, delta, summon);
  if (escalate(f, p, dt, summon)) {
    tone(116, 32, 1.4, 0.1, "triangle");
    notify("Pulse " + f.pressure + " / 4 · The labyrinth grows stronger", 3.6);
  }
  advanceShots(f, p, delta, monsterHit, (b) => burst(b, "spark"));
  for (let e of f.enemies) {
    if (mode !== "play") break;
    e.flash = Math.max(0, e.flash - dt);
    if (e.arrival > 0) {
      e.arrival = Math.max(0, e.arrival - delta);
      continue;
    }
    fight(e, f, p, delta, move, monsterHit, monsterCue);
    if (e.summon && p.lock) confine(e, p.lock, CAGE - 0.33);
  }
}
function monsterHit(d, e) {
  hurt(d, "Slain by " + enemyName(e) + ".", e);
}
function monsterCue(event, e) {
  if (event === "launch") {
    if (sound)
      foley(
        ctx,
        e.type === 1 ? 3020 : 435,
        e.type === 1 ? 1280 : 74,
        0.42,
        0.25,
        direction(p, e),
        2,
      );
    return;
  }
  if ((event === "strike" && e.type !== 1) || event === "land") landing(p, e);
  if (sound && f.visible(e, p)) creatureSound(ctx, p, e, event);
  if ((event === "strike" && e.type >= 2) || event === "land") burst(e, "dust");
}
function burst(e, type) {
  const y = type === "spark" ? e.y : 0.07;
  p.bursts.push({
    x: e.x,
    z: e.z,
    y,
    type,
    age: 0,
    life: 0.34,
  });
  if (p.bursts.length > 10) p.bursts.shift();
}
function breathe(dt) {
  // A glimpse when turning back, never a change to the player's camera.
  for (const o of f.statues) {
    if (o.hidden) continue;
    const d = dist(o, p);
    if (d > 14) continue;
    const unseen =
      (o.x - p.x) * Math.sin(p.yaw) - (o.z - p.z) * Math.cos(p.yaw) < -0.14 * d;
    if (unseen || p.awake) o.yaw = Math.atan2(p.x - o.x, p.z - o.z);
    if (
      !p.discovery &&
      p.awake &&
      !unseen &&
      d < 6 &&
      f.visible(p, o) &&
      toast <= 0
    ) {
      p.discovery = true;
      notify("The blindfolds were eyelids.", 3.4);
    }
  }
  if (!sound) return;
  const low = p.hp < p.max * 0.32;
  p.pulseIn -= dt;
  if (p.pulseIn <= 0 && !f.safe && (low || p.eye || witness())) {
    p.pulseIn = low ? 0.81 : p.eye ? 1.42 : 2.06;
    tone(87, 33, 0.19, low ? 0.093 : 0.061);
    foley(ctx, 132, 63, 0.26, 0.22, 0, 1, 0.18);
  }
  p.callIn -= dt;
  if (p.callIn > 0) return;
  p.callIn = 5 + Math.random() * 5;
  if (f.village) {
    tone(158, 142, 1.75, 0.022);
    foley(ctx, 570, 142, 1.24, 0.107, direction(p, f.relics[0]), 6);
  } else if (f.safe) {
    const pan = direction(p, f.stations[0]);
    foley(ctx, 1420, 560, 1.14, 0.046, pan, 2.3);
    tone(892, 879, 1.89, 0.01);
    tone(1791, 1770, 1.25, 0.004);
  } else {
    const distant = f.enemies
      .filter((e) => dist(e, p) > 5 && dist(e, p) < 24)
      .sort((a, b) => dist(a, p) - dist(b, p))[0];
    if (distant) creatureSound(ctx, p, distant, "call");
  }
}
// Snapshot the impact in screen space. The wisp can finish its journey even
// if the player turns, the target disappears, or another strike lands.
function gather(b) {
  const x = b.cx - p.x,
    z = b.cz - p.z;
  const front = x * Math.sin(p.yaw) - z * Math.cos(p.yaw);
  const side = x * Math.cos(p.yaw) + z * Math.sin(p.yaw);
  const height = b.y - 1.56 - p.y;
  const depth = Math.max(
    0.35,
    front * Math.cos(p.pitch) + height * Math.sin(p.pitch),
  );
  const scale = 0.5 / Math.tan(((p.eye ? 79 : 73) * Math.PI) / 360) / depth;
  const clamp = (v) => Math.max(0.08, Math.min(0.92, v));
  p.harvests.push({
    x: clamp(0.5 + (side * scale * innerHeight) / innerWidth),
    y: clamp(
      0.5 - (height * Math.cos(p.pitch) - front * Math.sin(p.pitch)) * scale,
    ),
    shade: b.shade,
    gain: b.gain,
    age: 0,
  });
  if (p.harvests.length > 6) p.harvests.shift();
}
function vesselHud() {
  const capacity = p.awake ? 150 : 50;
  const meter = $("vessel");
  const key = [p.shinki, p.awake, p.raw, p.pure, p.shade, p.price].join("-");
  if (meter.dataset.amount !== key) {
    meter.dataset.amount = key;
    const bar = p.shinki
      ? `<div class="vhead"><span>${p.awake ? "Hōhin" : "Shinki"}</span><small>Pure ${p.pure} / ${capacity}</small></div>
      <div class="well" role="meter" aria-label="Pure essence" aria-valuenow="${p.pure}" aria-valuemin="0" aria-valuemax="${capacity}" style="--charge:${(100 * p.price) / capacity}%"><i style="width:${(100 * p.pure) / capacity}%"></i></div>`
      : "";
    meter.innerHTML =
      bar +
      (p.shinki || p.shade
        ? `<div class="stores">${p.shinki ? "<span>Corrupted <b>" + p.raw + "</b></span>" : ""}<span>Shade <b>${p.shade}</b></span></div>`
        : "");
  }
  const last = p.harvests.at(-1);
  if (!last) {
    html("wisps", "");
    html("harvest", "");
    return;
  }
  const rect = meter.getBoundingClientRect();
  const ex = rect.right - rect.width * 0.12,
    ey = rect.bottom - 11;
  const colour = (g) => (g.shade ? "#8fdaff" : "#e794ff");
  const panel = $("harvest");
  panel.style.top = rect.bottom + 6 + "px";
  panel.style.color = colour(last);
  panel.style.opacity = Math.min(1, (1.62 - last.age) * 3);
  html("harvest", "+" + last.gain + (last.shade ? " shade" : " corrupted"));
  let streams = "";
  if (!p.reduced)
    for (const g of p.harvests) {
      if (g.age > 1.12) continue;
      const sx = g.x * innerWidth,
        sy = g.y * innerHeight;
      const tx = g.shade ? ex : ex - rect.width * 0.48;
      const tint = colour(g);
      for (let i = 0; i < 3; i++) {
        const phase = (g.age - 0.09 - i * 0.075) / 0.68;
        if (phase < 0 || phase >= 1) continue;
        const a = phase * phase * (2 - phase);
        const d = `M ${sx} ${sy} C ${sx + 94 - i * 76} ${sy - 155 + i * 72} ${tx - 100 - i * 49} ${ey + 18 + i * 51} ${tx} ${ey}`;
        for (const [length, width, c] of [
          [0.14, 8, tint],
          [0.093, 3, "#fff7ff"],
          [0.009, 6, "#fff"],
        ]) {
          const len = Math.min(length, a);
          streams += `<path d="${d}" pathLength="1" stroke="${c}" stroke-width="${width * (i ? 0.58 : 1)}" stroke-dasharray="${len} 2" stroke-dashoffset="${len - a}" opacity="${width === 8 ? 0.42 : 1}"/>`;
        }
      }
      if (g.age > 0.74) {
        const t = (g.age - 0.74) / 0.38;
        streams += `<circle cx="${tx}" cy="${ey}" r="${5 + 24 * t}" opacity="${1 - t}" stroke="${tint}" stroke-width="2"/>`;
      }
    }
  $("wisps").innerHTML = streams
    ? '<svg stroke-linecap="round">' + streams + "</svg>"
    : "";
}
function lesson() {
  if (!hints) return "";
  // Interaction and Egen prompts take precedence over these one-time lessons.
  const teach = (id, text, duration = 5) => {
    if (lessons.has(id)) return false;
    lessons.add(id);
    p.lesson = { text, left: duration };
    return true;
  };
  if (
    !lessons.has("combat") &&
    f.enemies.some((e) => dist(p, e) < 11 && f.visible(p, e))
  )
    teach(
      "combat",
      keyboard
        ? "Hold F to attack or slip past · X dodges"
        : "Hold left click to attack or slip past · Right click dodges",
    );
  if (p.lesson?.left > 0) return p.lesson.text;
  if (!p.uses && f.n === 1 && p.floorTime < 6 && !lessons.has("move"))
    teach(
      "move",
      keyboard
        ? "WASD move · Arrows look · Space jumps"
        : "WASD move · Mouse look · Shift sprint · Space jump",
      4.5,
    );
  else if (p.harvested && p.shinki && !lessons.has("harvest"))
    teach(
      "harvest",
      "Offer corrupted essence at the jade shrine every fifth floor.",
    );
  else if (f.pressure && !lessons.has("pulse"))
    teach("pulse", "Each native kill brings the next pulse 15 seconds closer.");
  else if (p.shinki && !lessons.has("shinki"))
    teach(
      "shinki",
      "Shinki holds pure essence for sight. Hunt to collect corrupted essence.",
    );
  else if (f.n === 2 && !p.shinki && !lessons.has("chest"))
    teach("chest", "Follow Shinki’s arrow with Q. Press E at the chest.");
  else if (!p.uses && f.n === 1)
    teach(
      "path",
      "Q shows the gold route and red traps · E at the gold gate",
      6,
    );
  else if (p.uses && !lessons.has("sight"))
    teach(
      "sight",
      "Gold leads down. Red marks traps. Sight costs max HP when pure runs out.",
    );
  return p.lesson?.left > 0 ? p.lesson.text : "";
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
  vesselHud();
  const left = Math.ceil(nextPulse(f) - f.age);
  html(
    "pulse",
    f.safe || f.village
      ? ""
      : (f.pressure ? "Pulse " + f.pressure + " / 4" : "Awakening") +
          (f.pressure < 4
            ? p.lock
              ? " · Sealed"
              : " · " + Math.max(0, left) + "s" + (p.huntFlash ? "   −15s" : "")
            : ""),
  );
  html(
    "target",
    e
      ? enemyName(e) +
          " · " +
          Math.ceil(e.hp) +
          " HP" +
          (e.stun
            ? " · Staggered"
            : e.casting
              ? " · " + (e.follow ? "Outer ring" : moveFor(e).name)
              : "") +
          '<span class="poise"><i style="width:' +
          Math.ceil((100 * e.hp) / e.max) +
          '%"></i></span>'
      : "",
  );
  const lastHit = p.lastStrike;
  const result = p.lethal
    ? "Slain"
    : lastHit?.cancel
      ? "Interrupted"
      : lastHit?.brace
        ? "Braced"
        : "";
  html(
    "hitText",
    p.impact
      ? (p.critical
          ? "<strong>CRIT −"
          : p.guarded
            ? "<strong>Guard −"
            : "<strong>−") +
          p.damage +
          "</strong>" +
          (result ? "<small>" + result + "</small>" : "")
      : "",
  );

  $("hitText").style.opacity = Math.min(1, p.impact * 6);
  $("hitText").style.marginTop = p.reduced ? 0 : -(0.39 - p.impact) * 40 + "px";
  $("hitText").style.color = p.critical
    ? "#ffdd49"
    : p.lethal
      ? "#ffca76"
      : lastHit?.cancel
        ? "#8ff7ea"
        : lastHit?.brace
          ? "#ffad73"
          : "#fff0cc";
  $("incoming").style.opacity = p.incoming != null ? Math.min(1, p.hit * 3) : 0;
  $("incoming").style.transform =
    "translate(-50%,-50%) rotate(" + ((p.incoming ?? 0) - p.yaw) + "rad)";
  let threat,
    soonest = Infinity;
  for (const attacker of f.enemies) {
    if (!attacker.casting) continue;
    const remaining =
      (1 - attacker.wind) *
      (attacker.follow ? 0.64 : moveFor(attacker).prepare);
    if (remaining < soonest && f.visible(p, attacker)) {
      soonest = remaining;
      threat = attacker;
    }
  }
  html(
    "threat",
    threat
      ? threat.ranged
        ? threat.type === 1
          ? "Thorn dart · Sidestep"
          : threat.wind * moveFor(threat).prepare < moveFor(threat).track
            ? "Kiln shot · Tracking"
            : "Kiln shot · Dodge"
        : [
            "Rake · Back away",
            "Pounce · Sidestep",
            "Quake · Jump",
            threat.follow ? "Outer ring · Move inside" : "Judgment · Move out",
          ][threat.type]
      : "",
  );
  if (threat)
    $("threat").style.setProperty("--wind", Math.ceil(threat.wind * 100) + "%");
  html("cross", p.impact > 0.22 ? "✦" : e ? "⊹" : "◇");
  $("cross").style.scale = p.reduced
    ? "1"
    : String(1 + Math.max(0, p.impact - 0.24) * 2.4);
  $("cross").style.color = p.impact ? "#ffd471" : e ? "#ff9972" : "#fff4df";
  const chest = f.stations.find((x) => x.kind === "relic");
  if (active && chest) {
    const angle = Math.atan2(chest.x - p.x, p.z - chest.z) - p.yaw;
    html(
      "bearing",
      ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"][
        ((Math.round((angle * 4) / Math.PI) % 8) + 8) % 8
      ] +
        " Shinki · " +
        Math.ceil(dist(chest, p)) +
        " m",
    );
  } else html("bearing", "");
  html(
    "weapon",
    (p.gun ? "REVOLVER" : p.blade ? "TEMPERED SWORD" : "RUSTY SWORD") +
      "<br><small>Tab · Pack</small>",
  );
  const stall = nearby(),
    item = landmark();
  const insight =
    active && !p.lock
      ? f.traps
          .filter((t) => {
            const d = dist(t, p);
            return (
              !t.used &&
              d < 14 &&
              (d < 1.3 ||
                (t.x - p.x) * Math.sin(p.yaw) - (t.z - p.z) * Math.cos(p.yaw) >
                  d * 0.68)
            );
          })
          .sort((a, b) => dist(p, a) - dist(p, b))[0]
      : null;
  html(
    "prompt",
    item
      ? "E　" + item.label
      : witness() && !stall
        ? "E　Examine the effigy"
        : stall
          ? "E　" + stall.label
          : p.lock
            ? "Slaughter  ·  " +
              (p.lock.sent - f.enemies.filter((e) => e.summon).length) +
              " / " +
              p.lock.total +
              " shades slain"
            : insight
              ? namesOfTraps[insight.type] +
                "  ·  " +
                Math.ceil(dist(p, insight)) +
                " m"
              : near
                ? "E　 Descend to floor " + pad(f.n + 1)
                : f.safe
                  ? "Jade shrine  ·  Red market  ·  Gold monk  ·  Violet waygate"
                  : p.reverse
                    ? "Reversed " +
                      Math.ceil(p.reverse) +
                      (keyboard
                        ? "s · A forward / D back / W right / S left"
                        : "s · A forward / D back / W right / S left · Space attack · Click jump")
                    : lesson(),
  );
  $("echo").style.opacity =
    p.echo > 0 && !p.reduced
      ? Math.max(
          0,
          1 - Math.abs(p.echo - 2.98) * 3,
          1 - Math.abs(p.echo - 1.83) * 3,
        )
      : 0;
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
  $("hud").dataset.eye = active ? "on" : "off";
  $("life").style.color = p.hit ? "#ff755c" : "";
  $("injury").style.opacity = p.hit
    ? Math.min(p.reduced ? 0.15 : 0.72, p.hit * 1.9)
    : 0;
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (mode === "intro" && now - openingAt > nextBeat && nextBeat < 4800) {
    tone(86, 30, 0.28, 0.088);
    nextBeat += 1370;
  }
  if (mode !== "play") return;
  if (!inputReady()) return pause();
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
  if (mode === "intro") {
    if (e.repeat) return;
    if (e.code === "Escape") home();
    else if (e.code === "Enter" || e.code === "Space") {
      e.preventDefault();
      awaken();
    }
    return;
  }
  if (e.code === "Escape") {
    if (e.repeat) return;
    if (
      [
        "play",
        "acquiring",
        "letter",
        "journal",
        "unlocked",
        "pack",
        "shrine",
        "monk",
        "forge",
        "travel",
      ].includes(mode)
    )
      pause();
    else if (
      ["guide", "learn", "credits", "settings", "bestiary"].includes(mode)
    )
      $("panel").lastChild.click();
    return;
  }
  if (mode !== "play") {
    if (mode === "pack" && e.code === "Tab") {
      if (e.repeat) return;
      e.preventDefault();
      resume();
    }
    return;
  }
  if (!inputReady()) return pause();
  if (["Space", "Tab"].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (e.repeat) return;
  switch (e.code) {
    case "KeyX":
      if (keyboard && !p.dodge) p.dodge = 1.25;
      break;
    case "KeyV":
      toggleWeapon();
      break;
    case "KeyE":
      interact();
      break;
    case "KeyQ":
      eye();
      break;
    case "Space":
      if (!p.reverse || keyboard) jump();
      break;
    case "Tab":
      pack();
      break;
    case "Digit1":
      if (p.gun) {
        p.swing = 0;
        p.lastStrike = null;
        p.impact = 0;
      }
      p.gun = false;
      break;
    case "Digit2":
      if (p.pistol && !p.gun) {
        p.gun = true;
        p.swing = 0;
        p.lastStrike = null;
        p.impact = 0;
      }
      break;
  }
};
window.onkeyup = (e) => (keys[e.code] = false);
window.onblur = () => {
  if (mode === "play" || mode === "acquiring") pause();
};
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onmousedown = (e) => {
  if (mode !== "play" || !locked()) return;
  if (e.button === 0) {
    keys.Mouse = true;
    if (p.reverse) jump();
  }
  if (e.button === 2 && !p.dodge) p.dodge = 1.25;
};
window.onmouseup = (e) => {
  if (e.button === 0) keys.Mouse = false;
};
document.onmousemove = ({ movementX: dx, movementY: dy }) => {
  if (
    mode !== "play" ||
    !locked() ||
    !Number.isFinite(dx) ||
    !Number.isFinite(dy)
  )
    return;
  const radiansPerCount = sensitivity * 0.0001;
  p.yaw += dx * radiansPerCount;
  p.pitch = Math.max(-1.27, Math.min(1.27, p.pitch - dy * radiansPerCount));
};
