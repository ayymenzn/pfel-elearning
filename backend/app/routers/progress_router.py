"""Learning progress tracking endpoints for students and teachers."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.auth import get_current_user, require_roles
from backend.app.database import get_db
from backend.app.models import Enrollment, Lesson, LessonProgress, User
from backend.app.routers.courses_router import (
    assert_course_owner,
    compute_course_progress,
    get_course_or_404,
)
from backend.app.schemas import LessonProgressUpdate, StudentProgressRow

router = APIRouter(prefix="/api", tags=["Progress"])


@router.patch("/lessons/{lesson_id}/progress")
def update_lesson_progress(
    lesson_id: int,
    payload: LessonProgressUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Mark a lesson as completed or incomplete for the enrolled student."""
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    course = lesson.module.course
    enrollment = (
        db.query(Enrollment)
        .filter(Enrollment.course_id == course.id, Enrollment.student_id == current_user.id)
        .first()
    )
    if not enrollment:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You must be enrolled in this course")

    record = (
        db.query(LessonProgress)
        .filter(LessonProgress.enrollment_id == enrollment.id, LessonProgress.lesson_id == lesson.id)
        .first()
    )
    if not record:
        record = LessonProgress(enrollment_id=enrollment.id, lesson_id=lesson.id)
        db.add(record)

    record.completed = payload.completed
    record.completed_at = datetime.now(timezone.utc) if payload.completed else None
    db.commit()

    progress_pct, _ = compute_course_progress(db, course, enrollment)
    return {"lesson_id": lesson.id, "completed": record.completed, "progress_percent": progress_pct}


@router.get("/courses/{course_id}/progress", response_model=list[StudentProgressRow])
def get_course_students_progress(
    course_id: int,
    current_user: User = Depends(require_roles("teacher", "admin")),
    db: Session = Depends(get_db),
):
    """Return completion progress for every student enrolled in a course."""
    course = get_course_or_404(db, course_id)
    assert_course_owner(course, current_user)

    total_lessons = sum(len(mod.lessons) for mod in course.modules)
    rows: list[StudentProgressRow] = []
    for enrollment in course.enrollments:
        pct, completed_ids = compute_course_progress(db, course, enrollment)
        rows.append(
            StudentProgressRow(
                student_id=enrollment.student_id,
                student_name=enrollment.student.full_name,
                student_email=enrollment.student.email,
                enrolled_at=enrollment.enrolled_at,
                completed_lessons=len(completed_ids),
                total_lessons=total_lessons,
                progress_percent=pct,
            )
        )
    return rows
