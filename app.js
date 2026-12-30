const API_URL = "https://bot-1796799882-6127-ntr.bothost.tech";

const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

const DAYS_SHORT = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
const DAYS_FULL = ["Воскресенье", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"];
const MONTHS_GEN = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const MONTHS_SHORT = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const LESSON_MINUTES = 90;

const BELL_SLOTS = {
  "09:00": { num: 1, end: "10:30" },
  "10:40": { num: 2, end: "12:10" },
  "12:20": { num: 3, end: "13:50" },
  "14:00": { num: 4, end: "15:30" },
  "15:40": { num: 5, end: "17:10" },
  "17:20": { num: 6, end: "18:50" }
};

const SCENE_THEMES = new Set(["newyear"]);
let forceExamListMode = localStorage.getItem("study_exam_list_mode") === "1";
let activeExamSub = "credits";
let activeLectureSub = "files";

const FALLBACK_SESSION_EXAMS = [
  {
    id: "sess_preview_1",
    subject: "Физические основы информационной безопасности",
    type: "Экзамен",
    date: "2027-01-13",
    time: "",
    room: "0317",
    teacher: "Константинов О.Г., к.ф.-м.н.",
    is_session: true,
    note: "",
    notes: [],
    topics: [],
    files: [],
    _preview: true
  },
  {
    id: "sess_preview_2",
    subject: "Информационные технологии",
    type: "Экзамен",
    date: "2027-01-18",
    time: "",
    room: "403/8",
    teacher: "Голосов А.М.",
    is_session: true,
    note: "",
    notes: [],
    topics: [],
    files: [],
    _preview: true
  },
  {
    id: "sess_preview_3",
    subject: "Математический анализ",
    type: "Экзамен",
    date: "2027-01-22",
    time: "",
    room: "0406",
    teacher: "Кислова И.И., к.т.н., доц.",
    is_session: true,
    note: "",
    notes: [],
    topics: [],
    files: [],
    _preview: true
  },
  {
    id: "sess_preview_4",
    subject: "Введение в специальность",
    type: "Экзамен",
    date: "2027-01-27",
    time: "",
    room: "0201-02-07",
    teacher: "Щербинина И.А., к.п.н., доц.",
    is_session: true,
    note: "",
    notes: [],
    topics: [],
    files: [],
    _preview: true
  }
];

function formatLessonTimeRange(startTime) {
  const slot = BELL_SLOTS[startTime];
  if (slot) return `${slot.num} пара · ${startTime}–${slot.end}`;
  const endMins = parseTimeToMinutes(startTime) + LESSON_MINUTES;
  return `${startTime}–${formatMinutesToHHMM(endMins)}`;
}

function pickBellSlot(t) {
  const inp = document.getElementById("se-inp-time");
  if (inp) inp.value = t;
}

const NOTE_TAGS = {
  test: { icon: "🔥", label: "Контрольная", cls: "note-tag-test" },
  deadline: { icon: "⏰", label: "Сдача", cls: "note-tag-deadline" },
  important: { icon: "📌", label: "Важно", cls: "note-tag-important" },
  note: { icon: "📝", label: "Заметка", cls: "note-tag-note" }
};

const BAUBLE_THEMES = [
  { grad: "radial-gradient(circle at 32% 28%, #fb7185, #e11d48 58%, #881337 100%)", shard: "#e11d48" },
  { grad: "radial-gradient(circle at 32% 28%, #fcd34d, #d97706 58%, #78350f 100%)", shard: "#f59e0b" },
  { grad: "radial-gradient(circle at 32% 28%, #38bdf8, #0284c7 58%, #0c4a6e 100%)", shard: "#0284c7" },
  { grad: "radial-gradient(circle at 32% 28%, #c084fc, #7e22ce 58%, #3b0764 100%)", shard: "#9333ea" },
  { grad: "radial-gradient(circle at 32% 28%, #f472b6, #db2777 58%, #831843 100%)", shard: "#db2777" },
  { grad: "radial-gradient(circle at 32% 28%, #34d399, #059669 58%, #064e3b 100%)", shard: "#10b981" }
];

// ───────── Локальное + облачное хранилище Telegram (CloudStorage) ─────────
const storage = JSON.parse(localStorage.getItem("study_app_state") || "{}");
let cloudSyncReady = false;

function saveState() {
  const raw = JSON.stringify(storage);
  localStorage.setItem("study_app_state", raw);
  if (tg?.CloudStorage && raw.length < 3900) {
    try { tg.CloudStorage.setItem("study_app_state", raw, () => {}); } catch (_) {}
  }
}

function syncFromCloudStorage() {
  if (!tg?.CloudStorage) {
    updateCloudStatusText();
    return;
  }
  try {
    tg.CloudStorage.getItems(["study_app_state", "study_app_theme"], (err, vals) => {
      if (!err && vals) {
        cloudSyncReady = true;
        if (vals.study_app_state) {
          try {
            const parsed = JSON.parse(vals.study_app_state);
            Object.assign(storage, parsed);
            localStorage.setItem("study_app_state", JSON.stringify(storage));
            renderHW();
            renderExams();
          } catch (_) {}
        }
        if (APP_THEMES.has(vals.study_app_theme) && vals.study_app_theme !== currentTheme) {
          applyTheme(vals.study_app_theme, false);
        }
      }
      updateCloudStatusText();
    });
  } catch (_) {
    updateCloudStatusText();
  }
}

function updateCloudStatusText() {
  const el = document.getElementById("cloud-sync-status");
  if (!el) return;
  el.textContent = cloudSyncReady
    ? "☁️ Telegram CloudStorage активен — галочки и тема синхронизируются между устройствами"
    : "💾 Галочки сохраняются локально на устройстве";
}

// ───────── Состояние приложения ─────────
let ANCHOR = { monday: "2026-11-16", even: true };
let SCHEDULE = { even: {}, odd: {} };
let EXTRA_LESSONS = [];
let CANCELS = {};
let EVENTS = [];
let LESSON_NOTES = {};
let EXAMS = [];
let HOMEWORK = [];
let HW_LOGS = [];
let TEACHERS = [];
let TOPIC_LISTS = [];
let TEAMS = [];
let LECTURES = [];
let ANNOUNCEMENTS = [];
let SCHEDULED_ANN = [];
let ACTIVITY_STATS = null;
let ADMIN_PANEL = null;
let PROTECT_DELETE = false;
let selectedAlertKind = "late";
let ADMINS = [];
let SERVER_IS_ADMIN = false;
let SERVER_IS_MEMBER = true;
let HAS_BACKUP_CHAT = false;
let MOODLE_CONNECTED = false;
let MOODLE_LAST_SYNC = 0;
let CURRENT_USER_ID = tg?.initDataUnsafe?.user?.id || null;

let movingFromLesson = null;

function haptic(kind = "light") {
  const hf = tg?.HapticFeedback;
  if (!hf) return;
  try {
    if (kind === "select") hf.selectionChanged();
    else if (kind === "success" || kind === "warning" || kind === "error") hf.notificationOccurred(kind);
    else hf.impactOccurred(kind);
  } catch (_) {}
}

const APP_THEMES = new Set(["newyear", "cosmos", "sakura", "cyberpunk", "session", "matrix", "minimal", "light", "amoled"]);
const savedTheme = localStorage.getItem("study_app_theme");
let currentTheme = APP_THEMES.has(savedTheme) ? savedTheme : "amoled";
let currentTab = "schedule";
let activeWeek = "even";
let activeDay = Math.min(5, (new Date().getDay() + 6) % 7);
let hideDoneHw = localStorage.getItem("study_hide_done_hw") === "1";

let scheduleEditMode = false;
let editingScheduleIndex = null;

let openedExamId = null;
let editingExamId = null;
let editingExamFiles = [];
let editingHwId = null;
let editingHwFiles = [];
let editingTeacherId = null;
let editingTopicLimitListId = null;
let pendingCancel = null;
let isShattering = false;

let openedLesson = null;
let editingNoteId = null;
let selectedNoteTag = "note";

let activeLectureFolder = null;
let openedLectureId = null;
let editingLectureId = null;
let editingLecturePhotos = [];
let isUploadingLecturePhotos = false;

let lightboxPhotos = [];
let lightboxTitle = "";
let lightboxIndex = 0;

// Помодоро (фишка темы "Режим сессии")
let pomoSeconds = 25 * 60;
let pomoMode = "work"; // work | break
let pomoTimer = null;

// ───────── Базовые утилиты, единый API и подтверждение удаления ─────────
function isAdmin() {
  return SERVER_IS_ADMIN || Boolean(CURRENT_USER_ID && ADMINS.includes(CURRENT_USER_ID));
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/'/g, "&#39;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => { el.style.display = "none"; }, 2600);
}

function confirmAction(message) {
  return new Promise(resolve => {
    if (tg?.showConfirm) {
      try {
        tg.showConfirm(message, ok => resolve(Boolean(ok)));
        return;
      } catch (_) {}
    }
    resolve(window.confirm(message));
  });
}

async function api(path, body) {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Telegram-Init-Data": tg?.initData || ""
      },
      body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || `Ошибка (${res.status})`);
      return null;
    }
    return data;
  } catch (e) {
    showToast("Ошибка соединения с сервером");
    return null;
  }
}

function fileUrl(stored, name = "") {
  const q = name ? `?name=${encodeURIComponent(name)}` : "";
  return `${API_URL}/files/${encodeURIComponent(stored)}${q}`;
}

function exportCalendarIcs() {
  const url = `${API_URL}/api/schedule.ics`;
  if (tg?.openLink) tg.openLink(url);
  else window.open(url, "_blank");
}

// ───────── Движок живых фоновых эффектов для 7 тем ─────────
const bgEngine = (() => {
  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0;
  let flakes = [];
  let stars = [];
  let comets = [];
  let petals = [];
  let sparks = [];
  let matrixCols = [];
  let gridOffset = 0;
  let lastFrame = 0;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
    initParticles();
  }

  function initParticles() {
    flakes = Array.from({ length: 44 }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: Math.random() * 2.3 + 0.8, d: Math.random() * 0.7 + 0.3,
      drift: Math.random() * 0.6 - 0.3
    }));

    stars = Array.from({ length: 75 }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: Math.random() * 1.6 + 0.4,
      phase: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.03
    }));
    comets = [];

    petals = Array.from({ length: 26 }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      size: 6 + Math.random() * 6,
      vy: 0.55 + Math.random() * 0.75,
      vx: -0.3 + Math.random() * 0.6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.04,
      sway: Math.random() * Math.PI * 2
    }));

    sparks = Array.from({ length: 36 }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: 1 + Math.random() * 2.2,
      vy: -(0.6 + Math.random() * 1.4),
      vx: (Math.random() - 0.5) * 0.6,
      alpha: Math.random()
    }));

    const colW = 16;
    const count = Math.ceil(w / colW);
    matrixCols = Array.from({ length: count }, () => Math.floor(Math.random() * -40));
  }

  const MATRIX_CHARS = "01アイウエオカキクケコサシスセソABCDEF9876543210";

  function draw(ts) {
    requestAnimationFrame(draw);
    if (document.hidden || currentTheme === "minimal") return;

    // Matrix рисуем чуть реже (~18 FPS) для аутентичного ритма и экономии батареи
    const minDelta = currentTheme === "matrix" ? 55 : 16;
    if (ts - lastFrame < minDelta) return;
    lastFrame = ts;

    if (currentTheme === "matrix") {
      ctx.fillStyle = "rgba(2, 8, 4, 0.16)";
      ctx.fillRect(0, 0, w, h);
      ctx.font = "13px monospace";
      for (let i = 0; i < matrixCols.length; i++) {
        const ch = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
        const x = i * 16;
        const y = matrixCols[i] * 16;
        ctx.fillStyle = Math.random() > 0.92 ? "#bbf7d0" : "rgba(34, 197, 94, 0.55)";
        ctx.fillText(ch, x, y);
        if (y > h && Math.random() > 0.975) matrixCols[i] = 0;
        matrixCols[i]++;
      }
      return;
    }

    ctx.clearRect(0, 0, w, h);

    if (currentTheme === "newyear") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.52)";
      ctx.beginPath();
      for (const f of flakes) {
        ctx.moveTo(f.x, f.y);
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        f.y += f.d; f.x += f.drift;
        if (f.y > h) { f.y = -4; f.x = Math.random() * w; }
        if (f.x > w) f.x = 0; if (f.x < 0) f.x = w;
      }
      ctx.fill();
    } else if (currentTheme === "cosmos") {
      for (const s of stars) {
        s.phase += s.speed;
        const a = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase));
        ctx.fillStyle = `rgba(224, 231, 255, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (Math.random() < 0.015 && comets.length < 2) {
        comets.push({
          x: Math.random() * w * 0.8 + w * 0.2,
          y: Math.random() * h * 0.35,
          vx: -(6 + Math.random() * 4),
          vy: 2.5 + Math.random() * 2,
          life: 1
        });
      }
      for (let i = comets.length - 1; i >= 0; i--) {
        const c = comets[i];
        const grad = ctx.createLinearGradient(c.x, c.y, c.x - c.vx * 8, c.y - c.vy * 8);
        grad.addColorStop(0, `rgba(125, 211, 252, ${c.life})`);
        grad.addColorStop(1, "rgba(125, 211, 252, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x - c.vx * 8, c.y - c.vy * 8);
        ctx.stroke();
        c.x += c.vx; c.y += c.vy; c.life -= 0.025;
        if (c.life <= 0) comets.splice(i, 1);
      }
    } else if (currentTheme === "sakura") {
      for (const p of petals) {
        p.sway += 0.025;
        p.x += p.vx + Math.sin(p.sway) * 0.55;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y > h + 15) { p.y = -12; p.x = Math.random() * w; }
        if (p.x > w + 15) p.x = -12;
        if (p.x < -15) p.x = w + 12;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = "rgba(249, 168, 212, 0.58)";
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (currentTheme === "cyberpunk") {
      const horizon = h * 0.62;
      ctx.strokeStyle = "rgba(34, 211, 238, 0.16)";
      ctx.lineWidth = 1;
      // Перспективные лучи
      const cx = w / 2;
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 26, horizon);
        ctx.lineTo(cx + i * 160, h);
        ctx.stroke();
      }
      // Движущиеся горизонтальные линии
      gridOffset = (gridOffset + 0.6) % 28;
      for (let k = 0; k < 12; k++) {
        const t = ((k * 28 + gridOffset) / (12 * 28));
        const y = horizon + Math.pow(t, 1.8) * (h - horizon);
        ctx.strokeStyle = `rgba(217, 70, 239, ${(0.08 + t * 0.24).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    } else if (currentTheme === "session") {
      for (const sp of sparks) {
        sp.y += sp.vy;
        sp.x += sp.vx + Math.sin(sp.y * 0.03) * 0.35;
        if (sp.y < -8) { sp.y = h + 6; sp.x = Math.random() * w; }
        const a = 0.25 + 0.6 * Math.abs(Math.sin(sp.y * 0.02 + sp.alpha * 6));
        ctx.fillStyle = `rgba(251, 146, 60, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(draw);

  return {
    resetCanvas() { ctx.clearRect(0, 0, w, h); }
  };
})();

// ───────── Помодоро-таймер (фишка темы "Режим сессии") ─────────
function renderPomodoroBtn() {
  const btn = document.getElementById("pomodoro-btn");
  const tm = document.getElementById("pomodoro-time");
  if (!btn || !tm) return;
  const mm = String(Math.floor(pomoSeconds / 60)).padStart(2, "0");
  const ss = String(pomoSeconds % 60).padStart(2, "0");
  tm.textContent = `${pomoMode === "break" ? "☕ " : ""}${mm}:${ss}`;
  btn.classList.toggle("running", Boolean(pomoTimer));
  if (typeof Studio !== "undefined") Studio.refresh();
}

function togglePomodoro() {
  if (pomoTimer) {
    clearInterval(pomoTimer);
    pomoTimer = null;
    renderPomodoroBtn();
    showToast("Помодоро на паузе");
    return;
  }
  showToast(pomoMode === "work" ? "🍅 Фокус: 25 минут!" : "☕ Перерыв: 5 минут!");
  pomoTimer = setInterval(() => {
    pomoSeconds--;
    if (pomoSeconds <= 0) {
      clearInterval(pomoTimer);
      pomoTimer = null;
      try { tg?.HapticFeedback?.notificationOccurred("success"); } catch (_) {}
      if (pomoMode === "work") {
        pomoMode = "break";
        pomoSeconds = 5 * 60;
        showToast("🎉 25 мин прошли! Перерыв 5 минут ☕");
      } else {
        pomoMode = "work";
        pomoSeconds = 25 * 60;
        showToast("🔥 Перерыв окончен — поехали ботать!");
      }
    }
    renderPomodoroBtn();
  }, 1000);
  renderPomodoroBtn();
}

// ───────── Темы оформления и Настройки ─────────
function applyTheme(theme, persistCloud = true) {
  if (!APP_THEMES.has(theme)) theme = "amoled";
  currentTheme = theme;
  localStorage.setItem("study_app_theme", theme);
  if (persistCloud && tg?.CloudStorage) {
    try { tg.CloudStorage.setItem("study_app_theme", theme, () => {}); } catch (_) {}
  }
  document.body.setAttribute("data-theme", theme);
  bgEngine.resetCanvas();

  const bgMap = {
    amoled: "#000000",
    newyear: "#0c1118",
    cosmos: "#070911",
    sakura: "#130d12",
    cyberpunk: "#090810",
    session: "#110d0c",
    matrix: "#050a06",
    minimal: "#0e1116",
    light: "#f2f4f7"
  };
  const c = bgMap[theme] || "#0c1118";
  if (tg?.setHeaderColor) tg.setHeaderColor(c);
  if (tg?.setBackgroundColor) tg.setBackgroundColor(c);

  const schedTitles = {
    newyear: "Расписание",
    cosmos: "Расписание",
    sakura: "Расписание",
    cyberpunk: "Расписание",
    session: "Расписание",
    matrix: ">_ Расписание",
    minimal: "Расписание",
    light: "Расписание"
  };
  document.getElementById("sched-heading").textContent = schedTitles[theme] || "Расписание";

  const examTitles = {
    newyear: "🎄 Зачёты",
    cosmos: "Зачёты",
    sakura: "Зачёты",
    cyberpunk: "Зачёты // HUD",
    session: "Сессия",
    matrix: ">_ Зачёты",
    minimal: "Зачёты и экзамены",
    light: "Зачёты и экзамены"
  };
  const examSubs = {
    newyear: "Нажми на шарик, чтобы разбить и открыть зачёт",
    cosmos: "Орбитальный таймлайн · нажми на карточку, чтобы открыть темы и заметки",
    sakura: "Нажми на карточку, чтобы открыть темы, заметки и файлы",
    cyberpunk: "Тактическая сводка · нажми на блок для открытия тем и заметок",
    session: "Трекер готовности к сдаче · отмечай выученные темы внутри карточек",
    matrix: "ls -la ~/session/exams — выбери цель для просмотра тем",
    minimal: "Нажми на предмет, чтобы открыть список тем, заметки и файлы",
    light: "Нажми на предмет, чтобы открыть список тем, заметки и файлы"
  };
  document.getElementById("exams-heading").textContent = examTitles[theme] || "Зачёты";
  const hasScene = SCENE_THEMES.has(theme) && activeExamSub === "credits";
  const toggleViewBtn = document.getElementById("btn-toggle-exam-view");
  if (toggleViewBtn) {
    toggleViewBtn.classList.toggle("hidden", !hasScene);
    toggleViewBtn.textContent = forceExamListMode ? "Ёлка" : "Список";
  }
  const addExamBtn = document.getElementById("btn-add-exam");
  if (addExamBtn) {
    addExamBtn.classList.toggle("hidden", !isAdmin());
  }
  document.getElementById("exams-subtitle").textContent = activeExamSub === "session"
    ? "Расписание экзаменов · нажми на экзамен для билетов, заметок и файлов"
    : (examSubs[theme] || examSubs.minimal);

  document.querySelectorAll(".theme-option").forEach(btn => {
    const active = btn.dataset.themeOpt === theme;
    btn.classList.toggle("selected", active);
    btn.querySelector(".theme-check").textContent = active ? "✓" : "";
  });
  const themeLblEl = document.getElementById("sg-val-theme");
  if (themeLblEl) {
    const themeNames = {
      newyear: "Новогодняя", cosmos: "Космос", sakura: "Сакура",
      cyberpunk: "Киберпанк", session: "Режим сессии", matrix: "Матрица",
      minimal: "Минимализм", light: "Светлая", amoled: "AMOLED"
    };
    themeLblEl.textContent = themeNames[theme] || theme;
  }

  syncSceneModeClass();
  renderPomodoroBtn();
  renderExams();
}

function syncSceneModeClass() {
  const showScene = SCENE_THEMES.has(currentTheme) && !forceExamListMode && currentTab === "exams" && activeExamSub === "credits";
  document.body.classList.toggle("scene-mode", showScene);
}

function switchExamSub(sub, btn) {
  haptic("select");
  activeExamSub = sub;
  document.getElementById("exsub-credits")?.classList.toggle("active", sub === "credits");
  document.getElementById("exsub-session")?.classList.toggle("active", sub === "session");
  applyTheme(currentTheme, false);
}

function switchLectureSub(sub, btn) {
  haptic("select");
  activeLectureSub = sub === "plan" ? "plan" : "files";
  const isPlan = activeLectureSub === "plan";
  document.getElementById("lecsub-files")?.classList.toggle("active", !isPlan);
  document.getElementById("lecsub-plan")?.classList.toggle("active", isPlan);
  document.getElementById("lectures-files-pane")?.classList.toggle("hidden", isPlan);
  document.getElementById("lectures-plan-pane")?.classList.toggle("hidden", !isPlan);
  document.getElementById("btn-add-lecture")?.classList.toggle("hidden", isPlan);
  const subEl = document.getElementById("lectures-subtitle");
  if (subEl) {
    subEl.textContent = isPlan
      ? "Все дисциплины, курсовые, практики и семестры на 6 лет обучения"
      : "Конспекты, фото, PDF и презентации по предметам";
  }
  renderLectures();
}

function openStudyPlanTab() {
  const tabBtn = document.querySelector('.tab-btn[data-tab="lectures"]');
  switchTab("lectures", tabBtn);
  switchLectureSub("plan", document.getElementById("lecsub-plan"));
}

function toggleExamListView() {
  forceExamListMode = !forceExamListMode;
  localStorage.setItem("study_exam_list_mode", forceExamListMode ? "1" : "0");
  applyTheme(currentTheme, false);
}

function setAppTheme(theme) {
  haptic("select");
  applyTheme(theme, true);
  showToast("Тема обновлена ✓");
}

function renderActivityDashboard() {
  const box = document.getElementById("activity-dashboard-body");
  if (!box) return;
  const st = ACTIVITY_STATS;
  if (!st) {
    box.innerHTML = `<div class="meta">Нажми ↻, чтобы загрузить статистику.</div>`;
    return;
  }
  const daily = st.daily || [];
  const maxDay = Math.max(1, ...daily.map(d => d.count || 0));
  const barsHtml = daily.map(d => {
    const h = Math.max(6, Math.round(((d.count || 0) / maxDay) * 44));
    return `
      <div class="act-bar-col">
        <span class="act-bar-num">${d.count || 0}</span>
        <div class="act-bar-fill" style="height:${h}px; opacity:${d.count ? 1 : 0.25};"></div>
        <span class="act-bar-day">${escapeHtml(d.day)}</span>
      </div>`;
  }).join("");

  const topMatHtml = (st.top_materials || []).length
    ? `<div class="act-list-head">Популярные материалы</div>` + st.top_materials.map(m => `
        <div class="act-row">
          <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(m.title)} <span style="color:var(--hint);">(${escapeHtml(shortSubjectName(m.subject))})</span></span>
          <span style="font-weight:700; flex-shrink:0;">${m.views} просм.</span>
        </div>`).join("")
    : "";

  const topConHtml = (st.top_contributors || []).length
    ? `<div class="act-list-head">Активные участники</div>` + st.top_contributors.map(c => {
        const parts = [];
        if (c.materials) parts.push(`мат: ${c.materials}`);
        if (c.hw) parts.push(`ДЗ: ${c.hw}`);
        if (c.notes) parts.push(`зам: ${c.notes}`);
        return `
          <div class="act-row">
            <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(c.name)}</span>
            <span style="color:var(--hint); flex-shrink:0;">${parts.join(" · ")}</span>
          </div>`;
      }).join("")
    : "";

  box.innerHTML = `
    <div class="act-stats-grid">
      <div class="act-stat-box"><div class="act-stat-val">${st.dau || 0}</div><div class="act-stat-lbl">Сегодня</div></div>
      <div class="act-stat-box"><div class="act-stat-val">${st.wau || 0}</div><div class="act-stat-lbl">За 7 дней</div></div>
      <div class="act-stat-box"><div class="act-stat-val">${st.total_views || 0}</div><div class="act-stat-lbl">Просмотров</div></div>
    </div>
    <div class="act-bars">${barsHtml}</div>
    ${topMatHtml}
    ${topConHtml}
  `;
}

async function refreshActivityStats() {
  if (!isAdmin()) return;
  haptic("light");
  const data = await api("/api/activity", { action: "stats" });
  if (!data) return;
  ACTIVITY_STATS = data.activity_stats || null;
  renderActivityDashboard();
  showToast("Статистика обновлена");
}

let activeSettingsPage = null;

function openSettingsPage(pageId, title) {
  haptic("select");
  activeSettingsPage = pageId;
  document.getElementById("settings-home")?.classList.add("hidden");
  document.getElementById("settings-main-header")?.classList.add("hidden");
  document.getElementById("settings-sub-bar")?.classList.remove("hidden");
  const titleEl = document.getElementById("settings-sub-title");
  if (titleEl) titleEl.textContent = title || "Настройки";
  document.querySelectorAll("#view-settings .settings-subpage").forEach(el => {
    el.classList.toggle("hidden", el.id !== `settings-page-${pageId}`);
  });
  if (pageId === "logs" && isAdmin()) {
    renderActivityDashboard();
    renderHwLogs();
  }
  try { window.scrollTo({ top: 0, behavior: "instant" }); } catch (_) { try { window.scrollTo(0, 0); } catch (__) {} }
}

function closeSettingsPage() {
  if (activeSettingsPage) haptic("light");
  activeSettingsPage = null;
  document.getElementById("settings-home")?.classList.remove("hidden");
  document.getElementById("settings-main-header")?.classList.remove("hidden");
  document.getElementById("settings-sub-bar")?.classList.add("hidden");
  document.querySelectorAll("#view-settings .settings-subpage").forEach(el => el.classList.add("hidden"));
}

function switchAdminLogsTab(tab) {
  haptic("select");
  const isAct = tab !== "hw";
  document.getElementById("logs-tab-act")?.classList.toggle("active", isAct);
  document.getElementById("logs-tab-hw")?.classList.toggle("active", !isAct);
  document.getElementById("admin-activity-section")?.classList.toggle("hidden", !isAct);
  document.getElementById("admin-hw-logs-section")?.classList.toggle("hidden", isAct);
}

function renderAdminPanels() {
  const ap = ADMIN_PANEL;
  if (!ap) return;
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  const setChk = (id, v) => { const el = document.getElementById(id); if (el) el.checked = Boolean(v); };

  const paused = Boolean(ap.broadcasts_paused);
  setChk("bc-paused", paused);
  document.getElementById("bc-channels-card")?.classList.toggle("bc-paused-dim", paused);

  setChk("bc-morning-en", ap.morning?.enabled);
  setVal("bc-morning-time", ap.morning?.time || "08:00");
  setChk("bc-rem-en", ap.reminders?.enabled);
  setVal("bc-rem-time", ap.reminders?.time || "20:00");
  setChk("bc-dig-en", ap.weekly_digest?.enabled);
  setVal("bc-dig-time", ap.weekly_digest?.time || "19:00");
  setChk("adm-protect-del", ap.protect_delete);

  const bcBadge = document.getElementById("sg-val-broadcasts");
  if (bcBadge) {
    const activeCnt = [ap.morning?.enabled, ap.reminders?.enabled, ap.weekly_digest?.enabled].filter(Boolean).length;
    bcBadge.classList.remove("sg-val-on", "sg-val-off");
    if (paused) {
      bcBadge.textContent = "Пауза";
      bcBadge.classList.add("sg-val-off");
    } else if (activeCnt === 0) {
      bcBadge.textContent = "Выкл";
      bcBadge.classList.add("sg-val-off");
    } else {
      bcBadge.textContent = `Вкл · ${activeCnt}/3`;
      bcBadge.classList.add("sg-val-on");
    }
  }

  const admBadge = document.getElementById("sg-val-admins");
  if (admBadge) {
    const totalAdm = (ap.owner_admins || []).length + (ap.extra_admins || []).length;
    admBadge.textContent = totalAdm ? `${totalAdm} адм.` : "Права";
  }

  const listBox = document.getElementById("admin-users-list");
  if (listBox) {
    const owners = (ap.owner_admins || []).map(a => `
      <div class="admin-user-row">
        <div style="min-width:0;">
          <div style="font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(a.name)}</div>
          <div class="meta" style="margin-top:0; font-size:11px;">ID: ${a.id}</div>
        </div>
        <span class="badge">Создатель</span>
      </div>`).join("");
    const extras = (ap.extra_admins || []).map(a => `
      <div class="admin-user-row">
        <div style="min-width:0;">
          <div style="font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(a.name)}</div>
          <div class="meta" style="margin-top:0; font-size:11px;">ID: ${a.id}</div>
        </div>
        <button type="button" class="del-mini" onclick="removeAdminFromApp(${a.id})">Удалить</button>
      </div>`).join("");
    listBox.innerHTML = owners + extras;
  }
}

async function toggleBroadcastsPause(paused) {
  if (!isAdmin()) return;
  haptic("select");
  const data = await api("/api/admin", {
    action: "update_broadcasts",
    paused: Boolean(paused)
  });
  if (!data) {
    renderAdminPanels();
    return;
  }
  if (data.admin_panel) ADMIN_PANEL = data.admin_panel;
  renderAdminPanels();
  haptic("success");
  showToast(paused ? "Все авторассылки отключены (каникулы)" : "Авторассылки снова включены ✓");
}

async function saveBroadcastSettings(isQuickToggle = false) {
  if (!isAdmin()) return;
  haptic("light");
  const data = await api("/api/admin", {
    action: "update_broadcasts",
    paused: Boolean(document.getElementById("bc-paused")?.checked),
    morning_enabled: document.getElementById("bc-morning-en").checked,
    morning_time: document.getElementById("bc-morning-time").value,
    reminders_enabled: document.getElementById("bc-rem-en").checked,
    reminders_time: document.getElementById("bc-rem-time").value,
    digest_enabled: document.getElementById("bc-dig-en").checked,
    digest_time: document.getElementById("bc-dig-time").value
  });
  if (!data) {
    renderAdminPanels();
    return;
  }
  if (data.admin_panel) ADMIN_PANEL = data.admin_panel;
  renderAdminPanels();
  haptic("success");
  showToast(isQuickToggle ? "Статус рассылки обновлён ✓" : "Расписание рассылок сохранено ✓");
}

async function sendBroadcastNow(kind) {
  if (!isAdmin()) return;
  const labels = { morning: "утреннюю сводку", reminders: "вечерние напоминания", digest: "дайджест недели" };
  if (!(await confirmAction(`Отправить ${labels[kind] || "рассылку"} в группу прямо сейчас?`))) return;
  haptic("medium");
  showToast("Отправляю в чат...");
  const data = await api("/api/admin", { action: "send_broadcast_now", kind });
  if (!data) return;
  haptic("success");
  showToast(data.message || "Отправлено ✓");
}

function updateBotMsgCounter() {
  const inp = document.getElementById("bot-msg-input");
  const cnt = document.getElementById("bot-msg-count");
  if (inp && cnt) cnt.textContent = `${inp.value.length} / 3500`;
}

async function sendBotMessage() {
  if (!isAdmin()) return;
  const inp = document.getElementById("bot-msg-input");
  const text = (inp?.value || "").trim();
  if (!text) {
    haptic("warning");
    showToast("Напиши текст сообщения");
    return;
  }
  const silent = Boolean(document.getElementById("bot-msg-silent")?.checked);
  const pin = Boolean(document.getElementById("bot-msg-pin")?.checked);
  haptic("medium");
  showToast("Отправляю от имени бота...");
  const data = await api("/api/admin", { action: "send_bot_message", text, silent, pin });
  if (!data) return;
  if (inp) inp.value = "";
  const pinEl = document.getElementById("bot-msg-pin");
  if (pinEl) pinEl.checked = false;
  updateBotMsgCounter();
  haptic("success");
  showToast(data.message || "Отправлено от имени бота ✓");
}

async function toggleProtectDelete(enabled) {
  if (!isAdmin()) return;
  haptic("select");
  const data = await api("/api/admin", { action: "set_protect_delete", enabled: Boolean(enabled) });
  if (!data) return;
  PROTECT_DELETE = Boolean(data.protect_delete);
  if (data.admin_panel) ADMIN_PANEL = data.admin_panel;
  renderHW();
  showToast(PROTECT_DELETE ? "Защита чужих ДЗ включена" : "Защита отключена");
}

async function addAdminFromApp() {
  if (!isAdmin()) return;
  const idInp = document.getElementById("adm-add-id");
  const nameInp = document.getElementById("adm-add-name");
  const uidStr = (idInp?.value || "").trim();
  if (!uidStr || !/^\d+$/.test(uidStr)) {
    haptic("warning");
    showToast("Введи числовой Telegram ID (можно узнать через /myid)");
    return;
  }
  const data = await api("/api/admin", {
    action: "add_admin",
    user_id: uidStr,
    name: (nameInp?.value || "").trim()
  });
  if (!data) return;
  if (data.admins) ADMINS = data.admins;
  if (data.admin_panel) ADMIN_PANEL = data.admin_panel;
  if (idInp) idInp.value = "";
  if (nameInp) nameInp.value = "";
  renderAdminPanels();
  haptic("success");
  showToast("Админ добавлен ✓");
}

async function removeAdminFromApp(uid) {
  if (!isAdmin()) return;
  if (!(await confirmAction(`Убрать пользователя ID ${uid} из админов?`))) return;
  const data = await api("/api/admin", { action: "del_admin", user_id: uid });
  if (!data) return;
  if (data.admins) ADMINS = data.admins;
  if (data.admin_panel) ADMIN_PANEL = data.admin_panel;
  renderAdminPanels();
  haptic("light");
  showToast("Админ удалён");
}

async function copyScheduleWeek(fromWeek, toWeek) {
  if (!isAdmin()) return;
  const fromLbl = fromWeek === "even" ? "чётную" : "нечётную";
  const toLbl = toWeek === "even" ? "чётную" : "нечётную";
  if (!(await confirmAction(`Скопировать ${fromLbl} неделю в ${toLbl}? Текущие пары ${toLbl === "чётную" ? "чётной" : "нечётной"} недели будут заменены.`))) return;
  haptic("medium");
  showToast("Копирую расписание...");
  const data = await api("/api/admin", { action: "copy_week", from_week: fromWeek, to_week: toWeek });
  if (!data) return;
  if (data.schedule) SCHEDULE = data.schedule;
  renderSchedule();
  haptic("success");
  showToast("Неделя скопирована ✓");
}

async function massReplaceRoom() {
  if (!isAdmin()) return;
  const oldInp = document.getElementById("sem-old-room");
  const newInp = document.getElementById("sem-new-room");
  const oldRoom = (oldInp?.value || "").trim();
  const newRoom = (newInp?.value || "").trim();
  if (!oldRoom || !newRoom) {
    haptic("warning");
    showToast("Укажи старую и новую аудиторию");
    return;
  }
  if (!(await confirmAction(`Заменить аудиторию «${oldRoom}» на «${newRoom}» во всём расписании?`))) return;
  const data = await api("/api/admin", { action: "replace_room", old_room: oldRoom, new_room: newRoom });
  if (!data) return;
  if (data.schedule) SCHEDULE = data.schedule;
  if (oldInp) oldInp.value = "";
  if (newInp) newInp.value = "";
  renderSchedule();
  haptic("success");
  showToast(data.replaced ? `Обновлено пар: ${data.replaced} ✓` : "Совпадений по этой аудитории не найдено");
}

function renderSettings() {
  const admin = isAdmin();
  document.getElementById("role-badge").textContent = admin
    ? "👑 Админ"
    : (SERVER_IS_MEMBER ? "🎓 Студент" : "👀 Гость");
  document.getElementById("user-id-label").textContent = CURRENT_USER_ID
    ? `Telegram ID: ${CURRENT_USER_ID}`
    : "Персональные параметры приложения";

  document.getElementById("admin-menu-group")?.classList.toggle("hidden", !admin);
  if (!admin && activeSettingsPage && !["appearance", "effects"].includes(activeSettingsPage)) {
    closeSettingsPage();
  }

  if (admin) {
    renderAdminPanels();
    document.getElementById("admin-backup-status").textContent = HAS_BACKUP_CHAT
      ? "📦 Бэкап файлов в Telegram-канал: включён ✅"
      : "⚠️ Бэкап файлов не настроен — отправь /setbackup в закрытом канале с ботом";

    const mBadge = document.getElementById("moodle-status-badge");
    if (mBadge) mBadge.textContent = MOODLE_CONNECTED ? "Подключён ✅" : "Не настроен";
    const mMenuVal = document.getElementById("sg-val-moodle");
    if (mMenuVal) {
      mMenuVal.textContent = MOODLE_CONNECTED ? "Подключён" : "Не настроен";
      mMenuVal.classList.toggle("sg-val-on", Boolean(MOODLE_CONNECTED));
    }
    document.getElementById("btn-disable-moodle")?.classList.toggle("hidden", !MOODLE_CONNECTED);
    const lastText = document.getElementById("moodle-last-sync-text");
    if (lastText) {
      if (MOODLE_CONNECTED) {
        if (MOODLE_LAST_SYNC) {
          const dt = new Date(MOODLE_LAST_SYNC * 1000);
          const hm = `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
          lastText.textContent = `Последняя проверка: ${formatShortDate(dt)} в ${hm} (авто каждые 30 мин)`;
        } else {
          lastText.textContent = "Ссылка привязана. Нажми кнопку ниже для синхронизации.";
        }
      } else {
        lastText.textContent = "Вставь ссылку из Moodle (Календарь → Экспорт → Получить адрес календаря)";
      }
    }
    renderActivityDashboard();
    renderHwLogs();
  }

  updateCloudStatusText();
}

async function saveMoodleUrlFromMiniApp() {
  if (!isAdmin()) return;
  const inp = document.getElementById("moodle-url-input");
  const url = inp.value.trim();
  if (!url) { showToast("Вставь ссылку календаря Moodle"); return; }
  showToast("Сохраняю и загружаю ДЗ из Moodle...");
  const data = await api("/api/moodle", { action: "set_url", url });
  if (!data) return;
  inp.value = "";
  MOODLE_CONNECTED = Boolean(data.moodle_connected);
  MOODLE_LAST_SYNC = data.moodle_last_sync || 0;
  if (data.homework) HOMEWORK = data.homework;
  if (data.hw_logs) HW_LOGS = data.hw_logs;
  renderHW();
  renderSettings();
  showToast(`Moodle подключён! Новых ДЗ: ${data.added}, обновлено: ${data.updated} ✓`);
}

async function syncMoodleFromMiniApp(notifyChat = false) {
  if (!isAdmin()) return;
  if (!MOODLE_CONNECTED) {
    showToast("Сначала вставь ссылку Moodle в Настройках");
    switchTab("settings", document.querySelector('.tab-btn[data-tab="settings"]'));
    return;
  }
  showToast("Синхронизирую ДЗ с Moodle...");
  const data = await api("/api/moodle", { action: "sync", notify: Boolean(notifyChat) });
  if (!data) return;
  MOODLE_CONNECTED = Boolean(data.moodle_connected);
  MOODLE_LAST_SYNC = data.moodle_last_sync || 0;
  if (data.homework) HOMEWORK = data.homework;
  if (data.hw_logs) HW_LOGS = data.hw_logs;
  renderHW();
  renderSettings();
  showToast(`Moodle: новых ${data.added}, обновлено ${data.updated} ✓`);
}

async function disableMoodleFromMiniApp() {
  if (!isAdmin()) return;
  if (!(await confirmAction("Отключить автосинхронизацию ДЗ с Moodle?"))) return;
  const data = await api("/api/moodle", { action: "disable" });
  if (!data) return;
  MOODLE_CONNECTED = Boolean(data.moodle_connected);
  renderHW();
  renderSettings();
  showToast("Синхронизация с Moodle отключена");
}

async function importMoodleIcsFile(input) {
  const file = input.files?.[0];
  input.value = "";
  if (!file || !isAdmin()) return;
  showToast("Читаю файл .ics...");
  try {
    const icsText = await file.text();
    const data = await api("/api/moodle", { action: "import_ics", ics_text: icsText, notify: false });
    if (!data) return;
    MOODLE_LAST_SYNC = data.moodle_last_sync || 0;
    if (data.homework) HOMEWORK = data.homework;
    if (data.hw_logs) HW_LOGS = data.hw_logs;
    renderHW();
    renderSettings();
    showToast(`Импорт .ics готов! Новых ДЗ: ${data.added}, обновлено: ${data.updated} ✓`);
  } catch (e) {
    showToast("Не удалось прочитать файл .ics");
  }
}

async function setServerWeekParity(isEven) {
  if (!isAdmin()) return;
  showToast("Обновляю чётность...");
  const data = await api("/api/schedule", { action: "set_week_parity", even: isEven });
  if (!data) return;
  if (data.anchor) ANCHOR = data.anchor;
  activeWeek = getCurrentWeekType();
  renderSchedule();
  showToast(`Текущая неделя: ${isEven ? "Чётная (знаменатель)" : "Нечётная (числитель)"} ✓`);
}

function renderHwLogs() {
  const box = document.getElementById("hw-logs-list");
  if (!HW_LOGS.length) {
    box.innerHTML = `<div class="meta">История изменений ДЗ пока пуста.</div>`;
    return;
  }
  const actionMeta = {
    add: { label: "Добавлено", cls: "log-add" },
    batch_add: { label: "Добавлено (лист)", cls: "log-add" },
    edit: { label: "Изменено", cls: "log-edit" },
    delete: { label: "Удалено", cls: "log-del" }
  };

  box.innerHTML = HW_LOGS.map(log => {
    const m = actionMeta[log.action] || { label: log.action, cls: "log-edit" };
    const diffHtml = log.action === "edit"
      ? `<div class="log-diff">
           <div style="opacity:0.7; text-decoration:line-through;">Было (${escapeHtml(log.old_deadline)}): ${escapeHtml(log.old_text)}</div>
           <div style="color:#fde68a; margin-top:3px;">Стало (${escapeHtml(log.deadline)}): ${escapeHtml(log.text)}</div>
         </div>`
      : `<div class="log-diff">
           <div>Срок: <b>${escapeHtml(log.deadline || "—")}</b></div>
           <div style="margin-top:2px;">${escapeHtml(log.text)}</div>
         </div>`;

    return `
      <div class="log-item">
        <div class="row">
          <span class="log-badge ${m.cls}">${m.label}</span>
          <span style="font-size:11px; color:var(--hint);">${escapeHtml(log.ts)}</span>
        </div>
        <div style="font-size:14px; font-weight:600; margin-top:5px;">${escapeHtml(log.subject)}</div>
        <div style="font-size:12px; color:var(--gold); margin-top:2px;">
          👤 ${escapeHtml(log.user_name || "Неизвестно")}${log.user_id ? ` · ID ${log.user_id}` : ""}
        </div>
        ${diffHtml}
      </div>
    `;
  }).join("");
}

async function refreshHwLogs() {
  showToast("Обновляю логи...");
  await init();
  showToast("Логи обновлены ✓");
}

async function clearHwLogs() {
  if (!isAdmin()) return;
  if (!(await confirmAction("Точно очистить всю историю изменений ДЗ?"))) return;
  showToast("Очищаю логи...");
  const data = await api("/api/hw", { action: "clear_logs" });
  if (!data) return;
  HW_LOGS = data.hw_logs || [];
  renderHwLogs();
  showToast("Логи очищены ✓");
}

// ───────── Дата и список предметов ─────────
function updateHeaders() {
  const now = new Date();
  document.getElementById("today-banner").textContent =
    `📅 Сегодня: ${DAYS_FULL[now.getDay()]}, ${now.getDate()} ${MONTHS_GEN[now.getMonth()]}`;

  const ny = new Date(now.getFullYear() + 1, 0, 1);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((ny - today) / 86400000);
  document.getElementById("ny-countdown").textContent = diff <= 0 ? "🎉 С НГ!" : `🎄 До НГ: ${diff} дн.`;
}
updateHeaders();

function getAllSubjects(includePE = true) {
  const subjects = new Set();
  for (const w of ["even", "odd"]) {
    for (const dayLessons of Object.values(SCHEDULE[w] || {})) {
      for (const l of dayLessons) {
        if (l[1] && (includePE || l[1] !== "Физкультура")) subjects.add(l[1]);
      }
    }
  }
  for (const lec of LECTURES) {
    if (lec.subject) subjects.add(lec.subject);
  }
  return [...subjects];
}

function populateSubjectSelect(prefix, selectedValue = null, includePE = false) {
  const list = getAllSubjects(includePE);
  const sel = document.getElementById(`${prefix}-inp-subject-sel`);
  const customInp = document.getElementById(`${prefix}-inp-subject-custom`);
  sel.innerHTML = list.map(s => `<option value="${escapeAttr(s)}">${escapeHtml(s)}</option>`).join("")
    + `<option value="__custom__">Другой предмет...</option>`;
  customInp.value = "";
  if (selectedValue) {
    if (list.includes(selectedValue)) sel.value = selectedValue;
    else { sel.value = "__custom__"; customInp.value = selectedValue; }
  }
  toggleCustomSubject(prefix);
}

function toggleCustomSubject(prefix) {
  const isCustom = document.getElementById(`${prefix}-inp-subject-sel`).value === "__custom__";
  document.getElementById(`${prefix}-custom-subj-wrap`).classList.toggle("hidden", !isCustom);
}

function getSelectedSubject(prefix) {
  const selVal = document.getElementById(`${prefix}-inp-subject-sel`).value;
  return selVal === "__custom__"
    ? document.getElementById(`${prefix}-inp-subject-custom`).value.trim()
    : selVal;
}

function getCurrentWeekType(forDate = new Date()) {
  const ref = new Date(ANCHOR.monday + "T00:00:00");
  const d = new Date(forDate.getFullYear(), forDate.getMonth(), forDate.getDate());
  const diffDays = Math.floor((d - ref) / 86400000);
  const weeks = Math.floor(diffDays / 7);
  return ((weeks % 2 === 0) === ANCHOR.even) ? "even" : "odd";
}

function formatShortDate(d) {
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function toLocalISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatIsoDate(iso) {
  if (!iso || !iso.includes("-")) return iso || "";
  const p = iso.split("-");
  return p.length === 3 ? `${p[2]}.${p[1]}` : iso;
}

function pluralize(n, one, few, many) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

// ───────── Живой статус текущей пары + прогресс-бар ─────────
function parseTimeToMinutes(hhmm) {
  const [h, m] = String(hhmm || "00:00").split(":").map(Number);
  return h * 60 + m;
}

function formatMinutesToHHMM(mins) {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function getLessonsForDate(isoDate, weekType, dayIdx) {
  const regular = ((SCHEDULE[weekType] && SCHEDULE[weekType][String(dayIdx)]) || []).map(([t, name, room], idx) => ({
    time: t, name, room: room || "", isExtra: false, schedIdx: idx
  }));
  const extras = (EXTRA_LESSONS || [])
    .filter(x => x.date === isoDate)
    .map(x => ({
      time: x.time, name: x.subject, room: x.room || "", isExtra: true,
      extraId: x.id, kind: x.kind || "extra", extraNote: x.note || ""
    }));
  return [...regular, ...extras].sort((a, b) => a.time.localeCompare(b.time));
}

function getLiveLessonState() {
  const now = new Date();
  const todayISO = toLocalISO(now);
  const wd = (now.getDay() + 6) % 7; // 0=Пн..6=Вс
  const weekType = getCurrentWeekType(now);
  const allToday = getLessonsForDate(todayISO, weekType, wd);
  const active = allToday.filter(item => !(`${todayISO}|${item.time}` in CANCELS));
  const nowMin = now.getHours() * 60 + now.getMinutes();

  let current = null;
  let next = null;
  for (const item of active) {
    const start = parseTimeToMinutes(item.time);
    const end = BELL_SLOTS[item.time]?.end ? parseTimeToMinutes(BELL_SLOTS[item.time].end) : start + LESSON_MINUTES;
    if (nowMin >= start && nowMin < end && !current) {
      const elapsed = nowMin - start;
      const left = end - nowMin;
      const pct = Math.min(100, Math.max(4, Math.round((elapsed / (end - start)) * 100)));
      current = {
        time: item.time,
        endStr: BELL_SLOTS[item.time]?.end || formatMinutesToHHMM(end),
        endMin: end,
        name: item.name,
        room: item.room,
        left, pct
      };
    } else if (start > nowMin && !next) {
      next = {
        time: item.time,
        name: item.name,
        room: item.room,
        inMin: start - nowMin,
        startMin: start
      };
    }
  }

  if (current) {
    const breakMin = next ? Math.max(0, next.startMin - current.endMin) : null;
    return { status: "live", ...current, current, next, breakMin, todayISO };
  }
  if (next) {
    return { status: "upcoming", ...next, current: null, next, breakMin: null, todayISO };
  }
  return { status: "none", current: null, next: null, breakMin: null, todayISO };
}

function renderLiveLessonBanner() {
  const box = document.getElementById("live-lesson-banner");
  if (!box) return;
  const st = getLiveLessonState();
  if (st.status === "live") {
    box.classList.remove("hidden");
    const nextHtml = st.next ? `
      <div class="live-next-strip" onclick="openLessonDetail('${st.todayISO}', '${st.next.time}', '${escapeAttr(st.next.name)}', '${escapeAttr(st.next.room)}', false)">
        <div style="min-width:0; flex:1;">
          <span class="live-next-label">Дальше в ${st.next.time}${st.breakMin !== null ? ` (перемена ${st.breakMin} мин)` : ""}</span>
          <div class="live-next-title">${escapeHtml(st.next.name)}${st.next.room ? ` · ${escapeHtml(st.next.room)}` : ""}</div>
        </div>
        <span style="color:var(--hint); flex-shrink:0;">→</span>
      </div>` : "";
    box.innerHTML = `
      <div class="live-head">
        <span><span class="live-dot"></span>Сейчас · до ${st.endStr}</span>
        <span>Осталось ${st.left} мин</span>
      </div>
      <div class="title" style="cursor:pointer;" onclick="openLessonDetail('${st.todayISO}', '${st.time}', '${escapeAttr(st.name)}', '${escapeAttr(st.room)}', false)">
        ${escapeHtml(st.name)}${st.room ? ` · ауд. ${escapeHtml(st.room)}` : ""}
      </div>
      <div class="live-progress-track"><div class="live-progress-fill" style="width:${st.pct}%;"></div></div>
      ${nextHtml}
    `;
  } else if (st.status === "upcoming") {
    const waitStr = st.inMin >= 60
      ? `${Math.floor(st.inMin / 60)} ч ${st.inMin % 60} мин`
      : `${st.inMin} мин`;
    const notes = getNotesForLesson(st.todayISO, st.time, st.name);
    const noteLine = notes.length
      ? `<div class="meta" style="color:var(--gold); margin-top:4px;">${(NOTE_TAGS[notes[0].tag]?.icon || "📝")} ${escapeHtml(notes[0].text)}</div>`
      : "";
    box.classList.remove("hidden");
    box.innerHTML = `
      <div class="live-head">
        <span>Дальше в ${st.time}</span>
        <span>Через ${waitStr}</span>
      </div>
      <div class="title" style="cursor:pointer;" onclick="openLessonDetail('${st.todayISO}', '${st.time}', '${escapeAttr(st.name)}', '${escapeAttr(st.room)}', false)">
        ${escapeHtml(st.name)}${st.room ? ` · ауд. ${escapeHtml(st.room)}` : ""}
      </div>
      ${noteLine}
    `;
  } else {
    box.classList.add("hidden");
  }
}

setInterval(() => {
  if (!document.hidden && currentTab === "schedule") {
    renderLiveLessonBanner();
  }
}, 30000);

// ───────── Расписание, события дня, заметки к парам и редактор расписания ─────────
function setWeek(w) { haptic("select"); activeWeek = w; renderSchedule(); }

function getDisplayedTargetDate() {
  const realWeek = getCurrentWeekType();
  const now = new Date();
  const mondayOffset = (now.getDay() + 6) % 7;
  const weekShiftDays = (activeWeek === realWeek) ? 0 : 7;
  const displayedMonday = new Date(
    now.getFullYear(), now.getMonth(), now.getDate() - mondayOffset + weekShiftDays
  );
  return new Date(displayedMonday.getFullYear(), displayedMonday.getMonth(), displayedMonday.getDate() + activeDay);
}

function getNotesForLesson(isoDate, timeStr, subject = "") {
  const all = LESSON_NOTES[`${isoDate}|${timeStr}`] || [];
  const target = (subject || "").trim().toLowerCase();
  if (!target) return all;
  return all.filter(nt => {
    const ns = (nt.subject || "").trim().toLowerCase();
    return !ns || ns === target;
  });
}

function getDayNotesStatus(isoDate) {
  let hasAny = EVENTS.some(e => e.date === isoDate) || (EXTRA_LESSONS || []).some(x => x.date === isoDate);
  let hasTest = EVENTS.some(e => e.date === isoDate && e.kind === "deadline");
  const prefix = `${isoDate}|`;
  for (const [k, arr] of Object.entries(LESSON_NOTES || {})) {
    if (!k.startsWith(prefix) || !Array.isArray(arr) || !arr.length) continue;
    hasAny = true;
    if (arr.some(n => n.tag === "test")) hasTest = true;
  }
  return { hasAny, hasTest };
}

function toggleScheduleEditMode() {
  if (!isAdmin()) return;
  scheduleEditMode = !scheduleEditMode;
  renderSchedule();
}

function renderSchedule() {
  if (typeof Studio !== "undefined") Studio.renderWeek();
  StudyDay.render();
  renderLiveLessonBanner();
  const liveState = getLiveLessonState();
  const realWeek = getCurrentWeekType();
  document.getElementById("week-info").textContent =
    `Сейчас идёт: ${realWeek === "even" ? "Знаменатель (чётная)" : "Числитель (нечётная)"}`;
  document.getElementById("btn-even").classList.toggle("active", activeWeek === "even");
  document.getElementById("btn-odd").classList.toggle("active", activeWeek === "odd");

  const admin = isAdmin();
  document.getElementById("sched-admin-bar").classList.toggle("hidden", !admin);
  document.getElementById("btn-toggle-sched-edit").textContent = scheduleEditMode ? "Готово" : "Редактировать";
  document.getElementById("btn-add-sched-lesson").classList.toggle("hidden", !scheduleEditMode);

  const now = new Date();
  const todayISO = toLocalISO(now);
  const mondayOffset = (now.getDay() + 6) % 7;
  const weekShiftDays = (activeWeek === realWeek) ? 0 : 7;
  const displayedMonday = new Date(
    now.getFullYear(), now.getMonth(), now.getDate() - mondayOffset + weekShiftDays
  );

  document.getElementById("day-pills").innerHTML = DAYS_SHORT.map((d, i) => {
    const pillDateObj = new Date(
      displayedMonday.getFullYear(), displayedMonday.getMonth(), displayedMonday.getDate() + i
    );
    const pillISO = toLocalISO(pillDateObj);
    const isToday = pillISO === todayISO;
    const st = getDayNotesStatus(pillISO);
    const dotHtml = st.hasAny ? `<span class="day-dot ${st.hasTest ? "has-test" : ""}"></span>` : "";
    return `
      <button class="pill day-pill ${i === activeDay ? "active" : ""} ${isToday ? "is-today" : ""}"
              onclick="haptic('select');activeDay=${i};renderSchedule()">
        ${dotHtml}
        <span class="day-pill-date">${formatShortDate(pillDateObj)}</span>
        <span>${d}</span>
      </button>
    `;
  }).join("");

  const targetDate = new Date(
    displayedMonday.getFullYear(), displayedMonday.getMonth(), displayedMonday.getDate() + activeDay
  );
  const isoDate = toLocalISO(targetDate);

  // События дня (единые с /note и /deadline)
  const dayEvents = EVENTS.filter(e => e.date === isoDate);
  const evWrap = document.getElementById("day-events-wrap");
  if (dayEvents.length) {
    evWrap.innerHTML = `
      <div class="day-events-box">
        <div class="time" style="margin-bottom:4px;">📌 События дня (${formatShortDate(targetDate)})</div>
        ${dayEvents.map(ev => {
          const canDel = admin || (CURRENT_USER_ID && Number(ev.author_id) === Number(CURRENT_USER_ID));
          const icon = ev.kind === "deadline" ? "‼️" : "📝";
          const tm = ev.time ? `<b>${escapeHtml(ev.time)}</b> ` : "";
          return `
            <div class="day-event-row">
              <span>${icon} ${tm}${escapeHtml(ev.text)}</span>
              ${canDel ? `<button class="del-mini" style="padding:3px 7px;" onclick="deleteDayEvent(${ev.id})">✕</button>` : ""}
            </div>
          `;
        }).join("")}
      </div>
    `;
  } else {
    evWrap.innerHTML = "";
  }

  const lessons = getLessonsForDate(isoDate, activeWeek, activeDay);
  const list = document.getElementById("schedule-list");
  if (!lessons.length) {
    list.innerHTML = `<div class="card">Пар нет</div>`;
    return;
  }

  list.innerHTML = lessons.map(item => {
    const t = item.time;
    const name = item.name;
    const room = item.room;
    const cancelKey = `${isoDate}|${t}`;
    const isCancelled = !item.isExtra && (cancelKey in CANCELS);
    const reason = isCancelled ? (CANCELS[cancelKey] || "отменена") : "";
    const subjTeachers = TEACHERS.filter(tc => tc.subject === name);
    const teacherNames = subjTeachers.map(tc => tc.name).join(", ");
    const notes = getNotesForLesson(isoDate, t, name);
    const finish = BELL_SLOTS[t]?.end ? parseTimeToMinutes(BELL_SLOTS[t].end) : parseTimeToMinutes(t)+LESSON_MINUTES;
    const past = !isCancelled && (isoDate < todayISO || (isoDate === todayISO && finish <= now.getHours()*60+now.getMinutes()));
    const isLive = !isCancelled && liveState.status === "live" && liveState.todayISO === isoDate && liveState.time === t;

    let notesHtml = "";
    if (notes.length) {
      notesHtml = `<div class="lesson-notes-inline">` + notes.map(nt => {
        const meta = NOTE_TAGS[nt.tag] || NOTE_TAGS.note;
        const prefix = nt.tag !== "note" ? `${meta.label}: ` : "";
        return `<span class="note-pill ${meta.cls}">${meta.icon} ${escapeHtml(prefix + nt.text)}</span>`;
      }).join("") + `</div>`;
    }

    const extraBadge = item.isExtra
      ? `<span class="extra-pill ${item.kind === "move" ? "move" : ""}">${item.kind === "move" ? "Перенос" : "Разовая"}</span>`
      : "";

    let rightBtns = "";
    if (item.isExtra) {
      rightBtns = `<button class="edit-mini" title="Заметка к паре" onclick="event.stopPropagation();openLessonDetail('${isoDate}', '${t}', '${escapeAttr(name)}', '${escapeAttr(room)}', true)">📝</button>`;
      if (admin) {
        rightBtns += `<button class="del-mini" title="Удалить разовую пару" onclick="event.stopPropagation();deleteExtraLesson('${item.extraId}')">🗑</button>`;
      }
    } else if (scheduleEditMode && admin) {
      rightBtns = `
        <button class="edit-mini" onclick="event.stopPropagation();openScheduleEditor(${item.schedIdx})">✏️</button>
        <button class="del-mini" onclick="event.stopPropagation();deleteScheduleLesson(${item.schedIdx})">🗑</button>
      `;
    } else {
      rightBtns = `<button class="edit-mini" title="Заметка к паре" onclick="event.stopPropagation();openLessonDetail('${isoDate}', '${t}', '${escapeAttr(name)}', '${escapeAttr(room)}', true)">📝</button>`;
      if (admin) {
        rightBtns += isCancelled
          ? `<button class="restore-mini" onclick="event.stopPropagation();restoreLesson('${isoDate}', '${t}', '${escapeAttr(name)}', '${escapeAttr(room)}')">✅</button>`
          : `<button class="del-mini" onclick="event.stopPropagation();openCancelModal('${isoDate}', '${t}', '${escapeAttr(name)}', '${escapeAttr(room)}')">❌</button>`;
      }
    }

    return `
      <div class="card clickable row ${isLive ? "lesson-card-live" : past ? "ux-past" : ""}" style="align-items:flex-start;--progress:${isLive ? liveState.pct : 0}%;"
           onclick="openLessonDetail('${isoDate}', '${t}', '${escapeAttr(name)}', '${escapeAttr(room)}', false)">
        <div style="flex:1; min-width:0;">
          <div class="time">
            ${isCancelled ? "Отменена · " : ""}${formatLessonTimeRange(t)}
            ${isLive ? `<span class="live-pill-badge">Идёт · ещё ${liveState.left} мин</span>` : ""}
            ${extraBadge}
          </div>
          <div class="title ${isCancelled ? "done-text" : ""}">${escapeHtml(name)}</div>
          ${room ? `<div class="meta">Ауд. ${escapeHtml(room)}</div>` : ""}
          ${item.extraNote ? `<div class="meta" style="color:var(--gold);">${escapeHtml(item.extraNote)}</div>` : ""}
          ${teacherNames ? `<div class="meta" style="color:var(--gold);">${escapeHtml(teacherNames)}</div>` : ""}
          ${isCancelled ? `<div class="meta" style="color:var(--danger);">Отменена: ${escapeHtml(reason)}</div>` : ""}
          ${notesHtml}
        </div>
        <div class="mini-actions">${rightBtns}</div>
      </div>
    `;
  }).join("");
}

// Редактирование расписания + преподавателя прямо в редакторе пары (админ)
function syncScheduleEditorTeacher() {
  const subj = getSelectedSubject("se");
  const sel = document.getElementById("se-inp-teacher-sel");
  const forSubj = TEACHERS.filter(t => t.subject === subj);
  const others = TEACHERS.filter(t => t.subject !== subj);

  let opts = `<option value="__none__">— Не менять преподавателя —</option>`;
  forSubj.forEach(t => {
    opts += `<option value="${escapeAttr(t.id)}">👤 ${escapeHtml(t.name)} (текущий)</option>`;
  });
  others.forEach(t => {
    opts += `<option value="${escapeAttr(t.id)}">👤 ${escapeHtml(t.name)} (${escapeHtml(shortSubjectName(t.subject))})</option>`;
  });
  opts += `<option value="__new__">➕ Записать нового преподавателя...</option>`;
  sel.innerHTML = opts;

  if (forSubj.length) {
    sel.value = forSubj[0].id;
  } else {
    sel.value = "__none__";
  }
  onScheduleTeacherSelectChange();
}

function onScheduleTeacherSelectChange() {
  const val = document.getElementById("se-inp-teacher-sel").value;
  const wrap = document.getElementById("se-teacher-fields");
  if (val === "__none__") {
    wrap.classList.add("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  if (val === "__new__") {
    document.getElementById("se-tch-name").value = "";
    document.getElementById("se-tch-contacts").value = "";
    document.getElementById("se-tch-consult").value = "";
    document.getElementById("se-tch-req").value = "";
    return;
  }
  const t = TEACHERS.find(x => x.id === val);
  if (t) {
    document.getElementById("se-tch-name").value = t.name || "";
    document.getElementById("se-tch-contacts").value = t.contacts || "";
    document.getElementById("se-tch-consult").value = t.consultations || "";
    document.getElementById("se-tch-req").value = t.requirements || "";
  }
}

function openScheduleEditor(lessonIdx) {
  if (!isAdmin()) return;
  editingScheduleIndex = lessonIdx;
  const isEdit = lessonIdx !== null && lessonIdx !== undefined;
  const weekLabel = activeWeek === "even" ? "Знаменатель (чёт.)" : "Числитель (нечёт.)";
  document.getElementById("sched-edit-heading").textContent = isEdit ? "Редактировать пару" : "Добавить пару";
  document.getElementById("sched-edit-context").textContent = `${weekLabel} · ${DAYS_SHORT[activeDay]}`;

  if (isEdit) {
    const lessons = (SCHEDULE[activeWeek] && SCHEDULE[activeWeek][String(activeDay)]) || [];
    const entry = lessons[lessonIdx];
    if (!entry) return;
    document.getElementById("se-inp-time").value = entry[0] || "10:40";
    populateSubjectSelect("se", entry[1] || "", true);
    document.getElementById("se-inp-room").value = entry[2] || "";
  } else {
    document.getElementById("se-inp-time").value = "10:40";
    populateSubjectSelect("se", null, true);
    document.getElementById("se-inp-room").value = "";
  }
  syncScheduleEditorTeacher();
  document.getElementById("schedule-edit-modal").classList.add("open");
}

async function saveScheduleLessonForm() {
  const time = document.getElementById("se-inp-time").value.trim();
  const subject = getSelectedSubject("se");
  const room = document.getElementById("se-inp-room").value.trim();
  if (!time || !subject) {
    showToast("Укажи время и предмет");
    return;
  }

  const tchChoice = document.getElementById("se-inp-teacher-sel").value;
  const tchName = document.getElementById("se-tch-name").value.trim();
  const tchContacts = document.getElementById("se-tch-contacts").value.trim();
  const tchConsult = document.getElementById("se-tch-consult").value.trim();
  const tchReq = document.getElementById("se-tch-req").value.trim();

  if (tchChoice !== "__none__" && !tchName) {
    showToast("Введи ФИО преподавателя (или выбери «Не менять»)");
    return;
  }

  closeModal("schedule-edit-modal");
  showToast("Сохраняю пару...");
  const isEdit = editingScheduleIndex !== null && editingScheduleIndex !== undefined;
  const data = await api("/api/schedule", {
    action: isEdit ? "edit_lesson" : "add_lesson",
    week: activeWeek,
    day: activeDay,
    index: editingScheduleIndex,
    time, subject, room
  });
  if (!data) return;
  SCHEDULE = data.schedule || SCHEDULE;

  // Если выбрали нового преподавателя или изменили поля существующего — сохраняем его сразу
  let teacherSaved = false;
  if (tchChoice !== "__none__" && tchName) {
    const prev = tchChoice === "__new__" ? null : TEACHERS.find(x => x.id === tchChoice);
    const unchanged = prev &&
      prev.subject === subject &&
      (prev.name || "") === tchName &&
      (prev.contacts || "") === tchContacts &&
      (prev.consultations || "") === tchConsult &&
      (prev.requirements || "") === tchReq;

    if (!unchanged) {
      const tData = await api("/api/teachers", {
        action: tchChoice === "__new__" ? "add" : "edit",
        id: tchChoice === "__new__" ? null : tchChoice,
        subject,
        name: tchName,
        contacts: tchContacts,
        consultations: tchConsult,
        requirements: tchReq
      });
      if (tData && tData.teachers) {
        TEACHERS = tData.teachers;
        renderTeachers();
        teacherSaved = true;
      }
    }
  }

  renderSchedule();
  showToast(teacherSaved ? "Пара и преподаватель сохранены ✓" : "Пара сохранена ✓");
}

async function deleteScheduleLesson(idx) {
  if (!isAdmin()) return;
  if (!(await confirmAction("Точно удалить эту пару из постоянного расписания?"))) return;
  showToast("Удаляю пару...");
  const data = await api("/api/schedule", {
    action: "delete_lesson",
    week: activeWeek,
    day: activeDay,
    index: idx
  });
  if (!data) return;
  SCHEDULE = data.schedule || SCHEDULE;
  renderSchedule();
  showToast("Пара удалена из расписания");
}

// События дня (объединённые с /note и /deadline)
function openEventAddModal() {
  document.getElementById("ev-inp-kind").value = "deadline";
  document.getElementById("ev-inp-time").value = "";
  document.getElementById("ev-inp-date").value = toLocalISO(getDisplayedTargetDate());
  document.getElementById("ev-inp-text").value = "";
  document.getElementById("event-add-modal").classList.add("open");
}

async function saveEventAddForm() {
  const kind = document.getElementById("ev-inp-kind").value;
  const time = document.getElementById("ev-inp-time").value.trim();
  const dateVal = document.getElementById("ev-inp-date").value;
  const text = document.getElementById("ev-inp-text").value.trim();
  if (!dateVal || !text) {
    showToast("Укажи дату и текст");
    return;
  }
  closeModal("event-add-modal");
  showToast("Добавляю событие...");
  const data = await api("/api/events", { action: "add", kind, date: dateVal, time, text });
  if (!data) return;
  EVENTS = data.events || [];
  renderSchedule();
  showToast("Событие добавлено ✓");
}

async function deleteDayEvent(eid) {
  if (!(await confirmAction("Удалить это событие?"))) return;
  const data = await api("/api/events", { action: "delete", id: eid });
  if (!data) return;
  EVENTS = data.events || [];
  renderSchedule();
  showToast("Событие удалено");
}

// Карточка пары и заметки к паре
function openLessonDetail(isoDate, timeStr, subject, room, startAddNote = false) {
  openedLesson = { date: isoDate, time: timeStr, subject, room };
  document.getElementById("ld-subject").textContent = subject;
  const dShort = formatIsoDate(isoDate);
  document.getElementById("ld-meta").textContent = `${dShort} в ${timeStr}${room ? ` · ауд. ${room}` : ""}`;

  renderLessonNotesBox();
  closeLessonNoteForm();
  if (startAddNote) openLessonNoteForm(null);

  const subjLectures = LECTURES.filter(l => l.subject === subject);
  document.getElementById("ld-lectures-link").innerHTML = `
    <button class="secondary-btn" style="width:100%; display:flex; justify-content:space-between; align-items:center;"
            onclick="jumpToLectureFolder('${escapeAttr(subject)}')">
      <span>🗂 Материалы по предмету</span>
      <span>${subjLectures.length ? `${subjLectures.length} шт. ↗` : "Открыть ↗"}</span>
    </button>
  `;

  const subjTeachers = TEACHERS.filter(tc => tc.subject === subject);
  const tBox = document.getElementById("ld-teacher-box");
  if (subjTeachers.length) {
    tBox.innerHTML = `
      <div class="row" style="margin-bottom:6px;">
        <div class="time" style="margin-bottom:0;">👤 ${subjTeachers.length > 1 ? "Преподаватели" : "Преподаватель"}</div>
        ${isAdmin() ? `<button class="secondary-btn" style="padding:4px 9px; font-size:11px;" onclick="closeModal('lesson-detail-modal');openTeacherEditorForSubject('${escapeAttr(subject)}')">+ Новый</button>` : ""}
      </div>
      ${subjTeachers.map(teacher => `
        <div class="ld-note-row">
          <div class="row" style="align-items:flex-start;">
            <div style="flex:1; min-width:0;">
              <div class="title" style="margin-bottom:4px;">${escapeHtml(teacher.name)}</div>
              ${teacher.contacts ? `<div class="meta">📞 Контакты: ${escapeHtml(teacher.contacts)}</div>` : ""}
              ${teacher.consultations ? `<div class="meta">🕒 Консультации: ${escapeHtml(teacher.consultations)}</div>` : ""}
              ${teacher.requirements ? `<div class="meta" style="margin-top:6px; color:var(--text);">📌 ${escapeHtml(teacher.requirements)}</div>` : ""}
            </div>
            ${isAdmin() ? `<button class="edit-mini" onclick="closeModal('lesson-detail-modal');openTeacherEditor('${teacher.id}')">✏️</button>` : ""}
          </div>
        </div>
      `).join("")}
    `;
  } else {
    tBox.innerHTML = `
      <div class="meta">Карточка преподавателя по этому предмету ещё не заполнена.</div>
      ${isAdmin() ? `<button class="secondary-btn" style="margin-top:8px;" onclick="closeModal('lesson-detail-modal');openTeacherEditorForSubject('${escapeAttr(subject)}')">+ Записать преподавателя</button>` : ""}
    `;
  }

  const adminActions = document.getElementById("ld-admin-actions");
  if (isAdmin()) {
    const cancelKey = `${isoDate}|${timeStr}`;
    const isCancelled = cancelKey in CANCELS;
    adminActions.classList.remove("hidden");
    adminActions.innerHTML = isCancelled
      ? `<button class="primary-btn" onclick="closeModal('lesson-detail-modal');restoreLesson('${isoDate}', '${timeStr}', '${escapeAttr(subject)}', '${escapeAttr(room)}')">Вернуть пару</button>`
      : `<div class="btn-row" style="margin-bottom:0;">
           <button class="secondary-btn" style="flex:1;" onclick="closeModal('lesson-detail-modal');openExtraLessonModal({date:'${isoDate}', time:'${timeStr}', subject:'${escapeAttr(subject)}', room:'${escapeAttr(room)}'})">Перенести пару</button>
           <button class="primary-btn" style="flex:1; margin-top:0; background:var(--danger);" onclick="closeModal('lesson-detail-modal');openCancelModal('${isoDate}', '${timeStr}', '${escapeAttr(subject)}', '${escapeAttr(room)}')">Отменить пару</button>
         </div>`;
  } else {
    adminActions.classList.add("hidden");
  }

  document.getElementById("lesson-detail-modal").classList.add("open");
}

function pickExtraBellSlot(t) {
  haptic("select");
  const inp = document.getElementById("exl-inp-time");
  if (inp) inp.value = t;
}

function openExtraLessonModal(moveInfo) {
  if (!isAdmin()) return;
  haptic("light");
  movingFromLesson = moveInfo || null;
  const ctx = document.getElementById("exl-move-context");
  if (movingFromLesson) {
    document.getElementById("exl-modal-heading").textContent = "Перенести пару";
    document.getElementById("exl-inp-kind").value = "move";
    document.getElementById("exl-inp-date").value = movingFromLesson.date;
    document.getElementById("exl-inp-time").value = movingFromLesson.time || "10:40";
    populateSubjectSelect("exl", movingFromLesson.subject || "", true);
    document.getElementById("exl-inp-room").value = movingFromLesson.room || "";
    document.getElementById("exl-inp-note").value = `Перенос с ${formatIsoDate(movingFromLesson.date)} ${movingFromLesson.time}`;
    ctx.textContent = `Исходная пара (${formatIsoDate(movingFromLesson.date)} ${movingFromLesson.time}) будет автоматически отменена с пометкой о переносе.`;
    ctx.classList.remove("hidden");
  } else {
    document.getElementById("exl-modal-heading").textContent = "Разовая пара или перенос";
    document.getElementById("exl-inp-kind").value = "extra";
    document.getElementById("exl-inp-date").value = toLocalISO(getDisplayedTargetDate());
    document.getElementById("exl-inp-time").value = "10:40";
    populateSubjectSelect("exl", null, true);
    document.getElementById("exl-inp-room").value = "";
    document.getElementById("exl-inp-note").value = "";
    ctx.classList.add("hidden");
  }
  document.getElementById("exl-inp-notify").checked = true;
  document.getElementById("extra-lesson-modal").classList.add("open");
}

async function saveExtraLessonForm() {
  const kind = document.getElementById("exl-inp-kind").value;
  const dateVal = document.getElementById("exl-inp-date").value;
  const timeVal = document.getElementById("exl-inp-time").value.trim();
  const subject = getSelectedSubject("exl");
  const room = document.getElementById("exl-inp-room").value.trim();
  const note = document.getElementById("exl-inp-note").value.trim();
  const notify = document.getElementById("exl-inp-notify").checked;
  if (!dateVal || !timeVal || !subject) {
    haptic("warning");
    showToast("Укажи дату, время и предмет");
    return;
  }
  closeModal("extra-lesson-modal");
  showToast("Сохраняю...");
  const payload = { action: "add", kind, date: dateVal, time: timeVal, subject, room, note, notify };
  if (movingFromLesson && kind === "move") {
    payload.cancel_from_date = movingFromLesson.date;
    payload.cancel_from_time = movingFromLesson.time;
  }
  const data = await api("/api/extra_lessons", payload);
  if (!data) return;
  EXTRA_LESSONS = data.extra_lessons || [];
  if (data.cancellations) CANCELS = data.cancellations;
  renderSchedule();
  haptic("success");
  showToast(kind === "move" ? "Пара перенесена ✓" : "Разовая пара добавлена ✓");
}

async function deleteExtraLesson(id) {
  if (!isAdmin()) return;
  if (!(await confirmAction("Удалить эту разовую пару?"))) return;
  const data = await api("/api/extra_lessons", { action: "delete", id });
  if (!data) return;
  EXTRA_LESSONS = data.extra_lessons || [];
  renderSchedule();
  haptic("light");
  showToast("Удалено");
}

function renderLessonNotesBox() {
  if (!openedLesson) return;
  const notes = getNotesForLesson(openedLesson.date, openedLesson.time, openedLesson.subject);
  const box = document.getElementById("ld-notes-list");
  if (!notes.length) {
    box.innerHTML = `<div class="meta" style="margin-top:0;">Заметок к этой паре пока нет (можно отметить контрольную, сдачу лабы и т.д.).</div>`;
    return;
  }

  const admin = isAdmin();
  box.innerHTML = notes.map(nt => {
    const meta = NOTE_TAGS[nt.tag] || NOTE_TAGS.note;
    const canManage = admin || (CURRENT_USER_ID && Number(nt.author_id) === Number(CURRENT_USER_ID));
    return `
      <div class="ld-note-row">
        <div class="row" style="align-items:flex-start;">
          <div style="flex:1; min-width:0;">
            <span class="note-pill ${meta.cls}">${meta.icon} ${meta.label}</span>
            <div style="font-size:14px; margin-top:5px;">${escapeHtml(nt.text)}</div>
            <div style="font-size:11px; color:var(--hint); margin-top:3px;">
              👤 ${escapeHtml(nt.author_name || "Студент")}${nt.created_at ? ` · ${escapeHtml(nt.created_at)}` : ""}
            </div>
          </div>
          ${canManage ? `
            <div class="mini-actions">
              <button class="edit-mini" onclick="openLessonNoteForm('${nt.id}')">✏️</button>
              <button class="del-mini" onclick="deleteLessonNote('${nt.id}')">🗑</button>
            </div>
          ` : ""}
        </div>
      </div>
    `;
  }).join("");
}

function selectNoteTag(tag) {
  selectedNoteTag = tag;
  document.querySelectorAll("#ld-tag-picker .tag-opt").forEach(btn => {
    btn.classList.toggle("selected", btn.dataset.tag === tag);
  });
}

function openLessonNoteForm(noteId) {
  if (!openedLesson) return;
  editingNoteId = noteId;
  const form = document.getElementById("ld-note-form");
  const inp = document.getElementById("ld-note-input");
  const notifyWrap = document.getElementById("ld-note-notify-wrap");
  const notifyCb = document.getElementById("ld-note-notify");

  if (noteId) {
    const nt = getNotesForLesson(openedLesson.date, openedLesson.time, openedLesson.subject).find(x => x.id === noteId);
    if (!nt) return;
    document.getElementById("ld-note-form-title").textContent = "Редактировать заметку";
    selectNoteTag(nt.tag || "note");
    inp.value = nt.text || "";
    notifyWrap.classList.add("hidden");
  } else {
    document.getElementById("ld-note-form-title").textContent = "Новая заметка к паре";
    selectNoteTag("test");
    inp.value = "";
    notifyCb.checked = false;
    notifyWrap.classList.toggle("hidden", !isAdmin());
  }
  form.classList.remove("hidden");
  setTimeout(() => inp.focus(), 60);
}

function closeLessonNoteForm() {
  editingNoteId = null;
  document.getElementById("ld-note-form").classList.add("hidden");
}

async function saveLessonNote() {
  if (!openedLesson) return;
  const text = document.getElementById("ld-note-input").value.trim();
  if (!text) { showToast("Напиши текст заметки"); return; }

  const notify = !editingNoteId && isAdmin() && document.getElementById("ld-note-notify").checked;
  showToast("Сохраняю заметку...");
  const data = await api("/api/lesson_notes", {
    action: editingNoteId ? "edit" : "add",
    id: editingNoteId,
    date: openedLesson.date,
    time: openedLesson.time,
    subject: openedLesson.subject,
    tag: selectedNoteTag,
    text,
    notify
  });
  if (!data) return;
  LESSON_NOTES = data.lesson_notes || {};
  closeLessonNoteForm();
  renderLessonNotesBox();
  renderSchedule();
  showToast("Заметка сохранена ✓");
}

async function deleteLessonNote(noteId) {
  if (!openedLesson) return;
  if (!(await confirmAction("Точно удалить эту заметку?"))) return;
  showToast("Удаляю заметку...");
  const data = await api("/api/lesson_notes", {
    action: "delete",
    id: noteId,
    date: openedLesson.date,
    time: openedLesson.time
  });
  if (!data) return;
  LESSON_NOTES = data.lesson_notes || {};
  renderLessonNotesBox();
  renderSchedule();
  showToast("Заметка удалена");
}

function openCancelModal(isoDate, timeStr, subject, room) {
  if (!isAdmin()) return;
  pendingCancel = { date: isoDate, time: timeStr, subject, room };
  document.getElementById("cancel-modal-info").textContent = `${formatIsoDate(isoDate)} в ${timeStr} · ${subject}`;
  document.getElementById("cancel-inp-reason").value = "";
  document.getElementById("cancel-modal").classList.add("open");
}

async function confirmCancelLesson() {
  if (!pendingCancel) return;
  const reason = document.getElementById("cancel-inp-reason").value.trim();
  const payload = { action: "cancel", ...pendingCancel, reason };
  closeModal("cancel-modal");
  showToast("Отменяю пару...");
  const data = await api("/api/cancel", payload);
  if (!data) return;
  CANCELS = data.cancellations || {};
  renderSchedule();
  showToast("Пара отменена ✓");
}

async function restoreLesson(isoDate, timeStr, subject, room) {
  if (!isAdmin()) return;
  showToast("Возвращаю пару...");
  const data = await api("/api/cancel", { action: "restore", date: isoDate, time: timeStr, subject, room });
  if (!data) return;
  CANCELS = data.cancellations || {};
  renderSchedule();
  showToast("Пара возвращена ✓");
}

// ───────── Глобальный поиск ─────────
function openGlobalSearch() {
  const inp = document.getElementById("global-search-input");
  inp.value = "";
  document.getElementById("global-search-results").innerHTML =
    `<div class="meta">Начни вводить слово — поиск идёт сразу по ДЗ, материалам, зачётам, заметкам и преподавателям.</div>`;
  document.getElementById("global-search-modal").classList.add("open");
  setTimeout(() => inp.focus(), 60);
}

function renderGlobalSearch() {
  const q = (document.getElementById("global-search-input").value || "").trim().toLowerCase();
  const box = document.getElementById("global-search-results");
  if (!q) {
    box.innerHTML = `<div class="meta">Начни вводить запрос...</div>`;
    return;
  }
  const tokens = q.split(/\s+/).filter(Boolean);
  const matches = hay => tokens.every(t => hay.toLowerCase().includes(t));

  const sections = [];

  // 1. Материалы
  const mLec = LECTURES.filter(l => {
    const fnames = getMaterialFiles(l).map(f => f.name || "").join(" ");
    return matches(`${l.subject} ${shortSubjectName(l.subject)} ${l.title} ${l.note || ""} ${fnames}`);
  });
  if (mLec.length) {
    sections.push(`<div class="search-cat">🗂 Материалы (${mLec.length})</div>` + mLec.slice(0, 6).map(l => `
      <div class="search-result-row" onclick="closeModal('global-search-modal');openLectureDetail('${l.id}')">
        <div class="title">${escapeHtml(l.title)}</div>
        <div class="meta">${escapeHtml(shortSubjectName(l.subject))} · ${getMaterialFiles(l).length} файлов</div>
      </div>
    `).join(""));
  }

  // 2. ДЗ
  const mHw = HOMEWORK.filter(h => matches(`${h.subject} ${shortSubjectName(h.subject)} ${h.text} ${h.deadline}`));
  if (mHw.length) {
    sections.push(`<div class="search-cat">📚 Домашние задания (${mHw.length})</div>` + mHw.slice(0, 6).map(h => `
      <div class="search-result-row" onclick="closeModal('global-search-modal');switchTab('hw', document.querySelector('.tab-btn[data-tab=hw]'))">
        <div class="title">${escapeHtml(h.subject)} · до ${escapeHtml(h.deadline)}</div>
        <div class="meta">${escapeHtml(h.text)}</div>
      </div>
    `).join(""));
  }

  // 3. Зачёты
  const mEx = EXAMS.filter(ex => matches(`${ex.subject} ${shortSubjectName(ex.subject)} ${(ex.topics || []).join(" ")} ${ex.room || ""}`));
  if (mEx.length) {
    sections.push(`<div class="search-cat">🎓 Зачёты (${mEx.length})</div>` + mEx.slice(0, 6).map(ex => `
      <div class="search-result-row" onclick="closeModal('global-search-modal');openExam('${ex.id}', false)">
        <div class="title">${escapeHtml(ex.subject)} (${formatIsoDate(ex.date)})</div>
        <div class="meta">${escapeHtml(ex.type || "Зачёт")} · тем: ${(ex.topics || []).length}</div>
      </div>
    `).join(""));
  }

  // 4. Заметки к парам и события
  const mNotes = [];
  for (const [k, arr] of Object.entries(LESSON_NOTES || {})) {
    const [dIso, tm] = k.split("|");
    for (const nt of arr || []) {
      if (matches(`${nt.text} ${nt.subject || ""} ${dIso} ${tm} ${(NOTE_TAGS[nt.tag] || NOTE_TAGS.note).label}`)) {
        mNotes.push({ dIso, tm, nt });
      }
    }
  }
  const mEv = EVENTS.filter(e => matches(`${e.text} ${e.date} ${e.time || ""}`));
  if (mNotes.length || mEv.length) {
    const htmlItems = [
      ...mNotes.slice(0, 5).map(x => {
        const meta = NOTE_TAGS[x.nt.tag] || NOTE_TAGS.note;
        const subjPart = x.nt.subject ? ` · ${escapeHtml(shortSubjectName(x.nt.subject))}` : "";
        return `
          <div class="search-result-row" onclick="closeModal('global-search-modal');switchTab('schedule', document.querySelector('.tab-btn[data-tab=schedule]'))">
            <div class="title">${meta.icon} ${formatIsoDate(x.dIso)} ${x.tm}${subjPart}</div>
            <div class="meta">${escapeHtml(x.nt.text)}</div>
          </div>
        `;
      }),
      ...mEv.slice(0, 5).map(e => `
        <div class="search-result-row" onclick="closeModal('global-search-modal');switchTab('schedule', document.querySelector('.tab-btn[data-tab=schedule]'))">
          <div class="title">${e.kind === "deadline" ? "‼️" : "📝"} ${formatIsoDate(e.date)} ${escapeHtml(e.time || "")}</div>
          <div class="meta">${escapeHtml(e.text)}</div>
        </div>
      `)
    ];
    sections.push(`<div class="search-cat">📝 Заметки и события (${mNotes.length + mEv.length})</div>` + htmlItems.join(""));
  }

  // 5. Преподаватели
  const mTch = TEACHERS.filter(t => matches(`${t.subject} ${t.name} ${t.contacts || ""} ${t.requirements || ""}`));
  if (mTch.length) {
    sections.push(`<div class="search-cat">👤 Преподаватели (${mTch.length})</div>` + mTch.slice(0, 5).map(t => `
      <div class="search-result-row" onclick="closeModal('global-search-modal');switchTab('group', document.querySelector('.tab-btn[data-tab=group]'))">
        <div class="title">${escapeHtml(t.name)}</div>
        <div class="meta">${escapeHtml(t.subject)}</div>
      </div>
    `).join(""));
  }

  box.innerHTML = sections.length
    ? sections.join("")
    : `<div class="meta">Ничего не найдено по запросу «${escapeHtml(q)}».</div>`;
}

// ───────── РАЗДЕЛ «МАТЕРИАЛЫ» (ПАПКИ + ФОТО + ФАЙЛЫ ВСЕХ ТИПОВ) ─────────
function getMaterialFiles(item) {
  if (!item) return [];
  if (Array.isArray(item.files)) return item.files;
  if (Array.isArray(item.photos)) return item.photos;
  return [];
}

function isImageFile(f) {
  const target = `${f?.name || ""} ${f?.stored || ""}`.toLowerCase();
  return /\.(jpg|jpeg|png|webp|gif|bmp|avif)\b/.test(target);
}

function fileTypeIcon(name) {
  const n = String(name || "").toLowerCase();
  if (/\.pdf$/.test(n)) return "📕";
  if (/\.(doc|docx|rtf|odt)$/.test(n)) return "📘";
  if (/\.(ppt|pptx|key|odp)$/.test(n)) return "📙";
  if (/\.(xls|xlsx|csv|ods)$/.test(n)) return "📗";
  if (/\.(zip|rar|7z|tar|gz)$/.test(n)) return "🗜";
  if (/\.(mp4|mov|avi|mkv|webm)$/.test(n)) return "🎬";
  if (/\.(mp3|wav|ogg|m4a|flac)$/.test(n)) return "🎵";
  if (/\.(txt|md|py|js|ts|html|css|c|cpp|h|java|json|sql)$/.test(n)) return "📝";
  if (/\.(jpg|jpeg|png|webp|gif|bmp|heic|heif|avif)$/.test(n)) return "🖼";
  return "📄";
}

function jumpToLectureFolder(subject) {
  closeModal("lesson-detail-modal");
  activeLectureFolder = subject;
  document.getElementById("lec-search").value = "";
  const tabBtn = document.querySelector('.tab-btn[data-tab="lectures"]');
  switchTab("lectures", tabBtn);
  switchLectureSub("files", document.getElementById("lecsub-files"));
}

function renderLectureCard(lec, showSubject = false) {
  const files = getMaterialFiles(lec);
  const images = files.filter(isImageFile);
  const firstImg = images[0];
  const firstAny = files[0];
  const thumbHtml = firstImg
    ? `<img src="${fileUrl(firstImg.stored, firstImg.name)}" loading="lazy" alt="" />`
    : `<span style="font-size:26px;">${firstAny ? fileTypeIcon(firstAny.name) : "📂"}</span>`;
  const badgeIcon = images.length === files.length && files.length > 0 ? "📷" : "📎";
  const dateLabel = formatIsoDate(lec.date);
  const countText = images.length === files.length && files.length > 0
    ? `${files.length} фото`
    : `${files.length} ${pluralize(files.length, "файл", "файла", "файлов")}`;

  const personalNote = (storage[`mat_note_${lec.id}`] || "").trim();
  return `
    <div class="card clickable lec-row-card" onclick="openLectureDetail('${lec.id}')">
      <div class="lec-thumb">
        ${thumbHtml}
        <span class="lec-thumb-count">${badgeIcon} ${files.length}</span>
      </div>
      <div style="flex:1; min-width:0;">
        ${showSubject ? `<div class="time" style="margin-bottom:2px;">${escapeHtml(shortSubjectName(lec.subject))}</div>` : ""}
        <div class="title" style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(lec.title)}</div>
        <div class="meta" style="margin-top:2px;">
          ${dateLabel ? `${dateLabel} · ` : ""}${countText}${lec.author_name ? ` · ${escapeHtml(lec.author_name.split(" (")[0])}` : ""}
        </div>
        ${lec.note ? `<div class="meta" style="color:var(--text); margin-top:3px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(lec.note)}</div>` : ""}
        ${personalNote ? `<div class="personal-note-tag" style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:100%;">Моя заметка: ${escapeHtml(personalNote)}</div>` : ""}
      </div>
    </div>
  `;
}

function renderLectures() {
  if (activeLectureSub === "plan") {
    const planPane = document.getElementById("lectures-plan-pane");
    if (planPane) {
      planPane.innerHTML = typeof StudyPlan !== "undefined"
        ? StudyPlan.renderHtml()
        : `<div class="card">Учебный план загружается…</div>`;
    }
    return;
  }
  const box = document.getElementById("lectures-content");
  const query = (document.getElementById("lec-search")?.value || "").trim().toLowerCase();

  if (query) {
    const tokens = query.split(/\s+/).filter(Boolean);
    const matched = LECTURES.filter(lec => {
      const fileNames = getMaterialFiles(lec).map(f => f.name || "").join(" ");
      const hay = `${lec.subject} ${shortSubjectName(lec.subject)} ${lec.title} ${lec.note || ""} ${fileNames}`.toLowerCase();
      return tokens.every(tok => hay.includes(tok));
    });
    if (!matched.length) {
      box.innerHTML = `<div class="card">По запросу «${escapeHtml(query)}» материалов не найдено.</div>`;
      return;
    }
    box.innerHTML = `<div class="sub">Найдено материалов: ${matched.length}</div>`
      + matched.map(l => renderLectureCard(l, true)).join("");
    return;
  }

  if (activeLectureFolder) {
    const items = LECTURES.filter(l => l.subject === activeLectureFolder);
    const totalFiles = items.reduce((s, l) => s + getMaterialFiles(l).length, 0);
    box.innerHTML = `
      <div class="row" style="margin-bottom:10px;">
        <button class="secondary-btn" onclick="activeLectureFolder=null;renderLectures()">← Все папки</button>
        <button class="secondary-btn" onclick="openLectureEditor(null, '${escapeAttr(activeLectureFolder)}')">+ В эту папку</button>
      </div>
      <div class="card" style="padding:11px 14px; margin-bottom:12px;">
        <div class="title">📂 ${escapeHtml(activeLectureFolder)}</div>
        <div class="meta" style="margin-top:2px;">${items.length} ${pluralize(items.length, "материал", "материала", "материалов")} · ${totalFiles} ${pluralize(totalFiles, "файл", "файла", "файлов")}</div>
      </div>
      ${items.length
        ? items.map(l => renderLectureCard(l, false)).join("")
        : `<div class="card">В этой папке пока нет материалов. Нажми «+ В эту папку», чтобы добавить фото, PDF или документы!</div>`
      }
    `;
    return;
  }

  const folderMap = new Map();
  for (const s of getAllSubjects(false)) folderMap.set(s, { subject: s, count: 0, files: 0 });
  for (const lec of LECTURES) {
    const subj = lec.subject || "Разное";
    if (!folderMap.has(subj)) folderMap.set(subj, { subject: subj, count: 0, files: 0 });
    const entry = folderMap.get(subj);
    entry.count += 1;
    entry.files += getMaterialFiles(lec).length;
  }

  const folders = [...folderMap.values()].sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.subject.localeCompare(b.subject, "ru");
  });

  const foldersHtml = `
    <div class="folders-grid">
      ${folders.map(f => `
        <div class="folder-card" onclick="activeLectureFolder='${escapeAttr(f.subject)}';renderLectures()">
          <div class="folder-top">
            <span class="folder-icon">${f.count ? "📂" : "📁"}</span>
            <span class="folder-count">${f.count}</span>
          </div>
          <div>
            <div class="folder-name">${escapeHtml(shortSubjectName(f.subject))}</div>
            <div class="folder-meta">${f.count ? `${f.files} ${pluralize(f.files, "файл", "файла", "файлов")}` : "Пусто"}</div>
          </div>
        </div>
      `).join("")}
    </div>
  `;

  const recent = LECTURES.slice(0, 5);
  const recentHtml = recent.length
    ? `<div class="time" style="margin: 4px 0 8px;">🕒 Недавние материалы</div>` + recent.map(l => renderLectureCard(l, true)).join("")
    : `<div class="card">Материалов пока нет. Выбери папку предмета или нажми «+ Материал», чтобы загрузить фото конспекта, PDF, презентацию или документ 📎</div>`;

  box.innerHTML = foldersHtml + recentHtml;
}

function openLectureDetail(lectureId) {
  const lec = LECTURES.find(x => x.id === lectureId);
  if (!lec) return;
  haptic("light");
  openedLectureId = lectureId;

  // Учитываем просмотр материала для панели активности (тихо в фоне)
  if (API_URL && tg?.initData) {
    fetch(`${API_URL}/api/activity`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Telegram-Init-Data": tg.initData },
      body: JSON.stringify({ action: "view_material", id: lectureId })
    }).catch(() => {});
  }

  const pNoteInp = document.getElementById("lec-personal-note-inp");
  if (pNoteInp) pNoteInp.value = storage[`mat_note_${lectureId}`] || "";

  const files = getMaterialFiles(lec);
  const images = files.filter(isImageFile);
  const docs = files.filter(f => !isImageFile(f));

  const canManage = isAdmin() || (CURRENT_USER_ID && Number(lec.author_id) === Number(CURRENT_USER_ID));
  document.getElementById("lec-det-subject").textContent = `📂 ${lec.subject}`;
  document.getElementById("lec-det-title").textContent = lec.title;
  const dLabel = formatIsoDate(lec.date);
  document.getElementById("lec-det-meta").textContent =
    `${dLabel ? `${dLabel} · ` : ""}${files.length} ${pluralize(files.length, "файл", "файла", "файлов")}${lec.author_name ? ` · 👤 ${lec.author_name}` : ""}`;

  const noteEl = document.getElementById("lec-det-note");
  if (lec.note) { noteEl.textContent = lec.note; noteEl.classList.remove("hidden"); }
  else noteEl.classList.add("hidden");

  document.getElementById("lec-det-owner-actions").classList.toggle("hidden", !canManage);

  const grid = document.getElementById("lec-det-photos");
  const docsBox = document.getElementById("lec-det-docs");

  if (!files.length) {
    grid.innerHTML = "";
    grid.classList.add("hidden");
    docsBox.classList.remove("hidden");
    docsBox.innerHTML = `<div class="meta">В этом материале пока нет файлов.</div>`;
  } else {
    if (images.length) {
      grid.classList.remove("hidden");
      grid.innerHTML = images.map((p, idx) => `
        <div class="photo-cell" onclick="openLightbox('${lec.id}', ${idx})">
          <img src="${fileUrl(p.stored, p.name)}" loading="lazy" alt="Фото ${idx + 1}" />
          <span class="photo-num-tag">${idx + 1}</span>
          ${canManage ? `<button type="button" class="photo-del-btn" onclick="event.stopPropagation();deletePhotoFromLecture('${lec.id}', '${escapeAttr(p.stored)}')">✕</button>` : ""}
        </div>
      `).join("");
    } else {
      grid.innerHTML = "";
      grid.classList.add("hidden");
    }

    if (docs.length) {
      docsBox.classList.remove("hidden");
      docsBox.innerHTML = docs.map(f => `
        <div class="material-file-row">
          <button type="button" class="material-file-btn"
                  onclick="openAttachedFile('${escapeAttr(f.stored)}', '${escapeAttr(f.name)}')">
            <span class="material-file-name">${fileTypeIcon(f.name)} ${escapeHtml(f.name)}</span>
            <span class="material-file-size">${formatBytes(f.size)} ↗</span>
          </button>
          ${canManage ? `<button type="button" class="del-mini" onclick="deletePhotoFromLecture('${lec.id}', '${escapeAttr(f.stored)}')">✕</button>` : ""}
        </div>
      `).join("");
    } else {
      docsBox.innerHTML = "";
      docsBox.classList.add("hidden");
    }
  }

  document.getElementById("lecture-detail-modal").classList.add("open");
}

async function compressImageIfNeeded(file) {
  if (!file || !file.type || !file.type.startsWith("image/") || file.size < 1.2 * 1024 * 1024) {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 2200;
    let { width, height } = bitmap;
    if (width <= maxDim && height <= maxDim && file.size < 3 * 1024 * 1024) {
      bitmap.close?.();
      return file;
    }
    if (width > maxDim || height > maxDim) {
      const scale = Math.min(maxDim / width, maxDim / height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d").drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.88));
    if (!blob) return file;
    const baseName = (file.name || "material").replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
  } catch (_) {
    return file;
  }
}

async function uploadSingleLecturePhoto(file) {
  const prepared = await compressImageIfNeeded(file);
  const formData = new FormData();
  formData.append("file", prepared);
  const res = await fetch(`${API_URL}/api/upload?scope=material`, {
    method: "POST",
    headers: { "X-Telegram-Init-Data": tg?.initData || "" },
    body: formData
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Ошибка загрузки файла");
  return data.file;
}

function renderLectureEditorPhotos() {
  const grid = document.getElementById("lec-edit-photos-grid");
  const docsBox = document.getElementById("lec-edit-docs-list");
  const imgEntries = [];
  const docEntries = [];
  editingLecturePhotos.forEach((f, idx) => {
    if (isImageFile(f)) imgEntries.push({ f, idx });
    else docEntries.push({ f, idx });
  });

  grid.innerHTML = imgEntries.map(({ f, idx }, n) => `
    <div class="photo-cell">
      <img src="${fileUrl(f.stored, f.name)}" alt="Фото ${n + 1}" />
      <span class="photo-num-tag">${n + 1}</span>
      <button type="button" class="photo-del-btn" onclick="removeLectureEditorPhoto(${idx})">✕</button>
    </div>
  `).join("");

  docsBox.innerHTML = docEntries.map(({ f, idx }) => `
    <div class="material-file-row">
      <div class="material-file-btn" style="cursor:default;">
        <span class="material-file-name">${fileTypeIcon(f.name)} ${escapeHtml(f.name)}</span>
        <span class="material-file-size">${formatBytes(f.size)}</span>
      </div>
      <button type="button" class="del-mini" onclick="removeLectureEditorPhoto(${idx})">✕</button>
    </div>
  `).join("");
}

function removeLectureEditorPhoto(idx) {
  editingLecturePhotos.splice(idx, 1);
  renderLectureEditorPhotos();
}

async function handleLecturePhotoUpload(input) {
  const files = Array.from(input.files || []);
  if (!files.length) return;
  isUploadingLecturePhotos = true;
  const btn = document.getElementById("lec-save-btn");
  btn.disabled = true;

  let okCount = 0;
  for (let i = 0; i < files.length; i++) {
    showToast(`Загружаю файл ${i + 1} из ${files.length}...`);
    try {
      const uploaded = await uploadSingleLecturePhoto(files[i]);
      editingLecturePhotos.push(uploaded);
      renderLectureEditorPhotos();
      okCount++;
    } catch (e) {
      showToast(e.message || "Ошибка загрузки файла");
    }
  }
  input.value = "";
  isUploadingLecturePhotos = false;
  btn.disabled = false;
  if (okCount > 0) showToast(`Загружено файлов: ${okCount} ✓`);
}

async function handleAppendLecturePhotos(input) {
  const files = Array.from(input.files || []);
  if (!files.length || !openedLectureId) return;
  const uploadedList = [];
  for (let i = 0; i < files.length; i++) {
    showToast(`Загружаю файл ${i + 1} из ${files.length}...`);
    try {
      uploadedList.push(await uploadSingleLecturePhoto(files[i]));
    } catch (e) {
      showToast(e.message || "Ошибка загрузки");
    }
  }
  input.value = "";
  if (!uploadedList.length) return;

  const data = await api("/api/lectures", { action: "add_files", id: openedLectureId, files: uploadedList });
  if (!data) return;
  LECTURES = data.lectures || [];
  renderLectures();
  openLectureDetail(openedLectureId);
  showToast(`Добавлено файлов: ${uploadedList.length} ✓`);
}

function openLectureEditor(lectureId, defaultSubject = null) {
  editingLectureId = lectureId;
  const isEdit = Boolean(lectureId);
  document.getElementById("lec-edit-heading").textContent = isEdit ? "Редактировать материал" : "Новый материал";
  document.getElementById("lec-inp-photos").value = "";

  if (isEdit) {
    const lec = LECTURES.find(x => x.id === lectureId);
    if (!lec) return;
    populateSubjectSelect("lec", lec.subject, false);
    document.getElementById("lec-inp-title").value = lec.title || "";
    document.getElementById("lec-inp-date").value = lec.date || toLocalISO(new Date());
    document.getElementById("lec-inp-note").value = lec.note || "";
    editingLecturePhotos = [...getMaterialFiles(lec)];
  } else {
    const preSubj = defaultSubject || activeLectureFolder || null;
    populateSubjectSelect("lec", preSubj, false);
    document.getElementById("lec-inp-title").value = "";
    document.getElementById("lec-inp-date").value = toLocalISO(new Date());
    document.getElementById("lec-inp-note").value = "";
    editingLecturePhotos = [];
  }
  renderLectureEditorPhotos();
  document.getElementById("lecture-edit-modal").classList.add("open");
}

function editCurrentLecture() {
  closeModal("lecture-detail-modal");
  openLectureEditor(openedLectureId);
}

async function saveLectureForm() {
  if (isUploadingLecturePhotos) { showToast("Подожди, файлы ещё загружаются..."); return; }
  const subject = getSelectedSubject("lec");
  const title = document.getElementById("lec-inp-title").value.trim();
  const lecDate = document.getElementById("lec-inp-date").value || toLocalISO(new Date());
  const note = document.getElementById("lec-inp-note").value.trim();

  if (!subject || !title) { showToast("Укажи предмет и название материала"); return; }
  if (!editingLecturePhotos.length) { showToast("Добавь хотя бы один файл"); return; }

  closeModal("lecture-edit-modal");
  showToast("Сохраняю материал...");
  const data = await api("/api/lectures", {
    action: editingLectureId ? "edit" : "add",
    id: editingLectureId,
    subject, title, date: lecDate, note,
    files: editingLecturePhotos
  });
  if (!data) return;
  LECTURES = data.lectures || [];
  renderLectures();
  showToast("Материал сохранён ✓");
}

async function deletePhotoFromLecture(lectureId, stored) {
  if (!(await confirmAction("Точно удалить этот файл из материала?"))) return;
  showToast("Удаляю файл...");
  const data = await api("/api/lectures", { action: "delete_file", id: lectureId, stored });
  if (!data) return;
  LECTURES = data.lectures || [];
  renderLectures();
  openLectureDetail(lectureId);
  showToast("Файл удалён");
}

async function deleteCurrentLecture() {
  if (!openedLectureId) return;
  if (!(await confirmAction("Точно удалить этот материал со всеми файлами?"))) return;
  closeModal("lecture-detail-modal");
  showToast("Удаляю материал...");
  const data = await api("/api/lectures", { action: "delete", id: openedLectureId });
  if (!data) return;
  LECTURES = data.lectures || [];
  renderLectures();
  showToast("Материал удалён");
}

// Lightbox
function openLightbox(lectureId, startIdx) {
  const lec = LECTURES.find(x => x.id === lectureId);
  const images = getMaterialFiles(lec).filter(isImageFile);
  if (!lec || !images.length) return;
  lightboxPhotos = images;
  lightboxTitle = `${shortSubjectName(lec.subject)} · ${lec.title}`;
  lightboxIndex = Math.max(0, Math.min(lightboxPhotos.length - 1, startIdx));
  updateLightboxView();
  document.getElementById("photo-lightbox").classList.add("open");
}

function openHwLightbox(hwId, startIdx) {
  const item = HOMEWORK.find(x => x.id === hwId);
  const images = (item?.files || []).filter(isImageFile);
  if (!item || !images.length) return;
  lightboxPhotos = images;
  lightboxTitle = `ДЗ · ${shortSubjectName(item.subject)}`;
  lightboxIndex = Math.max(0, Math.min(lightboxPhotos.length - 1, startIdx));
  updateLightboxView();
  document.getElementById("photo-lightbox").classList.add("open");
}

function updateLightboxView() {
  const p = lightboxPhotos[lightboxIndex];
  if (!p) return;
  document.getElementById("lb-title").textContent = lightboxTitle;
  document.getElementById("lb-counter").textContent = `Фото ${lightboxIndex + 1} из ${lightboxPhotos.length}`;
  document.getElementById("lb-img").src = fileUrl(p.stored, p.name);
  document.getElementById("lb-prev").disabled = lightboxIndex <= 0;
  document.getElementById("lb-next").disabled = lightboxIndex >= lightboxPhotos.length - 1;
}

function shiftLightbox(delta) {
  const next = lightboxIndex + delta;
  if (next < 0 || next >= lightboxPhotos.length) return;
  lightboxIndex = next;
  updateLightboxView();
}

function openLightboxOriginal() {
  const p = lightboxPhotos[lightboxIndex];
  if (p) openAttachedFile(p.stored, p.name);
}

function closeLightbox() {
  document.getElementById("photo-lightbox").classList.remove("open");
}

(function initLightboxSwipe() {
  const stage = document.getElementById("lb-stage");
  let touchStartX = 0;
  stage.addEventListener("touchstart", e => {
    if (e.touches.length === 1) touchStartX = e.touches[0].clientX;
  }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (!touchStartX || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    touchStartX = 0;
    if (Math.abs(dx) > 45) shiftLightbox(dx < 0 ? 1 : -1);
  }, { passive: true });
})();

// ───────── Зачёты ─────────
function shortSubjectName(subj) {
  const map = {
    "Математический анализ": "Матан",
    "Алгебра и геометрия": "Алгебра",
    "Физические основы информационной безопасности": "ФОИБ",
    "Безопасность жизнедеятельности": "БЖД",
    "История России": "История",
    "Основы российской государственности": "ОРГ",
    "Введение в специальность": "ВВС",
    "Информационные технологии": "Инф. тех.",
    "Иностранный язык": "Иностр. яз.",
    "Физкультура": "Физ-ра"
  };
  if (map[subj]) return map[subj];
  return subj.length > 13 ? subj.slice(0, 12) + "…" : subj;
}

function getTreeCoordinates(count) {
  if (count === 1) return [{ x: 50, y: 46 }];
  if (count === 2) return [{ x: 38, y: 39 }, { x: 62, y: 54 }];
  if (count === 3) return [{ x: 50, y: 28 }, { x: 33, y: 51 }, { x: 67, y: 51 }];
  if (count === 4) return [{ x: 50, y: 26 }, { x: 34, y: 46 }, { x: 66, y: 46 }, { x: 50, y: 64 }];
  const base = [
    { x: 50, y: 23 },
    { x: 37, y: 34 }, { x: 63, y: 34 },
    { x: 28, y: 46 }, { x: 50, y: 45 }, { x: 72, y: 46 },
    { x: 22, y: 59 }, { x: 41, y: 58 }, { x: 59, y: 58 }, { x: 78, y: 59 },
    { x: 18, y: 72 }, { x: 34, y: 71 }, { x: 50, y: 72 }, { x: 66, y: 71 }, { x: 82, y: 72 }
  ];
  while (base.length < count) {
    const idx = base.length;
    base.push({ x: 24 + (idx % 4) * 17, y: Math.min(82, 30 + Math.floor(idx / 4) * 12) });
  }
  return base;
}

function daysUntil(dateStr) {
  if (!dateStr || !dateStr.includes("-")) return null;
  const target = new Date(dateStr + "T00:00:00");
  if (isNaN(target.getTime())) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
}

function daysLeftLabel(dateStr) {
  const diff = daysUntil(dateStr);
  if (diff === null) return "";
  if (diff < 0) return "Прошёл";
  if (diff === 0) return "Сегодня!";
  if (diff === 1) return "Завтра";
  return `Через ${diff} дн.`;
}

function formatBytes(bytes) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

function openAttachedFile(stored, name) {
  const url = fileUrl(stored, name);
  if (tg?.openLink) tg.openLink(url);
  else window.open(url, "_blank");
}

function getSceneCoordinates(theme, count) {
  return getTreeCoordinates(count);
}

function getSceneBgSvg(theme) {
  if (theme !== "newyear") return "";
  return `
    <svg class="scene-bg-svg" viewBox="0 0 400 560" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="treeGrad1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#10b981"/><stop offset="100%" stop-color="#065f46"/></linearGradient>
        <linearGradient id="treeGrad2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#059669"/><stop offset="100%" stop-color="#064e3b"/></linearGradient>
        <linearGradient id="treeGrad3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#047857"/><stop offset="100%" stop-color="#022c22"/></linearGradient>
        <linearGradient id="trunkGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#451a03"/><stop offset="50%" stop-color="#78350f"/><stop offset="100%" stop-color="#451a03"/></linearGradient>
      </defs>
      <ellipse cx="200" cy="528" rx="145" ry="20" fill="rgba(226, 232, 240, 0.14)" />
      <rect x="178" y="472" width="44" height="54" rx="6" fill="url(#trunkGrad)" />
      <path d="M200 225 L42 478 Q200 502 358 478 Z" fill="url(#treeGrad3)" />
      <path d="M200 135 L72 365 Q200 388 328 365 Z" fill="url(#treeGrad2)" />
      <path d="M200 54 L106 238 Q200 258 294 238 Z" fill="url(#treeGrad1)" />
      <path d="M138 188 Q200 212 262 188" fill="none" stroke="rgba(253, 224, 71, 0.45)" stroke-width="3" stroke-dasharray="4 7" stroke-linecap="round" />
      <path d="M104 298 Q200 330 296 298" fill="none" stroke="rgba(253, 224, 71, 0.45)" stroke-width="3.5" stroke-dasharray="4 8" stroke-linecap="round" />
      <path d="M72 415 Q200 452 328 415" fill="none" stroke="rgba(253, 224, 71, 0.45)" stroke-width="4" stroke-dasharray="5 9" stroke-linecap="round" />
      <polygon class="tree-star" points="200,16 208,35 228,37 213,50 218,70 200,59 182,70 187,50 172,37 192,35" fill="#fbbf24" stroke="#fef3c7" stroke-width="1.5" />
    </svg>`;
}

function _examStats(ex) {
  const topics = ex.topics || [];
  const doneCount = topics.filter((_, idx) => storage[`ex_${ex.id}_${idx}`]).length;
  const pct = topics.length ? Math.round((doneCount / topics.length) * 100) : 0;
  const allDone = topics.length > 0 && doneCount === topics.length;
  const diff = daysUntil(ex.date);
  const isUrgent = diff !== null && diff >= 0 && diff <= 2 && !allDone;
  const filesCount = (ex.files || []).length;
  const notesCount = (ex.notes || []).length + (ex.note ? 1 : 0);
  return { topics, doneCount, pct, allDone, diff, isUrgent, filesCount, notesCount };
}

function _examDateParts(iso) {
  if (!iso || !iso.includes("-")) return { day: "—", mon: "" };
  const [, mm, dd] = iso.split("-");
  return { day: String(Number(dd)), mon: MONTHS_SHORT[Number(mm) - 1] || "" };
}

function renderThemedExamsList(sorted) {
  if (!sorted.length) {
    return `<div class="card">Зачётов пока нет.</div>`;
  }

  // 1. КОСМОС — Звёздная карта / Орбитальный таймлайн
  if (currentTheme === "cosmos") {
    let totalT = 0, doneT = 0;
    sorted.forEach(ex => {
      const st = _examStats(ex);
      totalT += st.topics.length;
      doneT += st.doneCount;
    });
    const nearest = sorted.find(ex => { const d = daysUntil(ex.date); return d !== null && d >= 0; });
    const summaryHtml = `
      <div class="cosmos-summary">
        <span>Всего: <strong>${sorted.length}</strong> · Выучено тем: <strong>${doneT}/${totalT}</strong></span>
        <span>${nearest ? `Ближайший: <strong>${daysLeftLabel(nearest.date)}</strong>` : "Все позади"}</span>
      </div>`;
    const itemsHtml = sorted.map((ex, i) => {
      const st = _examStats(ex);
      const d = formatIsoDate(ex.date);
      const cls = st.allDone ? "done" : (st.isUrgent ? "urgent" : "");
      const tCode = st.diff === null ? d : (st.diff > 0 ? `T-${st.diff}д` : (st.diff === 0 ? "T-0" : "ПРОШЁЛ"));
      const extras = [st.filesCount ? `Файлов: ${st.filesCount}` : "", st.notesCount ? `Заметок: ${st.notesCount}` : ""].filter(Boolean).join(" · ");
      return `
        <div class="cosmos-item ${cls}">
          <div class="cosmos-node"></div>
          <div class="cosmos-card" onclick="openExam('${ex.id}', false)">
            <div class="row" style="margin-bottom:4px;">
              <span class="cosmos-code">ORB-0${i + 1} · ${d}</span>
              <span class="badge ${st.isUrgent ? "urgent" : ""}">${tCode}</span>
            </div>
            <div class="title">${escapeHtml(ex.subject)}</div>
            <div class="meta">${escapeHtml(ex.type || "Зачёт")}${ex.room ? ` · ауд. ${escapeHtml(ex.room)}` : ""}</div>
            ${ex.note ? `<div class="ex-note-inline">${escapeHtml(ex.note)}</div>` : ""}
            <div class="ex-prog-bar"><div class="ex-prog-fill ${st.allDone ? "done" : ""}" style="width:${st.pct}%;"></div></div>
            <div class="ex-meta-row">
              <span>Тем: ${st.doneCount} из ${st.topics.length} (${st.pct}%)</span>
              <span>${extras}</span>
            </div>
          </div>
        </div>`;
    }).join("");
    return `${summaryHtml}<div class="cosmos-timeline">${itemsHtml}</div>`;
  }

  // 2. САКУРА — Японские карточки-эма с датой-печатью
  if (currentTheme === "sakura") {
    return sorted.map(ex => {
      const st = _examStats(ex);
      const dp = _examDateParts(ex.date);
      const extras = [st.filesCount ? `Файлов: ${st.filesCount}` : "", st.notesCount ? `Заметок: ${st.notesCount}` : ""].filter(Boolean).join(" · ");
      return `
        <div class="sakura-card ${st.allDone ? "done" : ""}" onclick="openExam('${ex.id}', false)">
          <div class="sakura-main">
            <div class="row" style="margin-bottom:2px;">
              <div class="title">${escapeHtml(ex.subject)}</div>
            </div>
            <div class="meta">${escapeHtml(ex.type || "Зачёт")}${ex.room ? ` · ауд. ${escapeHtml(ex.room)}` : ""} · ${daysLeftLabel(ex.date)}</div>
            ${ex.note ? `<div class="ex-note-inline">${escapeHtml(ex.note)}</div>` : ""}
            <div class="ex-prog-bar"><div class="ex-prog-fill ${st.allDone ? "done" : ""}" style="width:${st.pct}%;"></div></div>
            <div class="ex-meta-row">
              <span>Готово: ${st.doneCount}/${st.topics.length}</span>
              <span>${extras}</span>
            </div>
          </div>
          <div class="sakura-stamp">
            <div class="sakura-stamp-day">${dp.day}</div>
            <div class="sakura-stamp-mon">${dp.mon}</div>
          </div>
        </div>`;
    }).join("");
  }

  // 3. КИБЕРПАНК — Тактический HUD со скошенным углом
  if (currentTheme === "cyberpunk") {
    return sorted.map((ex, i) => {
      const st = _examStats(ex);
      const d = formatIsoDate(ex.date);
      const cls = st.allDone ? "done" : (st.isUrgent ? "urgent" : "");
      const statusTxt = st.allDone ? "READY" : (st.isUrgent ? "URGENT" : "ACTIVE");
      const filledSegs = Math.round(st.pct / 10);
      const segs = Array.from({ length: 10 }, (_, k) => `<div class="cyber-seg ${k < filledSegs ? "on" : ""}"></div>`).join("");
      const extras = [st.filesCount ? `FILE:${st.filesCount}` : "", st.notesCount ? `NOTE:${st.notesCount}` : ""].filter(Boolean).join(" ");
      return `
        <div class="cyber-card ${cls}" onclick="openExam('${ex.id}', false)">
          <div class="cyber-head">
            <span class="cyber-id">EX-0${i + 1} // ${d}${ex.room ? ` // RM ${escapeHtml(ex.room)}` : ""}</span>
            <span class="cyber-status">${statusTxt}</span>
          </div>
          <div class="title">${escapeHtml(ex.subject)}</div>
          <div class="meta">${escapeHtml(ex.type || "Зачёт")} · ${daysLeftLabel(ex.date)}</div>
          ${ex.note ? `<div class="ex-note-inline">${escapeHtml(ex.note)}</div>` : ""}
          <div class="cyber-segs">${segs}</div>
          <div class="ex-meta-row" style="font-family:var(--font-mono); font-size:11px;">
            <span>PROGRESS ${st.doneCount}/${st.topics.length} (${st.pct}%)</span>
            <span>${extras}</span>
          </div>
        </div>`;
    }).join("");
  }

  // 4. РЕЖИМ СЕССИИ — Дашборд выживания
  if (currentTheme === "session") {
    let totalT = 0, doneT = 0, readyExams = 0;
    sorted.forEach(ex => {
      const st = _examStats(ex);
      totalT += st.topics.length;
      doneT += st.doneCount;
      if (st.allDone) readyExams++;
    });
    const totalPct = totalT ? Math.round((doneT / totalT) * 100) : 0;
    const summaryHtml = `
      <div class="session-summary">
        <div class="session-summary-grid">
          <div><div class="session-stat-val">${totalPct}%</div><div class="session-stat-lbl">Готовность</div></div>
          <div><div class="session-stat-val">${doneT}/${totalT}</div><div class="session-stat-lbl">Тем выучено</div></div>
          <div><div class="session-stat-val">${readyExams}/${sorted.length}</div><div class="session-stat-lbl">Закрыто</div></div>
        </div>
        <div class="ex-prog-bar" style="margin-top:11px;"><div class="ex-prog-fill ${totalPct === 100 ? "done" : ""}" style="width:${totalPct}%;"></div></div>
      </div>`;
    const listHtml = sorted.map(ex => {
      const st = _examStats(ex);
      const d = formatIsoDate(ex.date);
      const cls = st.allDone ? "done" : (st.isUrgent ? "urgent" : "");
      let numStr = "—", unitStr = d;
      if (st.allDone) { numStr = "OK"; unitStr = "готово"; }
      else if (st.diff !== null) {
        if (st.diff < 0) { numStr = "—"; unitStr = "прошёл"; }
        else if (st.diff === 0) { numStr = "0"; unitStr = "сегодня"; }
        else { numStr = String(st.diff); unitStr = st.diff === 1 ? "день" : (st.diff < 5 ? "дня" : "дней"); }
      }
      const extras = [st.filesCount ? `Файлов: ${st.filesCount}` : "", st.notesCount ? `Заметок: ${st.notesCount}` : ""].filter(Boolean).join(" · ");
      return `
        <div class="session-card ${cls}" onclick="openExam('${ex.id}', false)">
          <div class="session-days-box">
            <div class="session-days-num">${numStr}</div>
            <div class="session-days-unit">${unitStr}</div>
          </div>
          <div style="flex:1; min-width:0;">
            <div class="title">${escapeHtml(ex.subject)}</div>
            <div class="meta">${escapeHtml(ex.type || "Зачёт")} · ${d}${ex.room ? ` · ауд. ${escapeHtml(ex.room)}` : ""}</div>
            ${ex.note ? `<div class="ex-note-inline">${escapeHtml(ex.note)}</div>` : ""}
            <div class="ex-prog-bar"><div class="ex-prog-fill ${st.allDone ? "done" : ""}" style="width:${st.pct}%;"></div></div>
            <div class="ex-meta-row">
              <span>Тем: ${st.doneCount}/${st.topics.length}</span>
              <span>${extras}</span>
            </div>
          </div>
        </div>`;
    }).join("");
    return summaryHtml + listHtml;
  }

  // 5. МАТРИЦА — Чистый терминал
  if (currentTheme === "matrix") {
    const rows = sorted.map(ex => {
      const st = _examStats(ex);
      const d = formatIsoDate(ex.date);
      const tag = st.allDone ? "[OK]" : (st.isUrgent ? "[!!]" : "[..]");
      const filled = Math.round(st.pct / 10);
      const bar = "█".repeat(filled) + "░".repeat(10 - filled);
      const extras = [st.filesCount ? `files=${st.filesCount}` : "", st.notesCount ? `notes=${st.notesCount}` : ""].filter(Boolean).join("  ");
      return `
        <div class="matrix-row ${st.isUrgent ? "urgent" : ""}" onclick="openExam('${ex.id}', false)">
          <div class="row">
            <div class="title" style="font-size:14px;"><span class="matrix-tag">${tag}</span>${escapeHtml(ex.subject)}</div>
            <span class="time" style="margin:0; color:var(--gold);">${d}</span>
          </div>
          <div class="meta" style="font-size:12px;">type="${escapeHtml(ex.type || "Зачёт")}"${ex.room ? `  room=${escapeHtml(ex.room)}` : ""}  ${extras}</div>
          ${ex.note ? `<div class="meta" style="color:var(--text); margin-top:4px;"># ${escapeHtml(ex.note)}</div>` : ""}
          <div class="matrix-ascii">[${bar}] ${st.doneCount}/${st.topics.length} (${st.pct}%) · ${daysLeftLabel(ex.date)}</div>
        </div>`;
    }).join("");
    return `
      <div class="matrix-shell">
        <div class="matrix-bar">
          <span>~/session/exams</span>
          <span>${sorted.length} targets</span>
        </div>
        ${rows}
      </div>`;
  }

  // 6. МИНИМАЛИЗМ (и режим списка для Новогодней)
  return sorted.map(ex => {
    const st = _examStats(ex);
    const d = formatIsoDate(ex.date);
    const extras = [st.filesCount ? `Файлов: ${st.filesCount}` : "", st.notesCount ? `Заметок: ${st.notesCount}` : ""].filter(Boolean).join(" · ");
    return `
      <div class="card clickable" onclick="openExam('${ex.id}', false)">
        <div class="row">
          <div class="title">${escapeHtml(ex.subject)}</div>
          <span class="badge ${st.isUrgent ? "urgent" : ""}">${daysLeftLabel(ex.date)}</span>
        </div>
        <div class="meta">${escapeHtml(ex.type || "Зачёт")} · ${d}${ex.room ? ` · ауд. ${escapeHtml(ex.room)}` : ""}</div>
        ${ex.note ? `<div class="ex-note-inline">${escapeHtml(ex.note)}</div>` : ""}
        <div class="ex-prog-bar"><div class="ex-prog-fill ${st.allDone ? "done" : ""}" style="width:${st.pct}%;"></div></div>
        <div class="ex-meta-row">
          <span>Выучено тем: ${st.doneCount} из ${st.topics.length}</span>
          <span>${extras}</span>
        </div>
      </div>`;
  }).join("");
}

function _examWeekdayShort(iso) {
  if (!iso || !iso.includes("-")) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const wd = (dt.getDay() + 6) % 7;
  return ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"][wd] || "";
}

function _daysBetweenIso(isoA, isoB) {
  if (!isoA || !isoB) return null;
  const [y1, m1, d1] = isoA.split("-").map(Number);
  const [y2, m2, d2] = isoB.split("-").map(Number);
  return Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / 86400000);
}

function renderSessionSchedule(sorted) {
  if (!sorted.length) {
    return `<div class="card">Экзаменов в расписании сессии пока нет.</div>`;
  }
  const nearest = sorted.find(ex => { const d = daysUntil(ex.date); return d !== null && d >= 0; });
  const firstD = formatIsoDate(sorted[0].date);
  const lastD = formatIsoDate(sorted[sorted.length - 1].date);
  let totalT = 0, doneT = 0;
  sorted.forEach(ex => {
    const st = _examStats(ex);
    totalT += st.topics.length;
    doneT += st.doneCount;
  });

  const headerHtml = `
    <div class="sess-header-card">
      <div class="row">
        <div class="title">Зимняя сессия · 20ибф.11</div>
        <span class="badge">${sorted.length} ${pluralize(sorted.length, "экзамен", "экзамена", "экзаменов")}</span>
      </div>
      <div class="sess-header-meta">
        <span>Период: <strong>11.01 — 30.01.2027</strong></span>
        ${nearest ? `<span>Ближайший: <strong>${daysLeftLabel(nearest.date)}</strong></span>` : `<span><strong>Сессия завершена</strong></span>`}
        ${totalT ? `<span>Выучено тем: <strong>${doneT}/${totalT}</strong></span>` : ""}
      </div>
    </div>`;

  const cardsHtml = sorted.map((ex, idx) => {
    const st = _examStats(ex);
    const dp = _examDateParts(ex.date);
    const wd = _examWeekdayShort(ex.date);
    const cls = st.allDone ? "done" : (st.isUrgent ? "urgent" : "");
    const extras = [st.filesCount ? `Файлов: ${st.filesCount}` : "", st.notesCount ? `Заметок: ${st.notesCount}` : ""].filter(Boolean).join(" · ");

    let gapHtml = "";
    if (idx > 0) {
      const gap = _daysBetweenIso(sorted[idx - 1].date, ex.date);
      if (gap !== null && gap > 0) {
        gapHtml = `<div class="sess-gap-line">${gap} ${pluralize(gap, "день", "дня", "дней")} на подготовку</div>`;
      }
    }

    return `
      ${gapHtml}
      <div class="sess-exam-card ${cls}" onclick="openExam('${ex.id}', false)">
        <div class="sess-date-col">
          <div class="sess-date-wd">${wd}</div>
          <div class="sess-date-day">${dp.day}</div>
          <div class="sess-date-mon">${dp.mon}</div>
        </div>
        <div style="flex:1; min-width:0;">
          <div class="row" style="align-items:flex-start;">
            <div class="title" style="flex:1; min-width:0;">${escapeHtml(ex.subject)}</div>
            <span class="badge ${st.isUrgent ? "urgent" : ""}">${daysLeftLabel(ex.date)}</span>
          </div>
          ${ex.teacher ? `<div class="sess-teacher-line">${escapeHtml(ex.teacher)}</div>` : ""}
          <div class="sess-room-row">
            ${ex.room ? `<span>Ауд. <strong>${escapeHtml(ex.room)}</strong></span>` : ""}
            ${ex.time ? `<span>· ${escapeHtml(ex.time)}</span>` : ""}
            ${extras ? `<span>· ${extras}</span>` : ""}
          </div>
          ${ex.note ? `<div class="ex-note-inline">${escapeHtml(ex.note)}</div>` : ""}
          ${st.topics.length ? `
            <div class="ex-prog-bar"><div class="ex-prog-fill ${st.allDone ? "done" : ""}" style="width:${st.pct}%;"></div></div>
            <div class="ex-meta-row"><span>Тем выучено: ${st.doneCount} из ${st.topics.length} (${st.pct}%)</span><span></span></div>
          ` : ""}
        </div>
      </div>`;
  }).join("");

  return headerHtml + cardsHtml;
}

function renderExams() {
  document.getElementById("btn-add-exam").classList.toggle("hidden", !isAdmin());
  const layer = document.getElementById("baubles-layer");
  const bgWrap = document.getElementById("scene-bg-wrap");
  const emptyCard = document.getElementById("tree-empty");
  const cardsWrap = document.getElementById("exams-cards-wrap");

  const creditItems = EXAMS.filter(e => !e.is_session).sort((a, b) => a.date.localeCompare(b.date));
  const realSessionItems = EXAMS.filter(e => e.is_session).sort((a, b) => a.date.localeCompare(b.date));
  const sessionItems = realSessionItems.length ? realSessionItems : FALLBACK_SESSION_EXAMS;

  const credBtn = document.getElementById("exsub-credits");
  const sessBtn = document.getElementById("exsub-session");
  if (credBtn) credBtn.textContent = creditItems.length ? `Зачёты (${creditItems.length})` : "Зачёты";
  if (sessBtn) sessBtn.textContent = sessionItems.length ? `Сессия (${sessionItems.length})` : "Сессия";

  if (activeExamSub === "session") {
    cardsWrap.innerHTML = renderSessionSchedule(sessionItems);
    if (bgWrap) bgWrap.innerHTML = "";
    layer.innerHTML = "";
    emptyCard.classList.add("hidden");
    return;
  }

  const sorted = creditItems;
  cardsWrap.innerHTML = renderThemedExamsList(sorted);

  if (currentTheme !== "newyear") {
    if (bgWrap) bgWrap.innerHTML = "";
    layer.innerHTML = "";
    emptyCard.classList.add("hidden");
    return;
  }

  const coords = getSceneCoordinates("newyear", sorted.length);
  if (bgWrap) bgWrap.innerHTML = getSceneBgSvg("newyear");

  if (!sorted.length) {
    layer.innerHTML = "";
    emptyCard.classList.remove("hidden");
    return;
  }
  emptyCard.classList.add("hidden");

  layer.innerHTML = sorted.map((ex, i) => {
    const st = _examStats(ex);
    const dShort = formatIsoDate(ex.date);
    const pos = coords[i];
    const delay = ((i * 0.45) % 2.5).toFixed(2);
    const marks = `${st.filesCount ? "📎" : ""}${st.notesCount ? "📝" : ""}`;
    const shortName = escapeHtml(shortSubjectName(ex.subject));
    const bTheme = st.allDone ? BAUBLE_THEMES[5] : BAUBLE_THEMES[i % (BAUBLE_THEMES.length - 1)];

    return `
      <div class="bauble ${st.isUrgent ? "urgent" : ""}"
           style="left: ${pos.x}%; top: ${pos.y}%; animation-delay: -${delay}s;"
           data-color="${bTheme.shard}"
           onclick="triggerBauble('${ex.id}', this)">
        <div class="bauble-cap"></div>
        <div class="bauble-sphere" style="background: ${bTheme.grad};">
          <div class="bauble-date">${dShort}</div>
          <div class="bauble-prog">${st.doneCount}/${st.topics.length}${marks ? " " + marks : ""}</div>
        </div>
        <div class="bauble-tag">${shortName}</div>
      </div>`;
  }).join("");
}

function triggerSceneExam(examId, el, theme) {
  if (isShattering) return;
  isShattering = true;
  try { tg?.HapticFeedback?.impactOccurred("medium"); } catch (_) {}

  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const color = el.dataset.color || "#38bdf8";

  el.classList.add("shattered-hidden");
  spawnShatterFX(cx, cy, color);
  setTimeout(() => {
    try { tg?.HapticFeedback?.notificationOccurred("success"); } catch (_) {}
    openExam(examId, true);
    isShattering = false;
  }, 190);
}

function spawnShatterFX(x, y, color) {
  const fxLayer = document.getElementById("fx-layer");
  const flash = document.createElement("div");
  flash.className = "impact-flash";
  flash.style.left = `${x}px`;
  flash.style.top = `${y}px`;
  fxLayer.appendChild(flash);
  setTimeout(() => flash.remove(), 480);

  const shardShapes = [
    "polygon(50% 0%, 100% 100%, 0% 85%)",
    "polygon(15% 0%, 100% 45%, 45% 100%, 0% 60%)",
    "polygon(0% 10%, 95% 0%, 60% 100%)",
    "polygon(30% 0%, 100% 30%, 70% 100%, 0% 70%)"
  ];

  for (let i = 0; i < 24; i++) {
    const shard = document.createElement("div");
    shard.className = "shard";
    const size = 7 + Math.random() * 11;
    const isSparkle = i % 4 === 0;
    shard.style.width = `${isSparkle ? 5 : size}px`;
    shard.style.height = `${isSparkle ? 5 : size}px`;
    shard.style.left = `${x}px`;
    shard.style.top = `${y}px`;
    if (isSparkle) {
      shard.style.borderRadius = "50%";
      shard.style.background = "#fde68a";
    } else {
      shard.style.clipPath = shardShapes[i % shardShapes.length];
      shard.style.background = i % 3 === 0 ? "linear-gradient(135deg, #ffffff, rgba(255,255,255,0.4))" : color;
    }
    fxLayer.appendChild(shard);

    const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.4;
    const dist = 45 + Math.random() * 115;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 25 + Math.random() * 65;
    const rot = (Math.random() - 0.5) * 720;

    shard.animate([
      { transform: "translate(-50%, -50%) scale(1) rotate(0deg)", opacity: 1 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.25) rotate(${rot}deg)`, opacity: 0 }
    ], { duration: 520 + Math.random() * 220, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" });
    setTimeout(() => shard.remove(), 760);
  }
}

function triggerBauble(examId, el) {
  if (isShattering) return;
  isShattering = true;
  try { tg?.HapticFeedback?.impactOccurred("medium"); } catch (_) {}

  const rect = el.getBoundingClientRect();
  const startX = rect.left + rect.width / 2;
  const startY = rect.top + rect.height / 2;
  const shardColor = el.dataset.color || "#e11d48";

  const clone = el.cloneNode(true);
  clone.style.position = "fixed";
  clone.style.left = `${startX}px`;
  clone.style.top = `${startY}px`;
  clone.style.margin = "0";
  clone.style.animation = "none";
  clone.style.zIndex = "26";
  clone.style.pointerEvents = "none";
  document.getElementById("fx-layer").appendChild(clone);
  el.classList.add("shattered-hidden");

  const impactY = Math.min(window.innerHeight - 95, Math.max(startY + 130, window.innerHeight * 0.78));
  const fallDist = impactY - startY;
  const spin = (Math.random() > 0.5 ? 1 : -1) * (25 + Math.random() * 25);

  const anim = clone.animate([
    { transform: "translate(-50%, -50%) rotate(0deg) scale(1)" },
    { transform: `translate(-50%, calc(-50% + ${fallDist}px)) rotate(${spin}deg) scale(1.06)` }
  ], { duration: 360, easing: "cubic-bezier(0.55, 0.055, 0.675, 0.19)", fill: "forwards" });

  anim.onfinish = () => {
    clone.remove();
    try { tg?.HapticFeedback?.notificationOccurred("success"); } catch (_) {}
    spawnShatterFX(startX, impactY, shardColor);
    openExam(examId, true);
    isShattering = false;
  };
}

function openExam(id, withPop = false) {
  const ex = EXAMS.find(e => e.id === id) || FALLBACK_SESSION_EXAMS.find(e => e.id === id);
  if (!ex) return;
  openedExamId = id;
  document.getElementById("modal-title").textContent = ex.subject;
  const d = ex.date.split("-").reverse().join(".");
  const metaParts = [ex.type || "Зачёт", `${d}${ex.time ? ` ${ex.time}` : ""}`];
  if (ex.room) metaParts.push(`ауд. ${ex.room}`);
  if (ex.teacher) metaParts.push(ex.teacher);
  document.getElementById("modal-meta").textContent = metaParts.join(" · ");
  document.getElementById("exam-admin-bar").classList.toggle("hidden", !isAdmin() || Boolean(ex._preview));

  const exNoteEl = document.getElementById("modal-exam-note");
  if (ex.note) {
    exNoteEl.textContent = `📌 ${ex.note}`;
    exNoteEl.classList.remove("hidden");
  } else {
    exNoteEl.classList.add("hidden");
  }

  const files = ex.files || [];
  document.getElementById("modal-files-wrap").classList.toggle("hidden", files.length === 0);
  document.getElementById("modal-files").innerHTML = files.map(f => `
    <button class="secondary-btn" style="display:flex; justify-content:space-between; align-items:center; width:100%; text-align:left;"
            onclick="openAttachedFile('${escapeAttr(f.stored)}', '${escapeAttr(f.name)}')">
      <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${fileTypeIcon(f.name)} ${escapeHtml(f.name)}</span>
      <span style="font-size:11px; opacity:0.75; margin-left:8px; flex-shrink:0;">${formatBytes(f.size)} ↗</span>
    </button>
  `).join("");

  const topics = ex.topics || [];
  document.getElementById("modal-topics").innerHTML = topics.length
    ? topics.map((topic, idx) => {
        const key = `ex_${ex.id}_${idx}`;
        const checked = !!storage[key];
        return `
          <label class="check-item">
            <input type="checkbox" ${checked ? "checked" : ""} onchange="toggleTopic('${key}', '${ex.id}', this.checked)" />
            <span class="${checked ? "done-text" : ""}">${escapeHtml(topic)}</span>
          </label>
        `;
      }).join("")
    : `<div class="meta">Список тем пока пуст.</div>`;

  renderExamNotesList(ex);
  document.getElementById("exam-note-input").value = "";

  const card = document.getElementById("exam-modal-card");
  card.classList.remove("pop-out");
  if (withPop) { void card.offsetWidth; card.classList.add("pop-out"); }
  document.getElementById("exam-modal").classList.add("open");
}

function renderExamNotesList(ex) {
  const box = document.getElementById("exam-notes-list");
  const notes = ex.notes || [];
  if (!notes.length) {
    box.innerHTML = `<div class="meta" style="margin-top:0;">Заметок от группы пока нет — добавь первую ниже.</div>`;
    return;
  }
  const admin = isAdmin();
  box.innerHTML = notes.map(nt => {
    const canDel = admin || (CURRENT_USER_ID && Number(nt.author_id) === Number(CURRENT_USER_ID));
    return `
      <div class="ld-note-row">
        <div class="row" style="align-items:flex-start;">
          <div style="flex:1; min-width:0;">
            <div style="font-size:13px;">${escapeHtml(nt.text)}</div>
            <div style="font-size:11px; color:var(--hint); margin-top:2px;">
              👤 ${escapeHtml(nt.author_name || "Студент")}${nt.created_at ? ` · ${escapeHtml(nt.created_at)}` : ""}
            </div>
          </div>
          ${canDel ? `<button class="del-mini" onclick="deleteExamNote('${ex.id}', '${nt.id}')">🗑</button>` : ""}
        </div>
      </div>
    `;
  }).join("");
}

async function addExamNote() {
  if (!openedExamId) return;
  const inp = document.getElementById("exam-note-input");
  const text = inp.value.trim();
  if (!text) { showToast("Напиши текст заметки"); return; }
  showToast("Добавляю заметку...");
  const data = await api("/api/exams", { action: "add_note", exam_id: openedExamId, text });
  if (!data) return;
  EXAMS = data.exams || [];
  inp.value = "";
  openExam(openedExamId, false);
  renderExams();
  showToast("Заметка к зачёту добавлена ✓");
}

async function deleteExamNote(examId, noteId) {
  if (!(await confirmAction("Точно удалить эту заметку к зачёту?"))) return;
  const data = await api("/api/exams", { action: "delete_note", exam_id: examId, note_id: noteId });
  if (!data) return;
  EXAMS = data.exams || [];
  openExam(examId, false);
  renderExams();
  showToast("Заметка удалена");
}

function toggleTopic(key, examId, val) {
  haptic(val ? "success" : "light");
  storage[key] = val; saveState(); openExam(examId, false); renderExams();
}

function renderEditorFiles() {
  document.getElementById("ex-edit-files-list").innerHTML = editingExamFiles.map((f, idx) => `
    <div class="row" style="background:var(--surface-2); border:1px solid var(--border); border-radius:8px; padding:6px 10px;">
      <span style="font-size:13px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${fileTypeIcon(f.name)} ${escapeHtml(f.name)}</span>
      <button type="button" class="del-mini" onclick="removeEditorFile(${idx})">✕</button>
    </div>
  `).join("");
}

function removeEditorFile(idx) {
  editingExamFiles.splice(idx, 1);
  renderEditorFiles();
}

async function handleExamFileUpload(input) {
  const selected = Array.from(input.files || []);
  if (!selected.length) return;
  for (const file of selected) {
    showToast(`Загружаю ${file.name}...`);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(`${API_URL}/api/upload`, {
        method: "POST",
        headers: { "X-Telegram-Init-Data": tg?.initData || "" },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) { showToast(data.error || "Ошибка загрузки файла"); continue; }
      editingExamFiles.push(data.file);
      renderEditorFiles();
      showToast("Файл прикреплён ✓");
    } catch (_) {
      showToast("Ошибка сети при загрузке");
    }
  }
  input.value = "";
}

function openExamEditor(examId) {
  if (!isAdmin()) return;
  editingExamId = examId;
  const isEdit = Boolean(examId);
  const defaultSession = activeExamSub === "session";
  document.getElementById("exam-edit-heading").textContent = isEdit
    ? "Редактировать запись"
    : (defaultSession ? "Новый экзамен в сессию" : "Новый зачёт");
  document.getElementById("ex-inp-files").value = "";

  if (isEdit) {
    const ex = EXAMS.find(e => e.id === examId);
    if (!ex) return;
    populateSubjectSelect("ex", ex.subject || "", true);
    document.getElementById("ex-inp-type").value = ex.type || "Зачёт";
    document.getElementById("ex-inp-date").value = ex.date || "";
    document.getElementById("ex-inp-room").value = ex.room || "";
    document.getElementById("ex-inp-time").value = ex.time || "";
    document.getElementById("ex-inp-teacher").value = ex.teacher || "";
    document.getElementById("ex-inp-is-session").checked = Boolean(ex.is_session);
    document.getElementById("ex-inp-note").value = ex.note || "";
    document.getElementById("ex-inp-topics").value = (ex.topics || []).join("\n");
    editingExamFiles = [...(ex.files || [])];
  } else {
    populateSubjectSelect("ex", null, true);
    document.getElementById("ex-inp-type").value = defaultSession ? "Экзамен" : "Зачёт";
    document.getElementById("ex-inp-date").value = defaultSession ? "2027-01-13" : toLocalISO(new Date());
    document.getElementById("ex-inp-room").value = "";
    document.getElementById("ex-inp-time").value = "";
    document.getElementById("ex-inp-teacher").value = "";
    document.getElementById("ex-inp-is-session").checked = defaultSession;
    document.getElementById("ex-inp-note").value = "";
    document.getElementById("ex-inp-topics").value = "";
    editingExamFiles = [];
  }
  renderEditorFiles();
  document.getElementById("exam-edit-modal").classList.add("open");
}

function editCurrentExam() {
  closeModal("exam-modal");
  openExamEditor(openedExamId);
}

async function saveExamForm() {
  const subject = getSelectedSubject("ex");
  const type = document.getElementById("ex-inp-type").value;
  const dateVal = document.getElementById("ex-inp-date").value;
  const room = document.getElementById("ex-inp-room").value.trim();
  const timeVal = document.getElementById("ex-inp-time").value.trim();
  const teacher = document.getElementById("ex-inp-teacher").value.trim();
  const isSession = document.getElementById("ex-inp-is-session").checked;
  const note = document.getElementById("ex-inp-note").value.trim();
  const topics = document.getElementById("ex-inp-topics").value.split("\n").map(x => x.trim()).filter(Boolean);
  if (!subject || !dateVal) { showToast("Укажи предмет и дату"); return; }

  closeModal("exam-edit-modal");
  showToast("Сохраняю...");
  const data = await api("/api/exams", {
    action: editingExamId ? "edit" : "add",
    id: editingExamId,
    subject, type, date: dateVal, time: timeVal, room, teacher, is_session: isSession, note, topics,
    files: editingExamFiles
  });
  if (!data) return;
  EXAMS = data.exams || [];
  renderExams();
  haptic("success");
  showToast("Сохранено ✓");
}

async function deleteCurrentExam() {
  if (!openedExamId || !isAdmin()) return;
  if (!(await confirmAction("Точно удалить этот зачёт?"))) return;
  closeModal("exam-modal");
  showToast("Удаляю...");
  const data = await api("/api/exams", { action: "delete", id: openedExamId });
  if (!data) return;
  EXAMS = data.exams || [];
  renderExams();
  showToast("Зачёт удалён");
}

// ───────── Домашние задания (календарь + сортировка + бейджи срочности) ─────────
function toggleHideDoneHw() {
  hideDoneHw = !hideDoneHw;
  localStorage.setItem("study_hide_done_hw", hideDoneHw ? "1" : "0");
  renderHW();
}

function parseHwIso(item) {
  if (item.deadline_iso) return item.deadline_iso;
  const d = String(item.deadline || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  const m = d.match(/^(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?$/);
  if (m) {
    const now = new Date();
    const dd = String(m[1]).padStart(2, "0");
    const mm = String(m[2]).padStart(2, "0");
    const yy = m[3] ? (m[3].length === 2 ? `20${m[3]}` : m[3]) : String(now.getFullYear());
    return `${yy}-${mm}-${dd}`;
  }
  return "";
}

function renderHW() {
  const admin = isAdmin();
  document.getElementById("btn-batch-hw").classList.toggle("hidden", !admin);
  document.getElementById("btn-sync-moodle-hw").classList.toggle("hidden", !admin);
  const toggleBtn = document.getElementById("btn-toggle-done-hw");
  if (toggleBtn) toggleBtn.textContent = hideDoneHw ? "Показать все" : "Скрыть сделанные";

  const list = document.getElementById("hw-list");
  const sorted = [...HOMEWORK].sort((a, b) => {
    const doneA = storage[a.id] ? 1 : 0;
    const doneB = storage[b.id] ? 1 : 0;
    if (doneA !== doneB) return doneA - doneB;
    const keyA = `${parseHwIso(a) || "9999-99-99"} ${a.deadline_time || "23:59"}`;
    const keyB = `${parseHwIso(b) || "9999-99-99"} ${b.deadline_time || "23:59"}`;
    return keyA.localeCompare(keyB);
  });

  const visible = hideDoneHw ? sorted.filter(x => !storage[x.id]) : sorted;
  if (!visible.length) {
    list.innerHTML = `<div class="card">${HOMEWORK.length ? "Все задания выполнены 🎉" : "Домашних заданий пока нет 🎉"}</div>`;
    return;
  }

  const now = new Date();
  list.innerHTML = visible.map(item => {
    const checked = !!storage[item.id];
    const iso = parseHwIso(item);
    const diff = iso ? daysUntil(iso) : null;
    const dTime = item.deadline_time || "";
    let urgencyHtml = "";
    if (!checked && diff !== null) {
      if (diff < 0) {
        urgencyHtml = `<span class="badge urgent">Просрочено</span>`;
      } else if (diff === 0) {
        if (dTime) {
          const [hh, mm] = dTime.split(":").map(Number);
          const dueDt = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0);
          const leftMin = Math.round((dueDt - now) / 60000);
          if (leftMin < 0) urgencyHtml = `<span class="badge urgent">Просрочено</span>`;
          else if (leftMin < 180) {
            const lh = Math.floor(leftMin / 60);
            const lm = leftMin % 60;
            urgencyHtml = `<span class="badge urgent">Ещё ${lh ? `${lh} ч ` : ""}${lm} мин</span>`;
          } else {
            urgencyHtml = `<span class="badge urgent">Сегодня до ${dTime}</span>`;
          }
        } else {
          urgencyHtml = `<span class="badge urgent">Сегодня!</span>`;
        }
      } else if (diff === 1) {
        urgencyHtml = `<span class="badge warn">Завтра${dTime ? ` до ${dTime}` : ""}</span>`;
      }
    }
    const sourceBadge = item.source === "moodle"
      ? `<span class="slots-pill" style="margin-left:0;">Moodle</span>`
      : (item.source === "topic" ? `<span class="slots-pill" style="margin-left:0;">Топик</span>` : "");

    const files = Array.isArray(item.files) ? item.files : [];
    const imgFiles = files.filter(isImageFile);
    const docFiles = files.filter(f => !isImageFile(f));
    let filesHtml = "";
    if (files.length) {
      const thumbsHtml = imgFiles.length
        ? `<div class="hw-thumbs">${imgFiles.map((f, idx) => `
            <button type="button" class="hw-thumb" onclick="event.preventDefault();event.stopPropagation();openHwLightbox('${item.id}', ${idx})">
              <img src="${fileUrl(f.stored, f.name)}" loading="lazy" alt="" />
            </button>`).join("")}</div>`
        : "";
      const docsHtml = docFiles.map(f => `
        <button type="button" class="hw-file-chip" onclick="event.preventDefault();event.stopPropagation();openAttachedFile('${escapeAttr(f.stored)}', '${escapeAttr(f.name)}')">
          <span>${fileTypeIcon(f.name)}</span>
          <span class="hw-file-chip-name">${escapeHtml(f.name)}</span>
          ${f.size ? `<span class="hw-file-chip-size">${formatBytes(f.size)}</span>` : ""}
        </button>`).join("");
      filesHtml = `<div class="hw-files-wrap">${thumbsHtml}${docsHtml}</div>`;
    }

    const canEditHw = admin || !PROTECT_DELETE || (CURRENT_USER_ID && Number(item.author_id) === Number(CURRENT_USER_ID));
    return `
      <div class="card">
        <div class="row" style="align-items:flex-start;">
          <label class="check-item" style="border-bottom:none; padding:0; flex:1; min-width:0;">
            <input type="checkbox" data-task="${escapeAttr(String(item.id))}" ${checked ? "checked" : ""} onchange="toggleHW('${item.id}', this.checked)" />
            <div style="min-width:0; flex:1;">
              <div class="title ${checked ? "done-text" : ""}">${escapeHtml(item.subject)}</div>
              <div class="meta ${checked ? "done-text" : ""}">${escapeHtml(item.text)}</div>
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:6px;">
                <span class="time" style="margin:0;">Сдать до ${escapeHtml(item.deadline)}</span>
                ${urgencyHtml}
                ${sourceBadge}
              </div>
            </div>
          </label>
          ${canEditHw ? `
            <div class="mini-actions">
              <button class="edit-mini" onclick="openHwEditor('${item.id}')" title="Редактировать">✏️</button>
              <button class="del-mini" onclick="deleteHW('${item.id}')" title="Удалить">🗑</button>
            </div>` : ""}
        </div>
        ${filesHtml}
      </div>
    `;
  }).join("");
}

function toggleHW(id, val) { haptic(val ? "success" : "light"); storage[id] = val; saveState(); renderHW();
  if (typeof Studio !== 'undefined') { Studio.refresh(); Studio.completed(id,val); }
}

function saveMaterialPersonalNote() {
  if (!openedLectureId) return;
  const inp = document.getElementById("lec-personal-note-inp");
  if (!inp) return;
  const val = inp.value.trim();
  const key = `mat_note_${openedLectureId}`;
  if (val) storage[key] = val;
  else delete storage[key];
  saveState();
  renderLectures();
  haptic("success");
  showToast(val ? "Личная заметка сохранена ✓" : "Личная заметка очищена");
}

function setQuickHwDate(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  document.getElementById("hw-inp-deadline").value = toLocalISO(d);
}

function renderHwEditorFiles() {
  const box = document.getElementById("hw-edit-files-list");
  if (!box) return;
  if (!editingHwFiles.length) {
    box.innerHTML = "";
    return;
  }
  box.innerHTML = editingHwFiles.map((f, idx) => `
    <div class="material-file-row">
      <div class="material-file-btn" style="cursor:default;">
        <span class="material-file-name">${fileTypeIcon(f.name)} ${escapeHtml(f.name)}</span>
        ${f.size ? `<span class="material-file-size">${formatBytes(f.size)}</span>` : ""}
      </div>
      <button type="button" class="del-mini" onclick="removeHwEditorFile(${idx})">✕</button>
    </div>
  `).join("");
}

function removeHwEditorFile(idx) {
  editingHwFiles.splice(idx, 1);
  renderHwEditorFiles();
}

async function handleHwFileUpload(input) {
  const selected = Array.from(input.files || []);
  if (!selected.length) return;
  for (const file of selected) {
    if (editingHwFiles.length >= 15) { showToast("Максимум 15 файлов на одно ДЗ"); break; }
    showToast(`Загружаю ${file.name}...`);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(`${API_URL}/api/upload?scope=hw`, {
        method: "POST",
        headers: { "X-Telegram-Init-Data": tg?.initData || "" },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) { showToast(data.error || "Ошибка загрузки файла"); continue; }
      editingHwFiles.push(data.file);
      renderHwEditorFiles();
      showToast("Файл прикреплён ✓");
    } catch (_) {
      showToast("Ошибка сети при загрузке");
    }
  }
  input.value = "";
}

function openHwEditor(hwId) {
  editingHwId = hwId;
  const isEdit = Boolean(hwId);
  document.getElementById("hw-modal-heading").textContent = isEdit ? "Редактировать ДЗ" : "Новое домашнее задание";
  const fileInp = document.getElementById("hw-inp-files");
  if (fileInp) fileInp.value = "";

  if (isEdit) {
    const item = HOMEWORK.find(h => h.id === hwId);
    if (!item) return;
    populateSubjectSelect("hw", item.subject, false);
    document.getElementById("hw-inp-deadline").value = parseHwIso(item) || toLocalISO(new Date(Date.now() + 86400000));
    document.getElementById("hw-inp-deadline-time").value = item.deadline_time || "";
    document.getElementById("hw-inp-text").value = item.text || "";
    editingHwFiles = [...(item.files || [])];
  } else {
    populateSubjectSelect("hw", null, false);
    setQuickHwDate(1);
    document.getElementById("hw-inp-deadline-time").value = "";
    document.getElementById("hw-inp-text").value = "";
    editingHwFiles = [];
  }
  renderHwEditorFiles();
  document.getElementById("hw-modal").classList.add("open");
}

async function saveHwForm() {
  const subject = getSelectedSubject("hw");
  const deadline = document.getElementById("hw-inp-deadline").value.trim();
  const deadlineTime = document.getElementById("hw-inp-deadline-time").value.trim();
  const text = document.getElementById("hw-inp-text").value.trim();
  if (!subject || (!text && !editingHwFiles.length)) { showToast("Заполни предмет и текст (или прикрепи файл)"); return; }

  closeModal("hw-modal");
  showToast("Сохраняю ДЗ...");
  const data = await api("/api/hw", {
    action: editingHwId ? "edit" : "add",
    id: editingHwId,
    subject,
    deadline: deadline || "скоро",
    deadline_time: deadlineTime,
    text,
    files: editingHwFiles
  });
  if (!data) return;
  HOMEWORK = data.homework || [];
  if (data.hw_logs) HW_LOGS = data.hw_logs;
  renderHW();
  renderSettings();
  showToast("ДЗ сохранено ✓");
}

function addBatchHwRow() {
  const box = document.getElementById("batch-hw-rows");
  const subjects = getAllSubjects(false);
  const tomorrow = toLocalISO(new Date(Date.now() + 86400000));
  const options = subjects.map(s => `<option value="${escapeAttr(s)}">${escapeHtml(s)}</option>`).join("");

  const div = document.createElement("div");
  div.className = "batch-row";
  div.innerHTML = `
    <div class="row" style="margin-bottom:6px;">
      <select class="b-subj" style="flex:2; padding:8px; border-radius:8px; border:1px solid var(--border); background:var(--bg); color:var(--text); font-size:13px;">
        ${options}
      </select>
      <input class="b-date" type="date" value="${tomorrow}"
             style="flex:1.2; padding:7px; border-radius:8px; border:1px solid var(--border); background:var(--bg); color:var(--text); font-size:12px;" />
      <button type="button" class="del-mini" onclick="this.closest('.batch-row').remove()">✕</button>
    </div>
    <input class="b-text" type="text" placeholder="Текст задания..."
           style="width:100%; padding:8px 10px; border-radius:8px; border:1px solid var(--border); background:var(--bg); color:var(--text); font-size:13px;" />
  `;
  box.appendChild(div);
}

function openBatchHwModal() {
  if (!isAdmin()) return;
  document.getElementById("batch-hw-rows").innerHTML = "";
  addBatchHwRow(); addBatchHwRow(); addBatchHwRow();
  document.getElementById("batch-hw-modal").classList.add("open");
}

async function saveBatchHw() {
  const rows = Array.from(document.querySelectorAll("#batch-hw-rows .batch-row"));
  const items = rows.map(r => ({
    subject: r.querySelector(".b-subj").value.trim(),
    deadline: r.querySelector(".b-date").value.trim(),
    text: r.querySelector(".b-text").value.trim()
  })).filter(x => x.subject && x.text);

  if (!items.length) { showToast("Заполни хотя бы одну строку"); return; }

  closeModal("batch-hw-modal");
  showToast(`Сохраняю (${items.length})...`);
  const data = await api("/api/hw", { action: "batch_add", items });
  if (!data) return;
  HOMEWORK = data.homework || [];
  if (data.hw_logs) HW_LOGS = data.hw_logs;
  renderHW();
  renderSettings();
  showToast(`Добавлено заданий: ${items.length} ✓`);
}

async function deleteHW(id) {
  if (!(await confirmAction("Точно удалить это домашнее задание?"))) return;
  showToast("Удаляю...");
  const data = await api("/api/hw", { action: "delete", id });
  if (!data) return;
  HOMEWORK = data.homework || [];
  if (data.hw_logs) HW_LOGS = data.hw_logs;
  renderHW();
  renderSettings();
  showToast("ДЗ удалено");
}

// ───────── Вкладка ГРУППА: Преподаватели, список группы, объявления, доклады, бригады ─────────
function switchGroupSub(sub, btn) {
  haptic("select");
  ["teachers", "roster", "ann", "topics", "teams"].forEach(s => {
    const el = document.getElementById(`group-${s}`);
    if (el) el.classList.toggle("hidden", s !== sub);
  });
  document.querySelectorAll("#view-group .pill").forEach(p => p.classList.remove("active"));
  if (btn) btn.classList.add("active");
  if (sub === "roster") loadGroupRoster();
  if (typeof Studio !== "undefined") Studio.refresh();
}

let GROUP_ROSTER_DATA = null;

function renderGroupRoster() {
  const box = document.getElementById("group-roster-list");
  if (!box || !Array.isArray(GROUP_ROSTER_DATA)) return;
  const q = (document.getElementById("roster-search")?.value || "").trim().toLowerCase();

  const cards = [];
  for (const group of GROUP_ROSTER_DATA) {
    const allMembers = Array.isArray(group.members) ? group.members : [];
    const gName = String(group.name || "");
    const groupMatches = q && gName.toLowerCase().includes(q);
    const indexed = allMembers
      .map((person, idx) => ({ num: idx + 1, name: String(person || "") }))
      .filter(it => !q || groupMatches || it.name.toLowerCase().includes(q));
    if (!indexed.length) continue;

    const countLbl = q && indexed.length !== allMembers.length
      ? `${indexed.length} из ${allMembers.length}`
      : `${allMembers.length} чел.`;

    cards.push(`
      <div class="card roster-card">
        <div class="roster-head">
          <div class="title">Группа ${escapeHtml(gName)}</div>
          <span class="roster-count">${countLbl}</span>
        </div>
        <div class="roster-list">
          ${indexed.map(it => `
            <div class="roster-row">
              <span class="roster-num">${String(it.num).padStart(2, "0")}</span>
              <span class="roster-name">${escapeHtml(it.name)}</span>
            </div>
          `).join("")}
        </div>
      </div>
    `);
  }

  if (!cards.length) {
    box.innerHTML = `<div class="card"><div class="meta" style="margin-top:0;">${q ? "По этому запросу никого не найдено." : "Список группы пока не загружен на сервер."}</div></div>`;
    return;
  }
  box.innerHTML = cards.join("");
}

async function loadGroupRoster() {
  const box = document.getElementById("group-roster-list");
  if (!box) return;
  if (!tg?.initData) {
    box.textContent = "Список доступен участникам группы внутри Telegram.";
    return;
  }
  if (Array.isArray(GROUP_ROSTER_DATA) && GROUP_ROSTER_DATA.length) {
    renderGroupRoster();
    return;
  }
  box.innerHTML = `<div class="card"><div class="meta" style="margin-top:0;">Загружаю список группы…</div></div>`;
  try {
    const res = await fetch(`${API_URL}/api/group_roster`, {
      headers: {"X-Telegram-Init-Data": tg.initData}, cache: "no-store"
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    GROUP_ROSTER_DATA = Array.isArray(data.groups) ? data.groups : [];
    renderGroupRoster();
  } catch {
    box.innerHTML = `<div class="card"><div class="meta" style="margin-top:0;">Не удалось получить приватный список группы.</div></div>`;
  }
}

function isAnnReadByMe(ann) {
  const uid = Number(CURRENT_USER_ID || 0);
  const localKey = `ann_read_${ann.id}`;
  if (storage[localKey]) return true;
  if (!uid) return false;
  return (ann.readers || []).some(r => Number(r.id) === uid);
}

function renderAnnouncements() {
  const admin = isAdmin();
  const addBtn = document.getElementById("btn-add-ann");
  if (addBtn) addBtn.classList.toggle("hidden", !admin);

  const unreadList = ANNOUNCEMENTS.filter(a => !isAnnReadByMe(a));
  const badge = document.getElementById("ann-unread-badge");
  if (badge) {
    badge.classList.toggle("hidden", !unreadList.length);
    badge.textContent = String(unreadList.length);
  }

  // Компактный баннер на вкладке «Пары» для самого свежего непрочитанного объявления
  const banner = document.getElementById("unread-ann-banner");
  if (banner) {
    const latest = unreadList[0];
    if (latest) {
      banner.classList.remove("hidden");
      banner.innerHTML = `
        <div class="row" style="align-items:flex-start;">
          <div style="flex:1; min-width:0;">
            <div class="time" style="margin-bottom:3px; color:var(--accent);">Объявление · ${escapeHtml(latest.created_at || "")}</div>
            <div class="title">${escapeHtml(latest.title)}</div>
            ${latest.text ? `<div class="meta" style="color:var(--text);">${escapeHtml(latest.text)}</div>` : ""}
          </div>
          <button class="secondary-btn" style="flex-shrink:0;" onclick="markAnnouncementRead('${latest.id}')">Прочитал</button>
        </div>
      `;
    } else {
      banner.classList.add("hidden");
    }
  }

  // Отложенные объявления (видны только админам)
  const schedWrap = document.getElementById("scheduled-ann-wrap");
  if (schedWrap) {
    if (admin && SCHEDULED_ANN.length) {
      schedWrap.innerHTML = SCHEDULED_ANN.map(sa => `
        <div class="sched-ann-card">
          <div class="row" style="align-items:flex-start;">
            <div style="flex:1; min-width:0;">
              <div class="time" style="color:var(--accent);">Запланировано на ${escapeHtml(sa.send_at_disp || sa.send_at)}</div>
              <div class="title">${escapeHtml(sa.title)}</div>
              ${sa.text ? `<div class="meta">${escapeHtml(sa.text)}</div>` : ""}
            </div>
            <div class="mini-actions">
              <button class="secondary-btn" style="padding:4px 8px; font-size:11px;" onclick="publishScheduledAnnNow('${sa.id}')">Сейчас</button>
              <button class="del-mini" onclick="deleteScheduledAnn('${sa.id}')">✕</button>
            </div>
          </div>
        </div>
      `).join("");
    } else {
      schedWrap.innerHTML = "";
    }
  }

  const box = document.getElementById("ann-list");
  if (!box) return;
  if (!ANNOUNCEMENTS.length) {
    box.innerHTML = `<div class="card">Объявлений пока нет.</div>`;
    return;
  }

  box.innerHTML = ANNOUNCEMENTS.map(ann => {
    const read = isAnnReadByMe(ann);
    const readers = ann.readers || [];
    const readersHtml = readers.length
      ? readers.map(r => `<span class="ann-reader-chip">${escapeHtml(r.name)}${r.at ? ` · ${escapeHtml(r.at)}` : ""}</span>`).join("")
      : `<span class="meta">Пока никто не отметился</span>`;
    return `
      <div class="ann-card ${read ? "" : "unread"}">
        <div class="row" style="align-items:flex-start;">
          <div style="flex:1; min-width:0;">
            <div class="time">${escapeHtml(ann.created_at || "")}${ann.author_name ? ` · ${escapeHtml(ann.author_name.split(" (")[0])}` : ""}</div>
            <div class="title">${escapeHtml(ann.title)}</div>
          </div>
          <div class="mini-actions">
            ${read
              ? `<span class="badge">Прочитано ✓</span>`
              : `<button class="secondary-btn" style="padding:5px 10px; font-size:12px;" onclick="markAnnouncementRead('${ann.id}')">Прочитал</button>`}
            ${admin ? `<button class="del-mini" onclick="deleteAnnouncement('${ann.id}')">🗑</button>` : ""}
          </div>
        </div>
        ${ann.text ? `<div class="meta" style="color:var(--text); margin-top:6px;">${escapeHtml(ann.text)}</div>` : ""}
        <div class="ann-readers-box">
          <div class="row">
            <span>Прочитали: <strong>${readers.length}</strong></span>
            ${admin ? `<button type="button" class="date-quick-btn" onclick="toggleAnnReaders('${ann.id}')">Кто прочитал</button>` : ""}
          </div>
          ${admin ? `<div id="ann-readers-${ann.id}" class="hidden" style="margin-top:6px;">${readersHtml}</div>` : ""}
        </div>
      </div>
    `;
  }).join("");
}

function toggleAnnReaders(id) {
  haptic("select");
  const el = document.getElementById(`ann-readers-${id}`);
  if (el) el.classList.toggle("hidden");
}

async function markAnnouncementRead(id) {
  haptic("success");
  storage[`ann_read_${id}`] = true;
  saveState();
  renderAnnouncements();
  const data = await api("/api/announcements", { action: "read", id });
  if (data && data.announcements) {
    ANNOUNCEMENTS = data.announcements;
    renderAnnouncements();
  }
}

function toggleAnnScheduleFields() {
  const isSched = document.getElementById("ann-inp-is-sched")?.checked;
  const wrap = document.getElementById("ann-sched-fields");
  const btn = document.getElementById("ann-submit-btn");
  if (wrap) wrap.classList.toggle("hidden", !isSched);
  if (btn) btn.textContent = isSched ? "Запланировать" : "Опубликовать";
}

function openAnnouncementModal() {
  if (!isAdmin()) return;
  haptic("light");
  document.getElementById("ann-inp-title").value = "";
  document.getElementById("ann-inp-text").value = "";
  document.getElementById("ann-inp-notify").checked = true;
  document.getElementById("ann-inp-is-sched").checked = false;
  const tmr = new Date(Date.now() + 86400000);
  document.getElementById("ann-inp-sched-date").value = toLocalISO(tmr);
  document.getElementById("ann-inp-sched-time").value = "08:30";
  toggleAnnScheduleFields();
  document.getElementById("ann-add-modal").classList.add("open");
}

async function saveAnnouncementForm() {
  const title = document.getElementById("ann-inp-title").value.trim();
  const text = document.getElementById("ann-inp-text").value.trim();
  const notify = document.getElementById("ann-inp-notify").checked;
  const isSched = document.getElementById("ann-inp-is-sched").checked;
  let sendAt = "";
  if (isSched) {
    const d = document.getElementById("ann-inp-sched-date").value;
    const t = document.getElementById("ann-inp-sched-time").value;
    if (!d || !t) {
      haptic("warning");
      showToast("Укажи дату и время отложенной отправки");
      return;
    }
    sendAt = `${d} ${t}`;
  }
  if (!title && !text) {
    haptic("warning");
    showToast("Напиши заголовок или текст");
    return;
  }
  closeModal("ann-add-modal");
  showToast(sendAt ? "Планирую объявление..." : "Публикую объявление...");
  const data = await api("/api/announcements", { action: "add", title, text, notify, send_at: sendAt });
  if (!data) return;
  ANNOUNCEMENTS = data.announcements || [];
  if (data.scheduled_announcements) SCHEDULED_ANN = data.scheduled_announcements;
  renderAnnouncements();
  haptic("success");
  showToast(data.scheduled ? "Объявление запланировано ✓" : "Объявление опубликовано ✓");
}

async function publishScheduledAnnNow(id) {
  if (!isAdmin()) return;
  if (!(await confirmAction("Опубликовать это объявление прямо сейчас?"))) return;
  const data = await api("/api/announcements", { action: "publish_scheduled_now", id });
  if (!data) return;
  ANNOUNCEMENTS = data.announcements || [];
  SCHEDULED_ANN = data.scheduled_announcements || [];
  renderAnnouncements();
  haptic("success");
  showToast("Опубликовано ✓");
}

async function deleteScheduledAnn(id) {
  if (!isAdmin()) return;
  if (!(await confirmAction("Отменить это отложенное объявление?"))) return;
  const data = await api("/api/announcements", { action: "delete_scheduled", id });
  if (!data) return;
  SCHEDULED_ANN = data.scheduled_announcements || [];
  renderAnnouncements();
  haptic("light");
  showToast("Отменено");
}

async function deleteAnnouncement(id) {
  if (!isAdmin()) return;
  if (!(await confirmAction("Удалить это объявление?"))) return;
  const data = await api("/api/announcements", { action: "delete", id });
  if (!data) return;
  ANNOUNCEMENTS = data.announcements || [];
  renderAnnouncements();
  haptic("light");
  showToast("Объявление удалено");
}

function renderTeachers() {
  const admin = isAdmin();
  document.getElementById("btn-add-teacher").classList.toggle("hidden", !admin);
  const box = document.getElementById("teachers-list");
  if (!TEACHERS.length) {
    box.innerHTML = `<div class="card">Карточек преподавателей пока нет.</div>`;
    return;
  }
  box.innerHTML = TEACHERS.map(t => `
    <div class="card">
      <div class="row" style="align-items:flex-start;">
        <div>
          <div class="time">${escapeHtml(t.subject)}</div>
          <div class="title">${escapeHtml(t.name)}</div>
        </div>
        ${admin ? `
          <div class="mini-actions">
            <button class="edit-mini" onclick="openTeacherEditor('${t.id}')">✏️</button>
            <button class="del-mini" onclick="deleteTeacher('${t.id}')">🗑</button>
          </div>
        ` : ""}
      </div>
      ${t.contacts ? `<div class="meta">📞 ${escapeHtml(t.contacts)}</div>` : ""}
      ${t.consultations ? `<div class="meta">🕒 Консультации: ${escapeHtml(t.consultations)}</div>` : ""}
      ${t.requirements ? `<div class="meta" style="margin-top:8px; color:var(--text);">📌 ${escapeHtml(t.requirements)}</div>` : ""}
    </div>
  `).join("");
}

function openTeacherEditor(teacherId) {
  if (!isAdmin()) return;
  editingTeacherId = teacherId;
  const isEdit = Boolean(teacherId);
  document.getElementById("tch-modal-heading").textContent = isEdit ? "Редактировать преподавателя" : "Новый преподаватель";

  if (isEdit) {
    const t = TEACHERS.find(x => x.id === teacherId);
    if (!t) return;
    populateSubjectSelect("tch", t.subject, true);
    document.getElementById("tch-inp-name").value = t.name || "";
    document.getElementById("tch-inp-contacts").value = t.contacts || "";
    document.getElementById("tch-inp-consult").value = t.consultations || "";
    document.getElementById("tch-inp-req").value = t.requirements || "";
  } else {
    populateSubjectSelect("tch", null, true);
    document.getElementById("tch-inp-name").value = "";
    document.getElementById("tch-inp-contacts").value = "";
    document.getElementById("tch-inp-consult").value = "";
    document.getElementById("tch-inp-req").value = "";
  }
  document.getElementById("teacher-edit-modal").classList.add("open");
}

function openTeacherEditorForSubject(subj) {
  openTeacherEditor(null);
  populateSubjectSelect("tch", subj, true);
}

async function saveTeacherForm() {
  const subject = getSelectedSubject("tch");
  const name = document.getElementById("tch-inp-name").value.trim();
  const contacts = document.getElementById("tch-inp-contacts").value.trim();
  const consultations = document.getElementById("tch-inp-consult").value.trim();
  const requirements = document.getElementById("tch-inp-req").value.trim();
  if (!subject || !name) { showToast("Укажи предмет и ФИО"); return; }

  closeModal("teacher-edit-modal");
  showToast("Сохраняю...");
  const data = await api("/api/teachers", {
    action: editingTeacherId ? "edit" : "add",
    id: editingTeacherId,
    subject, name, contacts, consultations, requirements
  });
  if (!data) return;
  TEACHERS = data.teachers || [];
  renderTeachers();
  renderSchedule();
  showToast("Преподаватель сохранён ✓");
}

async function deleteTeacher(id) {
  if (!(await confirmAction("Точно удалить карточку преподавателя?"))) return;
  showToast("Удаляю...");
  const data = await api("/api/teachers", { action: "delete", id });
  if (!data) return;
  TEACHERS = data.teachers || [];
  renderTeachers();
  renderSchedule();
  showToast("Карточка удалена");
}

function getTopicItemUsers(it) {
  if (Array.isArray(it.users)) return it.users;
  if (it.user_id) return [{ id: Number(it.user_id), name: String(it.user_name || "") }];
  return [];
}

function renderTopicLists() {
  const admin = isAdmin();
  document.getElementById("btn-add-topiclist").classList.toggle("hidden", !admin);
  const box = document.getElementById("topics-lists");
  if (!TOPIC_LISTS.length) {
    box.innerHTML = `<div class="card">Списков докладов и презентаций пока нет.</div>`;
    return;
  }

  box.innerHTML = TOPIC_LISTS.map(lst => {
    const items = lst.items || [];
    const maxSlots = Math.max(1, Number(lst.max_per_topic || 1));
    const totalSlots = items.length * maxSlots;
    const usedSlots = items.reduce((acc, it) => acc + getTopicItemUsers(it).length, 0);
    const userHasClaimedInList = Boolean(
      CURRENT_USER_ID && items.some(it => getTopicItemUsers(it).some(u => Number(u.id) === Number(CURRENT_USER_ID)))
    );

    return `
      <div class="card">
        <div class="row" style="align-items:flex-start; margin-bottom:8px;">
          <div>
            <div class="time">${escapeHtml(lst.subject)} · По ${maxSlots} чел./тему · Занято ${usedSlots}/${totalSlots}</div>
            <div class="title">${escapeHtml(lst.title)}</div>
          </div>
          ${admin ? `
            <div class="mini-actions">
              <button class="edit-mini" onclick="openTopicLimitModal('${lst.id}')" title="Изменить кол-во человек на тему">👥 ${maxSlots}</button>
              <button class="del-mini" onclick="deleteTopicList('${lst.id}')" title="Удалить список">🗑</button>
            </div>
          ` : ""}
        </div>
        <div>
          ${items.map(it => {
            const users = getTopicItemUsers(it);
            const isMine = Boolean(CURRENT_USER_ID && users.some(u => Number(u.id) === Number(CURRENT_USER_ID)));
            const isFull = users.length >= maxSlots;

            let btnHtml = "";
            if (isMine) btnHtml = `<button class="del-mini" onclick="unclaimTopic('${lst.id}', ${it.idx}, ${CURRENT_USER_ID})">Снять</button>`;
            else if (!isFull && !userHasClaimedInList) btnHtml = `<button class="restore-mini" onclick="claimTopic('${lst.id}', ${it.idx})">Занять</button>`;
            else if (isFull) btnHtml = `<span class="badge" style="opacity:0.65;">Занято</span>`;

            const ownersHtml = users.map(u => {
              const canKick = admin && (!CURRENT_USER_ID || Number(u.id) !== Number(CURRENT_USER_ID));
              return `
                <div class="claim-owner">
                  <span>👤 ${escapeHtml(u.name)}</span>
                  ${canKick ? `<button type="button" class="del-mini" style="padding:1px 5px; font-size:10px;" onclick="unclaimTopic('${lst.id}', ${it.idx}, ${u.id})">✕</button>` : ""}
                </div>
              `;
            }).join("");

            return `
              <div class="topic-row">
                <div style="flex:1;">
                  <div style="font-size:13px;" class="${isFull && !isMine ? "done-text" : ""}">
                    <b>${it.idx}.</b> ${escapeHtml(it.text)}
                    ${maxSlots > 1 ? `<span class="slots-pill">${users.length}/${maxSlots}</span>` : ""}
                  </div>
                  ${ownersHtml}
                </div>
                ${btnHtml}
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }).join("");
}

function openTopicListModal() {
  if (!isAdmin()) return;
  populateSubjectSelect("tpl", null, false);
  document.getElementById("tpl-inp-title").value = "";
  document.getElementById("tpl-inp-slots").value = "1";
  document.getElementById("tpl-inp-items").value = "";
  document.getElementById("topiclist-modal").classList.add("open");
}

async function saveTopicList() {
  const subject = getSelectedSubject("tpl");
  const title = document.getElementById("tpl-inp-title").value.trim();
  const maxPerTopic = Math.max(1, Math.min(15, parseInt(document.getElementById("tpl-inp-slots").value, 10) || 1));
  const topics = document.getElementById("tpl-inp-items").value.split("\n").map(x => x.trim()).filter(Boolean);
  if (!subject || !title || !topics.length) { showToast("Заполни все поля"); return; }

  closeModal("topiclist-modal");
  showToast("Публикую список...");
  const data = await api("/api/topics", { action: "create_list", subject, title, max_per_topic: maxPerTopic, topics });
  if (!data) return;
  TOPIC_LISTS = data.topic_lists || [];
  renderTopicLists();
  showToast("Список опубликован ✓");
}

function openTopicLimitModal(listId) {
  if (!isAdmin()) return;
  const lst = TOPIC_LISTS.find(x => x.id === listId);
  if (!lst) return;
  editingTopicLimitListId = listId;
  document.getElementById("topiclimit-title").textContent = `${lst.subject} — ${lst.title}`;
  document.getElementById("topiclimit-inp").value = String(lst.max_per_topic || 1);
  document.getElementById("topiclimit-modal").classList.add("open");
}

async function saveTopicLimit() {
  if (!editingTopicLimitListId || !isAdmin()) return;
  const maxPerTopic = Math.max(1, Math.min(15, parseInt(document.getElementById("topiclimit-inp").value, 10) || 1));
  const listId = editingTopicLimitListId;
  closeModal("topiclimit-modal");
  showToast("Сохраняю лимит...");
  const data = await api("/api/topics", { action: "update_limit", list_id: listId, max_per_topic: maxPerTopic });
  if (!data) return;
  TOPIC_LISTS = data.topic_lists || [];
  renderTopicLists();
  showToast(`Лимит обновлён: ${maxPerTopic} чел. ✓`);
}

async function deleteTopicList(listId) {
  if (!(await confirmAction("Точно удалить весь список тем?"))) return;
  showToast("Удаляю список...");
  const data = await api("/api/topics", { action: "delete_list", list_id: listId });
  if (!data) return;
  TOPIC_LISTS = data.topic_lists || [];
  renderTopicLists();
  showToast("Список удалён");
}

async function claimTopic(listId, idx) {
  showToast("Бронирую...");
  const data = await api("/api/topics", { action: "claim", list_id: listId, idx });
  if (!data) return;
  TOPIC_LISTS = data.topic_lists || [];
  renderTopicLists();
  showToast("Тема закреплена за тобой ✓");
}

async function unclaimTopic(listId, idx, targetUid = null) {
  showToast("Освобождаю...");
  const data = await api("/api/topics", { action: "unclaim", list_id: listId, idx, target_uid: targetUid });
  if (!data) return;
  TOPIC_LISTS = data.topic_lists || [];
  renderTopicLists();
  showToast("Бронь снята");
}

function renderTeams() {
  const admin = isAdmin();
  const box = document.getElementById("teams-list");
  if (!TEAMS.length) {
    box.innerHTML = `<div class="card">Активных наборов в бригады пока нет. Создай первый!</div>`;
    return;
  }

  box.innerHTML = TEAMS.map(tm => {
    const members = tm.members || [];
    const maxSize = tm.max_size || 3;
    const isFull = members.length >= maxSize;
    const isMember = CURRENT_USER_ID && members.some(m => m.id === CURRENT_USER_ID);
    const canDel = admin || (CURRENT_USER_ID && tm.author_id === CURRENT_USER_ID);

    let actionBtn = "";
    if (isMember) actionBtn = `<button class="edit-mini" onclick="leaveTeam('${tm.id}')">Выйти</button>`;
    else if (!isFull) actionBtn = `<button class="restore-mini" onclick="joinTeam('${tm.id}')">+ Вступить</button>`;
    else actionBtn = `<span class="badge">Набрана</span>`;

    return `
      <div class="card">
        <div class="row" style="align-items:flex-start;">
          <div style="flex:1;">
            <div class="time">${escapeHtml(tm.subject)} · ${members.length} / ${maxSize} чел.</div>
            <div class="title">${escapeHtml(tm.title)}</div>
          </div>
          <div class="mini-actions">
            ${actionBtn}
            ${canDel ? `<button class="del-mini" onclick="deleteTeam('${tm.id}')">🗑</button>` : ""}
          </div>
        </div>
        <div style="margin-top:8px;">
          ${members.map(m => `<span class="member-chip">👤 ${escapeHtml(m.name)}</span>`).join("")}
        </div>
      </div>
    `;
  }).join("");
}

function openTeamModal() {
  populateSubjectSelect("tm", null, false);
  document.getElementById("tm-inp-title").value = "";
  document.getElementById("tm-inp-size").value = "3";
  document.getElementById("team-modal").classList.add("open");
}

async function saveTeamForm() {
  const subject = getSelectedSubject("tm");
  const title = document.getElementById("tm-inp-title").value.trim();
  const maxSize = parseInt(document.getElementById("tm-inp-size").value, 10) || 3;
  if (!subject || !title) { showToast("Укажи предмет и описание"); return; }

  closeModal("team-modal");
  showToast("Создаю бригаду...");
  const data = await api("/api/teams", { action: "create", subject, title, max_size: maxSize });
  if (!data) return;
  TEAMS = data.teams || [];
  renderTeams();
  showToast("Бригада создана ✓");
}

async function joinTeam(id) {
  showToast("Вступаю...");
  const data = await api("/api/teams", { action: "join", id });
  if (!data) return;
  TEAMS = data.teams || [];
  renderTeams();
  showToast("Ты в бригаде ✓");
}

async function leaveTeam(id) {
  showToast("Выхожу...");
  const data = await api("/api/teams", { action: "leave", id });
  if (!data) return;
  TEAMS = data.teams || [];
  renderTeams();
  showToast("Ты вышел из бригады");
}

async function deleteTeam(id) {
  if (!(await confirmAction("Точно удалить эту бригаду?"))) return;
  showToast("Удаляю...");
  const data = await api("/api/teams", { action: "delete", id });
  if (!data) return;
  TEAMS = data.teams || [];
  renderTeams();
  showToast("Бригада удалена");
}

// ───────── Навигация и инициализация ─────────
function closeModal(id) {
  document.getElementById(id).classList.remove("open");
  if (id === "exam-modal") {
    document.querySelectorAll(".shattered-hidden").forEach(b => b.classList.remove("shattered-hidden"));
  }
}

function switchTab(name, btn) {
  if (currentTab !== name) haptic("select");
  currentTab = name;
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(`view-${name}`).classList.add("active");
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  syncSceneModeClass();
  if (name === "settings") {
    closeSettingsPage();
    renderSettings();
  }
  else if (name === "lectures") renderLectures();
  else if (name === "schedule") renderSchedule();
  else if (name === "hw") renderHW();
  else if (name === "exams") renderExams();
  else if (name === "group") {
    renderTeachers();
    renderAnnouncements();
    renderTopicLists();
    renderTeams();
  }
}

function applyData(data) {
  if (data.anchor) ANCHOR = data.anchor;
  if (data.schedule) SCHEDULE = data.schedule;
  if (data.extra_lessons) EXTRA_LESSONS = data.extra_lessons;
  if (data.cancellations) CANCELS = data.cancellations;
  if (data.events) EVENTS = data.events;
  if (data.lesson_notes) LESSON_NOTES = data.lesson_notes;
  if (data.exams) EXAMS = data.exams;
  if (data.homework) HOMEWORK = data.homework;
  if (data.hw_logs) HW_LOGS = data.hw_logs;
  if (data.teachers) TEACHERS = data.teachers;
  if (data.topic_lists) TOPIC_LISTS = data.topic_lists;
  if (data.teams) TEAMS = data.teams;
  if (data.lectures) LECTURES = data.lectures;
  if (data.announcements) ANNOUNCEMENTS = data.announcements;
  if (data.scheduled_announcements) SCHEDULED_ANN = data.scheduled_announcements;
  if (data.activity_stats !== undefined) ACTIVITY_STATS = data.activity_stats;
  if (data.admin_panel !== undefined) ADMIN_PANEL = data.admin_panel;
  if (typeof data.protect_delete === "boolean") PROTECT_DELETE = data.protect_delete;
  if (data.admins) ADMINS = data.admins;
  if (typeof data.is_admin === "boolean") SERVER_IS_ADMIN = data.is_admin;
  if (typeof data.is_member === "boolean") SERVER_IS_MEMBER = data.is_member;
  if (typeof data.has_backup_chat === "boolean") HAS_BACKUP_CHAT = data.has_backup_chat;
  if (typeof data.moodle_connected === "boolean") MOODLE_CONNECTED = data.moodle_connected;
  if (typeof data.moodle_last_sync === "number") MOODLE_LAST_SYNC = data.moodle_last_sync;
  if (data.user_id) CURRENT_USER_ID = data.user_id;
}

async function init() {
  applyTheme(currentTheme, false);
  syncFromCloudStorage();

  await StudyDay.load();
  if (typeof Studio !== "undefined") Studio.mount();
  document.getElementById("guest-banner").classList.toggle("hidden", SERVER_IS_MEMBER || isAdmin());
  activeWeek = getCurrentWeekType();
  renderSchedule();
  if (currentTab !== "schedule") switchTab(currentTab, document.querySelector(".tab-btn.active"));
}

init();
