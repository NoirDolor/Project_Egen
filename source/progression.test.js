import { moves, initFighter, stagger, fight } from "./combat.js";
import { foley, direction, creatureSound } from "./soundscape.js";
// Run game logic against stubbed UI, sound and renderer surfaces.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import { generate, dist } from "./labyrinth.js";
const elements = {};
function element() {
  return {
    style: { setProperty() {} },
    dataset: {},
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
const source = readFileSync("main.js", "utf8").replace(/^import .*$/gm, "");
const mock = { draw() {}, build() {}, spawn() {} };
runInNewContext(
  source +
    `
let count=0
canvas.requestPointerLock=()=>{count++;document.pointerLockElement=canvas;document.onpointerlockchange()}
start()
assert.equal(mode,'play');assert(locked());assert.equal(count,1)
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
let actions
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
start();assert.equal(f.n,1);assert.equal(p.hp,100);assert(!p.awake)
trip({...p,mesh:{},type:2});assert(p.lock)
for(let e of [...f.enemies])if(e.summon)while(e.hp>0)attack(e)
assert(!p.lock)
hurt(200,'test');assert.equal(mode,'dead')
actions[0][1]();assert.equal(f.n,1)
`,
  {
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
    requestAnimationFrame() {},
    renderer: () => mock,
  },
);
console.log(
  "Progression, locked/unlocked motion, stationary edges, waygates, forging, array, death and restart passed",
);
