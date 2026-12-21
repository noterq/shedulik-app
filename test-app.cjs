const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const noop = () => {};
const local = new Map();
const nodes = new Map();
function el() {
  return {children:[], style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},
    append(x){this.children.push(x)},add:noop,replaceChildren(){this.children=[]},
    querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,setAttribute:noop,removeAttribute:noop};
}
function node(id) { if (id.includes('canvas')) return {getContext:()=>new Proxy({},{get:()=>noop}),style:{}};
  if(!nodes.has(id)) nodes.set(id,el());
  return nodes.get(id);
}
const context = vm.createContext({
  console, requestAnimationFrame:noop,AbortController,setTimeout,clearTimeout,setInterval:noop,Option:class {},
  window:{addEventListener:noop,location:{search:''}}, location:{search:''},URLSearchParams,
  document:{createElement:el,getElementById:node,body:el(),documentElement:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop},
  localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)},
  fetch:async()=>({ok:true,json:async()=>({schedule:{even:{},odd:{}},admin_panel:{private:'DO_NOT_CACHE'}})})
});
const run = code => vm.runInContext(code,context);
(async()=>{
  run(fs.readFileSync('study-day.js','utf8'));
  await run(fs.readFileSync('app.js','utf8'));
  assert.equal(run('StudyDay.compare({"a":"101"},{"a":"202"})[0]'),'a · 101 → 202');
  assert.equal(run('StudyDay.compare({a:"x"},{a:"x"}).length'),0);
  assert.equal(run('StudyDay.gaps([{time:"09:00"},{time:"12:20"}])[0]'),'10:30–12:20 · 110 мин');
  assert.equal(run('StudyDay.gaps([{time:"09:00"},{time:"10:40"}]).length'),0);
  assert.ok(local.size);
  run('EXTRA_LESSONS=[{date:toLocalISO(new Date()),time:"09:00",subject:"Физика"}]; StudyDay.render()');
  const details = node('study-day').children.find(e=>e.children.some(x=>x.textContent==='Посещаемость'));
  const select = details.children.at(-1).children[0];
  select.selectedIndex=1;
  select.value='Был';
  select.onchange();
  assert.ok([...local.values()].some(x=>x.includes('Был')));
  assert.ok(![...local.values()].join('').includes('DO_NOT_CACHE'));
  for (const tab of ['hw','group','lectures','exams','schedule']) run('switchTab("'+tab+'")');
  context.fetch = async()=>{throw Error('offline')};
  await run('StudyDay.load()');
  assert.match(node('data-status').textContent,/Офлайн/);
  console.log('Startup, tabs, history and fallback OK');
})().catch(e=>{console.error(e);process.exitCode=1});
