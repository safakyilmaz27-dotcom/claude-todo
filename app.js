const SUPABASE_URL = 'https://pvpmwbbjvowyzsumbqrp.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB2cG13YmJqdm93eXpzdW1icXJwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgwNTc0MDIsImV4cCI6MjA5MzYzMzQwMn0.pm5WfGvdVEOCdb8VmzzswkQaqowjCe4M5BF7Yrzb8Ws';

const headers = {
  'apikey': SUPABASE_ANON_KEY,
  'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
  'Prefer': 'return=representation'
};

async function api(path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1${path}`, { headers, ...options });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || res.statusText);
  }
  return res.status === 204 ? null : res.json();
}

const fetchTodos = () => api('/todos?select=*&order=created_at.desc');
const createTodo = (text) => api('/todos', { method: 'POST', body: JSON.stringify({ text }) });
const updateTodo = (id, patch) => api(`/todos?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
const deleteTodo = (id) => api(`/todos?id=eq.${id}`, { method: 'DELETE', headers: { ...headers, 'Prefer': '' } });
const deleteCompleted = () => api('/todos?done=eq.true', { method: 'DELETE', headers: { ...headers, 'Prefer': '' } });

// ---- UI ----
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

load();
