from flask import Blueprint, render_template, request, redirect, url_for, jsonify, abort
from . import db
from .models import Project, Task

main = Blueprint("main", __name__)


# ── Projects ──────────────────────────────────────────────────────────────────

@main.route("/")
def index():
    projects = Project.query.order_by(Project.created_at.desc()).all()
    return render_template("aspirar/index.html", projects=projects)


@main.route("/projects/new", methods=["GET", "POST"])
def new_project():
    if request.method == "POST":
        name = request.form.get("name", "").strip()
        description = request.form.get("description", "").strip()
        status = request.form.get("status", "active")
        if not name:
            return render_template("aspirar/project_form.html",
                                   error="Project name is required.",
                                   project=None,
                                   statuses=Project.STATUSES)
        if status not in Project.STATUSES:
            status = "active"
        project = Project(name=name, description=description, status=status)
        db.session.add(project)
        db.session.commit()
        return redirect(url_for("main.project_detail", project_id=project.id))
    return render_template("aspirar/project_form.html",
                           project=None,
                           statuses=Project.STATUSES,
                           error=None)


@main.route("/projects/<int:project_id>")
def project_detail(project_id):
    project = db.get_or_404(Project, project_id)
    tasks = Task.query.filter_by(project_id=project_id).order_by(Task.created_at.desc()).all()
    return render_template("aspirar/project_detail.html",
                           project=project,
                           tasks=tasks,
                           task_statuses=Task.STATUSES,
                           task_priorities=Task.PRIORITIES)


@main.route("/projects/<int:project_id>/edit", methods=["GET", "POST"])
def edit_project(project_id):
    project = db.get_or_404(Project, project_id)
    if request.method == "POST":
        name = request.form.get("name", "").strip()
        description = request.form.get("description", "").strip()
        status = request.form.get("status", project.status)
        if not name:
            return render_template("aspirar/project_form.html",
                                   error="Project name is required.",
                                   project=project,
                                   statuses=Project.STATUSES)
        if status not in Project.STATUSES:
            status = project.status
        project.name = name
        project.description = description
        project.status = status
        db.session.commit()
        return redirect(url_for("main.project_detail", project_id=project.id))
    return render_template("aspirar/project_form.html",
                           project=project,
                           statuses=Project.STATUSES,
                           error=None)


@main.route("/projects/<int:project_id>/delete", methods=["POST"])
def delete_project(project_id):
    project = db.get_or_404(Project, project_id)
    db.session.delete(project)
    db.session.commit()
    return redirect(url_for("main.index"))


# ── Tasks ─────────────────────────────────────────────────────────────────────

@main.route("/projects/<int:project_id>/tasks/new", methods=["GET", "POST"])
def new_task(project_id):
    project = db.get_or_404(Project, project_id)
    if request.method == "POST":
        title = request.form.get("title", "").strip()
        description = request.form.get("description", "").strip()
        status = request.form.get("status", "todo")
        priority = request.form.get("priority", "medium")
        if not title:
            return render_template("aspirar/task_form.html",
                                   project=project,
                                   task=None,
                                   error="Task title is required.",
                                   statuses=Task.STATUSES,
                                   priorities=Task.PRIORITIES)
        if status not in Task.STATUSES:
            status = "todo"
        if priority not in Task.PRIORITIES:
            priority = "medium"
        task = Task(title=title, description=description, status=status,
                    priority=priority, project_id=project_id)
        db.session.add(task)
        db.session.commit()
        return redirect(url_for("main.project_detail", project_id=project_id))
    return render_template("aspirar/task_form.html",
                           project=project,
                           task=None,
                           error=None,
                           statuses=Task.STATUSES,
                           priorities=Task.PRIORITIES)


@main.route("/projects/<int:project_id>/tasks/<int:task_id>/edit", methods=["GET", "POST"])
def edit_task(project_id, task_id):
    project = db.get_or_404(Project, project_id)
    task = db.get_or_404(Task, task_id)
    if task.project_id != project_id:
        abort(404)
    if request.method == "POST":
        title = request.form.get("title", "").strip()
        description = request.form.get("description", "").strip()
        status = request.form.get("status", task.status)
        priority = request.form.get("priority", task.priority)
        if not title:
            return render_template("aspirar/task_form.html",
                                   project=project,
                                   task=task,
                                   error="Task title is required.",
                                   statuses=Task.STATUSES,
                                   priorities=Task.PRIORITIES)
        if status not in Task.STATUSES:
            status = task.status
        if priority not in Task.PRIORITIES:
            priority = task.priority
        task.title = title
        task.description = description
        task.status = status
        task.priority = priority
        db.session.commit()
        return redirect(url_for("main.project_detail", project_id=project_id))
    return render_template("aspirar/task_form.html",
                           project=project,
                           task=task,
                           error=None,
                           statuses=Task.STATUSES,
                           priorities=Task.PRIORITIES)


@main.route("/projects/<int:project_id>/tasks/<int:task_id>/delete", methods=["POST"])
def delete_task(project_id, task_id):
    task = db.get_or_404(Task, task_id)
    if task.project_id != project_id:
        abort(404)
    db.session.delete(task)
    db.session.commit()
    return redirect(url_for("main.project_detail", project_id=project_id))


# ── JSON API ──────────────────────────────────────────────────────────────────

@main.route("/api/projects", methods=["GET"])
def api_projects():
    projects = Project.query.order_by(Project.created_at.desc()).all()
    return jsonify([p.to_dict() for p in projects])


@main.route("/api/projects/<int:project_id>", methods=["GET"])
def api_project(project_id):
    project = db.get_or_404(Project, project_id)
    data = project.to_dict()
    data["tasks"] = [t.to_dict() for t in project.tasks]
    return jsonify(data)
