# TaskFlow

Team task manager with role-based access — built with React, Express, SQLite.

## Features

- Signup / Login with JWT auth
- Role-based access: global Admin and Member roles, plus per-project Admin/Member
- Create projects, invite members by email
- Create tasks with title, description, status, priority, due date, assignee
- Filter tasks by status / priority / assignee
- Dashboard with stats, my tasks, overdue tasks, recent activity
- Admin users see everything across all projects and all users

## Stack

- **Frontend**: React + Vite, React Router, Axios, date-fns, Lucide icons
- **Backend**: Node.js + Express, better-sqlite3, bcryptjs, jsonwebtoken
- **DB**: SQLite (single file, zero config)

---

## Running locally

```bash
# 1. clone the repo
git clone <your-repo-url>
cd taskflow

# 2. start the backend
cd server
cp .env.example .env
npm install
npm run dev          # runs on port 4000

# 3. start the frontend (new terminal)
cd client
npm install
npm run dev          # runs on port 5173, proxies /api to :4000
```

Open http://localhost:5173 — first user to sign up becomes admin.

---

## Deploy to Railway

### Step 1 — push to GitHub

```bash
git init
git add .
git commit -m "initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/taskflow.git
git push -u origin main
```

### Step 2 — create Railway project

1. Go to https://railway.app and sign in
2. Click **New Project** → **Deploy from GitHub repo**
3. Select your `taskflow` repo
4. Railway will detect the `railway.json` and start building

### Step 3 — set environment variables

In Railway dashboard → your service → **Variables**, add:

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `JWT_SECRET` | any long random string |
| `PORT` | `4000` (Railway sets this automatically but good to have) |

### Step 4 — set the VITE_API_URL before building

In Railway → **Variables** also add:
```
VITE_API_URL=https://YOUR-APP-NAME.railway.app
```

Then in `client/vite.config.js` make sure the proxy is there for local dev (it already is).

For production the frontend is served from the Express server at the same domain so no CORS issues.

### Step 5 — get your URL

Railway gives you a URL like `https://taskflow-production-xxxx.railway.app`. Click it — your app is live.

---

## Project structure

```
taskflow/
├── server/
│   ├── index.js          # entry, express setup, serves client dist in prod
│   ├── db.js             # sqlite schema + connection
│   ├── middleware/
│   │   └── auth.js       # requireAuth, requireMember, requireProjectAdmin
│   └── routes/
│       ├── auth.js       # POST /signup, /login, GET /me
│       ├── projects.js   # CRUD projects + member management
│       ├── tasks.js      # CRUD tasks (nested under projects)
│       └── dashboard.js  # aggregated stats
├── client/
│   ├── src/
│   │   ├── lib/
│   │   │   ├── api.js        # axios instance
│   │   │   └── useAuth.jsx   # auth context + hook
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Signup.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Projects.jsx
│   │   │   └── ProjectDetail.jsx
│   │   ├── components/
│   │   │   └── Layout.jsx
│   │   ├── App.jsx
│   │   └── index.css
│   └── vite.config.js
├── railway.json
└── package.json
```

## API endpoints

```
POST   /api/auth/signup
POST   /api/auth/login
GET    /api/auth/me

GET    /api/projects
POST   /api/projects
GET    /api/projects/:id
PUT    /api/projects/:id
DELETE /api/projects/:id
POST   /api/projects/:id/members
DELETE /api/projects/:id/members/:userId

GET    /api/projects/:projectId/tasks
POST   /api/projects/:projectId/tasks
PATCH  /api/projects/:projectId/tasks/:taskId
DELETE /api/projects/:projectId/tasks/:taskId

GET    /api/dashboard
```

## Access control

| Action | Who can do it |
|--------|--------------|
| Create project | Any logged-in user |
| See project | Project members + global admins |
| Edit/delete project | Project admin, owner, global admin |
| Add/remove members | Project admin, owner, global admin |
| Create task | Any project member |
| Edit task | Task creator, assignee, project admin |
| Delete task | Project admin, task creator |
| See all projects/users | Global admin only |
