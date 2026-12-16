import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";

const folder = new URL("../skills/split-shop/",import.meta.url);
const example = JSON.parse(readFileSync(new URL("example.json",folder),"utf8"));
function run(list, success = true) {
  const call = spawnSync(process.execPath,[fileURLToPath(new URL("scripts/compare.mjs",folder))],{
    encoding:"utf8",input:typeof list === "string"?list:JSON.stringify(list),timeout:4000});
  assert.equal(call.status,success?0:1,call.stderr);
  assert.equal(success?call.stderr:call.stdout,"");
  return JSON.parse(success?call.stdout:call.stderr);
}

test("skill output matches the two-store browser example",()=>{
  const r=run(example);
  assert.deepEqual([r.totalCents,r.breakEvenTripCents,r.tripAppliedCents,r.savedCents],[4360,690,150,540]);
  assert.deepEqual(r.stores.map(s=>s.subtotalCents),[1320,2890]);
  assert.deepEqual(r.stores.map(s=>s.list[0].packSize),[750,550]);
  assert.deepEqual(r.surplus,[]);
  assert.equal(r.stores.flatMap(s=>s.list).reduce((n,i)=>n+i.costCents,0)+r.tripAppliedCents,r.totalCents);
});
test("at break even there is one stop and no extra fare",()=>{
  const r=run({...example,fee:"6.90"});
  assert.deepEqual([r.stores.length,r.stores[0].shop,r.tripAppliedCents,r.savedCents,r.totalCents],[1,"B",0,0,4900]);
  assert.deepEqual(r.surplus.find(x=>x.name==="Rolled oats"),{row:1,name:"Rolled oats",unit:"g",extra:350});
});
test("a fractional quantity and a three-pack field remain exact",()=>{
  const r=run({...example,fee:"0",shopA:"",items:[{name:"Water",need:"3.901",unit:"L",sizeA:"1.5",priceA:"2",sizeB:".5",priceB:"1.15"}]});
  assert.equal(r.stores[0].name,"Shop A");
  assert.equal(r.totalCents,600);
  assert.equal(r.stores[0].list[0].packs,3);
  assert.equal(r.surplus[0].extra,0.599);
});
test("bad or oversized input returns a structured error and no purchase plan",()=>{
  for(const bad of ["not JSON"," ".repeat(140000),null,{}, {...example,items:[null]},
    {...example,items:[]},{...example,fee:"-1"},{...example,fee:null},{...example,format:"v2"},
    {...example,shopB:"a\nb"},{...example,items:[{...example.items[0],priceA:"yes"}]},
    {...example,items:[{...example.items[0],need:"50000",sizeA:".001"}]},
    {...example,items:[{...example.items[0],sizeB:[400]}]}]){
    const result=run(bad,false);
    assert.equal(typeof result.error,"string");
    assert.equal(result.totalCents,undefined);
  }
});
