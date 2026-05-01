const router = require('express').Router()
const db = require('../db')
const { requireAuth } = require('../middleware/auth')

router.get('/', requireAuth, (req, res) => {
  const uid = req.user.id
  const isAdmin = req.user.role === 'admin'

  const projectCount = isAdmin
    ? db.prepare('SELECT COUNT(*) as n FROM projects').get().n
    : db.prepare('SELECT COUNT(DISTINCT p.id) as n FROM projects p WHERE p.owner_id = ? OR p.id IN (SELECT project_id FROM members WHERE user_id = ?)').get(uid, uid).n

  const taskStats = isAdmin
    ? db.prepare(`
        SELECT
          COUNT(*) as total,
          SUM(status = 'todo') as todo,
          SUM(status = 'in_progress') as in_progress,
          SUM(status = 'done') as done,
          SUM(status != 'done' AND due_date < date('now')) as overdue
        FROM tasks
      `).get()
    : db.prepare(`
        SELECT
          COUNT(*) as total,
          SUM(status = 'todo') as todo,
          SUM(status = 'in_progress') as in_progress,
          SUM(status = 'done') as done,
          SUM(status != 'done' AND due_date < date('now')) as overdue
        FROM tasks
        WHERE assigned_to = ? OR created_by = ?
      `).get(uid, uid)

  const myTasks = db.prepare(`
    SELECT t.*, p.name as project_name, u.name as assignee_name
    FROM tasks t
    JOIN projects p ON p.id = t.project_id
    LEFT JOIN users u ON u.id = t.assigned_to
    WHERE t.assigned_to = ? AND t.status != 'done'
    ORDER BY
      CASE WHEN t.due_date IS NULL THEN 1 ELSE 0 END,
      t.due_date ASC,
      CASE t.priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END
    LIMIT 8
  `).all(uid)

  const overdueTasks = isAdmin
    ? db.prepare(`
        SELECT t.*, p.name as project_name, u.name as assignee_name
        FROM tasks t JOIN projects p ON p.id = t.project_id
        LEFT JOIN users u ON u.id = t.assigned_to
        WHERE t.status != 'done' AND t.due_date < date('now')
        ORDER BY t.due_date ASC LIMIT 6
      `).all()
    : db.prepare(`
        SELECT t.*, p.name as project_name, u.name as assignee_name
        FROM tasks t JOIN projects p ON p.id = t.project_id
        LEFT JOIN users u ON u.id = t.assigned_to
        WHERE t.status != 'done' AND t.due_date < date('now')
          AND (t.assigned_to = ? OR t.created_by = ?)
        ORDER BY t.due_date ASC LIMIT 6
      `).all(uid, uid)

  const recentTasks = isAdmin
    ? db.prepare(`
        SELECT t.*, p.name as project_name, u.name as assignee_name
        FROM tasks t JOIN projects p ON p.id = t.project_id
        LEFT JOIN users u ON u.id = t.assigned_to
        ORDER BY t.updated_at DESC LIMIT 10
      `).all()
    : db.prepare(`
        SELECT t.*, p.name as project_name, u.name as assignee_name
        FROM tasks t JOIN projects p ON p.id = t.project_id
        LEFT JOIN users u ON u.id = t.assigned_to
        WHERE t.project_id IN (
          SELECT id FROM projects WHERE owner_id = ?
          UNION SELECT project_id FROM members WHERE user_id = ?
        )
        ORDER BY t.updated_at DESC LIMIT 10
      `).all(uid, uid)

  const users = isAdmin
    ? db.prepare('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC').all()
    : null

  res.json({ projectCount, taskStats, myTasks, overdueTasks, recentTasks, users })
})

module.exports = router
