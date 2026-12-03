import { BookOpen, LogOut, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const ROLE_STYLES = {
  student: 'bg-sky-100 text-sky-800',
  teacher: 'bg-indigo-100 text-indigo-800',
  admin: 'bg-amber-100 text-amber-800',
}

export default function Navbar() {
  const { user, logout } = useAuth()

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2.5 font-semibold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <BookOpen className="h-5 w-5" />
          </span>
          <div>
            <div className="text-base leading-tight">PFEL Learning</div>
            <div className="text-xs font-normal text-slate-500">M2 IAA Platform</div>
          </div>
        </Link>

        {user && (
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Courses
            </Link>
            {user.role === 'admin' && (
              <Link
                to="/admin"
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-amber-700 hover:bg-amber-50"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin
              </Link>
            )}
            <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 sm:flex">
              <span className="text-sm font-medium text-slate-700">{user.full_name}</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                  ROLE_STYLES[user.role] || 'bg-slate-100 text-slate-700'
                }`}
              >
                {user.role}
              </span>
            </div>
            <button
              onClick={logout}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
