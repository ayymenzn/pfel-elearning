"""Pydantic request and response schemas."""

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


RoleType = Literal["student", "teacher", "admin"]
CourseStatus = Literal["draft", "published", "archived"]
PostType = Literal["announcement", "question", "reply"]


class UserBase(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=3, max_length=255)


class UserRegister(UserBase):
    password: str = Field(..., min_length=6, max_length=128)
    role: Literal["student", "teacher"] = "student"


class UserLogin(BaseModel):
    email: str
    password: str


class UserOut(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: RoleType
    is_active: bool
    created_at: datetime


class UserRoleUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    role: Optional[RoleType] = None
    is_active: Optional[bool] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class LessonCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    content: str = Field(..., min_length=1)
    resource_url: Optional[str] = None
    order_index: int = 0


class LessonOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    module_id: int
    title: str
    content: str
    resource_url: Optional[str] = None
    order_index: int
    completed: bool = False


class ModuleCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    order_index: int = 0


class ModuleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    course_id: int
    title: str
    order_index: int
    lessons: list[LessonOut] = []


class CourseCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=5)
    category: str = Field(default="General", max_length=80)
    status: CourseStatus = "draft"


class CourseUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=200)
    description: Optional[str] = Field(default=None, min_length=5)
    category: Optional[str] = Field(default=None, max_length=80)
    status: Optional[CourseStatus] = None


class CourseSummaryOut(BaseModel):
    id: int
    title: str
    description: str
    category: str
    status: CourseStatus
    teacher_id: int
    teacher_name: str
    created_at: datetime
    enrolled_count: int = 0
    is_enrolled: bool = False
    progress_percent: float = 0.0


class CourseDetailOut(CourseSummaryOut):
    modules: list[ModuleOut] = []


class LessonProgressUpdate(BaseModel):
    completed: bool


class StudentProgressRow(BaseModel):
    student_id: int
    student_name: str
    student_email: str
    enrolled_at: datetime
    completed_lessons: int
    total_lessons: int
    progress_percent: float


class AssignmentCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    instructions: str = Field(..., min_length=2)
    due_date: Optional[datetime] = None
    max_score: float = Field(default=20.0, gt=0)


class SubmissionCreate(BaseModel):
    content: str = Field(..., min_length=1)
    attachment_url: Optional[str] = None


class SubmissionGrade(BaseModel):
    score: float = Field(..., ge=0)
    feedback: Optional[str] = None


class SubmissionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    assignment_id: int
    student_id: int
    student_name: str = ""
    content: str
    attachment_url: Optional[str] = None
    score: Optional[float] = None
    feedback: Optional[str] = None
    status: str
    submitted_at: datetime
    graded_at: Optional[datetime] = None


class AssignmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    course_id: int
    title: str
    instructions: str
    due_date: Optional[datetime] = None
    max_score: float
    my_submission: Optional[SubmissionOut] = None


class DiscussionCreate(BaseModel):
    post_type: PostType = "question"
    title: Optional[str] = Field(default=None, max_length=200)
    body: str = Field(..., min_length=1)
    parent_id: Optional[int] = None


class DiscussionReplyOut(BaseModel):
    id: int
    course_id: int
    author_id: int
    author_name: str
    author_role: str
    parent_id: Optional[int] = None
    post_type: str
    body: str
    created_at: datetime


class DiscussionPostOut(DiscussionReplyOut):
    title: Optional[str] = None
    replies: list[DiscussionReplyOut] = []


class AdminStatsOut(BaseModel):
    total_users: int
    students_count: int
    teachers_count: int
    admins_count: int
    total_courses: int
    published_courses: int
    total_enrollments: int
    total_submissions: int
