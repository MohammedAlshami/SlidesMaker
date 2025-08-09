from flask import Flask
from flask_cors import CORS
import logging
import os
from datetime import timedelta
from pymongo import MongoClient

# Import blueprints
from .routers.v1.chat import chat_bp
from .routers.v1.research import research_bp
from .routers.v1.presentations import presentations_bp
from .routers.v1.templates import templates_bp
from .routers.v1.sessions import sessions_bp
from .routers.v1.auth import auth_bp
from .routers.v1.stripe import stripe_bp

# Import models to ensure they're registered
from .models.conversation import Conversation
from .models.presentation import Presentation
from .models.slide import Slide
from .models.template import Template
from .models.research_session import ResearchSession
from .models.request_log import RequestLog
from .models.job_queue import JobQueue
from .models.subscription import Subscription

def create_app():
    """Application factory pattern for Flask app"""
    app = Flask(__name__)
    
    # Disable strict slashes to prevent redirects
    app.url_map.strict_slashes = False
    
    # Load configuration from environment variables
    SUPABASE_URL = os.environ.get('SUPABASE_URL')
    SUPABASE_ANON_KEY = os.environ.get('SUPABASE_ANON_KEY')
    OPENAI_API_KEY = os.environ.get('OPENAI_API_KEY')
    MONGO_URI = os.environ.get('MONGO_URI')
    MONGO_DB_NAME = os.environ.get('MONGO_DB_NAME', 'SlidesAi')
    FRONTEND_URL = os.environ.get('FRONTEND_URL', 'http://localhost:3000')
    ALLOWED_ORIGINS = os.environ.get('ALLOWED_ORIGINS', FRONTEND_URL)
    STRIPE_SECRET_KEY = os.environ.get('STRIPE_SECRET_KEY')
    
    # Configuration
    app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'your-secret-key-here')
    app.config['MONGO_URI'] = MONGO_URI
    app.config['MONGO_DB_NAME'] = MONGO_DB_NAME
    app.config['OPENAI_API_KEY'] = OPENAI_API_KEY
    app.config['SUPABASE_URL'] = SUPABASE_URL
    app.config['SUPABASE_ANON_KEY'] = SUPABASE_ANON_KEY
    app.config['FRONTEND_URL'] = FRONTEND_URL
    app.config['ALLOWED_ORIGINS'] = [o.strip() for o in ALLOWED_ORIGINS.split(',') if o.strip()]
    app.config['STRIPE_SECRET_KEY'] = STRIPE_SECRET_KEY
    
    # Initialize extensions
    CORS(app, 
         origins=app.config['ALLOWED_ORIGINS'],
         methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
         allow_headers=["Content-Type", "Authorization", "X-Requested-With", "Accept", "Origin"],
         supports_credentials=True)
    
    # Initialize MongoDB connection using PyMongo directly
    try:
        mongo_client = MongoClient(app.config['MONGO_URI'])
        mongo_db = mongo_client[app.config['MONGO_DB_NAME']]
        app.config['MONGO_CLIENT'] = mongo_client
        app.config['MONGO_DB'] = mongo_db
        # Also set MONGO for backward compatibility with existing models
        app.config['MONGO'] = type('Mongo', (), {'db': mongo_db})()
        app.logger.info("MongoDB connection established successfully")
    except Exception as e:
        app.logger.error(f"Failed to connect to MongoDB: {e}")
        mongo_client = None
        mongo_db = None
        app.config['MONGO_CLIENT'] = mongo_client
        app.config['MONGO_DB'] = mongo_db
        app.config['MONGO'] = type('Mongo', (), {'db': mongo_db})()
    
    # Setup logging
    setup_logging(app)
    
    # Register blueprints
    app.register_blueprint(chat_bp, url_prefix='/api/v1/chat')
    app.register_blueprint(research_bp, url_prefix='/api/v1/research')
    app.register_blueprint(presentations_bp, url_prefix='/api/v1/presentations')
    app.register_blueprint(templates_bp, url_prefix='/api/v1/templates')
    app.register_blueprint(sessions_bp, url_prefix='/api/v1/sessions')
    app.register_blueprint(auth_bp, url_prefix='/api/v1/auth')
    app.register_blueprint(stripe_bp, url_prefix='/api/v1/stripe')
    
    # Health check endpoint
    @app.route('/health')
    def health_check():
        return {'status': 'healthy', 'message': 'SlidesMaker Flask API is running'}
    
    # Start job processor in background
    with app.app_context():
        try:
            from .job_processor import start_job_processor
            start_job_processor(app)
            app.logger.info("Job processor started successfully")
        except Exception as e:
            app.logger.error(f"Failed to start job processor: {e}")
    
    return app

def setup_logging(app):
    """Setup application logging"""
    if not app.debug:
        # Create logs directory if it doesn't exist
        if not os.path.exists('logs'):
            os.makedirs('logs')
        
        # File handler
        file_handler = logging.FileHandler('logs/slidesmaker.log')
        file_handler.setLevel(logging.INFO)
        
        # Console handler
        console_handler = logging.StreamHandler()
        console_handler.setLevel(logging.INFO)
        
        # Formatter
        formatter = logging.Formatter(
            '%(asctime)s %(levelname)s: %(message)s [in %(pathname)s:%(lineno)d]'
        )
        file_handler.setFormatter(formatter)
        console_handler.setFormatter(formatter)
        
        # Add handlers to app logger
        app.logger.addHandler(file_handler)
        app.logger.addHandler(console_handler)
        app.logger.setLevel(logging.INFO)
        app.logger.info('SlidesMaker startup') 