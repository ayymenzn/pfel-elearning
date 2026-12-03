# Phase 2: UML Diagrams

This document contains the UML diagrams for the PFEL e-Learning Platform using Mermaid notation.

---

## 1. Use Case Diagram

```mermaid
flowchart LR
    Student(["Student (Étudiant)"])
    Teacher(["Teacher (Enseignant)"])
    Admin(["Administrator"])

    subgraph Platform["PFEL e-Learning Platform"]
        UC1["Register / Login"]
        UC2["Browse & Enroll in Courses"]
        UC3["View Lessons & Mark Progress"]
        UC4["Submit Assignments"]
        UC5["Post Questions / Reply in Discussions"]
        UC6["View Grades & Feedback"]

        UC7["Create & Manage Courses / Modules / Lessons"]
        UC8["Create Assignments & Grade Submissions"]
        UC9["Post Announcements"]
        UC10["Monitor Student Progress"]

        UC11["Manage Users & Roles"]
        UC12["View Platform Statistics"]
    end

    Student --> UC1
    Student --> UC2
    Student --> UC3
    Student --> UC4
    Student --> UC5
    Student --> UC6

    Teacher --> UC1
    Teacher --> UC7
    Teacher --> UC8
    Teacher --> UC9
    Teacher --> UC10
    Teacher --> UC5

    Admin --> UC1
    Admin --> UC11
    Admin --> UC12
```

---

## 2. Class Diagram

```mermaid
classDiagram
    class User {
        +int id
        +string full_name
        +string email
        +string password_hash
        +string role
        +bool is_active
        +datetime created_at
    }

    class Course {
        +int id
        +string title
        +string description
        +string category
        +string status
        +int teacher_id
        +datetime created_at
    }

    class Module {
        +int id
        +int course_id
        +string title
        +int order_index
    }

    class Lesson {
        +int id
        +int module_id
        +string title
        +text content
        +string resource_url
        +int order_index
    }

    class Enrollment {
        +int id
        +int student_id
        +int course_id
        +datetime enrolled_at
    }

    class LessonProgress {
        +int id
        +int enrollment_id
        +int lesson_id
        +bool completed
        +datetime completed_at
    }

    class Assignment {
        +int id
        +int course_id
        +string title
        +text instructions
        +datetime due_date
        +float max_score
    }

    class Submission {
        +int id
        +int assignment_id
        +int student_id
        +text content
        +string attachment_url
        +float score
        +text feedback
        +string status
        +datetime submitted_at
        +datetime graded_at
    }

    class DiscussionPost {
        +int id
        +int course_id
        +int author_id
        +int parent_id
        +string post_type
        +string title
        +text body
        +datetime created_at
    }

    User "1" --> "0..*" Course : teaches
    User "1" --> "0..*" Enrollment : enrolls
    Course "1" --> "0..*" Enrollment : has
    Course "1" --> "0..*" Module : contains
    Module "1" --> "0..*" Lesson : contains
    Enrollment "1" --> "0..*" LessonProgress : tracks
    Lesson "1" --> "0..*" LessonProgress : tracked_in
    Course "1" --> "0..*" Assignment : defines
    Assignment "1" --> "0..*" Submission : receives
    User "1" --> "0..*" Submission : submits
    Course "1" --> "0..*" DiscussionPost : hosts
    User "1" --> "0..*" DiscussionPost : writes
    DiscussionPost "0..1" --> "0..*" DiscussionPost : replies
```

---

## 3. Sequence Diagram: Assignment Submission & Grading

```mermaid
sequenceDiagram
    actor S as Student
    actor T as Teacher
    participant UI as React Frontend
    participant API as FastAPI Backend
    participant DB as PostgreSQL DB

    S->>UI: Open assignment & submit work
    UI->>API: POST /api/assignments/{id}/submissions (JWT)
    API->>API: Verify JWT & student role + enrollment
    API->>DB: INSERT INTO submissions (status='submitted')
    DB-->>API: Submission record
    API-->>UI: 201 Created (submission)
    UI-->>S: Show "Submitted" confirmation

    T->>UI: Open course grading view
    UI->>API: GET /api/assignments/{id}/submissions (JWT)
    API->>API: Verify JWT & teacher owns course
    API->>DB: SELECT submissions JOIN users
    DB-->>API: Submissions list
    API-->>UI: 200 OK (submissions)

    T->>UI: Enter score & feedback, click Grade
    UI->>API: PATCH /api/submissions/{sub_id}/grade (JWT)
    API->>DB: UPDATE submissions SET score, feedback, status='graded'
    DB-->>API: Updated submission
    API-->>UI: 200 OK
    UI-->>T: Show graded status
```

---

## 4. State Diagram: Assignment Submission Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Pending : Assignment Created
    Pending --> Submitted : Student Submits Work
    Submitted --> Graded : Teacher Assigns Score & Feedback
    Submitted --> Submitted : Student Resubmits (before grading)
    Graded --> [*]
```
