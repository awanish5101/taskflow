import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../lib/useAuth'
import api from '../lib/api'
import { parseISO, isPast, formatDistanceToNow } from 'date-fns'
import { Plus, ArrowLeft, UserPlus, Trash2, Pencil, X, Check, Users } from 'lucide-react'

function Badge({ type, value }) {
  return <span className={`badge badge-${value}`}>{value.replace('_', ' ')}</span>
}

// ── task modal ──────────────────────────────────────────────────────────────
function TaskModal({ task, projectId, members, onClose, onSaved, onDeleted, isAdmin }) {
  const { user } = useAuth()
  const isNew = !task
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    assigned_to: task?.assigned_to || '',
    status: task?.status || 'todo',
    priority: task?.priority || 'medium',
    due_date: task?.due_date || ''
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [deleting, setDeleting] = useState(false)

  function set(k) { return e => setForm(p => ({ ...p, [k]: e.target.value })) }

  async function submit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const payload = { ...form, assigned_to: form.assigned_to || null, due_date: form.due_date || null }
      let r
      if (isNew) {
        r = await api.post(`/projects/${projectId}/tasks`, payload)
      } else {
        r = await api.patch(`/projects/${projectId}/tasks/${task.id}`, payload)
      }
      onSaved(r.data, isNew)
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete() {
    if (!confirm('Delete this task?')) return
    setDeleting(true)
    try {
      await api.delete(`/projects/${projectId}/tasks/${task.id}`)
      onDeleted(task.id)
    } catch (err) {
      setError(err.response?.data?.error || 'Could not delete')
      setDeleting(false)
    }
  }

  const canDelete = isAdmin || task?.created_by === user.id

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 520 }}>
        <h2 className="modal-title">{isNew ? 'New task' : 'Edit task'}</h2>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="form-group">
            <label className="label">Title</label>
            <input className="input" value={form.title} onChange={set('title')} placeholder="What needs to be done?" required />
          </div>
          <div className="form-group">
            <label className="label">Description <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(optional)</span></label>
            <textarea className="textarea" value={form.description} onChange={set('description')} placeholder="Any extra details..." />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="label">Status</label>
              <select className="select" value={form.status} onChange={set('status')}>
                <option value="todo">To do</option>
                <option value="in_progress">In progress</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div className="form-group">
              <label className="label">Priority</label>
              <select className="select" value={form.priority} onChange={set('priority')}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="label">Assign to</label>
              <select className="select" value={form.assigned_to} onChange={set('assigned_to')}>
                <option value="">Unassigned</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="label">Due date</label>
              <input type="date" className="input" value={form.due_date} onChange={set('due_date')} />
            </div>
          </div>
          <div className="flex items-center" style={{ justifyContent: 'space-between', marginTop: 8 }}>
            {!isNew && canDelete ? (
              <button type="button" className="btn btn-danger btn-sm" onClick={handleDelete} disabled={deleting}>
                <Trash2 size={12} /> {deleting ? '...' : 'Delete'}
              </button>
            ) : <span />}
            <div className="flex gap-2">
              <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
              <button className="btn btn-primary" disabled={loading}>{loading ? <span className="spinner" /> : (isNew ? 'Create' : 'Save')}</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── add member modal ─────────────────────────────────────────────────────────
function AddMemberModal({ projectId, onClose, onAdded }) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('member')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const r = await api.post(`/projects/${projectId}/members`, { email, role })
      onAdded()
      onClose()
    } catch (err) {
      setError(err.response?.data?.error || 'Could not add member')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 400 }}>
        <h2 className="modal-title">Add member</h2>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="form-group">
            <label className="label">Email address</label>
            <input className="input" type="email" placeholder="member@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
            <p className="form-hint">User must already have an account</p>
          </div>
          <div className="form-group">
            <label className="label">Project role</label>
            <select className="select" value={role} onChange={e => setRole(e.target.value)}>
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={loading}>{loading ? <span className="spinner" /> : 'Add'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── main page ────────────────────────────────────────────────────────────────
export default function ProjectDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [project, setProject] = useState(null)
  const [members, setMembers] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('tasks')

  // task filters
  const [filterStatus, setFilterStatus] = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [filterAssignee, setFilterAssignee] = useState('')

  const [taskModal, setTaskModal] = useState(null) // null | 'new' | task object
  const [memberModal, setMemberModal] = useState(false)
  const [editingProject, setEditingProject] = useState(false)

  const isProjectAdmin = user.role === 'admin' ||
    project?.owner_id === user.id ||
    members.find(m => m.id === user.id)?.project_role === 'admin'

  async function load() {
    try {
      const [proj, taskRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/projects/${id}/tasks`)
      ])
      setProject(proj.data)
      setMembers(proj.data.members)
      setTasks(taskRes.data)
    } catch {
      navigate('/projects')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [id])

  async function loadTasks() {
    const params = new URLSearchParams()
    if (filterStatus) params.set('status', filterStatus)
    if (filterPriority) params.set('priority', filterPriority)
    if (filterAssignee) params.set('assigned_to', filterAssignee)
    const r = await api.get(`/projects/${id}/tasks?${params}`)
    setTasks(r.data)
  }

  useEffect(() => { if (project) loadTasks() }, [filterStatus, filterPriority, filterAssignee])

  function handleTaskSaved(task, isNew) {
    if (isNew) setTasks(p => [task, ...p])
    else setTasks(p => p.map(t => t.id === task.id ? task : t))
    setTaskModal(null)
  }

  function handleTaskDeleted(taskId) {
    setTasks(p => p.filter(t => t.id !== taskId))
    setTaskModal(null)
  }

  async function removeMember(userId) {
    if (!confirm('Remove this member?')) return
    await api.delete(`/projects/${id}/members/${userId}`)
    setMembers(p => p.filter(m => m.id !== userId))
  }

  async function deleteProject() {
    if (!confirm(`Delete project "${project.name}"? This cannot be undone.`)) return
    await api.delete(`/projects/${id}`)
    navigate('/projects')
  }

  if (loading) return <div className="page"><div className="spinner" /></div>
  if (!project) return null

  const filteredTasks = tasks

  return (
    <div className="page">
      {/* breadcrumb + header */}
      <div style={{ marginBottom: 20 }}>
        <Link to="/projects" style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 4, marginBottom: 12 }}>
          <ArrowLeft size={13} /> Projects
        </Link>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">{project.name}</h1>
            {project.description && <p className="page-subtitle">{project.description}</p>}
          </div>
          <div className="flex gap-2">
            {isProjectAdmin && (
              <>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditingProject(true)}><Pencil size={13} /> Edit</button>
                <button className="btn btn-primary btn-sm" onClick={() => setTaskModal('new')}><Plus size={13} /> Add task</button>
              </>
            )}
            {!isProjectAdmin && (
              <button className="btn btn-primary btn-sm" onClick={() => setTaskModal('new')}><Plus size={13} /> Add task</button>
            )}
          </div>
        </div>
      </div>

      {/* tabs */}
      <div className="tabs">
        <button className={`tab-btn${tab === 'tasks' ? ' active' : ''}`} onClick={() => setTab('tasks')}>
          Tasks ({tasks.length})
        </button>
        <button className={`tab-btn${tab === 'members' ? ' active' : ''}`} onClick={() => setTab('members')}>
          Members ({members.length})
        </button>
      </div>

      {tab === 'tasks' && (
        <div>
          <div className="filters">
            <select className="filter-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="">All statuses</option>
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </select>
            <select className="filter-select" value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
              <option value="">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select className="filter-select" value={filterAssignee} onChange={e => setFilterAssignee(e.target.value)}>
              <option value="">Anyone</option>
              {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            {(filterStatus || filterPriority || filterAssignee) && (
              <button className="btn btn-ghost btn-sm" onClick={() => { setFilterStatus(''); setFilterPriority(''); setFilterAssignee('') }}>
                <X size={12} /> Clear
              </button>
            )}
          </div>

          {filteredTasks.length === 0 ? (
            <div className="empty">
              <div className="empty-icon">📋</div>
              <div className="empty-title">No tasks yet</div>
              <p className="text-muted text-sm" style={{ marginBottom: 16 }}>Break down the project into tasks</p>
              <button className="btn btn-primary" onClick={() => setTaskModal('new')}><Plus size={14} /> Add task</button>
            </div>
          ) : (
            <div>
              {filteredTasks.map(t => (
                <div key={t.id} className={`task-card${t.status === 'done' ? ' done' : ''}`} onClick={() => setTaskModal(t)}>
                  <div className="task-title">{t.title}</div>
                  {t.description && <p className="text-muted text-sm" style={{ marginBottom: 6, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{t.description}</p>}
                  <div className="task-meta">
                    <Badge type="status" value={t.status} />
                    <Badge type="priority" value={t.priority} />
                    {t.assignee_name && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <div className="avatar sm">{t.assignee_name[0].toUpperCase()}</div>
                        {t.assignee_name}
                      </span>
                    )}
                    {t.due_date && (
                      <span style={{ color: isPast(parseISO(t.due_date)) && t.status !== 'done' ? 'var(--red)' : 'var(--muted)' }}>
                        {isPast(parseISO(t.due_date)) && t.status !== 'done' ? '⚠ ' : ''}due {t.due_date}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'members' && (
        <div>
          {isProjectAdmin && (
            <div style={{ marginBottom: 16 }}>
              <button className="btn btn-primary btn-sm" onClick={() => setMemberModal(true)}>
                <UserPlus size={13} /> Add member
              </button>
            </div>
          )}
          <div className="card" style={{ padding: 0 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Project role</th>
                  {isProjectAdmin && <th></th>}
                </tr>
              </thead>
              <tbody>
                {members.map(m => (
                  <tr key={m.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="avatar sm">{m.name[0].toUpperCase()}</div>
                        <span style={{ fontWeight: 500 }}>{m.name}</span>
                        {m.id === user.id && <span style={{ fontSize: 11, color: 'var(--muted)' }}>(you)</span>}
                      </div>
                    </td>
                    <td className="text-muted">{m.email}</td>
                    <td><span className={`badge badge-${m.project_role}`}>{m.project_role}</span></td>
                    {isProjectAdmin && (
                      <td>
                        {m.id !== project.owner_id && m.id !== user.id && (
                          <button className="btn btn-ghost btn-sm" onClick={() => removeMember(m.id)} style={{ color: 'var(--red)' }}>
                            <Trash2 size={12} />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {isProjectAdmin && project.owner_id === user.id && (
            <div style={{ marginTop: 32, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
              <p style={{ fontWeight: 500, marginBottom: 8, fontSize: 13 }}>Danger zone</p>
              <button className="btn btn-danger" onClick={deleteProject}>Delete this project</button>
            </div>
          )}
        </div>
      )}

      {/* modals */}
      {(taskModal === 'new' || (taskModal && typeof taskModal === 'object')) && (
        <TaskModal
          task={taskModal === 'new' ? null : taskModal}
          projectId={id}
          members={members}
          onClose={() => setTaskModal(null)}
          onSaved={handleTaskSaved}
          onDeleted={handleTaskDeleted}
          isAdmin={isProjectAdmin}
        />
      )}

      {memberModal && (
        <AddMemberModal
          projectId={id}
          onClose={() => setMemberModal(false)}
          onAdded={() => { load(); setMemberModal(false) }}
        />
      )}

      {editingProject && (
        <EditProjectModal
          project={project}
          onClose={() => setEditingProject(false)}
          onSaved={p => { setProject(p); setEditingProject(false) }}
        />
      )}
    </div>
  )
}

function EditProjectModal({ project, onClose, onSaved }) {
  const [form, setForm] = useState({ name: project.name, description: project.description || '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      const r = await api.put(`/projects/${project.id}`, form)
      onSaved(r.data)
    } catch (err) {
      setError(err.response?.data?.error || 'Failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 400 }}>
        <h2 className="modal-title">Edit project</h2>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="form-group">
            <label className="label">Name</label>
            <input className="input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
          </div>
          <div className="form-group">
            <label className="label">Description</label>
            <textarea className="textarea" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
          </div>
          <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={loading}>{loading ? <span className="spinner" /> : 'Save'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
