import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/useAuth'
import { LayoutDashboard, FolderKanban, LogOut } from 'lucide-react'

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <a href="/" className="sidebar-logo">Task<span>Flow</span></a>

        <nav className="sidebar-nav">
          <p className="nav-section">Menu</p>
          <NavLink to="/" end className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
            <LayoutDashboard size={15} /> Dashboard
          </NavLink>
          <NavLink to="/projects" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
            <FolderKanban size={15} /> Projects
          </NavLink>
        </nav>

        <div className="sidebar-bottom">
          <div className="user-pill" style={{ marginBottom: 10 }}>
            <div className="avatar">{user.name[0].toUpperCase()}</div>
            <div>
              <div style={{ fontWeight: 500, fontSize: 13 }}>{user.name}</div>
              <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{user.role}</div>
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'center' }} onClick={handleLogout}>
            <LogOut size={13} /> Logout
          </button>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  )
}
