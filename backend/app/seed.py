"""Idempotent database seed data for demo and testing across all three roles."""

from sqlalchemy.orm import Session

from backend.app.auth import hash_password
from backend.app.models import (
    Assignment,
    Course,
    DiscussionPost,
    Enrollment,
    Lesson,
    Module,
    User,
)


def seed_database(db: Session) -> None:
    """Populate initial demo users, course, modules, lessons, and assignment if empty."""
    if db.query(User).count() > 0:
        return

    admin = User(
        full_name="Dr. Nadia Mansouri",
        email="admin@pfel.edu",
        password_hash=hash_password("admin123"),
        role="admin",
    )
    teacher = User(
        full_name="Prof. Karim Benali",
        email="teacher@pfel.edu",
        password_hash=hash_password("teacher123"),
        role="teacher",
    )
    student = User(
        full_name="Amina Ziane",
        email="student@pfel.edu",
        password_hash=hash_password("student123"),
        role="student",
    )
    db.add_all([admin, teacher, student])
    db.flush()

    course = Course(
        title="Applied Machine Learning & Neural Networks",
        description=(
            "Master supervised learning, neural network architectures, and model evaluation "
            "with hands-on Python labs and weekly graded assignments."
        ),
        category="Artificial Intelligence",
        status="published",
        teacher_id=teacher.id,
    )
    db.add(course)
    db.flush()

    mod1 = Module(course_id=course.id, title="Module 1: Foundations of ML", order_index=1)
    mod2 = Module(course_id=course.id, title="Module 2: Deep Learning Basics", order_index=2)
    db.add_all([mod1, mod2])
    db.flush()

    lessons = [
        Lesson(
            module_id=mod1.id,
            title="1.1 Supervised vs Unsupervised Learning",
            content="Overview of regression, classification, clustering, and real-world ML pipelines.",
            resource_url="https://scikit-learn.org/stable/getting_started.html",
            order_index=1,
        ),
        Lesson(
            module_id=mod1.id,
            title="1.2 Train/Validation Split & Cross-Validation",
            content="Avoiding data leakage, k-fold validation, and choosing evaluation metrics.",
            order_index=2,
        ),
        Lesson(
            module_id=mod2.id,
            title="2.1 Perceptrons & Backpropagation",
            content="How gradients flow through multi-layer networks using the chain rule.",
            order_index=1,
        ),
    ]
    db.add_all(lessons)

    enrollment = Enrollment(student_id=student.id, course_id=course.id)
    db.add(enrollment)

    assignment = Assignment(
        course_id=course.id,
        title="TP1: Binary Classification Pipeline",
        instructions="Build a logistic regression classifier on the provided dataset and report F1-score.",
        max_score=20.0,
    )
    db.add(assignment)

    announcement = DiscussionPost(
        course_id=course.id,
        author_id=teacher.id,
        post_type="announcement",
        title="Welcome to the M2 IAA ML Course!",
        body="Please review Module 1 before Friday's lab session and post any questions here.",
    )
    db.add(announcement)
    db.commit()
