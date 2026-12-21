// Only timetable fields are retained. Never persist the API response or Telegram credentials.
const StudyDay = (() => {
  const key = name => 'study.v2.' + (CURRENT_USER_ID || 'guest') + '.' + name;
  function read(name, fallback) {
    try { return JSON.parse(localStorage.getItem(key(name))) ?? fallback; }
    catch { return fallback; }
  }
  function write(name, data) {
    try { localStorage.setItem(key(name), JSON.stringify(data)); return true; }
    catch { return false; }
  }

  async function request(url, options) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      if (!res.ok) throw Error(String(res.status));
      const data = await res.json();
      if (!data?.schedule?.even || !data.schedule.odd) throw Error('Нет расписания');
      return data;
    } finally { clearTimeout(timeout); }
  }

  const status = message => { document.getElementById('data-status').textContent = message; };
  let offline = false;
  async function load() {
    const cached = read('schedule', null);
    if (cached?.data?.schedule) {
      applyData(cached.data);
      activeWeek = getCurrentWeekType();
      offline = true;
      renderSchedule();
      status('Сохранённое расписание · проверяем обновления…');
    }
    let data;
    if (API_URL) {
      try {
        data = await request(API_URL + '/api/data', {
          headers: { 'X-Telegram-Init-Data': tg?.initData || '' }, cache: 'no-store'
        });
      } catch { console.warn('API недоступен'); }
    }
    const live = !!data;
    if (!data) {
      try { data = await request('./data.json', { cache: 'no-cache' }); }
      catch { console.warn('Резервная копия недоступна'); }
    }
    if (!data) {
      offline = true;
      status(cached ? 'Офлайн · расписание от ' + new Date(cached.at).toLocaleString('ru-RU')
        : 'Не удалось загрузить расписание. Проверьте подключение и обновите страницу.');
      return;
    }
    offline = false;
    applyData(data);
    const now = Date.now();
    const snapshot = {
      anchor: data.anchor, schedule: data.schedule,
      cancellations: Object.fromEntries(Object.keys(data.cancellations || {}).map(k => [k, 'Отмена'])),
      extra_lessons: (data.extra_lessons || []).map(({date,time,subject,room,id}) => ({date,time,subject,room,id}))
    };
    if (live || !cached?.live) write('schedule', {data:snapshot, at:now, live});
    status((live ? 'С сервера' : 'Резервная копия') + ' · загружено в ' +
      new Date(now).toLocaleTimeString('ru-RU', {hour:'2-digit',minute:'2-digit'}));
    if (live) trackChanges();
  }

  function lessons(date) {
    const iso = toLocalISO(date);
    return getLessonsForDate(iso, getCurrentWeekType(date), (date.getDay()+6)%7)
      .filter(x => !(iso + '|' + x.time in CANCELS));
  }
  function compare(before, after) {
    const changes = [];
    for (const k of [...new Set([...Object.keys(before), ...Object.keys(after)])].sort()) {
      if (before[k] !== after[k]) changes.push(k + ' · ' + (before[k] || '—') + ' → ' + (after[k] || 'отмена'));
    }
    return changes;
  }
  function trackChanges() {
    const old = read('week', null), slots = {}, dates = [];
    const day = new Date();
    for (let i=0; i<7; i++, day.setDate(day.getDate()+1)) {
      const date = toLocalISO(day);
      dates.push(date);
      for (const item of lessons(day)) {
        const k = date + ' ' + item.time;
        slots[k] = [slots[k], item.name, item.room].filter(Boolean).join(' · ');
      }
    }
    if (old) {
      const overlap = obj => Object.fromEntries(Object.entries(obj).filter(([k]) =>
        dates.includes(k.slice(0,10)) && old.dates.includes(k.slice(0,10))));
      const changes = compare(overlap(old.slots), overlap(slots));
      if (changes.length) write('changes', [...changes, ...read('changes', [])].slice(0,15));
    }
    write('week', {dates,slots});
  }

  function gaps(items) {
    const result = [];
    let end = null;
    for (const item of items) {
      const start = parseTimeToMinutes(item.time);
      if (end !== null && start - end >= 30) {
        result.push(formatMinutesToHHMM(end) + '–' + item.time + ' · ' + (start-end) + ' мин');
      }
      const finish = BELL_SLOTS[item.time]?.end;
      end = Math.max(end || 0, finish ? parseTimeToMinutes(finish) : start + LESSON_MINUTES);
    }
    return result;
  }

  function render() {
    const box = document.getElementById('study-day');
    if (!box || !SCHEDULE?.even) return;
    const today = new Date(), iso = toLocalISO(today), items = lessons(today);
    const marks = read('marks', {});
    const expanded = box.querySelector('details')?.open;
    box.replaceChildren();
    function add(parent, tag, label, cls) {
      const el = document.createElement(tag);
      el.textContent = label;
      if (cls) el.className = cls;
      parent.append(el);
      return el;
    }
    add(box, 'strong', 'Сегодня · занятий: ' + items.length);
    for (const gap of gaps(items)) add(box,'div','Окно ' + gap,'sub');
    const due = offline ? [] : HOMEWORK.filter(x => !storage[x.id] && parseHwIso(x) >= iso)
      .sort((a,b) => (parseHwIso(a)+(a.deadline_time || '23:59')).localeCompare(parseHwIso(b)+(b.deadline_time || '23:59')));
    if (due.length) {
      add(box,'div','Ближайшие сроки','sub');
      for (const x of due.slice(0,3)) add(box,'div',parseHwIso(x).slice(5).split('-').reverse().join('.') +
        ' ' + (x.deadline_time || '') + ' · ' + x.subject);
    }
    const details = add(box,'details','');
    details.open = !!expanded;
    add(details,'summary','Посещаемость');
    add(details,'div','Отметки хранятся на этом устройстве. Процент считается по отмеченным занятиям.','sub');
    for (const x of items) {
      const id = JSON.stringify([iso,x.time,x.name]);
      const row = add(details,'label',x.time + ' · ' + x.name + ' ');
      const select = add(row,'select','');
      for (const value of ['Без отметки','Был','Пропуск','Уважительная причина','Онлайн']) select.add(new Option(value,value));
      select.value = marks[id] || 'Без отметки';
      select.onchange = () => {
        if (select.selectedIndex === 0) delete marks[id];
        else marks[id] = select.value;
        if (!write('marks', marks)) status('Не удалось сохранить отметку');
        render();
      };
    }
    const totals = new Map();
    for (const [id, value] of Object.entries(marks)) {
      const subject = JSON.parse(id)[2];
      const count = totals.get(subject) || [0,0];
      count[1]++;
      if (['Был','Онлайн'].includes(value)) count[0]++;
      totals.set(subject,count);
    }
    for (const [name,[yes,n]] of totals) add(details,'div',name + ' · ' + yes + '/' + n + ' · ' + Math.round(100*yes/n) + '%');
    const changes = read('changes', []).filter(x=>x.slice(0,10)>=iso);
    if (changes.length) {
      const log = add(box,'details','');
      add(log,'summary','Изменения на неделю · ' + changes.length);
      for (const line of changes) add(log,'div',line);
    }
  }
  return {load,render,compare,request,gaps};
})();

(() => {
  const list = document.getElementById('schedule-list');
  let start;
  list.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  list.addEventListener('touchend', event => {
    if (!start || !event.changedTouches.length) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.clientX, dy = touch.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) < 65 || Math.abs(dx) < 2*Math.abs(dy)) return;
    const day = activeDay + (dx < 0 ? 1 : -1);
    if (day >= 0 && day < DAYS_SHORT.length) {
      activeDay = day;
      haptic('select');
      renderSchedule();
    }
  }, {passive:true});
  if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
    navigator.serviceWorker.register('./sw.js').catch(() => console.warn('Кэш оболочки недоступен'));
  }
})();
