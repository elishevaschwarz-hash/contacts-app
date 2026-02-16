import logging
import os

from flask import Flask
from flask_cors import CORS

from .config import config
from .database import init_db
from .routes import api


def create_app(config_name: str | None = None) -> Flask:
    if config_name is None:
        config_name = os.environ.get('FLASK_ENV', 'development')

    app = Flask(__name__)
    app.config.from_object(config[config_name])

    # CORS
    cors_origins = os.environ.get('CORS_ORIGINS', '*')
    CORS(app, origins=cors_origins if cors_origins == '*' else cors_origins.split(','))

    # Logging
    logging.basicConfig(
        level=logging.DEBUG if app.config.get('DEBUG') else logging.INFO,
        format='%(asctime)s %(levelname)s %(name)s: %(message)s',
    )

    # Database
    init_db(app)

    # Blueprints
    app.register_blueprint(api)

    return app
