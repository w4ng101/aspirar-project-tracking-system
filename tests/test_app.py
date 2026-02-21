import pytest
from aspirar.models import Project, Task
from aspirar import db


# ── Helper ────────────────────────────────────────────────────────────────────

def make_project(app, name="Test Project", description="desc", status="active"):
    with app.app_context():
        p = Project(name=name, description=description, status=status)
        db.session.add(p)
        db.session.commit()
        return p.id


def make_task(app, project_id, title="Test Task", status="todo", priority="medium"):
    with app.app_context():
        t = Task(title=title, project_id=project_id, status=status, priority=priority)
        db.session.add(t)
        db.session.commit()
        return t.id


# ── Index ─────────────────────────────────────────────────────────────────────

def test_index_empty(client):
    resp = client.get("/")
    assert resp.status_code == 200
    assert b"No projects yet" in resp.data


def test_index_lists_projects(app, client):
    make_project(app, "Alpha")
    make_project(app, "Beta")
    resp = client.get("/")
    assert b"Alpha" in resp.data
    assert b"Beta" in resp.data


# ── Project CRUD ──────────────────────────────────────────────────────────────

def test_create_project(client):
    resp = client.post("/projects/new", data={
        "name": "My Project",
        "description": "A description",
        "status": "active",
    }, follow_redirects=True)
    assert resp.status_code == 200
    assert b"My Project" in resp.data


def test_create_project_missing_name(client):
    resp = client.post("/projects/new", data={"name": "", "description": "x", "status": "active"})
    assert resp.status_code == 200
    assert b"required" in resp.data.lower()


def test_get_project_detail(app, client):
    pid = make_project(app, "Detail Project")
    resp = client.get(f"/projects/{pid}")
    assert resp.status_code == 200
    assert b"Detail Project" in resp.data


def test_edit_project(app, client):
    pid = make_project(app, "Old Name")
    resp = client.post(f"/projects/{pid}/edit", data={
        "name": "New Name",
        "description": "",
        "status": "completed",
    }, follow_redirects=True)
    assert resp.status_code == 200
    assert b"New Name" in resp.data


def test_delete_project(app, client):
    pid = make_project(app, "To Delete")
    resp = client.post(f"/projects/{pid}/delete", follow_redirects=True)
    assert resp.status_code == 200
    resp2 = client.get(f"/projects/{pid}")
    assert resp2.status_code == 404


def test_project_not_found(client):
    assert client.get("/projects/9999").status_code == 404


# ── Task CRUD ─────────────────────────────────────────────────────────────────

def test_create_task(app, client):
    pid = make_project(app)
    resp = client.post(f"/projects/{pid}/tasks/new", data={
        "title": "Write tests",
        "description": "",
        "status": "todo",
        "priority": "high",
    }, follow_redirects=True)
    assert resp.status_code == 200
    assert b"Write tests" in resp.data


def test_create_task_missing_title(app, client):
    pid = make_project(app)
    resp = client.post(f"/projects/{pid}/tasks/new", data={
        "title": "", "description": "", "status": "todo", "priority": "medium"
    })
    assert resp.status_code == 200
    assert b"required" in resp.data.lower()


def test_edit_task(app, client):
    pid = make_project(app)
    tid = make_task(app, pid, title="Old Title")
    resp = client.post(f"/projects/{pid}/tasks/{tid}/edit", data={
        "title": "New Title",
        "description": "",
        "status": "in_progress",
        "priority": "low",
    }, follow_redirects=True)
    assert resp.status_code == 200
    assert b"New Title" in resp.data


def test_delete_task(app, client):
    pid = make_project(app)
    tid = make_task(app, pid, title="Remove Me")
    resp = client.post(f"/projects/{pid}/tasks/{tid}/delete", follow_redirects=True)
    assert resp.status_code == 200
    resp2 = client.get(f"/projects/{pid}")
    assert b"Remove Me" not in resp2.data


def test_task_wrong_project(app, client):
    pid1 = make_project(app, "P1")
    pid2 = make_project(app, "P2")
    tid = make_task(app, pid1)
    assert client.get(f"/projects/{pid2}/tasks/{tid}/edit").status_code == 404


# ── JSON API ──────────────────────────────────────────────────────────────────

def test_api_projects_empty(client):
    resp = client.get("/api/projects")
    assert resp.status_code == 200
    assert resp.json == []


def test_api_projects_list(app, client):
    make_project(app, "API Project")
    resp = client.get("/api/projects")
    assert resp.status_code == 200
    data = resp.json
    assert len(data) == 1
    assert data[0]["name"] == "API Project"


def test_api_project_detail(app, client):
    pid = make_project(app, "Detail API")
    make_task(app, pid, title="T1")
    resp = client.get(f"/api/projects/{pid}")
    assert resp.status_code == 200
    data = resp.json
    assert data["name"] == "Detail API"
    assert len(data["tasks"]) == 1
    assert data["tasks"][0]["title"] == "T1"


def test_api_project_not_found(client):
    assert client.get("/api/projects/9999").status_code == 404
