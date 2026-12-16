import {test} from "node:test";
import assert from "node:assert/strict";
import {product, plan} from "../src/plan.mjs";
const oats = {name:"Oats", unit:"g", need:"1300", sizeA:"750", priceA:"3.80", sizeB:"550", priceB:"3.10"};
const rice = {...oats, name:"Rice", need:"1000", sizeA:"1000", priceA:"2", sizeB:"500", priceB:"3"};
const coffee = {...oats, name:"Coffee", unit:"kg", need:"1",sizeA:".4",priceA:"11.80",sizeB:"0.5",priceB:"12.90"};
test("mixed packs are cheaper than either shop alone", () => {
  const result = plan([oats],"0.69");
  assert.deepEqual(result.lines[0].chosen,{a:1,b:1,cost:690,extra:0});
  assert.deepEqual([result.a,result.b,result.threshold,result.saving,result.cost],[760,930,70,1,759]);
});
test("tie keeps one stop, and excess and pack ties are deterministic", () => {
  assert.equal(plan([oats],".7").choice,"onlyA");
  assert.equal(plan([oats],"2").saving,0);
  assert.equal(plan([oats],"2").cost,760);
  const equal = {...rice,sizeB:"510",priceB:"1"};
  assert.equal(product(equal).both.a,1);
  assert.equal(product({...equal, sizeB:"500"}).both.a,1);
  assert.equal(product({...equal, sizeA:"1100"}).both.b,2);
});
test("travel is once per basket, including when one shop alone can win", () => {
  const r=plan([rice,coffee],"1.50");
  assert.equal(r.cost,200+2580+150);
  assert.equal(r.choice,"both");
  assert.equal(r.saving,250);
  assert.equal(plan([rice,coffee],4).choice,"onlyB");
  assert.equal(plan([coffee],0).choice,"onlyB");
  assert.equal(plan([rice],0).choice,"onlyA");
});
test("fixed decimal inputs and multipack totals", () => {
  assert.deepEqual(product({...oats, unit:"L", need:".3", sizeA:".1", sizeB:"1.5"}).onlyA,
    {a:3,b:0,cost:1140,extra:0});
  assert.equal(plan([{...oats, unit:"mL", need:"3000", sizeA:"1500"}],0).a,760);
});
test("incomplete rows invalidate totals", () => {
  for (const bad of [{unit:"oz"},{name:""},{priceA:"0"},{priceB:"1.121"},{priceA:"NaN"},
    {unit:"each",need:"0.5"},{need:"1e2"},{need:" "},{sizeB:".0001"},{sizeA:"-3"},
    {sizeA:".001",need:"100000"},{sizeB:100001},{priceB:"."},{priceB:"+"}]) {
    const r=plan([rice,{...oats,...bad}],"0");
    assert.ok(r.errors[1].length>0);
    assert.equal(r.cost,undefined);
  }
  for(const bad of ["", "1.001", "e", "-1", "1e5", "1 2"]) assert.ok(plan([oats],bad).tripError);
  assert.ok(plan([],0).error);
  assert.ok(plan(Array(61).fill(oats),0).error);
});
test("all 60 lines at maximum supported cost use exact integer cents", () => {
  const r=plan(Array(60).fill({...oats,need:10000,sizeA:1,sizeB:1,priceA:100000,priceB:100000}),100000);
  assert.equal(r.cost,6000000000000);
  assert.equal(r.saving,0);
});
test("small integer baskets match exhaustive combinations and shop choices", () => {
  for(let a=1;a<=6;a++) for(let b=1;b<=6;b++) for(let ca=1;ca<=4;ca++)
    for(let cb=1;cb<=4;cb++) for(let n=1;n<=11;n++) {
      const row={...oats,unit:"each",need:n,sizeA:a,priceA:ca,sizeB:b,priceB:cb};
      const r=product(row);
      let best=Infinity,extra=Infinity;
      for(let x=0;x<=n;x++) for(let y=0;y<=n;y++) {
        const amount=x*a+y*b;
        if(amount<n) continue;
        const cost=(x*ca+y*cb)*100;
        if(cost<best || (cost===best && amount-n<extra)) {best=cost;extra=amount-n;}
      }
      assert.equal(r.both.cost,best);
      assert.equal(r.both.extra,extra);
      const p=plan([row],1);
      assert.equal(p.cost,Math.min(Math.ceil(n/a)*ca*100,Math.ceil(n/b)*cb*100,best+100));
      assert.ok(p.saving>=0);
    }
});
