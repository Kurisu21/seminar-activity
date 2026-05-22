import os
from flask import Flask, send_from_directory
from flasgger import Swagger
from flask_cors import CORS

from handlers import registry_bp
from persistence import attach_store


def build_application() -> Flask:
    application = Flask(__name__)
    CORS(application, resources={r"/*": {"origins": "*"}})
    Swagger(application)

    @application.route("/scalar")
    def api_docs_view():
        return """
        <!doctype html>
        <html>
          <head>
            <title>Scalar API Reference</title>
            <meta charset="utf-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1" />
          </head>
          <body>
            <script
              id="api-reference"
              data-url="/apispec_1.json"></script>
            <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
          </body>
        </html>
        """

    root_dir = os.path.abspath(os.path.dirname(__file__))
    db_file = os.path.join(root_dir, "db.sqlite3")
    application.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{db_file}"
    application.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    media_dir = os.path.join(root_dir, "uploads")
    application.config["UPLOAD_FOLDER"] = media_dir
    application.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024

    if not os.path.exists(media_dir):
        os.makedirs(media_dir)

    @application.route("/uploads/<filename>")
    def serve_upload(filename):
        return send_from_directory(application.config["UPLOAD_FOLDER"], filename)

    application.register_blueprint(registry_bp)
    attach_store(application)
    return application


app = build_application()
