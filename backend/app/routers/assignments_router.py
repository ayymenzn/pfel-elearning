"""Assignments, student submissions, and teacher grading endpoints."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.auth import get_current_user, require_roles
from backend.app.database import get_db
from backend.app.models import Assignment, Enrollment, Submission, User
from backend.app.routers.courses_router import assert_course_owner, get_course_or_404
from backend.app.schemas import (
    AssignmentCreate,
    AssignmentOut,
    SubmissionCreate,
    SubmissionGrade,
    SubmissionOut,
)

router = APIRouter(prefix="/api", tags=["Assignments"])


def _to_submission_out(sub: Submission) -> SubmissionOut:
    return SubmissionOut(
        id=sub.id,
        assignment_id=sub.assignment_id,
        student_id=sub.student_id,
        student_name=sub.student.full_name if sub.student else "",
        content=sub.content,
        attachment_url=sub.attachment_url,
        score=sub.score,
        feedback=sub.feedback,
        status=sub.status,
        submitted_at=sub.submitted_at,
        graded_at=sub.graded_at,
    )


@router.get("/courses/{course_id}/assignments", response_model=list[AssignmentOut])
def list_course_assignments(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List assignments for a course, including the current student's submission if applicable."""
    course = get_course_or_404(db, course_id)
    assignments = db.query(Assignment).filter(Assignment.course_id == course.id).all()

    results: list[AssignmentOut] = []
    for item in assignments:
        my_sub = None
        if current_user.role == "student":
            sub = (
                db.query(Submission)
                .filter(Submission.assignment_id == item.id, Submission.student_id == current_user.id)
                .first()
            )
            if sub:
                my_sub = _to_submission_out(sub)
        results.append(
            AssignmentOut(
                id=item.id,
                course_id=item.course_id,
                title=item.title,
                instructions=item.instructions,
                due_date=item.due_date,
                max_score=item.max_score,
                my_submission=my_sub,
            )
        )
    return results


@router.post("/courses/{course_id}/assignments", response_model=AssignmentOut, status_code=status.HTTP_201_CREATED)
def create_assignment(
    course_id: int,
    payload: AssignmentCreate,
    current_user: User = Depends(require_roles("teacher", "admin")),
    db: Session = Depends(get_db),
):
    """Create a new assignment for a course."""
    course = get_course_or_404(db, course_id)
    assert_course_owner(course, current_user)
    assignment = Assignment(
        course_id=course.id,
        title=payload.title.strip(),
        instructions=payload.instructions.strip(),
        due_date=payload.due_date,
        max_score=payload.max_score,
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    return AssignmentOut.model_validate(assignment)


@router.post("/assignments/{assignment_id}/submissions", response_model=SubmissionOut, status_code=status.HTTP_201_CREATED)
def submit_assignment(
    assignment_id: int,
    payload: SubmissionCreate,
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    """Submit or update a student's work for an assignment."""
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")

    enrolled = (
        db.query(Enrollment)
        .filter(Enrollment.course_id == assignment.course_id, Enrollment.student_id == current_user.id)
        .first()
    )
    if not enrolled:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You must be enrolled in this course")

    submission = (
        db.query(Submission)
        .filter(Submission.assignment_id == assignment.id, Submission.student_id == current_user.id)
        .first()
    )
    if submission and submission.status == "graded":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot edit an already graded submission")

    if not submission:
        submission = Submission(assignment_id=assignment.id, student_id=current_user.id, content=payload.content.strip())
        db.add(submission)
    else:
        submission.content = payload.content.strip()
        submission.submitted_at = datetime.now(timezone.utc)

    submission.attachment_url = payload.attachment_url.strip() if payload.attachment_url else None
    db.commit()
    db.refresh(submission)
    return _to_submission_out(submission)


@router.get("/assignments/{assignment_id}/submissions", response_model=list[SubmissionOut])
def list_assignment_submissions(
    assignment_id: int,
    current_user: User = Depends(require_roles("teacher", "admin")),
    db: Session = Depends(get_db),
):
    """List all student submissions for an assignment (teacher/admin only)."""
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")
    assert_course_owner(assignment.course, current_user)

    submissions = db.query(Submission).filter(Submission.assignment_id == assignment.id).all()
    return [_to_submission_out(s) for s in submissions]


@router.patch("/submissions/{submission_id}/grade", response_model=SubmissionOut)
def grade_submission(
    submission_id: int,
    payload: SubmissionGrade,
    current_user: User = Depends(require_roles("teacher", "admin")),
    db: Session = Depends(get_db),
):
    """Assign a numeric score and written feedback to a student submission."""
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found")
    assert_course_owner(submission.assignment.course, current_user)

    if payload.score > submission.assignment.max_score:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Score cannot exceed max_score ({submission.assignment.max_score})",
        )

    submission.score = payload.score
    submission.feedback = payload.feedback.strip() if payload.feedback else None
    submission.status = "graded"
    submission.graded_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(submission)
    return _to_submission_out(submission)
