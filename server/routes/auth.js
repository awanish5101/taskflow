const router = require('express').Router()
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const db = require('../db')
const { requireAuth, SECRET } = require('../middleware/auth')

router.post('/signup', (req, res) => {
  let { name, email, password, role } = req.body

  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ error: 'all fields required' })
  }
  if (password.length < 6) return res.status(400).json({ error: 'password too short' })

  email = email.toLowerCase().trim()

  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
    return res.status(409).json({ error: 'email already taken' })
  }

  const hash = bcrypt.hashSync(password, 10)

  // first user is always admin
  const total = db.prepare('SELECT COUNT(*) as n FROM users').get().n
  const assignedRole = total === 0 ? 'admin' : (role === 'admin' ? 'admin' : 'member')

  const { lastInsertRowid } = db.prepare(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
  ).run(name.trim(), email, hash, assignedRole)

  const user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(lastInsertRowid)
  const token = jwt.sign({ id: user.id }, SECRET, { expiresIn: '30d' })

  res.status(201).json({ token, user })
})

router.post('/login', (req, res) => {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ error: 'email and password needed' })

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim())
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'wrong email or password' })
  }

  const token = jwt.sign({ id: user.id }, SECRET, { expiresIn: '30d' })
  const { password_hash, ...safe } = user

  res.json({ token, user: safe })
})

router.get('/me', requireAuth, (req, res) => {
  res.json(req.user)
})

module.exports = router
