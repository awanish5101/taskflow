const jwt = require('jsonwebtoken')
const db = require('../db')

const SECRET = process.env.JWT_SECRET || 'dev_secret_pls_change'

function requireAuth(req, res, next) {
  const header = req.headers.authorization
  if (!header) return res.status(401).json({ error: 'not logged in' })

  const token = header.replace('Bearer ', '')
  try {
    const payload = jwt.verify(token, SECRET)
    const user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(payload.id)
    if (!user) return res.status(401).json({ error: 'user not found' })
    req.user = user
    next()
  } catch {
    res.status(401).json({ error: 'bad token' })
  }
}

// checks if user belongs to the project
function requireMember(req, res, next) {
  const pid = req.params.projectId || req.params.id
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(pid)
  if (!project) return res.status(404).json({ error: 'project not found' })

  const isGlobalAdmin = req.user.role === 'admin'
  const isOwner = project.owner_id === req.user.id
  const member = db.prepare('SELECT * FROM members WHERE project_id = ? AND user_id = ?').get(pid, req.user.id)

  if (!isGlobalAdmin && !isOwner && !member) {
    return res.status(403).json({ error: 'not a member of this project' })
  }

  req.project = project
  req.projectMember = member
  next()
}

function requireProjectAdmin(req, res, next) {
  const isGlobalAdmin = req.user.role === 'admin'
  const isOwner = req.project.owner_id === req.user.id
  const isProjectAdmin = req.projectMember?.role === 'admin'

  if (!isGlobalAdmin && !isOwner && !isProjectAdmin) {
    return res.status(403).json({ error: 'need admin access for this' })
  }
  next()
}

module.exports = { requireAuth, requireMember, requireProjectAdmin, SECRET }
