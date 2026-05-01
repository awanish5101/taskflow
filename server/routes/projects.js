const router = require('express').Router()
const db = require('../db')
const { requireAuth, requireMember, requireProjectAdmin } = require('../middleware/auth')

// list my projects
router.get('/', requireAuth, (req, res) => {
  let rows

  if (req.user.role === 'admin') {
    rows = db.prepare(`
      SELECT p.*, u.name as owner_name,
        (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) as task_count,
        (SELECT COUNT(*) FROM members WHERE project_id = p.id) as member_count
      FROM projects p JOIN users u ON u.id = p.owner_id
      ORDER BY p.created_at DESC
    `).all()
  } else {
    rows = db.prepare(`
      SELECT p.*, u.name as owner_name,
        (SELECT COUNT(*) FROM tasks WHERE project_id = p.id) as task_count,
        (SELECT COUNT(*) FROM members WHERE project_id = p.id) as member_count
      FROM projects p JOIN users u ON u.id = p.owner_id
      WHERE p.owner_id = ? OR p.id IN (SELECT project_id FROM members WHERE user_id = ?)
      ORDER BY p.created_at DESC
    `).all(req.user.id, req.user.id)
  }

  res.json(rows)
})

router.post('/', requireAuth, (req, res) => {
  const { name, description } = req.body
  if (!name?.trim()) return res.status(400).json({ error: 'name is required' })

  const { lastInsertRowid } = db.prepare(
    'INSERT INTO projects (name, description, owner_id) VALUES (?, ?, ?)'
  ).run(name.trim(), description?.trim() || null, req.user.id)

  // owner auto-added as admin member
  db.prepare('INSERT OR IGNORE INTO members (project_id, user_id, role) VALUES (?, ?, ?)').run(lastInsertRowid, req.user.id, 'admin')

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(lastInsertRowid)
  res.status(201).json(project)
})

router.get('/:id', requireAuth, requireMember, (req, res) => {
  const members = db.prepare(`
    SELECT u.id, u.name, u.email, u.role as global_role, m.role as project_role
    FROM members m JOIN users u ON u.id = m.user_id
    WHERE m.project_id = ?
  `).all(req.params.id)

  res.json({ ...req.project, members })
})

router.put('/:id', requireAuth, requireMember, requireProjectAdmin, (req, res) => {
  const { name, description } = req.body
  if (!name?.trim()) return res.status(400).json({ error: 'name required' })

  db.prepare('UPDATE projects SET name = ?, description = ? WHERE id = ?')
    .run(name.trim(), description?.trim() || null, req.params.id)

  res.json(db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id))
})

router.delete('/:id', requireAuth, requireMember, requireProjectAdmin, (req, res) => {
  // only the actual owner can delete the whole project
  if (req.project.owner_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'only the owner can delete this project' })
  }
  db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

// add member by email
router.post('/:id/members', requireAuth, requireMember, requireProjectAdmin, (req, res) => {
  const { email, role } = req.body
  if (!email) return res.status(400).json({ error: 'email required' })

  const target = db.prepare('SELECT id, name, email FROM users WHERE email = ?').get(email.toLowerCase().trim())
  if (!target) return res.status(404).json({ error: 'no user with that email' })

  const already = db.prepare('SELECT 1 FROM members WHERE project_id = ? AND user_id = ?').get(req.params.id, target.id)
  if (already) return res.status(409).json({ error: 'already a member' })

  db.prepare('INSERT INTO members (project_id, user_id, role) VALUES (?, ?, ?)').run(req.params.id, target.id, role === 'admin' ? 'admin' : 'member')

  res.status(201).json({ ok: true, user: target })
})

router.delete('/:id/members/:userId', requireAuth, requireMember, requireProjectAdmin, (req, res) => {
  if (parseInt(req.params.userId) === req.project.owner_id) {
    return res.status(400).json({ error: "can't remove the project owner" })
  }
  db.prepare('DELETE FROM members WHERE project_id = ? AND user_id = ?').run(req.params.id, req.params.userId)
  res.json({ ok: true })
})

module.exports = router
