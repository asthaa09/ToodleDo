// Hello Kitty Study Hub - App Logic

// ===== Auth (Sign Up / Sign In) =====
const loginPage = document.getElementById('loginPage');
const app = document.querySelector('.app');
const loginForm = document.getElementById('loginForm');
const signUpForm = document.getElementById('signUpForm');
const signInTab = document.getElementById('signInTab');
const signUpTab = document.getElementById('signUpTab');
const logoutBtn = document.getElementById('logoutBtn');

const USERS_KEY = 'studyHubUsers';

function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY)) || {};
  } catch {
    return {};
  }
}

function saveUser(username, password) {
  const users = getUsers();
  users[username.toLowerCase().trim()] = password;
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function showApp() {
  loginPage.classList.add('hidden');
  app.classList.remove('hidden');
  renderTodos(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');
  updateDashboard();
  updateTimerDisplay();
  renderReminders();
  renderNotes();
}

function showLogin() {
  loginPage.classList.remove('hidden');
  app.classList.add('hidden');
}

function switchTab(toSignIn) {
  signInTab.classList.toggle('active', toSignIn);
  signUpTab.classList.toggle('active', !toSignIn);
  loginForm.classList.toggle('hidden', !toSignIn);
  signUpForm.classList.toggle('hidden', toSignIn);
  document.getElementById('loginError').classList.add('hidden');
  document.getElementById('signUpError').classList.add('hidden');
  document.getElementById('signUpSuccess').classList.add('hidden');
}

if (signInTab) signInTab.addEventListener('click', () => switchTab(true));
if (signUpTab) signUpTab.addEventListener('click', () => switchTab(false));

loginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const userInput = document.getElementById('loginUser').value.trim();
  const pass = document.getElementById('loginPass').value;
  const errEl = document.getElementById('loginError');
  errEl.classList.add('hidden');

  if (!userInput || !pass) {
    errEl.textContent = 'Enter username and password';
    errEl.classList.remove('hidden');
    return;
  }

  const users = getUsers();
  const key = userInput.toLowerCase();
  if (!users[key] || users[key] !== pass) {
    errEl.textContent = 'Invalid username or password';
    errEl.classList.remove('hidden');
    return;
  }

  localStorage.setItem('studyLoggedIn', 'true');
  localStorage.setItem('studyUser', userInput);
  showApp();
});

signUpForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const userInput = document.getElementById('signUpUser').value.trim();
  const pass = document.getElementById('signUpPass').value;
  const passConfirm = document.getElementById('signUpPassConfirm').value;
  const errEl = document.getElementById('signUpError');
  const okEl = document.getElementById('signUpSuccess');
  errEl.classList.add('hidden');
  okEl.classList.add('hidden');

  if (!userInput || !pass || !passConfirm) {
    errEl.textContent = 'Fill all fields';
    errEl.classList.remove('hidden');
    return;
  }
  if (pass !== passConfirm) {
    errEl.textContent = 'Passwords do not match';
    errEl.classList.remove('hidden');
    return;
  }
  if (pass.length < 4) {
    errEl.textContent = 'Password must be at least 4 characters';
    errEl.classList.remove('hidden');
    return;
  }

  const users = getUsers();
  const key = userInput.toLowerCase();
  if (users[key]) {
    errEl.textContent = 'Username already taken';
    errEl.classList.remove('hidden');
    return;
  }

  saveUser(userInput, pass);
  okEl.textContent = 'Account created! Switch to Sign In.';
  okEl.classList.remove('hidden');
  document.getElementById('signUpUser').value = '';
  document.getElementById('signUpPass').value = '';
  document.getElementById('signUpPassConfirm').value = '';
});

if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('studyLoggedIn');
    localStorage.removeItem('studyUser');
    showLogin();
  });
}

// ===== State =====
let todos = JSON.parse(localStorage.getItem('studyTodos')) || [];
let reminders = JSON.parse(localStorage.getItem('studyReminders')) || [];
let notes = JSON.parse(localStorage.getItem('studyNotes')) || [];
let timerInterval = null;
let timerRemaining = 25 * 60; // seconds
let totalStudySeconds = parseInt(localStorage.getItem('totalStudySeconds')) || 0;
let streak = parseInt(localStorage.getItem('studyStreak')) || 0;
let lastStudyDate = localStorage.getItem('lastStudyDate') || '';

// ===== DOM Elements =====
const pages = document.querySelectorAll('.page');
const navLinks = document.querySelectorAll('.nav-link');
const todoInput = document.getElementById('todoInput');
const addTodoBtn = document.getElementById('addTodo');
const todoList = document.getElementById('todoList');
const todoPriority = document.getElementById('todoPriority');
const filterBtns = document.querySelectorAll('.filter-btn');
const timerMinutesEl = document.getElementById('timerMinutes');
const timerSecondsEl = document.getElementById('timerSeconds');
const timerStart = document.getElementById('timerStart');
const timerPause = document.getElementById('timerPause');
const timerReset = document.getElementById('timerReset');
const presetBtns = document.querySelectorAll('.preset-btn');
const timerHoursEl = document.getElementById('timerHours');
const timerMinsEl = document.getElementById('timerMins');
const setCustomTimerBtn = document.getElementById('setCustomTimer');
const reminderInput = document.getElementById('reminderInput');
const reminderModal = document.getElementById('reminderModal');
const reminderText = document.getElementById('reminderText');
const closeModal = document.getElementById('closeModal');

// ===== Navigation =====
navLinks.forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const targetId = link.getAttribute('href').slice(1);
    
    navLinks.forEach(l => l.classList.remove('active'));
    link.classList.add('active');
    
    pages.forEach(p => {
      p.classList.toggle('active', p.id === targetId);
    });
    
    if (targetId === 'dashboard') updateDashboard();
    if (targetId === 'reminders') renderReminders();
    if (targetId === 'notes') renderNotes();
  });
});

// ===== Todo =====
function renderTodos(filter = 'all') {
  const filtered = filter === 'all' ? todos : 
    filter === 'done' ? todos.filter(t => t.done) : todos.filter(t => !t.done);
  
  todoList.innerHTML = filtered.length === 0 
    ? '<li class="todo-item"><span class="todo-text empty">No tasks yet. Add one above!</span></li>'
    : filtered.map((todo, i) => {
        const idx = todos.indexOf(todo);
        return `
          <li class="todo-item ${todo.done ? 'done' : ''}" data-idx="${idx}">
            <div class="todo-check">${todo.done ? '✓' : ''}</div>
            <span class="todo-text">${escapeHtml(todo.text)}</span>
            <span class="todo-priority ${todo.priority}">${todo.priority}</span>
            <button class="todo-delete" data-idx="${idx}">🗑️</button>
          </li>
        `;
      }).join('');

  // Attach listeners
  todoList.querySelectorAll('.todo-check').forEach(el => {
    el.addEventListener('click', () => {
      const idx = parseInt(el.closest('.todo-item').dataset.idx);
      todos[idx].done = !todos[idx].done;
      saveTodos();
      renderTodos(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');
      updateDashboard();
    });
  });

  todoList.querySelectorAll('.todo-delete').forEach(el => {
    el.addEventListener('click', () => {
      const idx = parseInt(el.closest('.todo-item').dataset.idx);
      todos.splice(idx, 1);
      saveTodos();
      renderTodos(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');
      updateDashboard();
    });
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function saveTodos() {
  localStorage.setItem('studyTodos', JSON.stringify(todos));
}

addTodoBtn.addEventListener('click', addTodo);
todoInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') addTodo(); });

function addTodo() {
  const text = todoInput.value.trim();
  if (!text) return;
  
  todos.unshift({
    text,
    done: false,
    priority: todoPriority.value
  });
  todoInput.value = '';
  saveTodos();
  renderTodos(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');
  updateDashboard();
}

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderTodos(btn.dataset.filter);
  });
});

// ===== Timer =====
function getTimerDurationSeconds() {
  const hrs = parseInt(timerHoursEl?.value) || 0;
  const mins = parseInt(timerMinsEl?.value) || 0;
  return hrs * 3600 + mins * 60;
}

setCustomTimerBtn?.addEventListener('click', () => {
  presetBtns.forEach(b => b.classList.remove('active'));
  const total = getTimerDurationSeconds();
  if (total > 0) {
    timerRemaining = total;
    timerHoursEl.value = Math.floor(total / 3600);
    timerMinsEl.value = Math.floor((total % 3600) / 60);
    updateTimerDisplay();
  }
});

presetBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    presetBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const mins = parseInt(btn.dataset.minutes);
    timerRemaining = mins * 60;
    timerHoursEl.value = 0;
    timerMinsEl.value = mins;
    updateTimerDisplay();
  });
});

timerStart.addEventListener('click', () => {
  if (timerInterval) return;
  timerInterval = setInterval(() => {
    timerRemaining--;
    updateTimerDisplay();
    if (timerRemaining <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      onTimerComplete();
    }
  }, 1000);
});

timerPause.addEventListener('click', () => {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
});

timerReset.addEventListener('click', () => {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  const activePreset = document.querySelector('.preset-btn.active');
  if (activePreset) {
    timerRemaining = parseInt(activePreset.dataset.minutes) * 60;
  } else {
    timerRemaining = getTimerDurationSeconds() || 25 * 60;
  }
  updateTimerDisplay();
});

function updateTimerDisplay() {
  const total = timerRemaining;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    timerMinutesEl.textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  } else {
    timerMinutesEl.textContent = String(m).padStart(2, '0');
  }
  timerSecondsEl.textContent = String(s).padStart(2, '0');
}

function onTimerComplete() {
  const preset = document.querySelector('.preset-btn.active');
  const studySeconds = preset ? parseInt(preset.dataset.minutes) * 60 : getTimerDurationSeconds() || 25 * 60;
  totalStudySeconds += studySeconds;
  localStorage.setItem('totalStudySeconds', totalStudySeconds.toString());
  updateStreak();
  
  const msg = reminderInput.value.trim() || 'Take a short break!';
  reminderText.textContent = msg;
  reminderModal.classList.remove('hidden');
}

closeModal.addEventListener('click', () => {
  reminderModal.classList.add('hidden');
  const activePreset = document.querySelector('.preset-btn.active');
  if (activePreset) {
    timerRemaining = parseInt(activePreset.dataset.minutes) * 60;
  } else {
    timerRemaining = getTimerDurationSeconds() || 25 * 60;
  }
  timerHoursEl.value = Math.floor(timerRemaining / 3600);
  timerMinsEl.value = Math.floor((timerRemaining % 3600) / 60);
  updateTimerDisplay();
  updateDashboard();
});

// ===== Streak =====
function updateStreak() {
  const today = new Date().toDateString();
  if (lastStudyDate === today) return;
  
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toDateString();
  
  if (lastStudyDate === yesterdayStr) {
    streak++;
  } else if (lastStudyDate !== today) {
    streak = 1;
  }
  
  lastStudyDate = today;
  localStorage.setItem('lastStudyDate', lastStudyDate);
  localStorage.setItem('studyStreak', streak.toString());
}

// ===== Reminders =====
const REMINDERS_KEY = 'studyReminders';

function getRemindersKey() {
  return new Date().toDateString();
}

function loadReminders() {
  const key = getRemindersKey();
  const stored = JSON.parse(localStorage.getItem(REMINDERS_KEY)) || {};
  reminders = stored[key] || [];
}

function saveReminders() {
  const key = getRemindersKey();
  const stored = JSON.parse(localStorage.getItem(REMINDERS_KEY)) || {};
  stored[key] = reminders;
  localStorage.setItem(REMINDERS_KEY, JSON.stringify(stored));
}

const reminderItemInput = document.getElementById('reminderItemInput');
const reminderHourSelect = document.getElementById('reminderHour');
const reminderMinuteSelect = document.getElementById('reminderMinute');
const addReminderBtn = document.getElementById('addReminder');
const remindersList = document.getElementById('remindersList');
const dailyReminderModal = document.getElementById('dailyReminderModal');
const dailyReminderText = document.getElementById('dailyReminderText');
const closeDailyReminder = document.getElementById('closeDailyReminder');

addReminderBtn?.addEventListener('click', () => addReminder());
reminderItemInput?.addEventListener('keypress', (e) => { if (e.key === 'Enter') addReminder(); });

function formatReminderTime(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const h12 = h % 12 || 12;
  const ampm = h < 12 ? 'AM' : 'PM';
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

function addReminder() {
  const text = reminderItemInput?.value?.trim();
  const hour = reminderHourSelect?.value || '09';
  const minute = reminderMinuteSelect?.value || '00';
  const time = `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
  if (!text) return;
  loadReminders();
  reminders.push({ text, time, done: false });
  saveReminders();
  reminderItemInput.value = '';
  renderReminders();
  requestNotificationPermission();
}

function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

function checkReminderTimes() {
  loadReminders();
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const fired = [];
  reminders.forEach((r) => {
    if (r.done) return;
    const [h, m] = (r.time || '00:00').split(':').map(Number);
    const remindMins = h * 60 + m;
    if (nowMins >= remindMins) {
      r.done = true;
      fired.push(r.text);
    }
  });
  if (fired.length > 0) {
    saveReminders();
    const msg = fired.join('\n• ');
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('ToodleDo Reminder', { body: msg, icon: 'assets/tabbycat.png' });
      } catch (e) {}
    }
    if (dailyReminderText && dailyReminderModal) {
      dailyReminderText.textContent = msg;
      dailyReminderModal.classList.remove('hidden');
    }
    if (document.querySelector('.app:not(.hidden)')) renderReminders();
  }
}

setInterval(checkReminderTimes, 30000);
checkReminderTimes();
if ('Notification' in window && Notification.permission === 'default') {
  Notification.requestPermission();
}

closeDailyReminder?.addEventListener('click', () => {
  dailyReminderModal?.classList.add('hidden');
  renderReminders();
});

function renderReminders() {
  loadReminders();
  if (!remindersList) return;
  reminders.forEach(r => { if (!r.time) r.time = '09:00'; });
  remindersList.innerHTML = reminders.length === 0
    ? '<li class="reminder-item"><span class="reminder-item-text empty">No reminders for today. Add one above!</span></li>'
    : reminders.map((r, i) => `
        <li class="reminder-item ${r.done ? 'done' : ''}" data-idx="${i}">
          <div class="reminder-check">${r.done ? '✓' : ''}</div>
          <span class="reminder-time">${formatReminderTime(r.time)}</span>
          <span class="reminder-item-text">${escapeHtml(r.text)}</span>
          <button class="reminder-delete" data-idx="${i}">🗑️</button>
        </li>
      `).join('');

  remindersList.querySelectorAll('.reminder-check').forEach(el => {
    el.addEventListener('click', () => {
      const idx = parseInt(el.closest('.reminder-item').dataset.idx);
      loadReminders();
      reminders[idx].done = !reminders[idx].done;
      saveReminders();
      renderReminders();
    });
  });

  remindersList.querySelectorAll('.reminder-delete').forEach(el => {
    el.addEventListener('click', () => {
      const idx = parseInt(el.dataset.idx);
      loadReminders();
      reminders.splice(idx, 1);
      saveReminders();
      renderReminders();
    });
  });
}

// ===== Notes =====
const NOTES_KEY = 'studyNotes';

const noteTitleInput = document.getElementById('noteTitleInput');
const noteContentInput = document.getElementById('noteContentInput');
const addNoteBtn = document.getElementById('addNote');
const notesList = document.getElementById('notesList');

function formatNoteContent(text) {
  if (!text) return '';
  const lines = text.split('\n');
  let html = '';
  let inList = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('* ')) {
      if (!inList) { html += '<ul>'; inList = true; }
      html += '<li>' + escapeHtml(trimmed.slice(2)) + '</li>';
    } else {
      if (inList) { html += '</ul>'; inList = false; }
      html += escapeHtml(line || ' ') + '<br>';
    }
  }
  if (inList) html += '</ul>';
  return html;
}

addNoteBtn?.addEventListener('click', () => addNote());

function addNote() {
  const title = noteTitleInput?.value?.trim();
  const content = noteContentInput?.value?.trim() || '';
  if (!title) return;
  notes.push({ title, content, id: Date.now() });
  saveNotes();
  noteTitleInput.value = '';
  noteContentInput.value = '';
  renderNotes();
}

function saveNotes() {
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}

function renderNotes() {
  if (!notesList) return;
  if (notes.length === 0) {
    notesList.innerHTML = '<p class="note-empty">No notes yet. Add one above!</p>';
    return;
  }
  notesList.innerHTML = notes.map((n, i) => `
    <div class="note-card">
      <div class="note-card-header">
        <h3 class="note-card-title">${escapeHtml(n.title)}</h3>
        <button class="note-card-delete" data-idx="${i}">🗑️</button>
      </div>
      <div class="note-card-content">${formatNoteContent(n.content)}</div>
    </div>
  `).join('');

  notesList.querySelectorAll('.note-card-delete').forEach(el => {
    el.addEventListener('click', () => {
      const idx = parseInt(el.dataset.idx);
      notes.splice(idx, 1);
      saveNotes();
      renderNotes();
    });
  });
}

// ===== Dashboard =====
function updateDashboard() {
  const done = todos.filter(t => t.done).length;
  const inProgress = todos.filter(t => !t.done).length;
  
  document.getElementById('tasksDone').textContent = done;
  document.getElementById('tasksInProgress').textContent = inProgress;
  document.getElementById('totalStudyTime').textContent = Math.floor(totalStudySeconds / 60) + 'm';
  document.getElementById('streak').textContent = streak + ' days';

  const upcoming = todos.filter(t => !t.done).slice(0, 5);
  const list = document.getElementById('upcomingTasks');
  list.innerHTML = upcoming.length === 0
    ? '<li class="empty">No upcoming tasks</li>'
    : upcoming.map(t => `<li>${escapeHtml(t.text)}</li>`).join('');
}

// ===== Init =====
if (localStorage.getItem('studyLoggedIn') === 'true') {
  showApp();
} else {
  showLogin();
}
