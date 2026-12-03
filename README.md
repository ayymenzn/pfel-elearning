# PFEL e-Learning Platform (M2 IAA)

Role-based e-Learning web application built with **React (Vite + Tailwind CSS)**, **FastAPI (Python + SQLAlchemy)**, and **PostgreSQL / SQLite**, ready for deployment on **Vercel**.

## Project Structure

- `docs/` — Phase 1–3 deliverables: [Requirements](docs/01_requirements.md), [UML Diagrams](docs/02_uml_diagrams.md), and [Relational Schema](docs/03_relational_schema.sql)
- `backend/` — FastAPI REST API, SQLAlchemy ORM models, JWT + RBAC authentication, and pytest suite
- `api/` — Vercel Python Serverless Function entrypoint (`api/index.py`)
- `frontend/` — React SPA with role-adapted interfaces for Student, Teacher, and Admin
- `vercel.json` — Vercel routing and build configuration

## Local Development

### 1. Backend (FastAPI)
```powershell
.\backend\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload
```
API docs available at `http://127.0.0.1:8000/docs`.

### 2. Frontend (React + Vite)
```powershell
cd frontend
npm.cmd run dev
```
Open `http://localhost:5173`.

### Demo Accounts (seeded automatically)
- **Student:** `student@pfel.edu` / `student123`
- **Teacher:** `teacher@pfel.edu` / `teacher123`
- **Admin:** `admin@pfel.edu` / `admin123`

## Running Tests & Build
```powershell
.\backend\.venv\Scripts\python.exe -m pytest backend/tests -v
cd frontend; npm.cmd run build
```

## Deploying to Vercel
1. Provision a PostgreSQL database (e.g., Neon Postgres via Vercel Marketplace) and set `DATABASE_URL` and `SECRET_KEY` in Vercel Environment Variables.
2. Deploy the repository root to Vercel (`vercel.json` builds `frontend/` and routes `/api/*` to `api/index.py`).
