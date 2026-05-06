const SUPABASE_URL = 'https://pvpmwbbjvowyzsumbqrp.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB2cG13YmJqdm93eXpzdW1icXJwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgwNTc0MDIsImV4cCI6MjA5MzYzMzQwMn0.pm5WfGvdVEOCdb8VmzzswkQaqowjCe4M5BF7Yrzb8Ws';

// ---- Auth ----

let session = null;
let pendingEmail = null;

const authBaseHeaders = {
  'apikey': SUPABASE_ANON_KEY,
  'Content-Type': 'application/json'
};

function getApiHeaders() {
  const token = session ? session.access_token : SUPABASE_ANON_KEY;
  return {
    'apikey': SUPABASE_ANON_KEY,
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
  };
}

async function authFetch(path, body) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1${path}`, {
    method: 'POST',
    headers: authBaseHeaders,
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.msg || data.message || data.error_description || 'İşlem başarısız');
  }
  return data;
}

async function signUp(email, password) {
  return authFetch('/signup', { email, password });
}

async function verifyOtp(email, token) {
  return authFetch('/verify', { type: 'signup', email, token });
}

async function signIn(email, password) {
  return authFetch('/token?grant_type=password', { email, password });
}

function saveSession(s) {
  session = s;
  localStorage.setItem('sb_session', JSON.stringify(s));
}

function loadSession() {
  try {
    const raw = localStorage.getItem('sb_session');
    if (raw) session = JSON.parse(raw);
  } catch {
    session = null;
  }
}

function clearSession() {
  session = null;
  localStorage.removeItem('sb_session');
}

// ---- Auth UI ----

const authContainer = document.getElementById('auth-container');
const todoContainer = document.getElementById('todo-container');

const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const otpForm = document.getElementById('otp-form');

const loginEmail = document.getElementById('login-email');
const loginPassword = document.getElementById('login-password');
const loginBtn = document.getElementById('login-btn');
const loginError = document.getElementById('login-error');

const regEmail = document.getElementById('reg-email');
const regPassword = document.getElementById('reg-password');
const regBtn = document.getElementById('reg-btn');
const regError = document.getElementById('reg-error');

const otpInput = document.getElementById('otp-input');
const otpBtn = document.getElementById('otp-btn');
const otpBackBtn = document.getElementById('otp-back-btn');
const otpError = document.getElementById('otp-error');

const userEmailDisplay = document.getElementById('user-email-display');
const logoutBtn = document.getElementById('logout-btn');

function showAuth() {
  authContainer.style.display = '';
  todoContainer.style.display = 'none';
  showLoginForm();
}

function showApp() {
  authContainer.style.display = 'none';
  todoContainer.style.display = '';
  userEmailDisplay.textContent = session?.user?.email || '';
  load();
}

function showLoginForm() {
  loginForm.style.display = '';
  registerForm.style.display = 'none';
  otpForm.style.display = 'none';
  tabLogin.classList.add('active');
  tabRegister.classList.remove('active');
  loginError.textContent = '';
}

function showRegisterForm() {
  loginForm.style.display = 'none';
  registerForm.style.display = '';
  otpForm.style.display = 'none';
  tabLogin.classList.remove('active');
  tabRegister.classList.add('active');
  regError.textContent = '';
}

function showOtpForm() {
  loginForm.style.display = 'none';
  registerForm.style.display = 'none';
  otpForm.style.display = '';
  otpError.textContent = '';
  otpInput.value = '';
  otpInput.focus();
}

tabLogin.addEventListener('click', showLoginForm);
tabRegister.addEventListener('click', showRegisterForm);
otpBackBtn.addEventListener('click', showRegisterForm);

loginBtn.addEventListener('click', async () => {
  loginError.textContent = '';
  const email = loginEmail.value.trim();
  const password = loginPassword.value;
  if (!email || !password) { loginError.textContent = 'E-posta ve şifre gerekli.'; return; }
  loginBtn.disabled = true;
  loginBtn.textContent = 'Giriş yapılıyor...';
  try {
    const data = await signIn(email, password);
    saveSession(data);
    showApp();
  } catch (e) {
    loginError.textContent = e.message;
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = 'Giriş Yap';
  }
});

regBtn.addEventListener('click', async () => {
  regError.textContent = '';
  const email = regEmail.value.trim();
  const password = regPassword.value;
  if (!email || !password) { regError.textContent = 'E-posta ve şifre gerekli.'; return; }
  if (password.length < 6) { regError.textContent = 'Şifre en az 6 karakter olmalı.'; return; }
  regBtn.disabled = true;
  regBtn.textContent = 'Kayıt olunuyor...';
  try {
    await signUp(email, password);
    pendingEmail = email;
    showOtpForm();
  } catch (e) {
    regError.textContent = e.message;
  } finally {
    regBtn.disabled = false;
    regBtn.textContent = 'Kayıt Ol';
  }
});

otpBtn.addEventListener('click', async () => {
  otpError.textContent = '';
  const token = otpInput.value.trim();
  if (!token || token.length < 6) { otpError.textContent = 'Lütfen 6 haneli kodu girin.'; return; }
  otpBtn.disabled = true;
  otpBtn.textContent = 'Doğrulanıyor...';
  try {
    const data = await verifyOtp(pendingEmail, token);
    saveSession(data);
    showApp();
  } catch (e) {
    otpError.textContent = 'Kod hatalı veya süresi dolmuş. Lütfen tekrar deneyin.';
  } finally {
    otpBtn.disabled = false;
    otpBtn.textContent = 'Doğrula ve Giriş Yap';
  }
});

otpInput.addEventListener('keydown', e => { if (e.key === 'Enter') otpBtn.click(); });
loginPassword.addEventListener('keydown', e => { if (e.key === 'Enter') loginBtn.click(); });

logoutBtn.addEventListener('click', () => {
  clearSession();
  todos = [];
  showAuth();
});

// ---- Todo API ----

async function api(path, options = {}) {
  const h = getApiHeaders();
  const res = await fetch(`${SUPABASE_URL}/rest/v1${path}`, {
    headers: h,
    ...options,
    headers: { ...h, ...(options.headers || {}) }
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || res.statusText);
  }
  return res.status === 204 ? null : res.json();
}

const fetchTodos = () => api('/todos?select=*&order=created_at.desc');
const createTodo = (text) => api('/todos', { method: 'POST', body: JSON.stringify({ text }) });
const updateTodo = (id, patch) => api(`/todos?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
const deleteTodo = (id) => api(`/todos?id=eq.${id}`, { method: 'DELETE', headers: { 'Prefer': '' } });
const deleteCompleted = () => api('/todos?done=eq.true', { method: 'DELETE', headers: { 'Prefer': '' } });

// ---- Todo UI ----

const input = document.getElementById('todo-input');
const addBtn = document.getElementById('add-btn');
const list = document.getElementById('todo-list');
const remaining = document.getElementById('remaining');
const clearBtn = document.getElementById('clear-btn');
const filterBtns = document.querySelectorAll('.filter-btn');

let todos = [];
let filter = 'all';

function setLoading(on) {
  addBtn.disabled = on;
}

function render() {
  const filtered = todos.filter(t => {
    if (filter === 'active') return !t.done;
    if (filter === 'completed') return t.done;
    return true;
  });

  list.innerHTML = '';

  if (filtered.length === 0) {
    list.innerHTML = '<li class="empty">Görev yok</li>';
  } else {
    filtered.forEach(todo => {
      const li = document.createElement('li');
      li.className = 'todo-item' + (todo.done ? ' completed' : '');

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'todo-checkbox';
      cb.checked = todo.done;
      cb.addEventListener('change', () => toggle(todo.id, !todo.done));

      const span = document.createElement('span');
      span.className = 'todo-text';
      span.textContent = todo.text;

      const del = document.createElement('button');
      del.className = 'delete-btn';
      del.textContent = '✕';
      del.addEventListener('click', () => remove(todo.id));

      li.append(cb, span, del);
      list.appendChild(li);
    });
  }

  const active = todos.filter(t => !t.done).length;
  remaining.textContent = `${active} görev kaldı`;
}

async function load() {
  todos = await fetchTodos();
  render();
}

async function add() {
  const text = input.value.trim();
  if (!text) return;
  setLoading(true);
  input.value = '';
  const [created] = await createTodo(text);
  todos.unshift(created);
  render();
  setLoading(false);
}

async function toggle(id, done) {
  await updateTodo(id, { done });
  const t = todos.find(t => t.id === id);
  if (t) t.done = done;
  render();
}

async function remove(id) {
  await deleteTodo(id);
  todos = todos.filter(t => t.id !== id);
  render();
}

addBtn.addEventListener('click', add);
input.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });

clearBtn.addEventListener('click', async () => {
  await deleteCompleted();
  todos = todos.filter(t => !t.done);
  render();
});

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filter = btn.dataset.filter;
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    render();
  });
});

// ---- Init ----
loadSession();
if (session) {
  showApp();
} else {
  showAuth();
}
