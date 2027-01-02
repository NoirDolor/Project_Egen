import { contact, fall, fadeCombat, landing } from "./impact.js";
import { contactSound } from "./soundscape.js";
import {
  physical,
  trigger,
  updateTraps,
  delay,
  radius,
  beginSeal,
  advanceSeal,
  confine,
  CAGE,
  lane,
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
  moves,
  initFighter,
  stagger,
  fight,
} from "./combat.js";
import { foley, direction, creatureSound } from "./soundscape.js";
// Run game logic against stubbed UI, sound and renderer surfaces.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import { random, generate, dist } from "./labyrinth.js";
const elements = {};
function element() {
  return {
    style: { setProperty() {} },
    dataset: {},
    getBoundingClientRect() {
      return { right: 1240, bottom: 104, width: 246 };
    },
    setAttribute() {},
    insertAdjacentHTML() {},
    append() {},
    getContext() {
      return true;
    },
  };
}
const document = {
  getElementById(id) {
    return (elements[id] ??= element());
  },
  createElement: element,
  exitPointerLock() {
    this.pointerLockElement = null;
    this.onpointerlockchange();
  },
  pointerLockElement: null,
};
const source = readFileSync("main.js", "utf8").replace(/^import [^;]+;/gm, "");
const mock = { draw() {}, build() {}, spawn() {} };
runInNewContext(
  source +
    `
let count=0
canvas.requestPointerLock=()=>{count++;document.pointerLockElement=canvas;document.onpointerlockchange()}
settings()
elements.seed.oninput({target:{value:"00000345"}})
home();elements.play.onclick();assert.equal(mode,"intro");assert(!locked())
window.onkeydown({code:"Escape"});assert.equal(mode,"home")
elements.play.onclick();elements.awaken.onclick();assert(elements.opening.hidden)
assert.equal(p.seed,345);assert.equal(mapCode(),"00000345")
assert.equal(mode,'play');assert(locked());assert.equal(count,1)
const bag=f.relics.find(o=>o.id==="pack")
assert(bag&&!landmark())
Object.assign(p,{x:bag.x,z:bag.z+1.8,yaw:Math.PI})
assert(!landmark())
p.yaw=0;p.combat=1;assert(!landmark());p.combat=0
assert.equal(landmark(),bag)
interact()
assert.equal(mode,"journal");assert(!locked());assert(elements.panel.innerHTML.includes('Blue wool')||elements.panel.innerHTML.includes('blue wool'))
resume();assert(locked());assert.equal(mode,"play")
Object.assign(p,f.spawn)
const statue=f.statues[0]
assert(statue)
const initAngle=statue.yaw
p.yaw=Math.PI
breathe(.016)
assert.notEqual(statue.yaw,initAngle)
p.yaw=0
p.z=statue.z+1.45
assert(witness())
interact()
assert(elements.alert.innerHTML.includes("blindfold"))
Object.assign(p,f.spawn)
f.enemies[0].casting=true
f.enemies[0].wind=.56
hud()
f.enemies[0].casting=false
eye()
assert.equal(p.max,92)
eye();assert.equal(p.uses,1)
for(let i=0;i<101;i++)tick(.05)
assert.equal(p.eye,0)
function descend(){Object.assign(p,f.exit);interact()}
descend()
assert.equal(f.n,2);assert.equal(p.pure,0);assert(!p.shinki)
interact(); assert(!p.shinki)
Object.assign(p,{x:f.stations[0].x,z:f.stations[0].z+2})
interact();assert(p.shinki);assert.equal(p.pure,20);assert.equal(f.stations.length,0)
interact();assert.equal(p.pure,20)
hud();assert(elements.vessel.innerHTML.includes("Pure 20 / 50")&&elements.vessel.innerHTML.includes("width:40%"))
assert(elements.vessel.innerHTML.includes("Shade")&&elements.vessel.innerHTML.includes("Corrupted"))
eye();assert.equal(p.pure,10);assert.equal(p.max,92)
eye();assert.equal(p.pure,10);assert.equal(p.uses,2)
p.eye=0;eye();assert.equal(p.pure,0);assert.equal(p.max,92)
p.eye=0;eye();assert.equal(p.max,84);assert.equal(p.uses,4)
for(let n of [2,3,4]){
 for(let e of [...f.enemies])while(e.hp>0)attack(e)
 descend()
}
assert.equal(f.safe,true);assert(!f.statues.length);assert(p.recipe);assert.equal(mode,'bless')
resume();p.gifts.add(5);p.raw=150
assert.equal(f.stations.length,4)
interact();assert.equal(mode,"play")
for (const s of f.stations){
 Object.assign(p,{x:s.x,z:s.z+2})
 interact()
 assert.equal(mode,({monk:'monk',travel:'travel',shrine:'shrine',market:'shrine'})[s.kind])
 const panel=elements.panel.innerHTML
 if(s.kind==='shrine')assert(panel.includes('Purification'))
 if(s.kind==='market')assert(panel.includes('Arms merchant'))
 resume()
}
p.errands.clear()
enter(4)
for(let e of [...f.enemies])while(e.hp>0)attack(e)
assert.equal(p.shade,50);assert.equal(p.raw,150)
descend()
assert.equal(mode,'play')
p.pure=50
const look=(dx,dy,x)=>document.onmousemove({movementX:dx,movementY:dy,clientX:x,clientY:0})
const initialYaw=p.yaw
for(let i=0;i<160;i++)look(100,0,1279)
assert(Math.abs(p.yaw-initialYaw-16000*sensitivity*.0001)<1e-10)
assert(p.yaw-initialYaw>10*Math.PI) // more than five complete turns right
for(let i=0;i<320;i++)look(-100,0,0)
assert(initialYaw-p.yaw>10*Math.PI) // ten full turns left
let before=p.yaw
look(800,0,0)
assert(Math.abs(p.yaw-before-.08*sensitivity)<1e-10)
look(0,5,0)
assert.equal(p.pitch,-5*sensitivity*.0001)
const still=p.yaw,vertical=p.pitch
keys.ArrowRight=true
for(let x of [0,1,1279,1280]){
 look(0,0,x)
 for(let i=0;i<120;i++)tick(1/60)
 assert.equal(p.yaw,still);assert.equal(p.pitch,vertical)
}
const ask=canvas.requestPointerLock
window.onkeydown({code:"Escape"})
assert.equal(mode,'pause');assert.equal(locked(),false)
look(900,2,0);assert.equal(p.yaw,still)
canvas.requestPointerLock=()=>{count++}
$("modal").onclick({target:$("modal")})
assert.equal(mode,'acquiring')
assert.equal(keys.Mouse,undefined)
look(10,12,0);assert.equal(p.yaw,still)
document.pointerLockElement=canvas;document.onpointerlockchange()
assert.equal(mode,'play')
look(10,0,0);assert(p.yaw>still)
document.exitPointerLock()
assert.equal(mode,'pause')
delete canvas.requestPointerLock
resume();assert.equal(mode,'unlocked')
const whenBlocked=p.yaw
look(999,10,0);assert.equal(p.yaw,whenBlocked)
canvas.requestPointerLock=()=>{throw Error("denied")}
resume();assert.equal(mode,'unlocked')
canvas.requestPointerLock=ask
canvas.onclick();assert.equal(mode,'play');assert(locked())
window.onblur();assert.equal(mode,'pause');assert(!locked())
canvas.onclick();assert(locked())
window.onkeydown({code:"Tab",preventDefault(){}})
assert.equal(mode,'pack');assert(!locked())
resume();assert(locked())
window.onkeydown({code:"KeyV"})
assert(p.hideWeapon)
window.onkeydown({code:"KeyV"})
assert(!p.hideWeapon)
let actions;const renderMenu=menu
menu=(m,n,b,a)=>{mode=m;actions=a}
const gate=f.stations.find(s=>s.kind==="travel")
Object.assign(p,{x:gate.x,z:gate.z+2})
travel()
assert.equal(actions.length,1)
p.gifts.add(10);p.gifts.add(15);p.deep=15
travel()
assert.deepEqual([...actions].map(a=>a[0]).join(","),"Back,Sanctuary 10,Sanctuary 15")
actions[1][1]()
assert(f.safe&&f.n===10)
Object.assign(p,{x:gate.x,z:gate.z+2})
travel()
assert.equal(actions.map(a=>a[0]).join(","),"Back,Sanctuary 05,Sanctuary 15")
actions[1][1]()
assert(f.safe&&f.n===5)
forge();actions[0][1]()
assert(p.awake);assert.equal(p.pure,10)
hud();assert(elements.vessel.innerHTML.includes("Hōhin") && elements.vessel.innerHTML.includes("Pure 10 / 150"))
start();assert.equal(f.n,1);assert.equal(p.hp,100);assert(!p.awake)
p.seed=345
enter(2)
const room=f.traps.find(t=>t.type===2)
assert(room)
p.x=room.x;p.z=room.z;f.enemies=[]
tick(.02);assert(p.lock)
for(let wave=0;wave<3;wave++){
 for(let k=0;k<120&&!f.enemies.length;k++)tick(.025)
 assert.equal(f.enemies.length,2)
 for(const e of [...f.enemies]){
  assert(e.summon && dist(p,e)>=4 && !f.solid(e.x,e.z))
  while(e.hp>0)attack(e)
 }
 assert.equal(!!p.lock,wave<2)
}
assert(!p.lock)
assert.equal(p.fallen.length,2)
assert(!target())
assert.equal(p.kills,6);assert.equal(p.hunt,0)
assert.equal(p.shade,50)
assert.equal(p.lastStrike.gain,6)
p.harvests.at(-1).age=.48;hud()
assert(elements.wisps.innerHTML.includes("#8fdaff"))
assert.equal(elements.harvest.innerHTML,"+6 shade")
const defeated=p.fallen.at(-1)
attack(defeated)
assert.equal(p.kills,6)
hurt(200,'test');assert.equal(mode,'dead')
actions[0][1]();assert.equal(f.n,1)
assert.equal(p.fallen.length+p.contacts.length,0)
function specimen(type,z=2.47){
 const o={type,x:p.x,z:p.z-z}
 initEnemy(o);f.enemies=[o];o.casting=true;o.wind=.6;o.aim=0;return o
}
p.roll=()=>.99
let dummy=specimen(0)
assert.equal(target(),dummy)
attack(dummy);hud()
assert.equal(p.cool,.42);assert.equal(dummy.hp,dummy.max-18)
assert(!dummy.casting&&p.lastStrike.cancel&&!p.lastStrike.brace)
assert(elements.hitText.innerHTML.includes("Interrupted"))
attack(dummy);assert(!p.lethal);while(dummy.hp>0)attack(dummy)
assert(p.lethal&&!p.lastStrike.gain&&p.kills===1)
assert(!target())
p.shinki=true;p.raw=148;p.blade=true
dummy=specimen(2)
attack(dummy);hud()
assert.equal(dummy.hp,dummy.max-42)
assert(p.lastStrike.brace&&dummy.casting&&dummy.wind===.6)
assert(elements.hitText.innerHTML.includes("Braced"))
while(dummy.hp>0)attack(dummy)
assert.equal(p.raw,150);assert.equal(p.lastStrike.gain,2)
hud()
assert.equal(elements.harvest.innerHTML,"+2 corrupted")
assert.equal(p.harvests.length,1)
assert.equal(elements.wisps.innerHTML,"") // brief wind-up before the trail
p.harvests[0].age=.48;hud()
assert(elements.wisps.innerHTML.includes("#e794ff")&&!elements.wisps.innerHTML.includes("NaN"))
p.reduced=true;hud();assert.equal(elements.wisps.innerHTML,"");p.reduced=false
p.gun=true;dummy=specimen(1,3.81)
attack(target());hud()
assert.equal(p.cool,.64);assert(!p.lethal&&p.guarded);assert(p.lastStrike.gun)
assert(elements.hitText.innerHTML.includes("Guard"))
attack(dummy);assert(p.lethal)
assert.equal(p.lastStrike.gain,0);assert.equal(p.raw,150)
assert(elements.alert.innerHTML.includes("Vessel full"))
assert.equal(p.harvests.length,1)
for(let i=0;i<50;i++)tick(.03)
assert.equal(p.fallen.length+p.contacts.length,0)
assert(!p.impact&&!p.swing)
tick(.2);hud();assert.equal(p.harvests.length,0);assert.equal(elements.harvest.innerHTML,"")
console.log("Actual hit outcomes, partial harvest, full vessel, immediate seal release and duplicate loot prevention passed")
enter(7)
assert.equal(mode,"play");assert(!p.gifts.has(7))
const bellfall=f
let snapshot=[p.max,p.hp,p.pure,p.raw,p.shade].join()
Object.assign(p,{x:24,z:27.4})
interact();assert.equal(mode,"play");assert(elements.alert.innerHTML.includes("purified"))
assert.equal(snapshot,[p.max,p.hp,p.pure,p.raw,p.shade].join())
assert(!nearby())
assert.equal(f.statues.filter(o=>!o.hidden).length,12)
Object.assign(p,{x:13.4,z:36})
interact();assert.equal(mode,"letter")
assert.equal(f.statues.filter(o=>!o.hidden).length,13)
actions[0][1]();assert.equal(mode,"play")
enter(7);assert(!f.statues.at(-1).hidden)
Object.assign(p,f.spawn)
const path=f.route(p)
for(const next of path.slice(1)){
 const x=(next.x-p.x)/40,z=(next.z-p.z)/40
 for(let i=0;i<40;i++)move(p,x,z)
 assert(dist(p,next)<.01, "Blocked on village route "+JSON.stringify(next))
}
interact();assert.equal(f.n,8)
let text=""
menu=(m,n,b,a)=>{renderMenu(m,n,b,a);text=b;actions=a}
for(const [n,word] of [[8,"thirteenth statue"],[2,"fingerprints"],[3,"thirteen notes"]]){
 enter(n)
 const bag=f.relics.find(o=>o.id==="pack")
 Object.assign(p,{x:bag.x,z:bag.z+1.5,yaw:0,combat:0})
 interact();assert.equal(mode,'journal');assert(text.includes(word));actions[0][1]()
}
p.letter=false;enter(8);inspect(f.relics[0]);assert(text.includes("Blue wool"));assert(!text.includes("thirteenth statue"));actions[0][1]()
console.log("Interaction direction, combat gating, journal mouse release and both journal endings passed")
for(const type of [0,3]){
 for(const avoid of ["stay","run","jump","over"]){
  const t={x:0,z:0,type}
  Object.assign(p,{x:0,z:0,y:avoid==="over"?.65:0,hp:100,hit:0,armor:0,dodge:0,shadeMail:false})
  const area={traps:[t]}
  updateTraps(area,p,.01,trip,spring)
  assert.equal(p.hp,100)
  assert.equal(!!t.used,avoid!=="over")
  if(avoid==="run")p.z=4
  if(avoid==="jump")p.y=.82
  for(let i=0;i<200;i++)updateTraps(area,p,.01,trip,spring)
  const landed=avoid==="stay"
  assert.equal(p.hp,landed?type===0?83:88:100)
  assert(t.clock==null)
 }
}
console.log("Ruined shrine, village investigation, exit route, pressure plates and delayed damage passed")
start();p.shinki=true;p.gifts.add(5);p.gifts.add(10);enter(5);p.raw=150
const monkNpc=f.stations.find(s=>s.kind==="monk")
const mx=monkNpc.x;tick(.2);assert.notEqual(monkNpc.x,mx)
Object.assign(p,{x:monkNpc.x,z:monkNpc.z+2})
const stop=monkNpc.x;tick(.25);assert.equal(monkNpc.x,stop)
interact();assert.equal(mode,"monk");resume()
const shopAction=(prefix)=>actions.find(a=>a[0].startsWith(prefix))
const visit=(kind)=>{const v=f.stations.find(s=>s.kind===kind); Object.assign(p,{x:v.x,z:v.z+2});interact()}
visit("market")
assert(!shopAction("Revolver")[1]);assert(!shopAction("Purify"))
shopAction("Temper sword")[1]();assert(p.blade&&!p.gun);assert.equal(p.raw,55)
assert(elements.vessel.innerHTML.includes("55"));assert(!shopAction("Temper sword"))
resume();visit("shrine")
assert(!shopAction("Revolver"))
p.purifyRoll=()=>.999;shopAction("Purify")[1]();assert.equal(p.raw,45);assert.equal(p.pure,10)
resume();enter(10);p.raw=144;visit("market");assert(!shopAction("Revolver")[1])
p.raw=145;shrine();shopAction("Revolver")[1]();assert.equal(p.raw,0);assert(p.gun&&p.pistol)
resume();enter(11);p.roll=()=>0;const fragile=specimen(1);attack(fragile);hud()
assert(p.lethal&&p.critical&&elements.hitText.innerHTML.includes("CRIT"))
p.shots.push({});enter(5);assert.equal(p.shots.length,0)
for(let i=0;i<80;i++)tick(.1)
assert.equal(f.age,0);assert.equal(f.enemies.length,0)
const hist=[0,0,0,0,0]
for(let i=0;i<10000;i++)hist[purifyYield(i/10000)-6]++
assert.equal(hist.join(), "4500,3000,1600,700,200")
start();p.shinki=true;p.gifts.add(5);enter(5);p.raw=150;visit("shrine")
assert.equal(mode,"shrine");assert(!locked())
let rolls=0;p.purifyRoll=()=>{rolls++;return rolls===1?0:.999}
shopAction("Purify")[1]();assert.equal(p.raw,140);assert.equal(p.pure,6)
p.pure=43;shrine();assert(text.includes("Only 7"));shopAction("Purify")[1]()
assert.equal(p.pure,50);assert.equal(p.raw,130);assert(text.includes("3 overflow"))
assert(!shopAction("Purify")[1]);assert.equal(rolls,2)
// Simulated encounters are test fixtures only.
function fixture(n=1){
 start();if(n>1)enter(n)
 f.enemies=[];f.solid=()=>false;f.visible=()=>true
 f.stations=[];f.statues=[];f.relics=[]
 f.traps=n===1?[{...f.spawn,z:p.z-8,type:0},{...f.spawn,z:p.z-20,type:3}]:[]
 if(n>1){const shooter={x:p.x,z:p.z-9,type:n-1,ranged:true};initEnemy(shooter);f.enemies.push(shooter)}
 hud()
}
resume();fixture();
assert(!elements.prompt.innerHTML.includes("Spike plate"));eye();hud();assert(elements.prompt.innerHTML.includes("Spike plate"))
p.eye=0;const beforeTrap=elements.alert.innerHTML;trip(f.traps[0]);hud();assert.equal(elements.alert.innerHTML,beforeTrap)
for(const fps of [30,60,144]){
 fixture();keys.KeyW=true
 for(let k=0;k<6*fps;k++)tick(1/fps)
 assert.equal(p.hp,71);assert(f.traps.every(t=>t.used))
 fixture();keys.KeyW=true
 for(let k=0;k<6*fps;k++){
   if(f.traps.some(t=>t.clock!=null&&t.clock>=.045&&t.clock<.11)&&!p.y)jump()
   tick(1/fps)
 }
 assert.equal(p.hp,100)
}
for(const n of [2,3]){fixture(n);assert.equal(f.enemies.length,1);assert(f.visible(f.enemies[0],p));assert(f.enemies[0].ranged);for(let k=0;k<135;k++)tick(1/60);assert(p.hp<100)}
start();enter(11);p.shinki=true;p.gun=true;p.pistol=true;p.blade=true;
function slayNative(reinforcement=false){const e=specimen(1);e.reinforcement=reinforcement;while(e.hp>0)attack(e);tick(.01)}
slayNative();slayNative();assert.equal(f.pressure,0);slayNative();assert.equal(f.pressure,1)
slayNative(true);assert.equal(p.hunt,3);assert(f.age<46)
enter(12);assert.equal(f.pressure,1);assert.equal(f.age,45)
for(let i=0;i<5;i++)slayNative()
enter(13);assert.equal(f.pressure,2);assert.equal(f.age,90)
enter(15);assert.equal(p.hunt,0);resume();enter(16);assert.equal(f.age,0)
assert.equal(p.sanctuaries.size,1);assert(p.harvested>0)
death("test");assert(text.includes("Essence harvested"));actions[0][1]()
assert.equal(p.harvested,0);assert.equal(p.sanctuaries.size,0);assert.equal(f.n,1)
const originalPlayer=p;window.onkeydown({code:"KeyR"});assert.equal(p,originalPlayer)
pause();canvas.requestPointerLock=()=>{throw Error("unsupported")};resume()
assert.equal(mode,"unlocked");shopAction("Play with keyboard")[1]();assert.equal(mode,"play")
assert(!locked());keys.ArrowRight=true;const az=p.yaw;tick(.05);assert(p.yaw>az)
keys.ArrowRight=false;const stopped=p.yaw;tick(.05);assert.equal(p.yaw,stopped)
window.onkeydown({code:"Escape"});assert.equal(mode,"pause")
canvas.requestPointerLock=ask;shopAction("Switch to mouse")[1]();assert(locked());assert(!keyboard)
console.log("Opening, death summary, keyboard fallback, shrine yields, overflow, Egen and hunting pressure passed")
console.log("Roaming monk, separate purification and arms, prices, unlocks, critical kills and transition cleanup passed")
`,
  {
    contact,
    fall,
    fadeCombat,
    contactSound,
    landing,
    beginSeal,
    advanceSeal,
    confine,
    CAGE,
    lane,
    namesOfTraps,
    physical,
    trigger,
    updateTraps,
    delay,
    radius,
    moveFor,
    advanceShots,
    weapons,
    weaponFor,
    resolveHit,
    vitality,
    nextPulse,
    escalate,
    random,
    moves,
    initFighter,
    stagger,
    fight,
    foley,
    direction,
    creatureSound,
    generate,
    dist,
    assert,
    elements,
    document,
    console,
    performance,
    window: {},
    innerWidth: 1280,
    innerHeight: 720,
    requestAnimationFrame() {},
    renderer: () => mock,
  },
);
console.log(
  "Progression, locked/unlocked motion, stationary edges, waygates, forging, array, death and restart passed",
);
