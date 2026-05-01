require('dotenv').config()
const express = require('express')
const cors = require('cors')
const path = require('path')

const app = express()

app.use(cors({ origin: process.env.CLIENT_URL || '*', credentials: true }))
app.use(express.json())

app.use('/api/auth', require('./routes/auth'))
app.use('/api/projects', require('./routes/projects'))
app.use('/api/projects/:projectId/tasks', require('./routes/tasks'))
app.use('/api/dashboard', require('./routes/dashboard'))

app.get('/api/ping', (_, res) => res.json({ ok: true }))

// serve built frontend in prod
if (process.env.NODE_ENV === 'production') {
  const dist = path.join(__dirname, '..', 'client', 'dist')
  app.use(express.static(dist))
  app.get('*', (_, res) => res.sendFile(path.join(dist, 'index.html')))
}

const PORT = process.env.PORT || 4000
app.listen(PORT, () => console.log(`server on ${PORT}`))
