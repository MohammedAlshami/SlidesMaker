import pytest
import os
import sys

# Add the flask_app directory to the Python path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

def test_flask_app_import():
    """Test that the Flask app can be imported"""
    try:
        from flask_app import create_app
        app = create_app()
        assert app is not None
        assert hasattr(app, 'config')
    except ImportError as e:
        pytest.fail(f"Failed to import Flask app: {e}")

def test_models_import():
    """Test that models can be imported"""
    try:
        from flask_app.models.conversation import Conversation
        from flask_app.models.presentation import Presentation
        from flask_app.models.job_queue import JobQueue
        assert True
    except ImportError as e:
        pytest.fail(f"Failed to import models: {e}")

def test_ai_agents_import():
    """Test that AI agents can be imported"""
    try:
        from flask_app.ai_agents.chatbot import ChatbotAgent
        from flask_app.ai_agents.research import ResearchAgent
        from flask_app.ai_agents.presentation_generator import PresentationGeneratorAgent
        assert True
    except ImportError as e:
        pytest.fail(f"Failed to import AI agents: {e}")

def test_routers_import():
    """Test that routers can be imported"""
    try:
        from flask_app.routers.v1.chat import chat_bp
        from flask_app.routers.v1.research import research_bp
        from flask_app.routers.v1.presentations import presentations_bp
        assert True
    except ImportError as e:
        pytest.fail(f"Failed to import routers: {e}")

def test_directory_structure():
    """Test that the expected directory structure exists"""
    base_dir = os.path.join(os.path.dirname(__file__), '..')
    
    expected_dirs = [
        'models',
        'schemas', 
        'ai_agents',
        'ai_agents/chatbot',
        'ai_agents/research',
        'ai_agents/presentation_generator',
        'routers',
        'routers/v1',
        'controllers',
        'tests'
    ]
    
    for dir_name in expected_dirs:
        dir_path = os.path.join(base_dir, dir_name)
        assert os.path.exists(dir_path), f"Directory {dir_name} does not exist"
        assert os.path.isdir(dir_path), f"{dir_name} is not a directory"

def test_required_files():
    """Test that required files exist"""
    base_dir = os.path.join(os.path.dirname(__file__), '..')
    
    required_files = [
        '__init__.py',
        'app.py',
        'job_processor.py',
        'requirements.txt',
        'README.md',
        'models/__init__.py',
        'ai_agents/__init__.py',
        'ai_agents/base_agent.py',
        'routers/__init__.py',
        'routers/v1/__init__.py',
        'controllers/__init__.py',
        'tests/__init__.py'
    ]
    
    for file_name in required_files:
        file_path = os.path.join(base_dir, file_name)
        assert os.path.exists(file_path), f"File {file_name} does not exist"
        assert os.path.isfile(file_path), f"{file_name} is not a file" 