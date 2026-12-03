import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookMarked, Plus, Search, Trash2, Users } from 'lucide-react'
import { apiRequest } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function DashboardPage() {
  const { user } = useAuth()
  const [courses, setCourses] = useState([])
  const [search, setSearch] = useState('')
  const [mineOnly, setMineOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Artificial Intelligence',
    status: 'published',
  })

  async function loadCourses() {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      if (search.trim()) params.set('search', search.trim())
      if (mineOnly) params.set('mine', 'true')
      const data = await apiRequest(`/api/courses?${params.toString()}`)
      setCourses(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCourses()
  }, [mineOnly])

  async function handleCreateCourse(e) {
    e.preventDefault()
    try {
      await apiRequest('/api/courses', {
        method: 'POST',
        body: JSON.stringify(form),
      })
      setForm({ title: '', description: '', category: 'Artificial Intelligence', status: 'published' })
      setShowCreate(false)
      loadCourses()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleEnroll(courseId) {
    try {
      await apiRequest(`/api/courses/${courseId}/enroll`, { method: 'POST' })
      loadCourses()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleDelete(courseId) {
    if (!window.confirm('Delete this course and all its content?')) return
    try {
      await apiRequest(`/api/courses/${courseId}`, { method: 'DELETE' })
      loadCourses()
    } catch (err) {
      setError(err.message)
    }
  }

  const canCreate = user.role === 'teacher' || user.role === 'admin'

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {user.role === 'teacher'
              ? 'Teacher Workspace'
              : user.role === 'admin'
              ? 'Platform Courses Overview'
              : 'Learning Dashboard'}
          </h1>
          <p className="text-sm text-slate-500">
            {user.role === 'teacher'
              ? 'Create courses, track student progress, and grade assignments.'
              : user.role === 'admin'
              ? 'Oversee all courses or switch to the Admin Panel for user management.'
              : 'Browse published courses, track your lesson progress, and submit assignments.'}
          </p>
        </div>

        {canCreate && (
          <button
            onClick={() => setShowCreate((v) => !v)}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            New Course
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {showCreate && canCreate && (
        <form
          onSubmit={handleCreateCourse}
          className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <h2 className="mb-4 text-base font-semibold text-slate-900">Create a New Course</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="e.g. Deep Learning for NLP"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Category</label>
              <input
                type="text"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-600">Description</label>
              <textarea
                required
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Course objectives and syllabus summary..."
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Create Course
            </button>
          </div>
        </form>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            loadCourses()
          }}
          className="flex flex-1 items-center gap-2 sm:max-w-md"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or category..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Search
          </button>
        </form>

        {user.role !== 'admin' && (
          <button
            onClick={() => setMineOnly((v) => !v)}
            className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
              mineOnly
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {user.role === 'teacher' ? 'My Taught Courses' : 'My Enrolled Courses'}
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading courses...</div>
      ) : courses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No courses found.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => {
            const isOwner = user.role === 'admin' || course.teacher_id === user.id
            return (
              <div
                key={course.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-200"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {course.category}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${
                        course.status === 'published'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {course.status}
                    </span>
                  </div>

                  <Link
                    to={`/courses/${course.id}`}
                    className="mb-1.5 block text-lg font-semibold text-slate-900 hover:text-indigo-600"
                  >
                    {course.title}
                  </Link>
                  <p className="mb-4 line-clamp-2 text-sm text-slate-600">{course.description}</p>
                </div>

                <div>
                  <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
                    <span>By {course.teacher_name}</span>
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {course.enrolled_count} enrolled
                    </span>
                  </div>

                  {course.is_enrolled && (
                    <div className="mb-3">
                      <div className="mb-1 flex justify-between text-xs font-medium text-slate-600">
                        <span>Progress</span>
                        <span>{course.progress_percent}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all"
                          style={{ width: `${course.progress_percent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <Link
                      to={`/courses/${course.id}`}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <BookMarked className="h-3.5 w-3.5" />
                      Open Course
                    </Link>

                    {user.role === 'student' && !course.is_enrolled && (
                      <button
                        onClick={() => handleEnroll(course.id)}
                        className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        Enroll
                      </button>
                    )}

                    {isOwner && (
                      <button
                        onClick={() => handleDelete(course.id)}
                        title="Delete course"
                        className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
