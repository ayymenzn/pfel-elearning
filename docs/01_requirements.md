# Phase 1: Requirements & Actor Analysis

**Project:** PFEL e-Learning Platform (M2 IAA)  
**Goal:** Design and develop an e-Learning web platform that facilitates course management, teacher–student interactions, and learning progress tracking.

---

## 1. Actors Identification

| Actor | Role Code | Description |
| :--- | :--- | :--- |
| **Student (*Étudiant*)** | `student` | Enrolls in courses, consumes lessons/resources, tracks personal progress, submits assignments, and interacts with teachers via Q&A/discussions. |
| **Teacher (*Enseignant*)** | `teacher` | Creates and manages courses, modules, lessons, and assignments; grades submissions with feedback; answers student questions; monitors student progress. |
| **Administrator (*Administrateur*)** | `admin` | Manages user accounts and roles, oversees published courses, and monitors platform-wide activity statistics. |

---

## 2. Functional Requirements (FR)

### FR-1: Authentication & Role-Based Access Control (RBAC)
- **FR-1.1:** Users can register (default `student` role) and log in with email and password.
- **FR-1.2:** The system issues a signed JWT token containing the user's ID and role.
- **FR-1.3:** Every protected API endpoint and UI route enforces role-based permissions (`student`, `teacher`, `admin`).

### FR-2: Course Management
- **FR-2.1:** Teachers can create, edit, publish/unpublish (`draft`, `published`, `archived`), and delete their own courses.
- **FR-2.2:** Teachers can structure each course into ordered **Modules** and **Lessons** (text content + external/uploaded resource links).
- **FR-2.3:** Students can browse/search the published course catalog and enroll or unenroll in courses.

### FR-3: Learning Progress Tracking
- **FR-3.1:** Students can mark individual lessons as completed/incomplete.
- **FR-3.2:** The system automatically computes course completion percentage (`completed_lessons / total_lessons * 100`).
- **FR-3.3:** Teachers can view enrolled students' completion rates and assignment grades per course.

### FR-4: Assignments & Evaluation
- **FR-4.1:** Teachers can create assignments for a course with a title, instructions, due date, and max score.
- **FR-4.2:** Students can submit their work (text/link/notes) for an assignment before or after the due date (tracked with timestamp).
- **FR-4.3:** Teachers can grade submissions and provide written feedback; students can view their grades and feedback.

### FR-5: Teacher–Student Interactions
- **FR-5.1:** Teachers can post course announcements visible to all enrolled students.
- **FR-5.2:** Students and teachers can participate in course discussion threads (questions & replies) linked to a course or lesson.

### FR-6: Administration
- **FR-6.1:** Administrators can list all users, change user roles (`student`, `teacher`, `admin`), and activate/deactivate accounts.
- **FR-6.2:** Administrators can view platform metrics (total users by role, total courses, total enrollments, submissions).

---

## 3. Non-Functional Requirements (NFR)

- **NFR-1 (Security):** Passwords hashed using `bcrypt`; JWT authentication with expiration; strict ownership checks (a teacher can only edit their own courses; a student can only view their own submissions/progress).
- **NFR-2 (Usability & Responsiveness):** Clean, role-adapted dashboard UI responsive on desktop and mobile viewports.
- **NFR-3 (Performance):** Indexed foreign keys and paginated/filtered course queries; lightweight Vite + React SPA paired with async FastAPI endpoints.
- **NFR-4 (Maintainability & Portability):** Modular FastAPI routers + SQLAlchemy models; compatible with both local SQLite/PostgreSQL and Vercel + Neon PostgreSQL deployment.
- **NFR-5 (Reliability & Validation):** Strict request/response validation via Pydantic schemas and consistent HTTP status codes (`400`, `401`, `403`, `404`, `422`).
