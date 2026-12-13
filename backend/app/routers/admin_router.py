"""Administrator endpoints: user/role management and platform statistics."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.database import get_db
from app.models import Course, Enrollment, Submission, User
from app.schemas import AdminStatsOut, UserOut, UserRoleUpdate

router = APIRouter(prefix="/api/admin", tags=["Administration"])


@router.get("/users", response_model=list[UserOut])
def list_users(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    """List all registered users on the platform."""
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [UserOut.model_validate(u) for u in users]


@router.patch("/users/{user_id}", response_model=UserOut)
def update_user_role_or_status(
    user_id: int,
    payload: UserRoleUpdate,
    admin_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    """Update a user's name, role, or active status."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if user.id == admin_user.id and payload.is_active is False:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot deactivate your own admin account")

    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()
    if payload.role is not None:
        user.role = payload.role
    if payload.is_active is not None:
        user.is_active = payload.is_active

    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.get("/stats", response_model=AdminStatsOut)
def get_platform_stats(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    """Return platform-wide metrics for the admin dashboard."""
    users = db.query(User).all()
    return AdminStatsOut(
        total_users=len(users),
        students_count=sum(1 for u in users if u.role == "student"),
        teachers_count=sum(1 for u in users if u.role == "teacher"),
        admins_count=sum(1 for u in users if u.role == "admin"),
        total_courses=db.query(Course).count(),
        published_courses=db.query(Course).filter(Course.status == "published").count(),
        total_enrollments=db.query(Enrollment).count(),
        total_submissions=db.query(Submission).count(),
    )
