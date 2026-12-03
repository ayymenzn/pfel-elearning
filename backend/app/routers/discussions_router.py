"""Teacher-student interaction endpoints: course announcements, Q&A, and replies."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.auth import get_current_user
from backend.app.database import get_db
from backend.app.models import DiscussionPost, Enrollment, User
from backend.app.routers.courses_router import get_course_or_404
from backend.app.schemas import DiscussionCreate, DiscussionPostOut, DiscussionReplyOut

router = APIRouter(prefix="/api/courses/{course_id}/discussions", tags=["Discussions"])


def _to_reply_out(post: DiscussionPost) -> DiscussionReplyOut:
    return DiscussionReplyOut(
        id=post.id,
        course_id=post.course_id,
        author_id=post.author_id,
        author_name=post.author.full_name if post.author else "Unknown",
        author_role=post.author.role if post.author else "student",
        parent_id=post.parent_id,
        post_type=post.post_type,
        body=post.body,
        created_at=post.created_at,
    )


@router.get("", response_model=list[DiscussionPostOut])
def list_discussions(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List top-level course announcements and questions with nested replies."""
    course = get_course_or_404(db, course_id)
    top_posts = (
        db.query(DiscussionPost)
        .filter(DiscussionPost.course_id == course.id, DiscussionPost.parent_id.is_(None))
        .order_by(DiscussionPost.created_at.desc())
        .all()
    )

    result: list[DiscussionPostOut] = []
    for post in top_posts:
        replies = (
            db.query(DiscussionPost)
            .filter(DiscussionPost.parent_id == post.id)
            .order_by(DiscussionPost.created_at.asc())
            .all()
        )
        base = _to_reply_out(post)
        result.append(
            DiscussionPostOut(
                **base.model_dump(),
                title=post.title,
                replies=[_to_reply_out(r) for r in replies],
            )
        )
    return result


@router.post("", response_model=DiscussionPostOut, status_code=status.HTTP_201_CREATED)
def create_discussion_post(
    course_id: int,
    payload: DiscussionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a course announcement, question, or reply."""
    course = get_course_or_404(db, course_id)

    is_owner_or_admin = current_user.role == "admin" or course.teacher_id == current_user.id
    is_enrolled = (
        db.query(Enrollment)
        .filter(Enrollment.course_id == course.id, Enrollment.student_id == current_user.id)
        .first()
        is not None
    )
    if not (is_owner_or_admin or is_enrolled):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Enroll in the course to participate")

    if payload.post_type == "announcement" and not is_owner_or_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only teachers can post announcements")

    post = DiscussionPost(
        course_id=course.id,
        author_id=current_user.id,
        parent_id=payload.parent_id,
        post_type="reply" if payload.parent_id else payload.post_type,
        title=payload.title.strip() if payload.title else None,
        body=payload.body.strip(),
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    base = _to_reply_out(post)
    return DiscussionPostOut(**base.model_dump(), title=post.title, replies=[])
