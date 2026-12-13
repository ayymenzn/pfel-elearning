"""End-to-end API tests covering authentication, RBAC, courses, progress, grading, and discussions."""

import os
import tempfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app


@pytest.fixture()
def client():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    engine.dispose()
    if os.path.exists(db_path):
        os.remove(db_path)


def _register(client: TestClient, full_name: str, email: str, password: str, role: str) -> dict:
    resp = client.post(
        "/api/auth/register",
        json={"full_name": full_name, "email": email, "password": password, "role": role},
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_full_elearning_workflow(client: TestClient):
    # 1. Register a teacher and a student
    teacher = _register(client, "Prof. Test", "prof@test.edu", "secret123", "teacher")
    student = _register(client, "Student Test", "stud@test.edu", "secret123", "student")

    t_headers = {"Authorization": f"Bearer {teacher['access_token']}"}
    s_headers = {"Authorization": f"Bearer {student['access_token']}"}

    # 2. RBAC: student cannot create a course or access admin stats
    forbidden = client.post(
        "/api/courses",
        json={"title": "Blocked", "description": "Should fail", "category": "AI", "status": "published"},
        headers=s_headers,
    )
    assert forbidden.status_code == 403
    assert client.get("/api/admin/stats", headers=s_headers).status_code == 403

    # 3. Teacher creates a course, module, and two lessons
    course_resp = client.post(
        "/api/courses",
        json={"title": "NLP Basics", "description": "Intro to NLP", "category": "AI", "status": "published"},
        headers=t_headers,
    )
    assert course_resp.status_code == 201
    course_id = course_resp.json()["id"]

    mod_resp = client.post(f"/api/courses/{course_id}/modules", json={"title": "Module 1"}, headers=t_headers)
    assert mod_resp.status_code == 201
    mod_id = mod_resp.json()["id"]

    l1 = client.post(
        f"/api/courses/modules/{mod_id}/lessons",
        json={"title": "Tokenization", "content": "BPE and WordPiece"},
        headers=t_headers,
    ).json()
    client.post(
        f"/api/courses/modules/{mod_id}/lessons",
        json={"title": "Embeddings", "content": "Word2Vec and GloVe"},
        headers=t_headers,
    )

    # 4. Student enrolls and marks 1 of 2 lessons complete -> 50% progress
    enroll = client.post(f"/api/courses/{course_id}/enroll", headers=s_headers)
    assert enroll.status_code == 201

    prog = client.patch(f"/api/lessons/{l1['id']}/progress", json={"completed": True}, headers=s_headers)
    assert prog.status_code == 200
    assert prog.json()["progress_percent"] == 50.0

    # 5. Teacher creates an assignment, student submits, teacher grades
    assign = client.post(
        f"/api/courses/{course_id}/assignments",
        json={"title": "Lab 1", "instructions": "Build a tokenizer", "max_score": 20},
        headers=t_headers,
    ).json()

    sub = client.post(
        f"/api/assignments/{assign['id']}/submissions",
        json={"content": "https://github.com/example/lab1"},
        headers=s_headers,
    )
    assert sub.status_code == 201
    sub_id = sub.json()["id"]

    graded = client.patch(
        f"/api/submissions/{sub_id}/grade",
        json={"score": 18.5, "feedback": "Well structured!"},
        headers=t_headers,
    )
    assert graded.status_code == 200
    assert graded.json()["status"] == "graded"
    assert graded.json()["score"] == 18.5

    # 6. Teacher posts announcement & student replies
    ann = client.post(
        f"/api/courses/{course_id}/discussions",
        json={"post_type": "announcement", "title": "Exam Date", "body": "Next Monday"},
        headers=t_headers,
    )
    assert ann.status_code == 201
    post_id = ann.json()["id"]

    rep = client.post(
        f"/api/courses/{course_id}/discussions",
        json={"post_type": "reply", "parent_id": post_id, "body": "Thank you!"},
        headers=s_headers,
    )
    assert rep.status_code == 201


def test_admin_can_rename_user(client: TestClient):
    from app.auth import create_access_token, hash_password
    from app.models import User

    # Create admin directly via override DB session
    override_gen = app.dependency_overrides[get_db]()
    db = next(override_gen)
    admin = User(full_name="Admin", email="admin@test.edu", password_hash=hash_password("admin123"), role="admin")
    db.add(admin)
    db.commit()
    db.refresh(admin)
    a_headers = {"Authorization": f"Bearer {create_access_token(admin)}"}

    student = _register(client, "Old Name", "rename@test.edu", "secret123", "student")
    student_id = student["user"]["id"]

    resp = client.patch(
        f"/api/admin/users/{student_id}",
        json={"full_name": "Updated Student Name"},
        headers=a_headers,
    )
    assert resp.status_code == 200
    assert resp.json()["full_name"] == "Updated Student Name"
