"use strict";
const byId = id => document.getElementById(id);
const node = (tag, text, css) => {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (css) n.className = css;
  return n;
};
const money = cents => "$" + (cents / 100).toLocaleString("en-AU", {
  minimumFractionDigits: 2, maximumFractionDigits: 2
});
const qty = (size, unit) => size + (unit === "each" ? " items" : " " + unit);
const blank = () => ({name:"", need:"", unit:"g", sizeA:"", priceA:"", sizeB:"", priceB:""});
const sampleList = {shopA:"Market", shopB:"Grocer", fee:"1.50", items:[
  {name:"Rolled oats", need:"1300", unit:"g", sizeA:"750", priceA:"3.80", sizeB:"550", priceB:"3.10"},
  {name:"Coffee", need:"1", unit:"kg", sizeA:"0.4", priceA:"11.80", sizeB:"0.5", priceB:"12.90"},
  {name:"Tomatoes", need:"1200", unit:"g", sizeA:"400", priceA:"1.20", sizeB:"500", priceB:"2.30"},
  {name:"Eggs", need:"12", unit:"each", sizeA:"12", priceA:"5.80", sizeB:"6", priceB:"3.50"}
]};
const captions = {name:"Item", need:"Need", unit:"Unit", sizeA:"A pack", priceA:"A price",
  sizeB:"B pack", priceB:"B price"};
const rowBox = byId("rows");
const notice = text => { byId("notice").textContent = text; };
let dirty = false;

function createRow(item) {
  const row = node("div",undefined,"grid row");
  for (const [key, caption] of Object.entries(captions)) {
    const label = node("label",undefined,key);
    label.append(node("span",caption));
    const field = node(key === "unit" ? "select" : "input");
    if (key === "unit") {
      for (const unit of units) field.add(new Option(unit,unit));
    } else {
      field.maxLength = key === "name" ? 48 : 13;
      field.autocomplete = "off";
      if (key !== "name") field.inputMode = "decimal";
    }
    field.value = item[key];
    field.name = key;
    label.append(field);
    row.append(label);
  }
  const remove = node("button","×","remove");
  remove.onclick = () => {
    const focus = row.nextElementSibling || row.previousElementSibling;
    row.remove();
    if (!rowBox.children.length) createRow(blank());
    changed();
    (focus || rowBox.firstElementChild).querySelector("input").focus();
  };
  row.append(remove);
  rowBox.append(row);
  return row;
}

function data() {
  const items = Array.from(rowBox.children, row => Object.fromEntries(
    Array.from(row.querySelectorAll("[name]"), f => [f.name, f.value])));
  return {format:"split-shop/1", shopA:byId("shopA").value, shopB:byId("shopB").value,
    fee:byId("fee").value, items};
}

function render() {
  const state = data();
  const result = plan(state.items, state.fee);
  const A = state.shopA.trim() || "Shop A", B = state.shopB.trim() || "Shop B";
  byId("add").disabled = state.items.length >= limit;
  byId("add").textContent = byId("add").disabled ? "60 item limit" : "+ Add item";
  byId("fee").setAttribute("aria-invalid",String(!!result.tripError));
  Array.from(rowBox.children).forEach((row, i) => {
    row.querySelector("button").setAttribute("aria-label","Remove item " + (i+1));
    for (const field of row.querySelectorAll("[name]")) {
      field.setAttribute("aria-label",captions[field.name] + ", row " + (i+1));
      field.setAttribute("aria-invalid",String(result.errors?.[i].includes(field.name) || false));
      if (field.name === "need" || field.name.startsWith("size")) {
        field.inputMode = state.items[i].unit === "each" ? "numeric" : "decimal";
      }
    }
  });
  const verdict = byId("verdict"), options = byId("options"), groups = byId("groups");
  verdict.replaceChildren();
  options.replaceChildren();
  groups.replaceChildren();
  byId("shopping").hidden = !result.lines;
  byId("jump").hidden = !result.lines;
  if (!result.lines) {
    const line = result.errors?.findIndex(row => row.length);
    const hint = result.error || (result.tripError ? "Enter the extra trip cost in dollars, or 0." :
      result.tooMany ? "Reduce the quantities to at most 10,000 packs per item at either shop." :
      "Complete row " + (line+1) + ". Add an item name, positive pack sizes and prices. Use whole items, up to 3 decimals for sizes and 2 for prices.");
    verdict.append(node("h3","Check your basket"),node("p",hint));
    return;
  }
  const split = result.choice === "both";
  const singleName = result.choice === "onlyA" ? A : B;
  const title = split ? "Visit both shops" : "Just " + singleName;
  byId("jump").textContent = "See your list · " + money(result.cost) + " ↓";
  const reason = split ? "Save " + money(result.saving) + " after travel compared with the cheaper one-stop shop." :
    result.threshold ? "A second trip only saves money if it costs less than " + money(result.threshold) + "." :
    result.a === result.b ? "Either shop costs the same. One stop is enough." :
    "A second stop won’t lower your bill, even with free travel.";
  verdict.append(node("h3",title),node("strong",money(result.cost)),node("p",reason));
  function line(title, amount) {
    const el = node("div",undefined,"total");
    el.append(node("span",title),node("span",money(amount)));
    options.append(el);
  }
  line("A · " + A + " only", result.a);
  line("B · " + B + " only", result.b);
  if (result.threshold) {
    line("Both shops before travel",result.best);
    line("Both shops with travel",result.best + result.trip);
  }
  for (const [letter, name] of [["A",A],["B",B]]) {
    const key = letter.toLowerCase();
    const rows = result.lines.filter(row => row.chosen[key]);
    if (!rows.length) continue;
    const group = node("div",undefined,"group");
    const total = rows.reduce((sum,r) => sum + r.chosen[key]*r["price"+letter],0);
    const heading = node("h3");
    heading.append(node("span",letter + " · " + name),node("span",money(total)));
    group.append(heading);
    for (const row of rows) {
      const packs = row.chosen[key], size = row["size"+letter], price = row["price"+letter];
      const label = node("label"), tick = node("input");
      tick.type = "checkbox";
      const text = node("span", row.name);
      const extra = row.chosen.extra && (letter === "B" || !row.chosen.b) ?
        " · " + qty(row.chosen.extra,row.unit) + " extra overall" : "";
      text.append(node("small",packs + " × " + qty(size,row.unit) + " @ " + money(price) + extra));
      label.append(tick,text,node("span",money(packs * price)));
      group.append(label);
    }
    groups.append(group);
  }
  if (split) groups.append(node("p","Includes an extra trip of " + money(result.trip) + " in the total.","help"));
}

function load(list, example = false) {
  rowBox.replaceChildren();
  for (const key of ["shopA","shopB","fee"]) byId(key).value = list[key];
  list.items.forEach(createRow);
  byId("sample").hidden = !example;
  dirty = false;
  notice("");
  render();
}

function changed() {
  dirty = true;
  notice("");
  render();
}
byId("rows").addEventListener("input",changed);
for (const key of ["shopA","shopB","fee"]) byId(key).addEventListener("input",changed);
byId("add").onclick = () => {
  if (rowBox.children.length >= limit) return;
  const field = createRow(blank()).querySelector("input");
  changed();
  field.focus();
};

function replaceWhenReady(list, example = false) {
  const apply = () => {
    load(list,example);
    if (!example) rowBox.querySelector("input").focus();
  };
  if (!dirty) return apply();
  byId("yes").onclick = () => { byId("replace").close(); apply(); };
  byId("replace").showModal();
}

byId("reset").onclick = () => replaceWhenReady({shopA:"",shopB:"",fee:"0",items:[blank()]});
byId("example").onclick = () => replaceWhenReady(sampleList,true);
byId("about").onclick = () => byId("info").showModal();
byId("licence").onclick = () => byId("terms").showModal();
byId("trial").onclick = byId("licence").onclick;
byId("jump").onclick = () => {
  const summary = document.querySelector(".summary");
  summary.focus();
  summary.scrollIntoView({block:"start"});
};
for (const b of document.querySelectorAll(".close")) b.onclick = () => b.closest("dialog").close();
byId("print").onclick = () => window.print();
byId("save").onclick = () => {
  const file = new Blob([JSON.stringify(data(),null,2)],{ type:"application/json" });
  const url = URL.createObjectURL(file);
  const a = node("a");
  a.download = "buck-" + new Date().toLocaleDateString("sv-SE") + ".json";
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url),30000);
  notice("Check Downloads for your saved prices and quantities. Open list reloads them.");
};
byId("open").onclick = () => byId("file").click();
byId("file").onchange = async event => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  try {
    if (file.size > 128 * 1024) throw Error();
    const list = JSON.parse(await file.text());
    const string = (v, max) => typeof v === "string" && v.length <= max &&
      !/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/u.test(v);
    if (list?.format !== "split-shop/1" || !string(list.shopA,24) || !string(list.shopB,24) ||
        !string(list.fee,10) || !Array.isArray(list.items) || list.items.length < 1 ||
        list.items.length > limit || !list.items.every(item =>
          item && units.includes(item.unit) && Object.keys(captions).every(k =>
            string(item[k], k === "name" ? 48 : 13)))) throw Error();
    replaceWhenReady(list);
  } catch {
    notice("Couldn’t open that file. Choose a JSON list saved by Split Shop. Your current list is unchanged.");
  }
};
load(sampleList,true);
