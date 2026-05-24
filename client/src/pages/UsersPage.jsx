import { useState, useEffect, useCallback } from 'react'
import { Search, UserPlus, Edit2, Trash2, X } from 'lucide-react'
import { fetchUsers, updateUser, deleteUser } from '../services/api'
import DataTable from '../components/ui/DataTable'
import Badge from '../components/ui/Badge'

const MOCK_USERS = Array.from({ length: 25 }, (_, i) => ({
  _id: `user_${i}`,
  name: ['Alice Johnson', 'Bob Chen', 'Carol Smith', 'David Kim', 'Eva Martinez', 'Frank Brown', 'Grace Lee', 'Henry Wilson', 'Ivy Taylor', 'Jack Anderson', 'Karen Davis', 'Leo Garcia', 'Mia Thomas', 'Noah White', 'Olivia Harris', 'Pete Martin', 'Quinn Robinson', 'Ruby Clark', 'Sam Lewis', 'Tina Walker', 'Uma Young', 'Victor King', 'Wendy Hall', 'Xavier Adams', 'Yara Nelson'][i],
  email: `user${i + 1}@company.com`,
  role: ['admin', 'analyst', 'analyst', 'viewer', 'analyst', 'admin', 'viewer', 'analyst', 'analyst', 'viewer', 'admin', 'analyst', 'viewer', 'analyst', 'viewer', 'analyst', 'admin', 'viewer', 'analyst', 'viewer', 'analyst', 'viewer', 'admin', 'analyst', 'viewer'][i],
  department: ['Engineering', 'Marketing', 'Sales', 'Marketing', 'Finance', 'Engineering', 'Sales', 'Marketing', 'Engineering', 'Finance', 'Sales', 'Marketing', 'Engineering', 'Finance', 'Sales', 'Marketing', 'Engineering', 'Finance', 'Sales', 'Marketing', 'Engineering', 'Finance', 'Sales', 'Marketing', 'Engineering'][i],
  status: i === 4 || i === 12 ? 'inactive' : 'active',
  lastLogin: new Date(Date.now() - Math.random() * 7 * 24 * 3600000).toISOString(),
}))

const getDemoUsersList = () => {
  let list = localStorage.getItem('demo_users_list')
  if (list) {
    return JSON.parse(list)
  }
  
  const initialList = [...MOCK_USERS]
  const registered = localStorage.getItem('demo_users')
  if (registered) {
    try {
      const regUsers = JSON.parse(registered)
      regUsers.forEach(u => {
        if (!initialList.some(mu => mu.email.toLowerCase() === u.email.toLowerCase())) {
          initialList.push({
            _id: u._id,
            name: u.name,
            email: u.email,
            role: u.role || 'analyst',
            department: u.department || 'Marketing',
            status: 'active',
            lastLogin: u.lastLogin || new Date().toISOString()
          })
        }
      })
    } catch (e) {
      console.error(e)
    }
  }
  localStorage.setItem('demo_users_list', JSON.stringify(initialList))
  return initialList
}

const roleColors = { admin: 'danger', analyst: 'info', viewer: 'neutral' }

export default function UsersPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [page, setPage] = useState(1)
  const [editModal, setEditModal] = useState(null)
  const [editRole, setEditRole] = useState('')
  const pageSize = 8

  const loadUsers = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchUsers({ search, role: roleFilter, page, limit: pageSize })
      setUsers(data.users || data)
    } catch {
      // Sync list to include any new registrations since last load
      const currentList = getDemoUsersList()
      const registered = localStorage.getItem('demo_users')
      let changed = false
      if (registered) {
        try {
          const regUsers = JSON.parse(registered)
          regUsers.forEach(u => {
            if (!currentList.some(mu => mu.email.toLowerCase() === u.email.toLowerCase())) {
              currentList.push({
                _id: u._id,
                name: u.name,
                email: u.email,
                role: u.role || 'analyst',
                department: u.department || 'Marketing',
                status: 'active',
                lastLogin: new Date().toISOString()
              })
              changed = true
            }
          })
        } catch (e) {
          console.error(e)
        }
      }
      if (changed) {
        localStorage.setItem('demo_users_list', JSON.stringify(currentList))
      }
      setUsers(currentList)
    } finally {
      setLoading(false)
    }
  }, [search, roleFilter, page])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  const filteredUsers = users.filter((u) => {
    const matchSearch = !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())
    const matchRole = !roleFilter || u.role === roleFilter
    return matchSearch && matchRole
  })

  const paginatedUsers = filteredUsers.slice((page - 1) * pageSize, page * pageSize)
  const totalPages = Math.ceil(filteredUsers.length / pageSize)

  const handleEditSave = async () => {
    if (!editModal) return
    try {
      await updateUser(editModal._id, { role: editRole })
    } catch {
      const list = getDemoUsersList()
      const updatedList = list.map(u => u._id === editModal._id ? { ...u, role: editRole } : u)
      localStorage.setItem('demo_users_list', JSON.stringify(updatedList))
    }
    setUsers((prev) => prev.map((u) => (u._id === editModal._id ? { ...u, role: editRole } : u)))
    setEditModal(null)
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure?')) return
    try {
      await deleteUser(id)
    } catch {
      const list = getDemoUsersList()
      const updatedList = list.filter(u => u._id !== id)
      localStorage.setItem('demo_users_list', JSON.stringify(updatedList))
    }
    setUsers((prev) => prev.filter((u) => u._id !== id))
  }

  const columns = [
    {
      key: 'name',
      label: 'Name',
      render: (_, row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-xs font-bold text-white shrink-0">
            {row.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
          </div>
          <div>
            <p className="text-slate-200 font-medium">{row.name}</p>
            <p className="text-xs text-slate-500">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (val) => (
        <Badge variant={roleColors[val] || 'neutral'}>
          {val}
        </Badge>
      ),
    },
    { key: 'department', label: 'Department' },
    {
      key: 'status',
      label: 'Status',
      render: (val) => (
        <Badge variant={val === 'active' ? 'success' : 'warning'}>
          {val}
        </Badge>
      ),
    },
    {
      key: 'lastLogin',
      label: 'Last Login',
      render: (val) =>
        new Date(val).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          <button
            onClick={() => { setEditModal(row); setEditRole(row.role) }}
            className="p-1.5 rounded-lg hover:bg-primary/10 text-slate-500 hover:text-primary transition-colors"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleDelete(row._id)}
            className="p-1.5 rounded-lg hover:bg-accent-rose/10 text-slate-500 hover:text-accent-rose transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-slideUp">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-100">Users</h1>
          <p className="text-sm text-slate-500 mt-1">Manage team members and permissions</p>
        </div>
        <button className="btn-primary flex items-center gap-2 self-start">
          <UserPlus className="w-4 h-4" />
          Add User
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 animate-slideUp stagger-1">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search users..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="glass-input pl-9"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => { setRoleFilter(e.target.value); setPage(1) }}
          className="glass-input w-auto min-w-[130px] cursor-pointer"
        >
          <option value="" className="bg-dark-800">All Roles</option>
          <option value="admin" className="bg-dark-800">Admin</option>
          <option value="analyst" className="bg-dark-800">Analyst</option>
          <option value="viewer" className="bg-dark-800">Viewer</option>
        </select>
      </div>

      {/* Table */}
      <div className="animate-slideUp stagger-2">
        {loading ? (
          <div className="glass-card p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton h-12 rounded-lg" />
            ))}
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={paginatedUsers}
            pagination={{ page, totalPages, onPageChange: setPage }}
          />
        )}
      </div>

      {/* Edit Modal */}
      {editModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setEditModal(null)} />
          <div className="relative glass-card p-6 w-full max-w-sm animate-slideUp">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-100">Edit User Role</h3>
              <button onClick={() => setEditModal(null)} className="p-1 hover:bg-glass-hover rounded-lg transition-colors">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <p className="text-sm text-slate-400 mb-4">Editing role for <span className="text-slate-200 font-medium">{editModal.name}</span></p>
            <select
              value={editRole}
              onChange={(e) => setEditRole(e.target.value)}
              className="glass-input mb-4 cursor-pointer"
            >
              <option value="admin" className="bg-dark-800">Admin</option>
              <option value="analyst" className="bg-dark-800">Analyst</option>
              <option value="viewer" className="bg-dark-800">Viewer</option>
            </select>
            <div className="flex gap-2">
              <button onClick={() => setEditModal(null)} className="flex-1 px-4 py-2 rounded-xl bg-dark-700 text-slate-300 hover:bg-dark-600 transition-colors">
                Cancel
              </button>
              <button onClick={handleEditSave} className="flex-1 btn-primary py-2">
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
