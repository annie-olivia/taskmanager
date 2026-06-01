import { useEffect, useState } from 'react'
import api from '../services/api'

const BLANK = { title: '', description: '', status: 'todo', priority: 'medium' }

export default function Tasks() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(BLANK)
  const [filter, setFilter] = useState({ status: '', priority: '' })
  const [toast, setToast] = useState({ text: '', type: '' })
  const [submitting, setSubmitting] = useState(false)

  const fetchTasks = async () => {
    try {
      const params = {}
      if (filter.status) params.status = filter.status
      if (filter.priority) params.priority = filter.priority
      const { data } = await api.get('/tasks', { params })
      setTasks(data.data)
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to load tasks', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchTasks() }, [filter])

  const showToast = (text, type) => {
    setToast({ text, type })
    setTimeout(() => setToast({ text: '', type: '' }), 3500)
  }

  const openCreate = () => { setEditing(null); setForm(BLANK); setShowModal(true) }
  const openEdit = (task) => {
    setEditing(task)
    setForm({ title: task.title, description: task.description || '', status: task.status, priority: task.priority })
    setShowModal(true)
  }
  const closeModal = () => { setShowModal(false); setEditing(null); setForm(BLANK) }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editing) {
        await api.put(`/tasks/${editing.id}`, form)
        showToast('Task updated!', 'success')
      } else {
        await api.post('/tasks', form)
        showToast('Task created!', 'success')
      }
      closeModal()
      fetchTasks()
    } catch (err) {
      const detail = err.response?.data?.detail
      showToast(Array.isArray(detail) ? detail[0]?.msg : detail || 'Operation failed', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task?')) return
    try {
      await api.delete(`/tasks/${id}`)
      showToast('Task deleted', 'success')
      fetchTasks()
    } catch (err) {
      showToast(err.response?.data?.detail || 'Delete failed', 'error')
    }
  }

  return (
    <div className="container">
      <div className="page-header">
        <h1>My Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Task</button>
      </div>

      {toast.text && <div className={`alert alert-${toast.type}`}>{toast.text}</div>}

      <div className="filters">
        <select value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })}>
          <option value="">All statuses</option>
          <option value="todo">To Do</option>
          <option value="in-progress">In Progress</option>
          <option value="done">Done</option>
        </select>
        <select value={filter.priority} onChange={(e) => setFilter({ ...filter, priority: e.target.value })}>
          <option value="">All priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </div>

      {loading ? (
        <div className="loading">Loading tasks…</div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <p>No tasks found.</p>
          <button className="btn btn-primary" style={{ width: 'auto', marginTop: 0 }} onClick={openCreate}>
            Create your first task
          </button>
        </div>
      ) : (
        <div className="tasks-grid">
          {tasks.map((task) => (
            <div key={task.id} className={`task-card priority-${task.priority}`}>
              <div className="task-header">
                <h3>{task.title}</h3>
                <span className={`badge status-${task.status}`}>{task.status}</span>
              </div>
              {task.description && <p className="task-desc">{task.description}</p>}
              <div className="task-footer">
                <span className={`badge priority-badge priority-${task.priority}`}>{task.priority}</span>
                <div className="task-actions">
                  <button className="btn btn-sm btn-outline" onClick={() => openEdit(task)}>Edit</button>
                  <button className="btn btn-sm btn-danger" onClick={() => handleDelete(task.id)}>Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editing ? 'Edit Task' : 'New Task'}</h2>
              <button className="modal-close" onClick={closeModal} aria-label="Close">&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                  maxLength={100}
                  placeholder="What needs to be done?"
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={3}
                  maxLength={500}
                  placeholder="Optional details…"
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="todo">To Do</option>
                    <option value="in-progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority</label>
                  <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving…' : editing ? 'Update Task' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
