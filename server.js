const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const PORT = 3000;

// JSON 解析
app.use(express.json());

// 静态文件
app.use(express.static(__dirname));

// 初始化数据库
const db = new Database('tasks.db');
db.pragma('journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    completed INTEGER DEFAULT 0,
    assignee INTEGER DEFAULT 0,
    priority TEXT DEFAULT 'medium',
    created_at TEXT DEFAULT (datetime('now')),
    completed_at TEXT,
    due_date TEXT
  )
`);

// ─── API 路由 ─────────────────────────

// 获取所有任务
app.get('/api/tasks', (req, res) => {
  const tasks = db.prepare('SELECT * FROM tasks ORDER BY created_at DESC').all();
  // 转换 completed 字段为布尔
  res.json(tasks.map(t => ({ ...t, completed: !!t.completed })));
});

// 创建任务
app.post('/api/tasks', (req, res) => {
  const { id, title, assignee, priority, due_date } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ error: '任务标题不能为空' });
  }
  const task = {
    id: id || require('crypto').randomUUID(),
    title: title.trim(),
    completed: 0,
    assignee: assignee || 0,
    priority: priority || 'medium',
    created_at: new Date().toISOString(),
    completed_at: null,
    due_date: due_date || null,
  };
  db.prepare(`INSERT INTO tasks (id, title, completed, assignee, priority, created_at, completed_at, due_date)
    VALUES (@id, @title, @completed, @assignee, @priority, @created_at, @completed_at, @due_date)`).run(task);
  res.json({ ...task, completed: false });
});

// 更新任务
app.put('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: '任务不存在' });

  const updates = req.body;
  if (updates.title !== undefined) existing.title = updates.title;
  if (updates.completed !== undefined) existing.completed = updates.completed ? 1 : 0;
  if (updates.assignee !== undefined) existing.assignee = updates.assignee;
  if (updates.priority !== undefined) existing.priority = updates.priority;
  if (updates.due_date !== undefined) existing.due_date = updates.due_date;
  if (updates.completed_at !== undefined) existing.completed_at = updates.completed_at;

  db.prepare(`UPDATE tasks SET title=@title, completed=@completed, assignee=@assignee,
    priority=@priority, due_date=@due_date, completed_at=@completed_at WHERE id=@id`).run(existing);
  res.json({ ...existing, completed: !!existing.completed });
});

// 删除任务
app.delete('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  const result = db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  if (result.changes === 0) return res.status(404).json({ error: '任务不存在' });
  res.json({ success: true });
});

// ─── 启动服务 ─────────────────────────

app.listen(PORT, '0.0.0.0', () => {
  console.log('═══════════════════════════════════════');
  console.log('  团队任务板服务已启动');
  console.log('═══════════════════════════════════════');
  console.log('');
  console.log('  本机访问:  http://localhost:3000');
  console.log('  局域网:    http://172.50.55.166:3000');
  console.log('');
  console.log('  把局域网地址发给同事即可访问');
  console.log('');
  console.log('═══════════════════════════════════════');
});
