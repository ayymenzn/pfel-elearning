import { useEffect, useState } from 'react'
import { apiRequest } from '../api/client'

export default function AdminPage() {
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [nameEdits, setNameEdits] = useState({})
  const [error, setError] = useState('')

  async function loadAdminData() {
    try {
      const [statsData, usersData] = await Promise.all([
        apiRequest('/api/admin/stats'),
        apiRequest('/api/admin/users'),
      ])
      setStats(statsData)
      setUsers(usersData)
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    loadAdminData()
  }, [])

  async function updateUser(userId, patch) {
    try {
      await apiRequest(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      })
      loadAdminData()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-bold text-slate-900">Administration Panel</h1>
      <p className="mb-6 text-sm text-slate-500">Manage user roles, account status, and platform metrics.</p>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {stats && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">Total Users</div>
            <div className="mt-1 text-2xl font-bold text-slate-900">{stats.total_users}</div>
            <div className="mt-1 text-xs text-slate-500">
              {stats.students_count} students · {stats.teachers_count} teachers
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">Courses</div>
            <div className="mt-1 text-2xl font-bold text-slate-900">{stats.total_courses}</div>
            <div className="mt-1 text-xs text-slate-500">{stats.published_courses} published</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">Enrollments</div>
            <div className="mt-1 text-2xl font-bold text-slate-900">{stats.total_enrollments}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">Submissions</div>
            <div className="mt-1 text-2xl font-bold text-slate-900">{stats.total_submissions}</div>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      const nextName = (nameEdits[u.id] ?? u.full_name).trim()
                      if (nextName.length >= 2 && nextName !== u.full_name) {
                        updateUser(u.id, { full_name: nextName })
                      }
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      minLength={2}
                      maxLength={120}
                      required
                      value={nameEdits[u.id] ?? u.full_name}
                      onChange={(e) => setNameEdits({ ...nameEdits, [u.id]: e.target.value })}
                      className="w-44 rounded-md border border-slate-300 px-2 py-1 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                    {(nameEdits[u.id] ?? u.full_name).trim() !== u.full_name && (
                      <button
                        type="submit"
                        className="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        Save
                      </button>
                    )}
                  </form>
                </td>
                <td className="px-4 py-3 text-slate-600">{u.email}</td>
                <td className="px-4 py-3">
                  <select
                    value={u.role}
                    onChange={(e) => updateUser(u.id, { role: e.target.value })}
                    className="rounded-md border border-slate-300 px-2 py-1 text-xs"
                  >
                    <option value="student">student</option>
                    <option value="teacher">teacher</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => updateUser(u.id, { is_active: !u.is_active })}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      u.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {u.is_active ? 'Active' : 'Inactive'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
