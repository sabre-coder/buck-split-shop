import {plan,limit} from "./plan.mjs";

function check(ok,message) {
  if(!ok) throw new Error(message);
}
function fields(obj,keys) {
  return obj && typeof obj==="object" && !Array.isArray(obj) &&
    Object.keys(obj).length===keys.length && keys.every(k=>Object.hasOwn(obj,k));
}
function plain(value,max) {
  return typeof value==="string" && value.length<=max &&
    !/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/u.test(value);
}

async function read() {
  const chunks=[];
  let length=0;
  for await (const chunk of process.stdin) {
    length+=chunk.length;
    check(length<=131072,"Input exceeds 128 KiB.");
    chunks.push(chunk);
  }
  let doc;
  try { doc=JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw Error("Expected a Split Shop JSON object."); }
  check(fields(doc,["format","shopA","shopB","fee","items"]) && doc.format==="split-shop/1",
    "Use format split-shop/1 and supply shopA, shopB, fee and items.");
  check(plain(doc.shopA,24) && plain(doc.shopB,24),"Shop names must be short text.");
  check(Array.isArray(doc.items) && doc.items.length>0 && doc.items.length<=limit,"Use 1–60 items.");
  check(plain(doc.fee,10),"Supply the extra trip cost as a decimal string.");
  const keys=["name","unit","need","sizeA","priceA","sizeB","priceB"];
  for(const [i,item] of doc.items.entries()) {
    check(fields(item,keys) && keys.every(k=>plain(item[k],k==="name"?48:13)),
      "Check row "+(i+1)+". Supply every field as text, matching example.json.");
  }
  return doc;
}

function calculate(doc) {
  const r=plan(doc.items,doc.fee);
  check(!r.tripError,"Enter a nonnegative trip cost in dollars with up to two decimals.");
  if (r.tooMany) throw Error("Each target must fit within 10,000 packs at either shop.");
  if (r.errors) {
    const i=r.errors.findIndex(row=>row.length);
    throw Error("Invalid row "+(i+1)+" fields: "+r.errors[i].join(", "));
  }
  const stores=["A","B"].map(shop=>{
    const list=[];
    let subtotalCents=0;
    for (const [i,row] of r.lines.entries()) {
      const packs=row.chosen[shop.toLowerCase()];
      if(!packs) continue;
      const costCents=packs*row["price"+shop];
      subtotalCents+=costCents;
      list.push({row:i+1,name:row.name, packs,packSize:row["size"+shop],
        unit:row.unit,packPriceCents:row["price"+shop],costCents});
    }
    return {shop,name:doc["shop"+shop].trim()||"Shop "+shop,subtotalCents,list};
  }).filter(shop=>shop.list.length);
  return {currency:"AUD",onlyACents:r.a,onlyBCents:r.b,cheaperSingleCents:r.single,
    breakEvenTripCents:r.threshold,tripAppliedCents:r.choice==="both"?r.trip:0,
    totalCents:r.cost,savedCents:r.saving,stores,
    surplus:r.lines.flatMap((row,i)=>row.chosen.extra?
      [{row:i+1,name:row.name,unit:row.unit,extra:row.chosen.extra}]:[])};
}

try {
  console.log(JSON.stringify(calculate(await read()),null,2));
} catch (error) {
  console.error(JSON.stringify({error:error.message}));
  process.exitCode=1;
}
