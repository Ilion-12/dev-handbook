import test from 'node:test';
import assert from 'node:assert/strict';
import { addTask, toggleTask, deleteTask, filterTasks, summarizePlan } from './planner-core.mjs';

test('addTask creates a valid task and rejects empty titles', () => {
  const list = addTask([], { title: 'Review CSS Grid', subject: 'Web', minutes: 45 });
  assert.equal(list.length, 1);
  assert.equal(list[0].title, 'Review CSS Grid');
  assert.equal(list[0].done, false);

  assert.throws(() => addTask([], { title: '   ', subject: 'Web', minutes: 20 }), /title is required/i);
  assert.throws(() => addTask([], { title: 'Read docs', subject: 'Web', minutes: 0 }), /positive number/i);
});

test('toggleTask, filterTasks, deleteTask, and summarizePlan work cleanly', () => {
  let tasks = addTask([], { title: 'Git basics', subject: 'Git', minutes: 30 });
  tasks = addTask(tasks, { title: 'Python loops', subject: 'Python', minutes: 45 });

  const firstId = tasks[0].id;
  tasks = toggleTask(tasks, firstId);

  assert.equal(filterTasks(tasks, 'completed').length, 1);
  assert.equal(filterTasks(tasks, 'active').length, 1);

  const summary = summarizePlan(tasks);
  assert.equal(summary.totalCount, 2);
  assert.equal(summary.completedCount, 1);
  assert.equal(summary.totalMinutes, 75);
  assert.equal(summary.completedMinutes, 45);

  tasks = deleteTask(tasks, firstId);
  assert.equal(tasks.length, 1);
});
