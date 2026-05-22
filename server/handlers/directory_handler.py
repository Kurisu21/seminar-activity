import os
import time
from flask import Blueprint, request, jsonify, current_app
from werkzeug.utils import secure_filename
from sqlalchemy.exc import IntegrityError

from persistence import store
from domain import LearnerRecord

registry_bp = Blueprint("student", __name__, url_prefix="/student")

_IMAGE_TYPES = {"png", "jpg", "jpeg", "gif"}


def _is_allowed_upload(name: str) -> bool:
    if not name or "." not in name:
        return False
    return name.rsplit(".", 1)[1].lower() in _IMAGE_TYPES


def _read_body():
    if request.content_type and "multipart/form-data" in request.content_type:
        return request.form
    return request.get_json() or {}


def _resolve_id(payload) -> str | None:
    raw = payload.get("id")
    if raw is None or not str(raw).strip():
        return None
    return str(raw).strip()


def _parse_year(value):
    if value is None or value == "":
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _persist_upload(file_storage):
    if not file_storage or not getattr(file_storage, "filename", None):
        return None
    if not _is_allowed_upload(file_storage.filename):
        return None
    safe_name = secure_filename(file_storage.filename)
    stamped = f"{int(time.time())}_{safe_name}"
    target = os.path.join(current_app.config["UPLOAD_FOLDER"], stamped)
    file_storage.save(target)
    return f"/uploads/{stamped}"


def _read_profile_upload():
    if "profile_image" not in request.files:
        return None
    upload = request.files["profile_image"]
    if not upload or not upload.filename:
        return None
    return _persist_upload(upload)


def _remove_stored_image(image_path: str | None):
    if not image_path:
        return
    filename = image_path.split("/")[-1]
    full_path = os.path.join(current_app.config["UPLOAD_FOLDER"], filename)
    if os.path.exists(full_path):
        os.remove(full_path)


@registry_bp.route("/", methods=["POST"])
def register_learner():
    """
    Create a new student
    ---
    parameters:
      - name: id
        in: formData
        type: string
        required: true
      - name: lname
        in: formData
        type: string
        required: true
      - name: fname
        in: formData
        type: string
        required: true
      - name: course
        in: formData
        type: string
        required: true
      - name: year
        in: formData
        type: integer
        required: true
      - name: profile_image
        in: formData
        type: file
        required: false
    responses:
      201:
        description: Student created
    """
    payload = _read_body()
    lname = (payload.get("lname") or "").strip()
    fname = (payload.get("fname") or "").strip()
    course = (payload.get("course") or "").strip()
    year = _parse_year(payload.get("year"))

    student_id = _resolve_id(payload)
    if not student_id:
        return jsonify({"error": "id is required"}), 400
    if not lname or not fname or not course or year is None:
        return jsonify({"error": "fname, lname, course, and year are required"}), 400

    try:
        record = LearnerRecord(
            id=student_id,
            lname=lname,
            fname=fname,
            course=course,
            year=year,
            profile_image=_read_profile_upload(),
        )
        store.session.add(record)
        store.session.commit()
        return jsonify(record.as_payload()), 201
    except IntegrityError:
        store.session.rollback()
        return jsonify({"error": "A learner with this ID already exists"}), 409
    except Exception as exc:
        store.session.rollback()
        return jsonify({"error": str(exc)}), 500


@registry_bp.route("/<string:id>", methods=["PUT"])
def revise_learner(id: str):
    """
    Update an existing student
    ---
    parameters:
      - name: id
        in: path
        type: string
        required: true
      - name: new_id
        in: formData
        type: string
      - name: lname
        in: formData
        type: string
      - name: fname
        in: formData
        type: string
      - name: course
        in: formData
        type: string
      - name: year
        in: formData
        type: integer
      - name: profile_image
        in: formData
        type: file
    responses:
      200:
        description: Student updated
    """
    record = LearnerRecord.query.get_or_404(id)
    payload = _read_body()

    replacement = _read_profile_upload()
    if replacement:
        _remove_stored_image(record.profile_image)
        record.profile_image = replacement

    new_id = payload.get("new_id") or payload.get("id")
    if new_id and str(new_id).strip() and str(new_id).strip() != id:
        record.id = str(new_id).strip()
    if payload.get("lname") is not None:
        record.lname = str(payload.get("lname")).strip()
    if payload.get("fname") is not None:
        record.fname = str(payload.get("fname")).strip()
    if payload.get("course") is not None:
        record.course = str(payload.get("course")).strip()
    if payload.get("year") is not None:
        parsed_year = _parse_year(payload.get("year"))
        if parsed_year is not None:
            record.year = parsed_year

    try:
        store.session.commit()
        return jsonify(record.as_payload())
    except IntegrityError:
        store.session.rollback()
        return jsonify({"error": "A learner with this ID already exists"}), 409
    except Exception as exc:
        store.session.rollback()
        return jsonify({"error": str(exc)}), 500


@registry_bp.route("/<string:id>", methods=["DELETE"])
def drop_learner(id: str):
    """
    Delete a student
    ---
    parameters:
      - name: id
        in: path
        type: string
        required: true
    responses:
      200:
        description: Student deleted
    """
    record = LearnerRecord.query.get_or_404(id)
    _remove_stored_image(record.profile_image)
    store.session.delete(record)
    store.session.commit()
    return jsonify({"message": "Student deleted"}), 200


@registry_bp.route("/", methods=["GET"])
def list_learners():
    """
    Get all students
    ---
    responses:
      200:
        description: A list of students
    """
    rows = LearnerRecord.query.all()
    return jsonify([row.as_payload() for row in rows])
