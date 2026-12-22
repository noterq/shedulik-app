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
  const newPets = {
    panda:['Панда','🐼','Сначала бамбук, потом дела.'],
    fox:['Лисёнок','🦊','Я уже придумал хитрый план.'],
    penguin:['Пингвин','🐧','Шагаем к цели вперевалку!'],
    otter:['Выдра','🦦','У меня есть камушек на удачу.'],
    hamster:['Хомячок','🐹','Спрятал запас бодрости за щекой.'],
    axolotl:['Аксолотль','🩷','Плывём спокойно, я рядом.']
  };
  const selectedPet = () => Object.hasOwn(petNames,prefs.petKind) || Object.hasOwn(newPets,prefs.petKind) ? prefs.petKind : 'cat';
  const widgets = {'unread-ann-banner':'Объявления','live-lesson-banner':'Текущая пара','study-day':'Сводка дня','compact-week':'Неделя'};
  let petEvent = '';
  let ignorePointerClickUntil = 0;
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
    pet.setAttribute('aria-label',prefs.petName ? 'Погладить: '+prefs.petName : 'Погладить '+(petNames[kind] || newPets[kind][0]));
    byId('pet-symbol').textContent=newPets[kind]?.[1] || '';
    byId('pet-symbol').hidden=!newPets[kind];
    byId('pet-symbol').dataset.kind=kind;
    pet.dataset.outfit=(prefs.outfit || '').split(' ')[0];
    document.body.dataset.weather=prefs.weather || '';
    document.body.style.setProperty('--card-opacity',String((prefs.opacity ?? 100)/100));
    document.body.style.setProperty('--weather-speed',(prefs.intensity>0 ? 500/prefs.intensity : 5)+'s');
    document.body.style.setProperty('--pet-speed',String(100/Math.max(10,prefs.intensity ?? 50)));
    document.body.dataset.effectsOff=String(!enabled('motion') || prefs.intensity===0);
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
    mountExtras();
    byId('ux-pet-select').onchange=e=>{prefs.petKind=e.target.value;petPhrase=-1;byId('ux-bubble').hidden=true;save();apply();};
    byId('ux-pet').onclick=event=>{
      if (event?.detail && Date.now()<ignorePointerClickUntil) return;
      if (!enabled('pet')) return;
      haptic('light');
      clearTimeout(petTimer);
      const bubble = byId('ux-bubble');
      const kind=selectedPet();
      const lines = kind==='cat' ? (petLines[mood] || petLines.sleep) : (otherPetLines[kind] || [newPets[kind][2]]);
      petPhrase = (petPhrase + 1) % lines.length;
      bubble.textContent = (prefs.petName ? prefs.petName+': ' : '')+(petEvent || lines[petPhrase]);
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
    const cancelled = Object.keys(CANCELS).filter(k=>k.startsWith(s.todayISO+'|')).length;
    const examSoon=EXAMS.some(ex=>ex.date>=today && ex.date<=toLocalISO(new Date(now.getFullYear(),now.getMonth(),now.getDate()+3)));
    const extended=Boolean(document.querySelector('#extra-appearance'));
    const night=extended && (h>=23 || h<7);
    petEvent=night?'Тсс… Я сплю.':cancelled?'Сегодня есть отменённая пара.':examSoon?'Скоро экзамен. Разберём по одной теме!':done?'Вся домашка готова!':'';
    mood=night?'sleep':focus?'focus':x?'learn':done?'happy':dueSoon?'deadline':next && next.inMin > 30?'break':next?'wait':extended?'awake':'sleep';
    byId('ux-pet').dataset.mood=mood;
    const none = !navigator.onLine || /Офлайн|Резервная|Не удалось/.test(byId('data-status').textContent);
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
    if (checked && enabled('pet') && byId('pet-name')) {
      refresh();
      byId('ux-bubble').textContent='Ещё одно задание готово!';
      byId('ux-bubble').hidden=false;
      clearTimeout(petTimer);
      petTimer=setTimeout(()=>{byId('ux-bubble').hidden=true;byId('ux-pet').classList.remove('petted');},3200);
    }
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
  function mountExtras() {
    const panel=document.querySelector('#extra-appearance');
    if (!panel) return;
    const pet=byId('ux-pet'), bubble=byId('ux-bubble');
    for (const [key,[name,icon]] of Object.entries(newPets)) {
      const option=document.createElement('option');
      option.value=key;
      option.textContent=icon+' '+name;
      byId('ux-pet-select').append(option);
    }
    panel.innerHTML=`
      <label class="ux-pet-choice">Имя питомца <input id="pet-name" maxlength="24"></label>
      <button type="button" id="feed-pet" class="secondary-btn">Покормить питомца</button>
      <label class="ux-pet-choice"><input id="move-pet" type="checkbox"> Перетаскивать питомца по экрану</label>
      <label class="ux-pet-choice">Наряд <select id="pet-outfit"><option value="">Без наряда</option><option>🎅 Зимняя шапка</option><option>🌸 Весенний венок</option><option>🍂 Осенний берет</option><option>👓 Очки</option><option>🧣 Шарф</option><option>🎧 Наушники</option></select></label>
      <label class="ux-pet-choice">Живой фон <select id="weather-effect"><option value="">Выключен</option><option value="rain">Дождь</option><option value="snow">Снег</option><option value="leaves">Листья</option></select></label>
      <label class="ux-pet-choice">Новые темы <select id="extra-theme"><option value="">Выбрать тему</option><option value="amoled">AMOLED</option><option value="sunset">Закат</option><option value="ocean">Океан</option><option value="forest">Лес</option><option value="cafe">Уютное кафе</option></select></label>
      <label class="ux-pet-choice">Непрозрачность карточек <input id="card-opacity" type="range" min="55" max="100"></label>
      <label class="ux-pet-choice">Интенсивность анимаций <input id="motion-level" type="range" min="0" max="100"></label>
      <fieldset id="widget-order"><legend>Порядок виджетов на главном экране</legend></fieldset>`;
    for (const [id,key,fallback] of [
      ['pet-name','petName',''],['pet-outfit','outfit',''],['weather-effect','weather',''],
      ['card-opacity','opacity',100],['motion-level','intensity',50]
    ]) {
      const input=byId(id);
      input.value=prefs[key] ?? fallback;
      input.oninput=()=>{
        prefs[key]=input.type==='range' ? Number(input.value) : input.value;
        save();
        apply();
      };
    }
    byId('extra-theme').onchange=e=>{if(e.target.value) setAppTheme(e.target.value);};
    byId('feed-pet').onclick=()=>{
      if (!enabled('pet')) return;
      pet.click();
      bubble.textContent='Ням! Спасибо за угощение.';
    };
    const move=byId('move-pet');
    move.checked=Boolean(prefs.movePet);
    const place=()=>{
      pet.classList.toggle('pet-movable',move.checked);
      pet.style.left=Math.max(0,Math.min(innerWidth-46,prefs.petX ?? innerWidth-60))+'px';
      pet.style.top=Math.max(0,Math.min(innerHeight-46,prefs.petY ?? 65))+'px';
      bubble.classList.toggle('pet-floating',move.checked);
      bubble.style.left=Math.max(8,Math.min(innerWidth-225,parseFloat(pet.style.left)))+'px';
      bubble.style.top=Math.min(innerHeight-75,parseFloat(pet.style.top)+46)+'px';
    };
    move.onchange=()=>{prefs.movePet=move.checked;save();place();};
    let drag;
    pet.onpointerdown=e=>{
      if (!move.checked || !e.isPrimary) return;
      drag={id:e.pointerId,x:e.clientX-parseFloat(pet.style.left),y:e.clientY-parseFloat(pet.style.top),moved:false};
      pet.setPointerCapture(e.pointerId);
    };
    pet.onpointermove=e=>{
      if (drag?.id!==e.pointerId) return;
      const x=e.clientX-drag.x, y=e.clientY-drag.y;
      if (!drag.moved && Math.hypot(x-parseFloat(pet.style.left),y-parseFloat(pet.style.top))<5) return;
      drag.moved=true;
      prefs.petX=x;
      prefs.petY=y;
      place();
    };
    pet.onpointerup=pet.onpointercancel=e=>{
      if (drag?.id!==e.pointerId) return;
      if (drag.moved) save();
      if (drag.moved && e.type==='pointerup') ignorePointerClickUntil=Date.now()+350;
      drag=null;
    };
    window.addEventListener('resize',place);
    place();
    const order=[...new Set([...(Array.isArray(prefs.widgets)?prefs.widgets:[]),...Object.keys(widgets)])].filter(id=>Object.hasOwn(widgets,id));
    const reorder=()=>{
      const rows=byId('widget-order');
      const first=byId('data-status');
      first.after(...order.map(byId));
      rows.querySelectorAll('div').forEach(row=>row.remove());
      order.forEach((id,index)=>{
        const row=document.createElement('div');
        row.className='ux-pet-choice';
        row.textContent=widgets[id];
        for (const [step,icon] of [[-1,'↑'],[1,'↓']]) {
          const button=document.createElement('button');
          button.type='button';
          button.textContent=icon;
          button.setAttribute('aria-label',widgets[id]+(step<0?' выше':' ниже'));
          button.disabled=!order[index+step];
          button.onclick=()=>{
            [order[index],order[index+step]]=[order[index+step],order[index]];
            prefs.widgets=order;
            save();
            reorder();
          };
          row.append(button);
        }
        rows.append(row);
      });
    };
    reorder();
    byId('share-week').onclick=shareWeek;
  }
  function weekRows() {
    const monday=getDisplayedTargetDate();
    monday.setDate(monday.getDate()-activeDay);
    return Array.from({length:7},(_,index)=>{
      const date=new Date(monday);
      date.setDate(date.getDate()+index);
      const iso=toLocalISO(date);
      return {
        title:date.toLocaleDateString('ru-RU',{weekday:'short',day:'numeric',month:'long'}),
        lines:getLessonsForDate(iso,activeWeek,index).map(({time,name,room,isExtra})=>
          [time,name,room,!isExtra && (iso+'|'+time in CANCELS)?'отменена':''].filter(Boolean).join(' · '))
      };
    });
  }
  function renderWeek() {
    const box=document.querySelector('#compact-week-days');
    if (!box) return;
    box.replaceChildren();
    for (const day of weekRows()) {
      const title=document.createElement('strong');
      title.textContent=day.title;
      const lines=document.createElement('div');
      lines.textContent=day.lines.join('\n') || 'Нет пар';
      box.append(title,lines);
    }
  }
  async function shareWeek() {
    const status=byId('share-week-status');
    try {
      const canvas=document.createElement('canvas');
      const ctx=canvas.getContext('2d');
      const rows=weekRows().flatMap(day=>[
        {text:day.title,heading:true},
        ...(day.lines.length?day.lines:['Нет пар']).map(text=>({text,heading:false}))
      ]);
      ctx.font='22px sans-serif';
      const wrapped=rows.flatMap(row=>{
        const lines=[''];
        for (const word of row.text.split(/\s+/)) {
          const last=lines.length-1;
          const next=[lines[last],word].filter(Boolean).join(' ');
          if (lines[last] && ctx.measureText(next).width>800) lines.push(word);
          else lines[last]=next;
        }
        return lines.map(text=>({...row,text}));
      });
      canvas.width=920;
      canvas.height=122+wrapped.reduce((sum,row)=>sum+(row.heading?48:31),0);
      ctx.fillStyle='#102238';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle='#fafcff';
      ctx.font='bold 38px sans-serif';
      ctx.fillText('Шедулик • Расписание на неделю',42,67);
      let y=94;
      for (const row of wrapped) {
        y+=row.heading?48:31;
        ctx.font=row.heading?'bold 24px sans-serif':'22px sans-serif';
        ctx.fillStyle=row.heading?'#9ed9ff':'#fafcff';
        ctx.fillText(row.text,42,y,836);
      }
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if (!blob) throw new Error('PNG');
      const file=new File([blob],'shedulik-week.png',{type:'image/png'});
      if (navigator.canShare?.({files:[file]})) {
        try {await navigator.share({files:[file]});return;}
        catch(error){if(error.name==='AbortError') return;}
      }
      const url=URL.createObjectURL(blob);
      const link=document.createElement('a');
      link.href=url;
      link.download=file.name;
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      status.textContent='Картинка готова к скачиванию.';
    } catch {
      status.textContent='Не удалось создать картинку.';
    }
  }
  return {mount,refresh,completed,renderWeek};
})();
