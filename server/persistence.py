from flask_sqlalchemy import SQLAlchemy
import click
from flask.cli import with_appcontext

store = SQLAlchemy()


@click.command("init-db")
@with_appcontext
def reset_database():
    """Clear the existing data and create new tables."""
    from domain import LearnerRecord
    store.drop_all()
    store.create_all()
    click.echo("Initialized the database.")


def attach_store(application):
    store.init_app(application)
    application.cli.add_command(reset_database)
