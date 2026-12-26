export function addTask(tasks, { title, subject, minutes }) {
  const cleanTitle = String(title || '').trim();
  const cleanSubject = String(subject || 'General').trim() || 'General';
  const parsedMinutes = Number(minutes);

  if (!cleanTitle) {
    throw new Error('Task title is required.');
  }
  if (!Number.isFinite(parsedMinutes) || parsedMinutes <= 0) {
    throw new Error('Estimated minutes must be a positive number.');
  }

  const nextTask = {
    id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: cleanTitle,
    subject: cleanSubject,
    minutes: Math.round(parsedMinutes),
    done: false,
    createdAt: new Date().toISOString(),
  };

  return [nextTask, ...tasks];
}

export function toggleTask(tasks, id) {
  return tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task));
}

export function deleteTask(tasks, id) {
  return tasks.filter((task) => task.id !== id);
}

export function filterTasks(tasks, filter) {
  if (filter === 'active') return tasks.filter((t) => !t.done);
  if (filter === 'completed') return tasks.filter((t) => t.done);
  return tasks;
}

export function summarizePlan(tasks) {
  const totalCount = tasks.length;
  const completedCount = tasks.filter((t) => t.done).length;
  const totalMinutes = tasks.reduce((sum, t) => sum + Number(t.minutes || 0), 0);
  const completedMinutes = tasks
    .filter((t) => t.done)
    .reduce((sum, t) => sum + Number(t.minutes || 0), 0);

  return { totalCount, completedCount, totalMinutes, completedMinutes };
}
