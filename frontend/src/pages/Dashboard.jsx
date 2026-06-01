import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState({ total: 0, todo: 0, inProgress: 0, done: 0 })
  const [allUsers, setAllUsers] = useState([])
  const [loading, setLoading] = useState(true)

  const handleDeleteUser = async (id, name) => {
    if (!window.confirm(`Delete user "${name}" and all their tasks?`)) return
    try {
      await api.delete(`/admin/users/${id}`)
      setAllUsers((prev) => prev.filter((u) => u.id !== id))
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete user')
    }
  }

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data } = await api.get('/tasks?limit=100')
        const tasks = data.data
        setStats({
          total: tasks.length,
          todo: tasks.filter((t) => t.status === 'todo').length,
          inProgress: tasks.filter((t) => t.status === 'in-progress').length,
          done: tasks.filter((t) => t.status === 'done').length,
        })
        if (user.role === 'admin') {
          const res = await api.get('/admin/users')
          setAllUsers(res.data.data)
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [user])

  if (loading) return <div className="loading">Loading dashboard…</div>

  return (
    <div className="container">
      <div className="dashboard-header">
        <h1>Hello, {user.name}!</h1>
        <span className={`role-badge role-${user.role}`}>{user.role}</span>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Tasks</h3>
          <p className="stat-number">{stats.total}</p>
        </div>
        <div className="stat-card todo">
          <h3>To Do</h3>
          <p className="stat-number">{stats.todo}</p>
        </div>
        <div className="stat-card in-progress">
          <h3>In Progress</h3>
          <p className="stat-number">{stats.inProgress}</p>
        </div>
        <div className="stat-card done">
          <h3>Done</h3>
          <p className="stat-number">{stats.done}</p>
        </div>
      </div>

      <div className="dashboard-actions">
        <Link to="/tasks" className="btn btn-primary">Go to Tasks</Link>
      </div>

      {user.role === 'admin' && (
        <div className="admin-panel">
          <h2>All Users &mdash; {allUsers.length} registered</h2>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {allUsers.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td><span className={`role-badge role-${u.role}`}>{u.role}</span></td>
                    <td>{new Date(u.created_at).toLocaleDateString()}</td>
                    <td>
                      {u.id !== user.id && (
                        <button className="btn btn-sm btn-danger" onClick={() => handleDeleteUser(u.id, u.name)}>
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
