import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/useAuth'
import api from '../lib/api'
import { formatDistanceToNow, parseISO, isPast } from 'date-fns'
import { AlertTriangle, CheckCircle2, Clock, FolderOpen } from 'lucide-react'

function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{status.replace('_', ' ')}</span>
}

function PriBadge({ priority }) {
  return <span className={`badge badge-${priority}`}>{priority}</span>
}

export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard').then(r => setData(r.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="page"><div className="spinner" /></div>
  if (!data) return null

  const { projectCount, taskStats, myTasks, overdueTasks, recentTasks, users } = data

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Hey, {user.name.split(' ')[0]} 👋</h1>
          <p className="page-subtitle">Here's what's going on</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{projectCount}</div>
          <div className="stat-label">Projects</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{taskStats?.total || 0}</div>
          <div className="stat-label">Total tasks</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--accent)' }}>{taskStats?.in_progress || 0}</div>
          <div className="stat-label">In progress</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--green)' }}>{taskStats?.done || 0}</div>
          <div className="stat-label">Done</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--red)' }}>{taskStats?.overdue || 0}</div>
          <div className="stat-label">Overdue</div>
        </div>
        {user.role === 'admin' && (
          <div className="stat-card">
            <div className="stat-value">{users?.length || 0}</div>
            <div className="stat-label">Total users</div>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* my tasks */}
        <div className="card">
          <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
            <h2 style={{ fontWeight: 600, fontSize: 14 }}>My open tasks</h2>
            <Clock size={15} style={{ color: 'var(--muted)' }} />
          </div>
          {myTasks.length === 0 ? (
            <div className="empty" style={{ padding: '24px 0' }}>
              <CheckCircle2 size={24} style={{ margin: '0 auto 8px', color: 'var(--green)' }} />
              <p className="text-muted text-sm">All caught up!</p>
            </div>
          ) : myTasks.map(t => (
            <Link to={`/projects/${t.project_id}`} key={t.id} style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="task-card">
                <div className="task-title">{t.title}</div>
                <div className="task-meta">
                  <PriBadge priority={t.priority} />
                  <StatusBadge status={t.status} />
                  <span style={{ fontSize: 11.5 }}>{t.project_name}</span>
                  {t.due_date && (
                    <span style={{ color: isPast(parseISO(t.due_date)) ? 'var(--red)' : 'var(--muted)', fontSize: 11.5 }}>
                      due {t.due_date}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* overdue */}
        <div className="card">
          <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
            <h2 style={{ fontWeight: 600, fontSize: 14 }}>Overdue tasks</h2>
            <AlertTriangle size={15} style={{ color: 'var(--red)' }} />
          </div>
          {overdueTasks.length === 0 ? (
            <div className="empty" style={{ padding: '24px 0' }}>
              <CheckCircle2 size={24} style={{ margin: '0 auto 8px', color: 'var(--green)' }} />
              <p className="text-muted text-sm">Nothing overdue!</p>
            </div>
          ) : overdueTasks.map(t => (
            <Link to={`/projects/${t.project_id}`} key={t.id} style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="task-card">
                <div className="task-title">{t.title}</div>
                <div className="task-meta">
                  <span className="badge badge-overdue">overdue</span>
                  <span style={{ fontSize: 11.5 }}>{t.project_name}</span>
                  {t.assignee_name && <span style={{ fontSize: 11.5 }}>→ {t.assignee_name}</span>}
                  <span style={{ fontSize: 11.5, color: 'var(--red)' }}>{t.due_date}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* recent activity */}
      <div className="card" style={{ marginTop: 20 }}>
        <h2 style={{ fontWeight: 600, fontSize: 14, marginBottom: 14 }}>Recent activity</h2>
        {recentTasks.length === 0 ? (
          <p className="text-muted text-sm">No recent tasks</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Project</th>
                <th>Status</th>
                <th>Assignee</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {recentTasks.map(t => (
                <tr key={t.id}>
                  <td style={{ fontWeight: 500 }}>
                    <Link to={`/projects/${t.project_id}`} style={{ color: 'inherit', textDecoration: 'none' }}>{t.title}</Link>
                  </td>
                  <td className="text-muted">{t.project_name}</td>
                  <td><StatusBadge status={t.status} /></td>
                  <td className="text-muted">{t.assignee_name || '—'}</td>
                  <td className="text-muted" style={{ fontSize: 12 }}>{formatDistanceToNow(parseISO(t.updated_at), { addSuffix: true })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* users table — admin only */}
      {user.role === 'admin' && users && (
        <div className="card" style={{ marginTop: 20 }}>
          <h2 style={{ fontWeight: 600, fontSize: 14, marginBottom: 14 }}>All users</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="avatar sm">{u.name[0].toUpperCase()}</div>
                      {u.name}
                    </div>
                  </td>
                  <td className="text-muted">{u.email}</td>
                  <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                  <td className="text-muted" style={{ fontSize: 12 }}>{formatDistanceToNow(parseISO(u.created_at), { addSuffix: true })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
