-- 在 Supabase SQL Editor 中执行以下语句
-- https://app.supabase.com → 你的项目 → SQL Editor

-- 创建任务表
CREATE TABLE IF NOT EXISTS tasks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  completed BOOLEAN DEFAULT false,
  assignee INTEGER DEFAULT 0 CHECK (assignee IN (0, 1, 2)),
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  due_date DATE
);

-- 按创建时间降序索引（加快列表查询）
CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON tasks(created_at DESC);

-- 按负责人索引（加快筛选）
CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks(assignee);

-- 启用实时同步（Supabase 默认启用，如不生效手动执行）
ALTER PUBLICATION supabase_realtime ADD TABLE tasks;

-- 允许公开访问（内部团队使用，无需认证）
-- 注意：这意味着知道你的 Supabase URL 和 anon key 的人都能读写
-- 仅适用于小团队内部使用的场景
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "允许所有操作"
  ON tasks
  FOR ALL
  USING (true)
  WITH CHECK (true);
