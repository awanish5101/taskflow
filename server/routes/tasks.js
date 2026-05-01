const router = require('express').Router({ mergeParams: true })
const db = require('../db')
const { requireAuth, requireMember, requireProjectAdmin } = require('../middleware/auth')

router.get('/', requireAuth, requireMember, (req, res) => {
  const { status, priority, assigned_to } = req.query
  let q = `
    SELECT t.*,
      a.name as assignee_name, a.email as assignee_email,
      c.name as created_by_name
    FROM tasks t
    LEFT JOIN users a ON a.id = t.assigned_to
    JOIN users c ON c.id = t.created_by
    WHERE t.project_id = ?
  `
  const params = [req.params.projectId]

  if (status) { q += ' AND t.status = ?'; params.push(status) }
  if (priority) { q += ' AND t.priority = ?'; params.push(priority) }
  if (assigned_to) { q += ' AND t.assigned_to = ?'; params.push(assigned_to) }

  q += ' ORDER BY t.created_at DESC'

  res.json(db.prepare(q).all(...params))
})

router.post('/', requireAuth, requireMember, (req, res) => {
  const { title, description, assigned_to, priority, due_date } = req.body
  if (!title?.trim()) return res.status(400).json({ error: 'title required' })

  if (assigned_to) {
    const ok = db.prepare('SELECT 1 FROM members WHERE project_id = ? AND user_id = ?').get(req.params.projectId, assigned_to)
    if (!ok) return res.status(400).json({ error: 'assignee must be a project member' })
  }

  const { lastInsertRowid } = db.prepare(`
    INSERT INTO tasks (title, description, project_id, assigned_to, created_by, priority, due_date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    title.trim(),
    description?.trim() || null,
    req.params.projectId,
    assigned_to || null,
    req.user.id,
    priority || 'medium',
    due_date || null
  )

  const task = db.prepare(`
    SELECT t.*, a.name as assignee_name, c.name as created_by_name
    FROM tasks t
    LEFT JOIN users a ON a.id = t.assigned_to
    JOIN users c ON c.id = t.created_by
    WHERE t.id = ?
  `).get(lastInsertRowid)

  res.status(201).json(task)
})

router.patch('/:taskId', requireAuth, requireMember, (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ? AND project_id = ?')
    .get(req.params.taskId, req.params.projectId)

  if (!task) return res.status(404).json({ error: 'task not found' })

  const canEdit =
    req.user.role === 'admin' ||
    req.project.owner_id === req.user.id ||
    req.projectMember?.role === 'admin' ||
    task.created_by === req.user.id ||
    task.assigned_to === req.user.id

  if (!canEdit) return res.status(403).json({ error: 'not allowed to edit this task' })

  const { title, description, assigned_to, status, priority, due_date } = req.body

  db.prepare(`
    UPDATE tasks SET
      title = COALESCE(?, title),
      description = COALESCE(?, description),
      assigned_to = ?,
      status = COALESCE(?, status),
      priority = COALESCE(?, priority),
      due_date = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
    title?.trim() || null,
    description?.trim() || null,
    assigned_to !== undefined ? (assigned_to || null) : task.assigned_to,
    status || null,
    priority || null,
    due_date !== undefined ? (due_date || null) : task.due_date,
    req.params.taskId
  )

  const updated = db.prepare(`
    SELECT t.*, a.name as assignee_name, c.name as created_by_name
    FROM tasks t
    LEFT JOIN users a ON a.id = t.assigned_to
    JOIN users c ON c.id = t.created_by
    WHERE t.id = ?
  `).get(req.params.taskId)

  res.json(updated)
})

router.delete('/:taskId', requireAuth, requireMember, requireProjectAdmin, (req, res) => {
  db.prepare('DELETE FROM tasks WHERE id = ? AND project_id = ?').run(req.params.taskId, req.params.projectId)
  res.json({ ok: true })
})

module.exports = router
