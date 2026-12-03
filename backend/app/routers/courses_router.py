"""Course, module, lesson, and enrollment endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.app.auth import get_current_user, get_optional_user, require_roles
from backend.app.database import get_db
from backend.app.models import Course, Enrollment, Lesson, LessonProgress, Module, User
from backend.app.schemas import (
    CourseCreate,
    CourseDetailOut,
    CourseSummaryOut,
    CourseUpdate,
    LessonCreate,
    LessonOut,
    ModuleCreate,
    ModuleOut,
)

router = APIRouter(prefix="/api/courses", tags=["Courses"])


def get_course_or_404(db: Session, course_id: int) -> Course:
    """Fetch a course by ID or raise 404."""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    return course


def assert_course_owner(course: Course, user: User) -> None:
    """Ensure the user is the course teacher or an admin."""
    if user.role != "admin" and course.teacher_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not own this course")


def compute_course_progress(db: Session, course: Course, enrollment: Enrollment | None) -> tuple[float, set[int]]:
    """Compute completion percentage and set of completed lesson IDs for an enrollment."""
    lesson_ids = [lesson.id for mod in course.modules for lesson in mod.lessons]
    if not enrollment or not lesson_ids:
        return 0.0, set()

    completed_rows = (
        db.query(LessonProgress.lesson_id)
        .filter(
            LessonProgress.enrollment_id == enrollment.id,
            LessonProgress.completed.is_(True),
            LessonProgress.lesson_id.in_(lesson_ids),
        )
        .all()
    )
    completed_ids = {row[0] for row in completed_rows}
    pct = round((len(completed_ids) / len(lesson_ids)) * 100, 1)
    return pct, completed_ids


def _build_course_summary(db: Session, course: Course, current_user: User | None) -> CourseSummaryOut:
    enrollment = None
    if current_user:
        enrollment = (
            db.query(Enrollment)
            .filter(Enrollment.course_id == course.id, Enrollment.student_id == current_user.id)
            .first()
        )
    progress_pct, _ = compute_course_progress(db, course, enrollment)
    return CourseSummaryOut(
        id=course.id,
        title=course.title,
        description=course.description,
        category=course.category,
        status=course.status,
        teacher_id=course.teacher_id,
        teacher_name=course.teacher.full_name if course.teacher else "Unknown",
        created_at=course.created_at,
        enrolled_count=len(course.enrollments),
        is_enrolled=enrollment is not None,
        progress_percent=progress_pct,
    )


@router.get("", response_model=list[CourseSummaryOut])
def list_courses(
    search: str | None = Query(default=None),
    mine: bool = Query(default=False),
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """List courses visible to the current user (published for guests/students, own/all for teachers/admins)."""
    query = db.query(Course)
    if mine and current_user:
        if current_user.role == "teacher":
            query = query.filter(Course.teacher_id == current_user.id)
        elif current_user.role == "student":
            query = query.join(Enrollment).filter(Enrollment.student_id == current_user.id)
    else:
        if not current_user or current_user.role == "student":
            query = query.filter(Course.status == "published")
        elif current_user.role == "teacher":
            query = query.filter((Course.status == "published") | (Course.teacher_id == current_user.id))

    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter((Course.title.ilike(pattern)) | (Course.category.ilike(pattern)))

    courses = query.order_by(Course.created_at.desc()).all()
    return [_build_course_summary(db, c, current_user) for c in courses]


@router.post("", response_model=CourseSummaryOut, status_code=status.HTTP_201_CREATED)
def create_course(
    payload: CourseCreate,
    current_user: User = Depends(require_roles("teacher", "admin")),
    db: Session = Depends(get_db),
):
    """Create a new course owned by the authenticated teacher."""
    course = Course(
        title=payload.title.strip(),
        description=payload.description.strip(),
        category=payload.category.strip(),
        status=payload.status,
        teacher_id=current_user.id,
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return _build_course_summary(db, course, current_user)


@router.get("/{course_id}", response_model=CourseDetailOut)
def get_course_detail(
    course_id: int,
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Return full course details including modules, lessons, and student progress."""
    course = get_course_or_404(db, course_id)
    if course.status != "published":
        if not current_user or (current_user.role != "admin" and course.teacher_id != current_user.id):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Course is not published")

    enrollment = None
    if current_user:
        enrollment = (
            db.query(Enrollment)
            .filter(Enrollment.course_id == course.id, Enrollment.student_id == current_user.id)
            .first()
        )
    progress_pct, completed_ids = compute_course_progress(db, course, enrollment)

    modules_out = [
        ModuleOut(
            id=mod.id,
            course_id=mod.course_id,
            title=mod.title,
            order_index=mod.order_index,
            lessons=[
                LessonOut(
                    id=les.id,
                    module_id=les.module_id,
                    title=les.title,
                    content=les.content,
                    resource_url=les.resource_url,
                    order_index=les.order_index,
                    completed=les.id in completed_ids,
                )
                for les in mod.lessons
            ],
        )
        for mod in course.modules
    ]

    summary = _build_course_summary(db, course, current_user)
    return CourseDetailOut(**summary.model_dump(), modules=modules_out)


@router.patch("/{course_id}", response_model=CourseSummaryOut)
def update_course(
    course_id: int,
    payload: CourseUpdate,
    current_user: User = Depends(require_roles("teacher", "admin")),
    db: Session = Depends(get_db),
):
    """Update course metadata or status."""
    course = get_course_or_404(db, course_id)
    assert_course_owner(course, current_user)

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(course, field, value)
    db.commit()
    db.refresh(course)
    return _build_course_summary(db, course, current_user)


@router.delete("/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_course(
    course_id: int,
    current_user: User = Depends(require_roles("teacher", "admin")),
    db: Session = Depends(get_db),
):
    """Delete a course and its related content."""
    course = get_course_or_404(db, course_id)
    assert_course_owner(course, current_user)
    db.delete(course)
    db.commit()


@router.post("/{course_id}/modules", response_model=ModuleOut, status_code=status.HTTP_201_CREATED)
def add_module(
    course_id: int,
    payload: ModuleCreate,
    current_user: User = Depends(require_roles("teacher", "admin")),
    db: Session = Depends(get_db),
):
    """Add a module to a course."""
    course = get_course_or_404(db, course_id)
    assert_course_owner(course, current_user)
    next_order = payload.order_index or (len(course.modules) + 1)
    module = Module(course_id=course.id, title=payload.title.strip(), order_index=next_order)
    db.add(module)
    db.commit()
    db.refresh(module)
    return ModuleOut(id=module.id, course_id=module.course_id, title=module.title, order_index=module.order_index, lessons=[])


@router.post("/modules/{module_id}/lessons", response_model=LessonOut, status_code=status.HTTP_201_CREATED)
def add_lesson(
    module_id: int,
    payload: LessonCreate,
    current_user: User = Depends(require_roles("teacher", "admin")),
    db: Session = Depends(get_db),
):
    """Add a lesson to a module."""
    module = db.query(Module).filter(Module.id == module_id).first()
    if not module:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found")
    assert_course_owner(module.course, current_user)
    next_order = payload.order_index or (len(module.lessons) + 1)
    lesson = Lesson(
        module_id=module.id,
        title=payload.title.strip(),
        content=payload.content.strip(),
        resource_url=payload.resource_url.strip() if payload.resource_url else None,
        order_index=next_order,
    )
    db.add(lesson)
    db.commit()
    db.refresh(lesson)
    return LessonOut.model_validate(lesson)


@router.post("/{course_id}/enroll", status_code=status.HTTP_201_CREATED)
def enroll_in_course(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Enroll the current user in a published course."""
    course = get_course_or_404(db, course_id)
    if course.status != "published":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot enroll in an unpublished course")

    existing = (
        db.query(Enrollment)
        .filter(Enrollment.course_id == course.id, Enrollment.student_id == current_user.id)
        .first()
    )
    if existing:
        return {"message": "Already enrolled", "enrollment_id": existing.id}

    enrollment = Enrollment(student_id=current_user.id, course_id=course.id)
    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)
    return {"message": "Enrolled successfully", "enrollment_id": enrollment.id}
