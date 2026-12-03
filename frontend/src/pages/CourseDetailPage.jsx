import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Circle, ExternalLink, MessageSquare, Plus } from 'lucide-react'
import { apiRequest } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function CourseDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [course, setCourse] = useState(null)
  const [assignments, setAssignments] = useState([])
  const [discussions, setDiscussions] = useState([])
  const [progressRows, setProgressRows] = useState([])
  const [tab, setTab] = useState('curriculum')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  // Forms state
  const [moduleTitle, setModuleTitle] = useState('')
  const [lessonForms, setLessonForms] = useState({})
  const [assignmentForm, setAssignmentForm] = useState({ title: '', instructions: '', max_score: 20 })
  const [submissionText, setSubmissionText] = useState({})
  const [submissionsByAssignment, setSubmissionsByAssignment] = useState({})
  const [gradeForms, setGradeForms] = useState({})
  const [postForm, setPostForm] = useState({ post_type: 'question', title: '', body: '' })
  const [replyText, setReplyText] = useState({})

  const isOwner = course && (user.role === 'admin' || course.teacher_id === user.id)

  async function loadAll() {
    setLoading(true)
    setError('')
    try {
      const [courseData, assignData, discData] = await Promise.all([
        apiRequest(`/api/courses/${id}`),
        apiRequest(`/api/courses/${id}/assignments`),
        apiRequest(`/api/courses/${id}/discussions`),
      ])
      setCourse(courseData)
      setAssignments(assignData)
      setDiscussions(discData)

      if (user.role === 'admin' || courseData.teacher_id === user.id) {
        const prog = await apiRequest(`/api/courses/${id}/progress`)
        setProgressRows(prog)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [id])

  async function handleEnroll() {
    try {
      await apiRequest(`/api/courses/${id}/enroll`, { method: 'POST' })
      loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleToggleLesson(lessonId, completed) {
    try {
      await apiRequest(`/api/lessons/${lessonId}/progress`, {
        method: 'PATCH',
        body: JSON.stringify({ completed: !completed }),
      })
      loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleAddModule(e) {
    e.preventDefault()
    if (!moduleTitle.trim()) return
    try {
      await apiRequest(`/api/courses/${id}/modules`, {
        method: 'POST',
        body: JSON.stringify({ title: moduleTitle }),
      })
      setModuleTitle('')
      loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleAddLesson(e, moduleId) {
    e.preventDefault()
    const f = lessonForms[moduleId]
    if (!f?.title || !f?.content) return
    try {
      await apiRequest(`/api/courses/modules/${moduleId}/lessons`, {
        method: 'POST',
        body: JSON.stringify(f),
      })
      setLessonForms({ ...lessonForms, [moduleId]: { title: '', content: '', resource_url: '' } })
      loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleCreateAssignment(e) {
    e.preventDefault()
    try {
      await apiRequest(`/api/courses/${id}/assignments`, {
        method: 'POST',
        body: JSON.stringify({ ...assignmentForm, max_score: Number(assignmentForm.max_score) }),
      })
      setAssignmentForm({ title: '', instructions: '', max_score: 20 })
      loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleSubmitAssignment(e, assignmentId) {
    e.preventDefault()
    try {
      await apiRequest(`/api/assignments/${assignmentId}/submissions`, {
        method: 'POST',
        body: JSON.stringify({ content: submissionText[assignmentId] || '' }),
      })
      loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  async function loadSubmissions(assignmentId) {
    try {
      const subs = await apiRequest(`/api/assignments/${assignmentId}/submissions`)
      setSubmissionsByAssignment((prev) => ({ ...prev, [assignmentId]: subs }))
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleGrade(e, subId, assignmentId) {
    e.preventDefault()
    const g = gradeForms[subId] || {}
    try {
      await apiRequest(`/api/submissions/${subId}/grade`, {
        method: 'PATCH',
        body: JSON.stringify({ score: Number(g.score), feedback: g.feedback || '' }),
      })
      loadSubmissions(assignmentId)
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleCreatePost(e) {
    e.preventDefault()
    try {
      await apiRequest(`/api/courses/${id}/discussions`, {
        method: 'POST',
        body: JSON.stringify(postForm),
      })
      setPostForm({ post_type: isOwner ? 'announcement' : 'question', title: '', body: '' })
      loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleReply(e, parentId) {
    e.preventDefault()
    try {
      await apiRequest(`/api/courses/${id}/discussions`, {
        method: 'POST',
        body: JSON.stringify({ post_type: 'reply', parent_id: parentId, body: replyText[parentId] || '' }),
      })
      setReplyText({ ...replyText, [parentId]: '' })
      loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  if (loading) return <div className="py-12 text-center text-sm text-slate-500">Loading course...</div>
  if (!course) return <div className="py-12 text-center text-sm text-red-600">{error || 'Course not found'}</div>

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Link to="/" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" />
        Back to courses
      </Link>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <span className="mb-2 inline-block rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-700">
              {course.category}
            </span>
            <h1 className="text-2xl font-bold text-slate-900">{course.title}</h1>
            <p className="mt-1 text-sm text-slate-600">{course.description}</p>
            <p className="mt-2 text-xs text-slate-500">Instructor: {course.teacher_name}</p>
          </div>

          {user.role === 'student' && !course.is_enrolled && (
            <button
              onClick={handleEnroll}
              className="shrink-0 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Enroll in Course
            </button>
          )}
        </div>

        {course.is_enrolled && (
          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="mb-1 flex justify-between text-xs font-semibold text-slate-700">
              <span>Your Course Progress</span>
              <span>{course.progress_percent}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{ width: `${course.progress_percent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'curriculum', label: 'Curriculum' },
          { key: 'assignments', label: 'Assignments' },
          { key: 'discussions', label: 'Discussions & Q&A' },
          ...(isOwner ? [{ key: 'progress', label: 'Student Progress' }] : []),
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === t.key ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'curriculum' && (
        <div className="space-y-4">
          {course.modules.map((mod) => (
            <div key={mod.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-base font-semibold text-slate-900">{mod.title}</h3>
              <div className="space-y-2.5">
                {mod.lessons.map((lesson) => (
                  <div
                    key={lesson.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3.5"
                  >
                    <div>
                      <div className="font-medium text-slate-900">{lesson.title}</div>
                      <p className="mt-1 text-sm text-slate-600">{lesson.content}</p>
                      {lesson.resource_url && (
                        <a
                          href={lesson.resource_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                        >
                          Resource link <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    {course.is_enrolled && (
                      <button
                        onClick={() => handleToggleLesson(lesson.id, lesson.completed)}
                        className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          lesson.completed
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {lesson.completed ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                        {lesson.completed ? 'Completed' : 'Mark Done'}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {isOwner && (
                <form onSubmit={(e) => handleAddLesson(e, mod.id)} className="mt-4 grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    placeholder="Lesson title"
                    value={lessonForms[mod.id]?.title || ''}
                    onChange={(e) =>
                      setLessonForms({ ...lessonForms, [mod.id]: { ...lessonForms[mod.id], title: e.target.value } })
                    }
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Lesson summary/content"
                    value={lessonForms[mod.id]?.content || ''}
                    onChange={(e) =>
                      setLessonForms({ ...lessonForms, [mod.id]: { ...lessonForms[mod.id], content: e.target.value } })
                    }
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <div className="flex gap-2">
                    <input
                      type="url"
                      placeholder="Resource URL (optional)"
                      value={lessonForms[mod.id]?.resource_url || ''}
                      onChange={(e) =>
                        setLessonForms({
                          ...lessonForms,
                          [mod.id]: { ...lessonForms[mod.id], resource_url: e.target.value },
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                    <button type="submit" className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white">
                      + Lesson
                    </button>
                  </div>
                </form>
              )}
            </div>
          ))}

          {isOwner && (
            <form onSubmit={handleAddModule} className="flex gap-2 rounded-xl border border-dashed border-slate-300 bg-white p-4">
              <input
                type="text"
                required
                value={moduleTitle}
                onChange={(e) => setModuleTitle(e.target.value)}
                placeholder="New module title (e.g. Module 3: Transformers)"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button type="submit" className="flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                <Plus className="h-4 w-4" />
                Add Module
              </button>
            </form>
          )}
        </div>
      )}

      {tab === 'assignments' && (
        <div className="space-y-4">
          {isOwner && (
            <form onSubmit={handleCreateAssignment} className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-sm font-semibold text-slate-900">Create Assignment</h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  placeholder="Assignment title"
                  value={assignmentForm.title}
                  onChange={(e) => setAssignmentForm({ ...assignmentForm, title: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
                />
                <input
                  type="number"
                  min={1}
                  required
                  value={assignmentForm.max_score}
                  onChange={(e) => setAssignmentForm({ ...assignmentForm, max_score: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Instructions..."
                  value={assignmentForm.instructions}
                  onChange={(e) => setAssignmentForm({ ...assignmentForm, instructions: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-3"
                />
              </div>
              <button type="submit" className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white">
                Create Assignment
              </button>
            </form>
          )}

          {assignments.map((a) => (
            <div key={a.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">{a.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{a.instructions}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  Max: {a.max_score} pts
                </span>
              </div>

              {user.role === 'student' && course.is_enrolled && (
                <div className="mt-4 border-t border-slate-100 pt-4">
                  {a.my_submission ? (
                    <div className="rounded-lg bg-slate-50 p-3 text-sm">
                      <div className="flex items-center justify-between font-medium">
                        <span>Your Submission ({a.my_submission.status})</span>
                        {a.my_submission.score !== null && (
                          <span className="text-emerald-700">
                            Score: {a.my_submission.score} / {a.max_score}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-slate-600">{a.my_submission.content}</p>
                      {a.my_submission.feedback && (
                        <p className="mt-2 text-xs text-indigo-700">Teacher Feedback: {a.my_submission.feedback}</p>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={(e) => handleSubmitAssignment(e, a.id)} className="flex gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Paste your answer or repository link..."
                        value={submissionText[a.id] || ''}
                        onChange={(e) => setSubmissionText({ ...submissionText, [a.id]: e.target.value })}
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white">
                        Submit
                      </button>
                    </form>
                  )}
                </div>
              )}

              {isOwner && (
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <button
                    onClick={() => loadSubmissions(a.id)}
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    View & Grade Submissions
                  </button>
                  {submissionsByAssignment[a.id] && (
                    <div className="mt-3 space-y-2.5">
                      {submissionsByAssignment[a.id].length === 0 ? (
                        <p className="text-xs text-slate-500">No submissions yet.</p>
                      ) : (
                        submissionsByAssignment[a.id].map((sub) => (
                          <div key={sub.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                            <div className="flex justify-between font-medium">
                              <span>{sub.student_name}</span>
                              <span className="text-xs capitalize text-slate-500">
                                {sub.status} {sub.score !== null ? `(${sub.score}/${a.max_score})` : ''}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-600">{sub.content}</p>
                            <form onSubmit={(e) => handleGrade(e, sub.id, a.id)} className="mt-2 flex flex-wrap gap-2">
                              <input
                                type="number"
                                step="0.5"
                                min={0}
                                max={a.max_score}
                                required
                                placeholder="Score"
                                value={gradeForms[sub.id]?.score ?? sub.score ?? ''}
                                onChange={(e) =>
                                  setGradeForms({
                                    ...gradeForms,
                                    [sub.id]: { ...gradeForms[sub.id], score: e.target.value },
                                  })
                                }
                                className="w-24 rounded-md border border-slate-300 px-2 py-1 text-xs"
                              />
                              <input
                                type="text"
                                placeholder="Feedback"
                                value={gradeForms[sub.id]?.feedback ?? sub.feedback ?? ''}
                                onChange={(e) =>
                                  setGradeForms({
                                    ...gradeForms,
                                    [sub.id]: { ...gradeForms[sub.id], feedback: e.target.value },
                                  })
                                }
                                className="flex-1 rounded-md border border-slate-300 px-2 py-1 text-xs"
                              />
                              <button type="submit" className="rounded-md bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                                Save Grade
                              </button>
                            </form>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'discussions' && (
        <div className="space-y-4">
          {(course.is_enrolled || isOwner) && (
            <form onSubmit={handleCreatePost} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-3 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-semibold text-slate-900">Start a Discussion or Announcement</h3>
              </div>
              <div className="space-y-3">
                {isOwner && (
                  <select
                    value={postForm.post_type}
                    onChange={(e) => setPostForm({ ...postForm, post_type: e.target.value })}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  >
                    <option value="announcement">Announcement</option>
                    <option value="question">Question</option>
                  </select>
                )}
                <input
                  type="text"
                  placeholder="Title (optional)"
                  value={postForm.title}
                  onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Write your question or announcement..."
                  value={postForm.body}
                  onChange={(e) => setPostForm({ ...postForm, body: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white">
                  Post
                </button>
              </div>
            </form>
          )}

          {discussions.map((post) => (
            <div key={post.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800">
                  {post.author_name} ({post.author_role})
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 capitalize text-slate-600">
                  {post.post_type}
                </span>
              </div>
              {post.title && <h4 className="font-semibold text-slate-900">{post.title}</h4>}
              <p className="mt-1 text-sm text-slate-700">{post.body}</p>

              {post.replies?.length > 0 && (
                <div className="mt-3 space-y-2 border-l-2 border-slate-200 pl-4">
                  {post.replies.map((rep) => (
                    <div key={rep.id} className="text-sm">
                      <span className="font-semibold text-slate-800">{rep.author_name}: </span>
                      <span className="text-slate-600">{rep.body}</span>
                    </div>
                  ))}
                </div>
              )}

              {(course.is_enrolled || isOwner) && (
                <form onSubmit={(e) => handleReply(e, post.id)} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Write a reply..."
                    value={replyText[post.id] || ''}
                    onChange={(e) => setReplyText({ ...replyText, [post.id]: e.target.value })}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <button type="submit" className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                    Reply
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'progress' && isOwner && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Lessons</th>
                <th className="px-4 py-3">Completion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {progressRows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                    No students enrolled yet.
                  </td>
                </tr>
              ) : (
                progressRows.map((row) => (
                  <tr key={row.student_id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{row.student_name}</td>
                    <td className="px-4 py-3 text-slate-600">{row.student_email}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {row.completed_lessons} / {row.total_lessons}
                    </td>
                    <td className="px-4 py-3 font-semibold text-indigo-700">{row.progress_percent}%</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
