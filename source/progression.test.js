// Run game logic against stubbed UI, sound and renderer surfaces.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import { generate, dist } from "./labyrinth.js";
const elements = {};
function element() {
  return {
    style: {},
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
};
const source = readFileSync("main.js", "utf8").replace(/^import .*$/gm, "");
const mock = { draw() {}, build() {}, spawn() {} };
runInNewContext(
  source +
    `
start()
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
assert.equal(f.safe,true);assert(p.recipe);assert.equal(mode,'bless')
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
document.pointerLockElement=elements.world
document.onpointerlockchange()
assert.equal(captured,true);assert.equal(elements.world.style.cursor,"none")
document.pointerLockElement=null
document.onpointerlockchange()
assert.equal(mode,'pause');assert.equal(elements.world.style.cursor,'auto')
resume()
assert.equal(freeLook,true)
const oldYaw=p.yaw
window.onmousemove({movementX:12,movementY:0,clientX:120})
assert.notEqual(p.yaw,oldYaw)
let actions
menu=(m,n,b,a)=>{mode=m;actions=a}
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
    generate,
    dist,
    assert,
    elements,
    document,
    console,
    window: {},
    innerWidth: 1280,
    requestAnimationFrame() {},
    renderer: () => mock,
  },
);
console.log(
  "Progression, sacrifice, shade, forging, array, death and restart passed",
);
