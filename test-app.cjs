const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const noop = () => {};
const local = new Map();
const nodes = new Map();
function el() {
  return {children:[], style:{setProperty:noop,removeProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},
    append(x){this.children.push(x)},add:noop,replaceChildren(){this.children=[]},
    querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,setAttribute:noop,removeAttribute:noop};
}
function node(id) { if (id.includes('canvas')) return {getContext:()=>new Proxy({},{get:()=>noop}),style:{}};
  if(!nodes.has(id)) nodes.set(id,el());
  return nodes.get(id);
}
const context = vm.createContext({
  console, navigator:{onLine:true},getComputedStyle:()=>({getPropertyValue:()=>"#123456"}), requestAnimationFrame:noop,AbortController,setTimeout,clearTimeout,setInterval:noop,
  window:{addEventListener:noop,location:{search:''}}, location:{search:''},URLSearchParams,
  document:{createElement:el,getElementById:node,body:el(),documentElement:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop},
  localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)},
  fetch:async()=>({ok:true,json:async()=>({schedule:{even:{},odd:{}},admin_panel:{private:'DO_NOT_CACHE'}})})
});
const run = code => vm.runInContext(code,context);
(async()=>{
  run(fs.readFileSync('study-day.js','utf8'));
  run(fs.readFileSync('studio.js','utf8'));
  run(fs.readFileSync('study-plan.js','utf8'));
  await run(fs.readFileSync('app.js','utf8'));
  assert.equal(run('StudyDay.compare({"a":"101"},{"a":"202"})[0]'),'a · 101 → 202');
  assert.equal(run('StudyDay.compare({a:"x"},{a:"x"}).length'),0);
  assert.equal(run('StudyDay.gaps([{time:"09:00"},{time:"12:20"}])[0]'),'10:30–12:20 · 110 мин');
  assert.equal(run('StudyDay.gaps([{time:"09:00"},{time:"10:40"}]).length'),0);
  assert.ok(local.size);
  assert.equal(node('ux-switches').children.length,8);
  assert.equal(node('ux-pet').dataset.mood,'sleep');
  assert.equal(node('ux-pet').dataset.pet,'cat');
  node('ux-pet').onclick();
  assert.equal(node('ux-bubble').textContent,'Мур… Отдыхаем!');
  node('ux-pet').onclick();
  assert.equal(node('ux-bubble').textContent,'Пары закончились. Я пошёл спать.');
  run('HOMEWORK=[{id:42,deadline_iso:toLocalISO(new Date())}];Studio.refresh()');
  assert.equal(node('ux-pet').dataset.mood,'deadline');
  node('ux-pet').onclick();
  assert.ok(['Дедлайн уже рядом. Я чувствую.','Давай сделаем это сейчас?','Кажется, мы что-то забыли.'].includes(node('ux-bubble').textContent));
  run('HOMEWORK=[];Studio.refresh()');
  for (const kind of ['capybara','duck','bunny','cat']) {
    node('ux-pet-select').onchange({target:{value:kind}});
    assert.equal(node('ux-pet').dataset.pet,kind);
    assert.equal(JSON.parse(local.get('study.visual.1')).petKind,kind);
    node('ux-pet').onclick();
    assert.ok(node('ux-bubble').textContent);
  }
  node('ux-color').value='#009966';
  node('ux-color').oninput({target:node('ux-color')});
  assert.equal(JSON.parse(local.get('study.visual.1')).color,'#009966');
  node('ux-color-reset').onclick();
  assert.ok(!JSON.parse(local.get('study.visual.1')).color);
  run('pomoTimer=1;Studio.refresh()');
  assert.match(node('ux-status').textContent,/Фокус/);
  run('pomoTimer=null;Studio.refresh()');
  run('EXTRA_LESSONS=[{date:toLocalISO(new Date()),time:"09:00",subject:"Физика"}]; StudyDay.render()');
  assert.match(node('study-day').children[0].textContent, /занятий: 1/);
  assert.equal(node('study-day').children.length, 1);
  assert.ok(![...local.values()].join('').includes('DO_NOT_CACHE'));
  for (const tab of ['hw','group','lectures','exams','schedule']) run('switchTab("'+tab+'")');
  run('switchGroupSub("roster", null)');
  assert.match(node('group-roster-list').textContent,/доступен участникам группы/);
  run('switchLectureSub("plan", null)');
  assert.match(node('lectures-plan-pane').innerHTML,/10\.05\.04/);
  assert.match(node('lectures-plan-pane').innerHTML,/Математический анализ/);
  context.fetch = async()=>{throw Error('offline')};
  await run('StudyDay.load()');
  assert.match(node('data-status').textContent,/Офлайн/);
  console.log('Startup, tabs, history and fallback OK');
})().catch(e=>{console.error(e);process.exitCode=1});
