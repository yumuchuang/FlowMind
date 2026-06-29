/* ============================================================
   FlowMind 心流 · 应用逻辑
   一个本地优先 (local-first) 的专注与成长平台
   ============================================================ */

const STORAGE_KEY = 'flowmind.v1';

// 默认数据结构
const DEFAULT_DATA = () => ({
  user: { name: '', xp: 0, level: 1, createdAt: Date.now() },
  settings: {
    theme: 'dark',
    pomodoro: 25, deep: 50, short: 10, custom: 30, break: 5,
    notify: true, sound: true
  },
  tasks: [],
  habits: [],
  focusLog: [],        // { id, ts, minutes, task }
  moodLog: [],         // { id, date, mood, note }
  achievements: [],    // ids of unlocked
  stats: {
    totalFocusMin: 0,
    totalSessions: 0,
    totalTasksDone: 0,
    longestStreak: 0,
    lastFocusDate: null
  },
  ambient: 'off'
});

// 成就清单
const ACHIEVEMENTS = [
  { id: 'first_focus', emoji: '🌱', name: '初露锋芒', desc: '完成第一段专注', check: d => d.stats.totalSessions >= 1 },
  { id: 'focus_5', emoji: '⚡', name: '渐入佳境', desc: '累计 5 段专注', check: d => d.stats.totalSessions >= 5 },
  { id: 'focus_25', emoji: '🔥', name: '心流大师', desc: '累计 25 段专注', check: d => d.stats.totalSessions >= 25 },
  { id: 'focus_100', emoji: '🏆', name: '百战不殆', desc: '累计 100 段专注', check: d => d.stats.totalSessions >= 100 },
  { id: 'time_1h', emoji: '⏰', name: '一小时俱乐部', desc: '累计专注 60 分钟', check: d => d.stats.totalFocusMin >= 60 },
  { id: 'time_10h', emoji: '🌟', name: '十小时勇士', desc: '累计专注 600 分钟', check: d => d.stats.totalFocusMin >= 600 },
  { id: 'time_50h', emoji: '💎', name: '深耕者', desc: '累计专注 3000 分钟', check: d => d.stats.totalFocusMin >= 3000 },
  { id: 'task_1', emoji: '✅', name: '迈出一步', desc: '完成第一个任务', check: d => d.stats.totalTasksDone >= 1 },
  { id: 'task_10', emoji: '📋', name: '清单杀手', desc: '完成 10 个任务', check: d => d.stats.totalTasksDone >= 10 },
  { id: 'task_50', emoji: '🎯', name: '行动派', desc: '完成 50 个任务', check: d => d.stats.totalTasksDone >= 50 },
  { id: 'habit_1', emoji: '🌿', name: '播种者', desc: '创建第一个习惯', check: d => d.habits.length >= 1 },
  { id: 'habit_streak_7', emoji: '📅', name: '一周坚持', desc: '任一习惯连续 7 天', check: d => d.habits.some(h => habitStreak(h) >= 7) },
  { id: 'habit_streak_30', emoji: '🌳', name: '生根发芽', desc: '任一习惯连续 30 天', check: d => d.habits.some(h => habitStreak(h) >= 30) },
  { id: 'habit_streak_66', emoji: '🌲', name: '习惯成自然', desc: '任一习惯连续 66 天', check: d => d.habits.some(h => habitStreak(h) >= 66) },
  { id: 'mood_1', emoji: '💌', name: '内省者', desc: '记录第一篇心情', check: d => d.moodLog.length >= 1 },
  { id: 'mood_7', emoji: '📖', name: '日记达人', desc: '记录 7 篇心情', check: d => d.moodLog.length >= 7 },
  { id: 'streak_7', emoji: '🔥', name: '七日不辍', desc: '连续 7 天有专注', check: d => d.stats.longestStreak >= 7 },
  { id: 'streak_30', emoji: '🌌', name: '坚毅之心', desc: '连续 30 天有专注', check: d => d.stats.longestStreak >= 30 },
  { id: 'level_5', emoji: '🎖', name: '小有所成', desc: '达到 5 级', check: d => d.user.level >= 5 },
  { id: 'level_10', emoji: '👑', name: '王者归来', desc: '达到 10 级', check: d => d.user.level >= 10 }
];

const QUOTES = [
  { q: '专注是最稀缺的资源。', a: '凯文·凯利' },
  { q: '你不必伟大才能开始，但必须开始才能伟大。', a: '齐格·齐格拉' },
  { q: '每天进步一点点，胜过偶尔的奋力一搏。', a: '罗伯特·崔林' },
  { q: '把简单的事做到极致，就是不简单。', a: '张瑞敏' },
  { q: '当你专注于一件事时，你已经赢了一半。', a: 'FlowMind' },
  { q: '真正的自由，是有能力对不重要的事情说"不"。', a: '史蒂芬·柯维' },
  { q: '不要计算你做了多少，去思考你做得有多深。', a: '稻盛和夫' },
  { q: '小目标的力量，远远超过宏大的愿景。', a: '詹姆斯·克利尔' },
  { q: '所有的伟大，都来自于乏味时刻的坚持。', a: 'FlowMind' },
  { q: '今天的状态，是过去日复一日选择的结果。', a: 'FlowMind' }
];

/* ============================================================
   工具函数
   ============================================================ */

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DATA();
    const data = JSON.parse(raw);
    const def = DEFAULT_DATA();
    return {
      ...def, ...data,
      user: { ...def.user, ...(data.user || {}) },
      settings: { ...def.settings, ...(data.settings || {}) },
      stats: { ...def.stats, ...(data.stats || {}) }
    };
  } catch (e) {
    console.warn('数据读取失败，使用默认', e);
    return DEFAULT_DATA();
  }
}
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function dateAdd(dateStr, days) {
  const [y,m,d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m-1, d); dt.setDate(dt.getDate()+days);
  return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
}
function dateDiff(a, b) {
  const da = new Date(a), db = new Date(b);
  return Math.round((db - da) / 86400000);
}
function habitStreak(h) {
  if (!h.checks || h.checks.length === 0) return 0;
  const sorted = [...h.checks].sort();
  let cur = todayStr();
  let streak = 0;
  if (!sorted.includes(cur)) {
    cur = dateAdd(cur, -1);
    if (!sorted.includes(cur)) return 0;
  }
  while (sorted.includes(cur)) { streak++; cur = dateAdd(cur, -1); }
  return streak;
}
function xpForLevel(lvl) { return 100 + (lvl - 1) * 60; }

/* ============================================================
   状态
   ============================================================ */

let state = load();

// 计时器内部状态
const timer = {
  duration: 25 * 60,   // seconds
  remaining: 25 * 60,
  running: false,
  paused: false,
  mode: 'pomodoro',
  task: '',
  intervalId: null,
  startedAt: null
};

let ambientAudioCtx = null;
let ambientNodes = null;
let currentFilter = 'all';

/* ============================================================
   主入口
   ============================================================ */

const App = {
  init() {
    this.bindNav();
    this.bindTopbar();
    this.bindFocus();
    this.bindTasks();
    this.bindHabits();
    this.bindMood();
    this.bindSettings();
    this.bindKeyboard();
    this.bindHelp();

    this.applyTheme();
    this.applySettingsToInputs();
    this.renderAll();
    this.requestNotifyPermission();

    setTimeout(() => {
      document.getElementById('splash').classList.add('hidden');
      document.getElementById('app').classList.remove('hidden');
    }, 1800);
  },

  bindNav() {
    document.querySelectorAll('.nav-item').forEach(b => {
      b.addEventListener('click', () => this.switchView(b.dataset.view));
    });
  },

  switchView(view) {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${view}`));
    if (view === 'dashboard') this.renderDashboard();
    if (view === 'insights') this.renderInsights();
    if (view === 'achievements') this.renderAchievements();
    if (view === 'mood') this.renderMood();
    if (view === 'habits') this.renderHabits();
    if (view === 'tasks') this.renderTasks();
  },

  bindTopbar() {
    document.getElementById('themeToggle').addEventListener('click', () => {
      const themes = ['dark', 'light', 'ocean', 'forest'];
      const idx = themes.indexOf(state.settings.theme);
      state.settings.theme = themes[(idx + 1) % themes.length];
      this.applyTheme(); save();
      toast(`切换到主题：${themeName(state.settings.theme)}`);
      document.getElementById('settingTheme').value = state.settings.theme;
    });
  },

  applyTheme() {
    document.body.className = state.settings.theme === 'dark' ? '' : `theme-${state.settings.theme}`;
    const icon = document.querySelector('#themeToggle .theme-icon');
    if (icon) icon.textContent = state.settings.theme === 'light' ? '☀' : '☾';
  },

  /* ---------- 顶栏 / 仪表盘 ---------- */
  renderTopbar() {
    const d = new Date();
    const h = d.getHours();
    const greet = h < 6 ? '夜深了' : h < 11 ? '早安' : h < 14 ? '中午好' : h < 18 ? '下午好' : h < 22 ? '晚上好' : '夜深了';
    const name = state.user.name || '旅人';
    document.getElementById('greeting').textContent = `${greet}，${name}`;
    document.getElementById('dateLine').textContent = d.toLocaleDateString('zh-CN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    document.getElementById('streakCount').textContent = currentStreak();
    document.getElementById('userLevel').textContent = state.user.level;
    const need = xpForLevel(state.user.level);
    document.getElementById('xpFill').style.width = `${Math.min(100, state.user.xp / need * 100)}%`;
  },

  renderDashboard() {
    // 今日数据
    const today = todayStr();
    const todayFocus = state.focusLog.filter(f => f.date === today).reduce((s, f) => s + f.minutes, 0);
    const todayTasks = state.tasks.filter(t => t.done && (t.doneDate === today)).length;
    const todayHabits = state.habits.filter(h => h.checks.includes(today)).length;
    document.getElementById('stat-today-focus').textContent = todayFocus;
    document.getElementById('stat-tasks-done').textContent = todayTasks;
    document.getElementById('stat-habits-done').textContent = todayHabits;

    // 励志语句（每天稳定一句）
    const qIdx = new Date().getDate() % QUOTES.length;
    document.getElementById('heroQuote').textContent = `"${QUOTES[qIdx].q}"`;
    document.getElementById('heroAuthor').textContent = `— ${QUOTES[qIdx].a}`;

    // 本周柱图
    drawWeeklyChart();

    // 今日重点（前 5 个未完成任务）
    const wrap = document.getElementById('todayTasks');
    const list = state.tasks.filter(t => !t.done).sort((a,b) => priorityRank(b.priority) - priorityRank(a.priority)).slice(0, 5);
    if (list.length === 0) { wrap.innerHTML = '<div class="empty">还没有今日任务，去任务页添加吧</div>'; }
    else {
      wrap.innerHTML = list.map(t => `
        <div class="mini-task ${t.done?'done':''}">
          <span class="task-pri ${t.priority}">${priorityLabel(t.priority)}</span>
          <span>${escapeHtml(t.text)}</span>
        </div>`).join('');
    }

    // 最近成就
    const recent = state.achievements.slice(-5).reverse();
    const ag = document.getElementById('recentAchievements');
    if (recent.length === 0) { ag.innerHTML = '<div class="empty">开始你的第一段专注，解锁第一个成就 ✨</div>'; }
    else {
      ag.innerHTML = recent.map(id => {
        const a = ACHIEVEMENTS.find(x => x.id === id);
        if (!a) return '';
        return `<div class="ach-card unlocked"><div class="ach-emoji">${a.emoji}</div><div class="ach-name">${a.name}</div><div class="ach-desc">${a.desc}</div></div>`;
      }).join('');
    }
  },

  renderAll() {
    this.renderTopbar();
    this.renderDashboard();
    this.renderTasks();
    this.renderHabits();
    this.renderMood();
    this.renderAchievements();
    this.renderFocusLog();
  },

  /* ---------- 专注 ---------- */
  bindFocus() {
    document.querySelectorAll('.mode-tab').forEach(t => {
      t.addEventListener('click', () => {
        if (timer.running) return toast('正在专注中，请先停止', 'warn');
        document.querySelectorAll('.mode-tab').forEach(x => x.classList.remove('active'));
        t.classList.add('active');
        timer.mode = t.dataset.mode;
        const mins = state.settings[timer.mode] || 25;
        timer.duration = mins * 60;
        timer.remaining = mins * 60;
        updateTimerDisplay();
      });
    });

    document.getElementById('startTimer').addEventListener('click', () => this.toggleTimer());
    document.getElementById('resetTimer').addEventListener('click', () => this.resetTimer());
    document.getElementById('skipTimer').addEventListener('click', () => this.finishTimer(true));

    document.getElementById('focusTaskInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') { timer.task = e.target.value.trim(); if (!timer.running) this.toggleTimer(); }
    });

    document.querySelectorAll('.amb-btn').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('.amb-btn').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        playAmbient(b.dataset.amb);
        state.ambient = b.dataset.amb; save();
      });
    });
    // 复原选中态
    const ab = document.querySelector(`.amb-btn[data-amb="${state.ambient || 'off'}"]`);
    if (ab) ab.classList.add('active');

    updateTimerDisplay();
  },

  toggleTimer() {
    if (timer.running) {
      // 暂停
      clearInterval(timer.intervalId);
      timer.running = false; timer.paused = true;
      document.getElementById('startTimer').textContent = '继续';
      document.getElementById('timerPhase').textContent = '已暂停';
    } else {
      timer.running = true; timer.paused = false;
      timer.task = document.getElementById('focusTaskInput').value.trim() || timer.task || '专注中';
      timer.startedAt = Date.now();
      document.getElementById('startTimer').textContent = '暂停';
      document.getElementById('timerPhase').textContent = '专注中';
      timer.intervalId = setInterval(() => {
        timer.remaining--;
        if (timer.remaining <= 0) {
          this.finishTimer(false);
        } else {
          updateTimerDisplay();
        }
      }, 1000);
    }
  },

  resetTimer() {
    clearInterval(timer.intervalId);
    timer.running = false; timer.paused = false;
    timer.remaining = timer.duration;
    document.getElementById('startTimer').textContent = '开始专注';
    document.getElementById('timerPhase').textContent = '准备就绪';
    updateTimerDisplay();
  },

  finishTimer(skipped) {
    clearInterval(timer.intervalId);
    timer.running = false;
    const total = timer.duration;
    const elapsed = total - timer.remaining;
    const minutes = Math.max(1, Math.round(elapsed / 60));
    const completed = !skipped && timer.remaining <= 0;

    if (!skipped && elapsed >= 60) {
      const entry = { id: uid(), ts: Date.now(), date: todayStr(), minutes, task: timer.task || '专注' };
      state.focusLog.unshift(entry);
      state.stats.totalFocusMin += minutes;
      state.stats.totalSessions += 1;
      addXp(completed ? minutes * 2 : minutes);
      updateStreak();
      checkAchievements();
      save();
      this.renderFocusLog();
      if (state.settings.notify) notifyOS('🎉 完成专注', `${minutes} 分钟 · ${timer.task || '专注'}`);
      if (state.settings.sound) playChime();
      toast(`完成 ${minutes} 分钟专注，+${completed?minutes*2:minutes} XP`, 'success');
    } else {
      toast('已跳过', 'warn');
    }
    this.resetTimer();
    this.renderTopbar();
  },

  renderFocusLog() {
    const today = todayStr();
    const todays = state.focusLog.filter(f => f.date === today);
    const log = document.getElementById('focusLog');
    if (todays.length === 0) {
      log.innerHTML = '<div class="empty">还没有专注记录，开始第一段吧 🚀</div>';
    } else {
      log.innerHTML = todays.map(f => `
        <div class="focus-log-item">
          <span>${escapeHtml(f.task)} · ${f.minutes} 分钟</span>
          <span class="focus-log-time">${new Date(f.ts).toLocaleTimeString('zh-CN', {hour:'2-digit', minute:'2-digit'})}</span>
        </div>`).join('');
    }
  },

  /* ---------- 任务 ---------- */
  bindTasks() {
    document.getElementById('addTaskBtn').addEventListener('click', () => this.addTask());
    document.getElementById('newTaskInput').addEventListener('keydown', e => { if (e.key === 'Enter') this.addTask(); });
    document.querySelectorAll('.filter-btn').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        currentFilter = b.dataset.filter;
        this.renderTasks();
      });
    });
  },

  addTask() {
    const input = document.getElementById('newTaskInput');
    const text = input.value.trim();
    if (!text) return;
    const priority = document.getElementById('newTaskPriority').value;
    state.tasks.unshift({ id: uid(), text, priority, done: false, createdAt: Date.now() });
    input.value = '';
    save(); this.renderTasks(); this.renderDashboard();
    toast('已添加任务', 'success');
  },

  toggleTask(id) {
    const t = state.tasks.find(x => x.id === id);
    if (!t) return;
    t.done = !t.done;
    if (t.done) {
      t.doneDate = todayStr();
      state.stats.totalTasksDone += 1;
      addXp(10 + (t.priority === 'high' ? 10 : t.priority === 'medium' ? 5 : 0));
      checkAchievements();
      toast(`完成任务 +${10 + (t.priority === 'high' ? 10 : t.priority === 'medium' ? 5 : 0)} XP`, 'success');
    }
    save(); this.renderTasks(); this.renderDashboard(); this.renderTopbar();
  },

  deleteTask(id) {
    state.tasks = state.tasks.filter(t => t.id !== id);
    save(); this.renderTasks(); this.renderDashboard();
  },

  renderTasks() {
    const list = document.getElementById('taskList');
    let items = state.tasks;
    if (currentFilter === 'active') items = items.filter(t => !t.done);
    if (currentFilter === 'done') items = items.filter(t => t.done);
    if (currentFilter === 'high') items = items.filter(t => t.priority === 'high');
    if (items.length === 0) {
      list.innerHTML = '<div class="empty">还没有任务。完成第一个任务可获得 10 经验 ✨</div>';
      return;
    }
    list.innerHTML = items.map(t => `
      <div class="task-item ${t.done?'done':''}">
        <div class="task-checkbox ${t.done?'checked':''}" onclick="App.toggleTask('${t.id}')"></div>
        <span class="task-pri ${t.priority}">${priorityLabel(t.priority)}</span>
        <div class="task-text">${escapeHtml(t.text)}</div>
        <button class="task-delete" onclick="App.deleteTask('${t.id}')" title="删除">✕</button>
      </div>`).join('');
  },

  /* ---------- 习惯 ---------- */
  bindHabits() {
    document.getElementById('addHabitBtn').addEventListener('click', () => this.addHabit());
    document.getElementById('newHabitInput').addEventListener('keydown', e => { if (e.key === 'Enter') this.addHabit(); });
  },

  addHabit() {
    const input = document.getElementById('newHabitInput');
    const name = input.value.trim();
    if (!name) return;
    const color = document.getElementById('newHabitColor').value;
    state.habits.push({ id: uid(), name, color, checks: [], createdAt: Date.now() });
    input.value = '';
    save(); this.renderHabits(); checkAchievements();
    toast('开始你的新习惯 🌱', 'success');
  },

  toggleHabit(id) {
    const h = state.habits.find(x => x.id === id);
    if (!h) return;
    const today = todayStr();
    const idx = h.checks.indexOf(today);
    if (idx >= 0) { h.checks.splice(idx, 1); }
    else { h.checks.push(today); addXp(15); toast(`打卡成功 +15 XP · 连续 ${habitStreak(h)} 天`, 'success'); }
    save(); this.renderHabits(); this.renderDashboard(); this.renderTopbar(); checkAchievements();
  },

  deleteHabit(id) {
    if (!confirm('确定删除这个习惯吗？历史记录将一并清除。')) return;
    state.habits = state.habits.filter(h => h.id !== id);
    save(); this.renderHabits();
  },

  renderHabits() {
    const wrap = document.getElementById('habitsList');
    if (state.habits.length === 0) {
      wrap.innerHTML = '<div class="card empty-card"><div class="empty">还没有习惯。研究显示，66 天可形成稳定习惯，今天就开始吧 🌱</div></div>';
      return;
    }
    const today = todayStr();
    wrap.innerHTML = state.habits.map(h => {
      const streak = habitStreak(h);
      const isDone = h.checks.includes(today);
      // 最近 30 天热力图
      const cells = [];
      for (let i = 29; i >= 0; i--) {
        const d = dateAdd(today, -i);
        cells.push(`<div class="heat-cell ${h.checks.includes(d)?'done':''} ${d===today?'today':''}" title="${d}" style="${h.checks.includes(d)?`background:${h.color};`:''}"></div>`);
      }
      return `
        <div class="habit-card">
          <div class="habit-head">
            <div class="habit-name"><span class="habit-dot" style="background:${h.color}"></span>${escapeHtml(h.name)}</div>
            <div style="display:flex;align-items:center;gap:10px">
              <span class="habit-streak">🔥 ${streak} 天</span>
              <button class="habit-check ${isDone?'done':''}" style="background:${h.color}" onclick="App.toggleHabit('${h.id}')">${isDone?'已打卡 ✓':'今日打卡'}</button>
              <button class="habit-del" onclick="App.deleteHabit('${h.id}')" title="删除">✕</button>
            </div>
          </div>
          <div class="habit-heatmap">${cells.join('')}</div>
        </div>`;
    }).join('');
  },

  /* ---------- 心情 ---------- */
  bindMood() {
    document.querySelectorAll('.mood-btn').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('.mood-btn').forEach(x => x.classList.remove('selected'));
        b.classList.add('selected');
      });
    });
    document.getElementById('saveMoodBtn').addEventListener('click', () => this.saveMood());
  },

  saveMood() {
    const sel = document.querySelector('.mood-btn.selected');
    if (!sel) return toast('请先选择一个心情', 'warn');
    const mood = Number(sel.dataset.mood);
    const note = document.getElementById('moodNote').value.trim();
    const today = todayStr();
    const existing = state.moodLog.find(m => m.date === today);
    if (existing) { existing.mood = mood; existing.note = note; existing.ts = Date.now(); }
    else { state.moodLog.unshift({ id: uid(), date: today, mood, note, ts: Date.now() }); addXp(5); }
    save(); this.renderMood(); checkAchievements();
    toast('已保存今天的心情 ✨', 'success');
    document.getElementById('moodNote').value = '';
    document.querySelectorAll('.mood-btn').forEach(x => x.classList.remove('selected'));
  },

  renderMood() {
    // 心情日历
    const today = todayStr();
    const cal = document.getElementById('moodCalendar');
    const cells = [];
    for (let i = 29; i >= 0; i--) {
      const d = dateAdd(today, -i);
      const m = state.moodLog.find(x => x.date === d);
      const emoji = m ? ['', '😞', '😐', '🙂', '😄', '🤩'][m.mood] : '·';
      cells.push(`<div class="mood-day" data-mood="${m?m.mood:''}" title="${d}${m?`: ${m.note||''}`:''}">${emoji}</div>`);
    }
    cal.innerHTML = cells.join('');

    // 历史
    const hist = document.getElementById('moodHistory');
    if (state.moodLog.length === 0) {
      hist.innerHTML = '<div class="empty">还没有日志。记录每天的心情，会成为未来最珍贵的礼物 💌</div>';
    } else {
      hist.innerHTML = state.moodLog.slice(0, 30).map(m => `
        <div class="mood-entry">
          <div class="mood-entry-head">
            <span>${['','😞糟糕','😐一般','🙂不错','😄很好','🤩完美'][m.mood]}</span>
            <span>${m.date}</span>
          </div>
          <div class="mood-entry-text">${escapeHtml(m.note || '（无记录）')}</div>
        </div>`).join('');
    }
  },

  /* ---------- 洞察 ---------- */
  renderInsights() {
    drawInsightFocus();
    drawInsightHabits();
    drawInsightMood();
    document.getElementById('kpi-total-focus').textContent = state.stats.totalFocusMin;
    document.getElementById('kpi-total-sessions').textContent = state.stats.totalSessions;
    document.getElementById('kpi-total-tasks').textContent = state.stats.totalTasksDone;
    document.getElementById('kpi-best-streak').textContent = state.stats.longestStreak;
    document.getElementById('aiSuggestion').innerHTML = generateAISuggestion();
  },

  /* ---------- 成就 ---------- */
  renderAchievements() {
    const grid = document.getElementById('achievementsGrid');
    grid.innerHTML = ACHIEVEMENTS.map(a => {
      const unlocked = state.achievements.includes(a.id);
      return `
        <div class="ach-card ${unlocked?'unlocked':''}">
          <div class="ach-emoji">${a.emoji}</div>
          <div class="ach-name">${a.name}</div>
          <div class="ach-desc">${a.desc}</div>
        </div>`;
    }).join('');
  },

  /* ---------- 设置 ---------- */
  bindSettings() {
    document.getElementById('settingName').addEventListener('change', e => { state.user.name = e.target.value.trim(); save(); this.renderTopbar(); });
    ['pomodoro','deep','short','custom','break'].forEach(k => {
      document.getElementById(`setting${cap(k)}`).addEventListener('change', e => {
        const v = Math.max(1, Math.min(180, Number(e.target.value) || 25));
        state.settings[k] = v; save();
        if (timer.mode === k && !timer.running) { timer.duration = v * 60; timer.remaining = v * 60; updateTimerDisplay(); }
      });
    });
    document.getElementById('settingNotify').addEventListener('change', e => { state.settings.notify = e.target.checked; save(); if (e.target.checked) this.requestNotifyPermission(); });
    document.getElementById('settingSound').addEventListener('change', e => { state.settings.sound = e.target.checked; save(); });
    document.getElementById('settingTheme').addEventListener('change', e => { state.settings.theme = e.target.value; save(); this.applyTheme(); });

    document.getElementById('exportBtn').addEventListener('click', () => exportData());
    document.getElementById('importBtn').addEventListener('click', () => document.getElementById('importFile').click());
    document.getElementById('importFile').addEventListener('change', e => importData(e.target.files[0]));
    document.getElementById('resetBtn').addEventListener('click', () => {
      if (!confirm('确定重置所有数据？此操作不可恢复。建议先导出备份。')) return;
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    });
  },

  applySettingsToInputs() {
    document.getElementById('settingName').value = state.user.name || '';
    ['pomodoro','deep','short','custom','break'].forEach(k => {
      document.getElementById(`setting${cap(k)}`).value = state.settings[k];
    });
    document.getElementById('settingNotify').checked = state.settings.notify;
    document.getElementById('settingSound').checked = state.settings.sound;
    document.getElementById('settingTheme').value = state.settings.theme;
  },

  /* ---------- 帮助 / 快捷键 ---------- */
  bindHelp() {
    document.getElementById('helpBtn').addEventListener('click', () => document.getElementById('helpModal').classList.remove('hidden'));
  },

  bindKeyboard() {
    document.addEventListener('keydown', e => {
      if (e.target.matches('input, textarea, select')) return;
      if (e.ctrlKey && e.key === 't') { e.preventDefault(); document.getElementById('themeToggle').click(); }
      if (e.ctrlKey && e.key === ' ') { e.preventDefault(); this.toggleTimer(); }
      const map = { '1':'dashboard','2':'focus','3':'tasks','4':'habits','5':'mood','6':'insights','7':'achievements','8':'settings' };
      if (map[e.key]) { e.preventDefault(); this.switchView(map[e.key]); }
    });
  },

  requestNotifyPermission() {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') Notification.requestPermission();
  }
};

/* ============================================================
   计时器视觉
   ============================================================ */
function updateTimerDisplay() {
  const m = Math.floor(timer.remaining / 60);
  const s = timer.remaining % 60;
  document.getElementById('timerDisplay').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  const ring = document.getElementById('ringFg');
  const C = 2 * Math.PI * 100;
  const ratio = timer.remaining / timer.duration;
  ring.style.strokeDasharray = `${C}`;
  ring.style.strokeDashoffset = `${C * (1 - ratio)}`;
  // 浏览器标签
  document.title = timer.running ? `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')} · FlowMind` : 'FlowMind · 心流';
}

/* ============================================================
   经验值 / 等级 / 连续天数 / 成就
   ============================================================ */
function addXp(n) {
  state.user.xp += n;
  while (state.user.xp >= xpForLevel(state.user.level)) {
    state.user.xp -= xpForLevel(state.user.level);
    state.user.level += 1;
    showLevelUp(state.user.level);
  }
  App.renderTopbar();
}

function showLevelUp(lvl) {
  document.getElementById('newLevelNum').textContent = lvl;
  document.getElementById('levelUpModal').classList.remove('hidden');
  playChime(true);
}

function currentStreak() {
  if (state.focusLog.length === 0) return 0;
  const dates = new Set(state.focusLog.map(f => f.date));
  let cur = todayStr();
  let streak = 0;
  if (!dates.has(cur)) cur = dateAdd(cur, -1);
  while (dates.has(cur)) { streak++; cur = dateAdd(cur, -1); }
  return streak;
}

function updateStreak() {
  const s = currentStreak();
  if (s > state.stats.longestStreak) state.stats.longestStreak = s;
}

function checkAchievements() {
  let newly = [];
  ACHIEVEMENTS.forEach(a => {
    if (!state.achievements.includes(a.id) && a.check(state)) {
      state.achievements.push(a.id);
      newly.push(a);
    }
  });
  if (newly.length) {
    save();
    newly.forEach(a => toast(`🏆 解锁成就：${a.name}`, 'success'));
  }
}

/* ============================================================
   通知 / 提示音 / 环境音
   ============================================================ */
function toast(msg, type = '') {
  const wrap = document.getElementById('toastWrap');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  wrap.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

function notifyOS(title, body) {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try { new Notification(title, { body, silent: true }); } catch (e) {}
  }
}

function playChime(big = false) {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const notes = big ? [523.25, 659.25, 783.99, 1046.50] : [523.25, 783.99];
    notes.forEach((freq, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.frequency.value = freq;
      o.type = 'sine';
      g.gain.setValueAtTime(0, ac.currentTime + i * 0.12);
      g.gain.linearRampToValueAtTime(0.18, ac.currentTime + i * 0.12 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + i * 0.12 + 0.5);
      o.connect(g); g.connect(ac.destination);
      o.start(ac.currentTime + i * 0.12); o.stop(ac.currentTime + i * 0.12 + 0.55);
    });
    setTimeout(() => ac.close(), 1200);
  } catch (e) {}
}

function playAmbient(type) {
  // 关闭旧的
  if (ambientNodes) { try { ambientNodes.stop(); } catch(e){} ambientNodes = null; }
  if (ambientAudioCtx) { try { ambientAudioCtx.close(); } catch(e){} ambientAudioCtx = null; }
  if (type === 'off') return;
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    ambientAudioCtx = ac;
    // 生成白/粉/棕噪声 + 滤波器，模拟不同环境
    const bufSize = 2 * ac.sampleRate;
    const buf = ac.createBuffer(1, bufSize, ac.sampleRate);
    const data = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 3.5;
    }
    const src = ac.createBufferSource();
    src.buffer = buf; src.loop = true;
    const filter = ac.createBiquadFilter();
    const gain = ac.createGain();
    gain.gain.value = 0.15;
    if (type === 'rain') { filter.type = 'lowpass'; filter.frequency.value = 1200; }
    else if (type === 'cafe') { filter.type = 'bandpass'; filter.frequency.value = 600; filter.Q.value = 0.5; gain.gain.value = 0.1; }
    else if (type === 'forest') { filter.type = 'highpass'; filter.frequency.value = 800; gain.gain.value = 0.08; }
    else if (type === 'wave') { filter.type = 'lowpass'; filter.frequency.value = 400; }
    src.connect(filter); filter.connect(gain); gain.connect(ac.destination);
    src.start();
    ambientNodes = src;
    // 海浪：周期性增强
    if (type === 'wave') {
      const lfoGain = ac.createGain(); lfoGain.gain.value = 0.08;
      const lfo = ac.createOscillator(); lfo.frequency.value = 0.18;
      lfo.connect(lfoGain.gain); lfo.start();
      gain.gain.value = 0.12;
    }
  } catch (e) { console.warn(e); }
}

/* ============================================================
   图表绘制
   ============================================================ */
function drawWeeklyChart() {
  const c = document.getElementById('weeklyChart');
  if (!c) return;
  const ctx = c.getContext('2d');
  const W = c.width = c.offsetWidth; const H = c.height = 160;
  ctx.clearRect(0,0,W,H);
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = dateAdd(todayStr(), -i);
    const mins = state.focusLog.filter(f => f.date === d).reduce((s,f) => s+f.minutes, 0);
    days.push({ d, mins, label: new Date(d).toLocaleDateString('zh-CN', { weekday: 'short' }) });
  }
  const max = Math.max(60, ...days.map(d => d.mins));
  const barW = W / days.length * 0.55;
  const gap = W / days.length;
  const css = getComputedStyle(document.body);
  const primary = css.getPropertyValue('--primary').trim() || '#7c3aed';
  const accent = css.getPropertyValue('--accent').trim() || '#06b6d4';
  const dim = css.getPropertyValue('--text-mute').trim() || '#999';

  days.forEach((d, i) => {
    const x = i * gap + (gap - barW) / 2;
    const h = (d.mins / max) * (H - 40);
    const y = H - 22 - h;
    const grad = ctx.createLinearGradient(0, y, 0, H);
    grad.addColorStop(0, primary); grad.addColorStop(1, accent);
    ctx.fillStyle = grad;
    roundRect(ctx, x, y, barW, h, 6, true);
    ctx.fillStyle = dim; ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(d.label, x + barW/2, H - 6);
    if (d.mins > 0) { ctx.fillStyle = primary; ctx.font = 'bold 11px sans-serif'; ctx.fillText(d.mins, x + barW/2, y - 5); }
  });
}

function drawInsightFocus() {
  const c = document.getElementById('insightFocusChart');
  if (!c) return;
  const ctx = c.getContext('2d');
  const W = c.width = c.offsetWidth; const H = c.height = 180;
  ctx.clearRect(0,0,W,H);
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = dateAdd(todayStr(), -i);
    const mins = state.focusLog.filter(f => f.date === d).reduce((s,f) => s+f.minutes, 0);
    days.push({ d, mins });
  }
  const max = Math.max(60, ...days.map(d => d.mins));
  const css = getComputedStyle(document.body);
  const primary = css.getPropertyValue('--primary').trim() || '#7c3aed';
  // 折线
  ctx.strokeStyle = primary; ctx.lineWidth = 2.5; ctx.beginPath();
  days.forEach((d, i) => {
    const x = (i / (days.length - 1)) * (W - 30) + 15;
    const y = H - 30 - (d.mins / max) * (H - 60);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  // 填充
  ctx.lineTo(W - 15, H - 30); ctx.lineTo(15, H - 30); ctx.closePath();
  const grad = ctx.createLinearGradient(0,0,0,H);
  grad.addColorStop(0, primary + '66'); grad.addColorStop(1, primary + '00');
  ctx.fillStyle = grad; ctx.fill();
  // 点
  ctx.fillStyle = primary;
  days.forEach((d, i) => {
    const x = (i / (days.length - 1)) * (W - 30) + 15;
    const y = H - 30 - (d.mins / max) * (H - 60);
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI*2); ctx.fill();
  });
  // 标签
  ctx.fillStyle = css.getPropertyValue('--text-mute').trim();
  ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
  days.forEach((d, i) => {
    const x = (i / (days.length - 1)) * (W - 30) + 15;
    ctx.fillText(new Date(d.d).toLocaleDateString('zh-CN', { month:'numeric', day:'numeric' }), x, H - 10);
  });
}

function drawInsightHabits() {
  const c = document.getElementById('insightHabitChart');
  if (!c) return;
  const ctx = c.getContext('2d');
  const W = c.width = c.offsetWidth; const H = c.height = 180;
  ctx.clearRect(0,0,W,H);
  if (state.habits.length === 0) {
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text-mute').trim();
    ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('还没有习惯记录', W/2, H/2);
    return;
  }
  // 横向条 - 最近 30 天完成率
  const rowH = Math.min(28, (H - 20) / state.habits.length);
  state.habits.slice(0, 6).forEach((h, i) => {
    let count = 0;
    for (let k = 0; k < 30; k++) if (h.checks.includes(dateAdd(todayStr(), -k))) count++;
    const rate = count / 30;
    const y = 10 + i * rowH;
    ctx.fillStyle = '#ffffff10'; roundRect(ctx, 80, y + 6, W - 100, rowH - 14, 4, true);
    ctx.fillStyle = h.color; roundRect(ctx, 80, y + 6, (W - 100) * rate, rowH - 14, 4, true);
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text').trim();
    ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(h.name.slice(0, 6), 6, y + rowH/2 + 4);
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text-mute').trim();
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(rate*100)}%`, W - 4, y + rowH/2 + 4);
  });
}

function drawInsightMood() {
  const c = document.getElementById('insightMoodChart');
  if (!c) return;
  const ctx = c.getContext('2d');
  const W = c.width = c.offsetWidth; const H = c.height = 180;
  ctx.clearRect(0,0,W,H);
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = dateAdd(todayStr(), -i);
    const m = state.moodLog.find(x => x.date === d);
    days.push({ d, mood: m?m.mood:null });
  }
  if (days.every(d => d.mood === null)) {
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text-mute').trim();
    ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('还没有心情记录', W/2, H/2);
    return;
  }
  const css = getComputedStyle(document.body);
  const colors = ['#ef4444', '#f59e0b', '#84cc16', '#10b981', '#06b6d4'];
  ctx.strokeStyle = css.getPropertyValue('--primary').trim();
  ctx.lineWidth = 2;
  let last = null;
  days.forEach((d, i) => {
    if (d.mood === null) return;
    const x = (i / (days.length - 1)) * (W - 30) + 15;
    const y = H - 30 - ((d.mood - 1) / 4) * (H - 60);
    if (last) {
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(x, y); ctx.stroke();
    }
    last = { x, y };
  });
  days.forEach((d, i) => {
    if (d.mood === null) return;
    const x = (i / (days.length - 1)) * (W - 30) + 15;
    const y = H - 30 - ((d.mood - 1) / 4) * (H - 60);
    ctx.fillStyle = colors[d.mood-1]; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI*2); ctx.fill();
  });
}

function roundRect(ctx, x, y, w, h, r, fill) {
  if (w < 0 || h < 0) return;
  r = Math.min(r, w/2, h/2);
  ctx.beginPath();
  ctx.moveTo(x+r, y);
  ctx.arcTo(x+w, y, x+w, y+h, r);
  ctx.arcTo(x+w, y+h, x, y+h, r);
  ctx.arcTo(x, y+h, x, y, r);
  ctx.arcTo(x, y, x+w, y, r);
  ctx.closePath();
  if (fill) ctx.fill();
}

/* ============================================================
   AI 智能建议（基于本地启发式规则）
   ============================================================ */
function generateAISuggestion() {
  const tips = [];
  const todayMin = state.focusLog.filter(f => f.date === todayStr()).reduce((s,f) => s+f.minutes, 0);
  const last7 = [];
  for (let i = 0; i < 7; i++) {
    const d = dateAdd(todayStr(), -i);
    last7.push(state.focusLog.filter(f => f.date === d).reduce((s,f) => s+f.minutes, 0));
  }
  const avg7 = last7.reduce((a,b) => a+b, 0) / 7;
  if (todayMin === 0) tips.push('🌱 今天还没有专注记录，从一段 10 分钟的短冲刺开始如何？');
  else if (todayMin >= avg7 * 1.3 && avg7 > 0) tips.push(`🔥 今日专注 ${todayMin} 分钟，比近 7 日平均高出 ${Math.round((todayMin/avg7 - 1)*100)}%，状态在线！`);
  else if (todayMin < avg7 * 0.5 && avg7 > 0) tips.push(`☕ 今日仅专注 ${todayMin} 分钟，低于平均水平。也许是时候休息一下，明天再战。`);

  // 时段分析
  const hourBuckets = new Array(24).fill(0);
  state.focusLog.forEach(f => { hourBuckets[new Date(f.ts).getHours()] += f.minutes; });
  const peak = hourBuckets.indexOf(Math.max(...hourBuckets));
  if (Math.max(...hourBuckets) > 30) tips.push(`⏰ 你的高效时段集中在 <b>${peak}:00 - ${peak+1}:00</b>，建议把最重要的任务安排在这个时段。`);

  // 习惯
  if (state.habits.length === 0) tips.push('✦ 还没有习惯卡片，建议添加 1-3 个小习惯（如阅读 10 分钟、写感恩日记），日积月累的力量惊人。');
  const lostHabits = state.habits.filter(h => habitStreak(h) === 0 && h.checks.length > 0);
  if (lostHabits.length > 0) tips.push(`⚠ 习惯「${lostHabits[0].name}」中断了，研究表明：重新开始永远比放弃便宜。`);

  // 心情
  const recent7Mood = state.moodLog.filter(m => dateDiff(m.date, todayStr()) <= 7);
  if (recent7Mood.length >= 3) {
    const avg = recent7Mood.reduce((s,m) => s+m.mood, 0) / recent7Mood.length;
    if (avg < 2.5) tips.push(`💙 近 7 天平均心情偏低（${avg.toFixed(1)}/5），别忘了照顾自己。哪怕只是出门走走。`);
    else if (avg >= 4) tips.push(`🌈 近期心情 ${avg.toFixed(1)}/5，状态极佳！把这种感觉记录下来，会成为未来的力量。`);
  }

  // 任务积压
  const pending = state.tasks.filter(t => !t.done).length;
  if (pending > 15) tips.push(`📋 还有 ${pending} 个未完成任务，建议筛选 3 个今日必做，其余进入"以后再说"清单。`);

  if (tips.length === 0) tips.push('✨ 一切都在轨道上。继续保持节奏，你比想象中走得更远。');
  return tips.map(t => `<div style="margin-bottom:10px">${t}</div>`).join('');
}

/* ============================================================
   导入 / 导出
   ============================================================ */
function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `flowmind-backup-${todayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  toast('已导出备份文件', 'success');
}

function importData(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const obj = JSON.parse(e.target.result);
      if (!obj.user || !obj.settings) throw new Error('invalid');
      if (!confirm('确定要用此文件覆盖当前所有数据吗？')) return;
      state = { ...DEFAULT_DATA(), ...obj };
      save();
      toast('已导入数据，即将刷新…', 'success');
      setTimeout(() => location.reload(), 1200);
    } catch (err) {
      toast('文件格式错误', 'error');
    }
  };
  reader.readAsText(file);
}

/* ============================================================
   小工具
   ============================================================ */
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])); }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function priorityLabel(p) { return { low:'普通', medium:'重要', high:'紧急' }[p] || p; }
function priorityRank(p) { return { low:1, medium:2, high:3 }[p] || 0; }
function themeName(t) { return { dark:'暗夜紫', light:'晨曦白', ocean:'海洋蓝', forest:'森林绿' }[t] || t; }

/* ============================================================
   启动
   ============================================================ */
window.addEventListener('DOMContentLoaded', () => App.init());

// 窗口尺寸变化时重绘图表
window.addEventListener('resize', () => {
  if (document.getElementById('view-dashboard').classList.contains('active')) drawWeeklyChart();
  if (document.getElementById('view-insights').classList.contains('active')) { drawInsightFocus(); drawInsightHabits(); drawInsightMood(); }
});

// 暴露给 onclick
window.App = App;
