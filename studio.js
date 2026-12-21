// Visual preferences stay on this device. No changes to shared study data.
const Studio = (() => {
  const byId = id => document.getElementById(id);
  const options = {glass:'Стеклянная навигация', motion:'Плавные переходы', live:'Прогресс на карточках', island:'Капсула статуса', party:'Конфетти', ticks:'Анимация галочек', hello:'Приветствие', pet:'Питомец'};
  const petNames = {cat:'кота Шедулика',capybara:'капибару',duck:'утёнка',bunny:'зайчика'};
  const prefs = {};
  try { Object.assign(prefs, JSON.parse(localStorage.getItem('study.visual.1') || '{}')); } catch {}
  const enabled = k => prefs[k] !== false;
  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let ready = false, mood = '', lastMinute = '', petTimer, petPhrase = -1;
  const petLines = {
    sleep:['Мур… Отдыхаем!','Пары закончились. Я пошёл спать.','Ещё пять минуточек…'],
    learn:['Тихо, идёт пара!','Я ничего не понял, но записал.','А это будет на экзамене?'],
    focus:['Лапки на стол. Работаем!','Я охраняю твой фокус.','Ещё немного — и перерыв!'],
    happy:['Все задания готовы!','Горжусь тобой!','Теперь заслуженный отдых.'],
    wait:['Успеем на пару!','Пора размять лапки.','Проверим аудиторию?'],
    break:['Перемена! Можно выдохнуть.','Кофе?','Главное — успеть в столовую.'],
    deadline:['Дедлайн уже рядом. Я чувствую.','Давай сделаем это сейчас?','Кажется, мы что-то забыли.']
  };
  const otherPetLines = {
    capybara:['Я рядом. Дышим спокойно.','Сделаем по одному делу за раз.','Пора немного отдохнуть.'],
    duck:['Кря! У нас всё получится.','Лапки готовы к учёбе!','Пора сделать маленький перерыв.'],
    bunny:['Прыг к следующей задаче!','Ушки слушают внимательно.','Ты отлично справляешься!']
  };
  const selectedPet = () => petNames[prefs.petKind] ? prefs.petKind : 'cat';
  function save() {
    try { localStorage.setItem('study.visual.1',JSON.stringify(prefs)); } catch {}
  }
  function apply() {
    for (const k in options) document.body.classList.toggle('ux-'+k,enabled(k));
    const style = document.body.style;
    for (const k of ['--accent','--accent-soft','--accent-text']) style.removeProperty(k);
    if (/^#[a-f0-9]{6}$/i.test(prefs.color)) {
      const rgb = prefs.color.slice(1).match(/../g).map(x=>parseInt(x,16));
      const light = rgb.reduce((n,v,i)=>n+[.2126,.7152,.0722][i]*(v<=10?v/3294.6:((v/255+.055)/1.055)**2.4),0);
      style.setProperty('--accent',prefs.color);
      style.setProperty('--accent-soft','rgba('+rgb.join(',')+',.17)');
      style.setProperty('--accent-text',light>.179?'#090c12':'#fff');
    }
    byId('ux-color').value = prefs.color || getComputedStyle(document.body).getPropertyValue('--accent').trim();
    byId('ux-color-reset').disabled = !prefs.color;
    if (!enabled('island')) byId('ux-pill').open=false;
    if (!enabled('pet')) byId('ux-bubble').hidden=true;
    const pet = byId('ux-pet'), kind = selectedPet();
    pet.dataset.pet=kind;
    pet.setAttribute('aria-label','Погладить '+petNames[kind]);
    byId('ux-pet-select').value=kind;
    byId('ux-pet-select').disabled=!enabled('pet');
    refresh();
  }
  function mount() {
    if (ready) return refresh();
    ready = true;
    const gallery = byId('ux-gallery');
    document.querySelectorAll('.theme-option').forEach(button=>{
      const key = button.dataset.themeOpt;
      const colors = {
        newyear:['#101c29','#e11d48','✳'],cosmos:['#101331','#82acff','✧'],sakura:['#2b1521','#f7a5c4','✿'],
        cyberpunk:['#1c0e30','#22d3ee','ϟ'],session:['#281710','#fb923c','☕'],matrix:['#06180e','#45dc81','>_'],
        minimal:['#171d27','#9ab2ce','◌'],light:['#e7edf8','#2563eb','☀']
      }[key];
      if (!colors) return;
      button.style.setProperty('--tile',colors[0]);
      button.style.setProperty('--ink',colors[1]);
      const preview = document.createElement('span');
      preview.className = 'ux-preview';
      preview.setAttribute('aria-hidden','true');
      preview.innerHTML = '<b>'+colors[2]+'</b><i></i><i></i>';
      button.prepend(preview);
      gallery.append(button);
    });
    for (const [k,label] of Object.entries(options)) {
      const row = document.createElement('label'), input=document.createElement('input');
      input.type='checkbox'; input.checked=enabled(k);
      input.onchange=()=>{prefs[k]=input.checked;save();apply();};
      row.append(label,input); byId('ux-switches').append(row);
    }
    byId('ux-color').oninput=e=>{prefs.color=e.target.value;apply();save();};
    byId('ux-color-reset').onclick=()=>{delete prefs.color;apply();save();};
    byId('ux-pet-select').onchange=e=>{prefs.petKind=e.target.value;petPhrase=-1;byId('ux-bubble').hidden=true;save();apply();};
    byId('ux-pet').onclick=()=>{
      if (!enabled('pet')) return;
      haptic('light');
      clearTimeout(petTimer);
      const bubble = byId('ux-bubble');
      const lines = selectedPet()==='cat' ? (petLines[mood] || petLines.sleep) : otherPetLines[selectedPet()];
      petPhrase = (petPhrase + 1) % lines.length;
      bubble.textContent = lines[petPhrase];
      bubble.hidden=false;
      byId('ux-pet').classList.remove('petted');
      void byId('ux-pet').offsetWidth;
      if (!reduced() && enabled('motion')) byId('ux-pet').classList.add('petted');
      petTimer=setTimeout(()=>{bubble.hidden=true;byId('ux-pet').classList.remove('petted');},3200);
    };
    document.addEventListener('click',e=>{
      if (!byId('ux-pill').contains(e.target)) byId('ux-pill').open=false;
    });
    for (const name of ['online','offline','pageshow']) window.addEventListener(name,refresh);
    document.addEventListener('visibilitychange',refresh);
    setInterval(()=>{if(!document.hidden)refresh();},15000);
    apply();
  }
  function refresh() {
    if (!ready || document.hidden) return;
    const now = new Date(), h=now.getHours();
    const name = tg?.initDataUnsafe?.user?.first_name?.trim();
    const hello = h<5?'Доброй ночи':h<12?'Доброе утро':h<18?'Добрый день':'Добрый вечер';
    byId('ux-hi').textContent=hello+(name?', '+name:'')+'!';
    const s=getLiveLessonState(), x=s.current, next=s.next;
    const pending=HOMEWORK.filter(a=>!storage[a.id]).length;
    const done=HOMEWORK.length>0 && pending===0;
    const focus=pomoTimer && pomoMode==='work';
    const today = s.todayISO;
    const dueSoon = HOMEWORK.some(a => !storage[a.id] && typeof parseHwIso === 'function' &&
      [today, toLocalISO(new Date(now.getTime()+86400000))].includes(parseHwIso(a)));
    mood=focus?'focus':x?'learn':done?'happy':dueSoon?'deadline':next && next.inMin > 30?'break':next?'wait':'sleep';
    byId('ux-pet').dataset.mood=mood;
    const none = !navigator.onLine || /Офлайн|Резервная|Не удалось/.test(byId('data-status').textContent);
    const cancelled = Object.keys(CANCELS).filter(k=>k.startsWith(s.todayISO+'|')).length;
    const text = none?'Нет связи с сервером':pomoTimer?(focus?'Фокус · ':'Перерыв · ')+byId('pomodoro-time').textContent:
      x?x.name+' · '+x.left+' мин':next?'До пары · '+next.inMin+' мин':done?'Все задания готовы':pending?'Осталось заданий: '+pending:'Сегодня пар больше нет';
    byId('ux-status').textContent=text;
    byId('ux-pill').dataset.kind=none?'offline':x||pomoTimer?'live':'idle';
    const line = t=>t.time+' · '+t.name+(t.room?' · ауд. '+t.room:'');
    byId('ux-info').textContent=[
      x?'Сейчас: '+line(x)+' до '+x.endStr:'',
      next?'Дальше: '+line(next):'На сегодня больше пар нет',
      cancelled?'Отменено сегодня: '+cancelled:'',
      pending?'Осталось заданий: '+pending:done?'Все задания выполнены':''
    ].filter(Boolean).join('\n');
    const btn=document.querySelector('.tab-btn.active');
    if(btn) document.querySelector('.tabbar').style.setProperty('--offset',Array.from(document.querySelectorAll('.tab-btn')).indexOf(btn)*100+'%');
    const minute=now.toDateString()+now.getHours()+':'+now.getMinutes();
    if(lastMinute && lastMinute!==minute && currentTab==='schedule' && !scheduleEditMode) {
      lastMinute=minute;
      renderSchedule();
    }
    lastMinute=minute;
  }
  function completed(id,checked) {
    if (!checked || reduced()) return;
    if(enabled('ticks')) {
      const input=Array.from(document.querySelectorAll('#hw-list input[type=checkbox]')).find(e=>e.dataset.task===String(id));
      input?.animate?.([{transform:'scale(.7)'},{transform:'scale(1.32)'},{transform:'scale(1)'}],{duration:340});
    }
    if (!enabled('party') || !HOMEWORK.length || !HOMEWORK.every(x=>storage[x.id])) return;
    for (let i=0;i<36;i++) {
      const bit=document.createElement('i');
      bit.className='ux-bit';
      bit.style.background=['var(--accent)','#37d59b','#ffbf47','#a98bff'][i%4];
      bit.style.left=Math.random()*100+'%';
      byId('fx-layer').append(bit);
      const anim=bit.animate?.([{transform:'translateY(-20px)'},{transform:'translate(30px,75vh) rotate(600deg)',opacity:0}],{duration:900+Math.random()*750,delay:Math.random()*220,fill:'both'});
      if(anim) anim.onfinish=()=>bit.remove();else bit.remove();
    }
  }
  return {mount,refresh,completed};
})();
