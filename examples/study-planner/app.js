import { addTask, toggleTask, deleteTask, filterTasks, summarizePlan } from './planner-core.mjs';

const STORAGE_KEY = 'study-planner:v1';
let currentFilter = 'all';

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTasks(tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota errors
  }
}

let tasks = loadTasks();

const form = document.getElementById('task-form');
const errorEl = document.getElementById('form-error');
const listEl = document.getElementById('task-list');
const emptyEl = document.getElementById('empty-state');
const summaryEl = document.getElementById('summary-bar');
const filterBtns = Array.from(document.querySelectorAll('[data-filter]'));

function render() {
  const summary = summarizePlan(tasks);
  summaryEl.textContent = `${summary.completedCount} of ${summary.totalCount} sessions completed · ${summary.completedMinutes}/${summary.totalMinutes} min done`;

  const visible = filterTasks(tasks, currentFilter);
  listEl.replaceChildren();
  emptyEl.hidden = visible.length > 0;

  for (const task of visible) {
    const li = document.createElement('li');
    li.className = `task-item${task.done ? ' done' : ''}`;

    const left = document.createElement('label');
    left.style.display = 'flex';
    left.style.alignItems = 'center';
    left.style.gap = '0.5rem';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.addEventListener('change', () => {
      tasks = toggleTask(tasks, task.id);
      saveTasks(tasks);
      render();
    });

    const titleSpan = document.createElement('span');
    titleSpan.className = 'task-title';
    titleSpan.textContent = `${task.title} (${task.subject} · ${task.minutes} min)`;

    left.append(checkbox, titleSpan);

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', () => {
      tasks = deleteTask(tasks, task.id);
      saveTasks(tasks);
      render();
    });

    li.append(left, removeBtn);
    listEl.appendChild(li);
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  errorEl.hidden = true;
  const data = new FormData(form);

  try {
    tasks = addTask(tasks, {
      title: data.get('title'),
      subject: data.get('subject'),
      minutes: data.get('minutes'),
    });
    saveTasks(tasks);
    form.reset();
    document.getElementById('minutes-input').value = '30';
    render();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.hidden = false;
  }
});

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    currentFilter = btn.getAttribute('data-filter') || 'all';
    filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    render();
  });
});

render();
