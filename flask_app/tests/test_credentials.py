"""
Test file to verify hardcoded credentials are working
"""
import pytest
import os
import sys
from unittest.mock import patch, MagicMock

# Add the flask_app directory to the Python path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from flask_app import create_app
from flask_app.lib.supabase import get_supabase_client, verify_supabase_connection

def test_openai_api_key_configured():
    """Test that OpenAI API key is properly configured"""
    app = create_app()
    with app.app_context():
        openai_key = app.config.get('OPENAI_API_KEY')
        assert openai_key is not None
        assert len(openai_key) > 0
        assert openai_key.startswith('sk-proj-')
        print(f"✅ OpenAI API key configured: {openai_key[:20]}...")

def test_supabase_credentials_configured():
    """Test that Supabase credentials are properly configured"""
    app = create_app()
    with app.app_context():
        supabase_url = app.config.get('SUPABASE_URL')
        supabase_key = app.config.get('SUPABASE_ANON_KEY')
        
        assert supabase_url is not None
        assert supabase_key is not None
        assert len(supabase_url) > 0
        assert len(supabase_key) > 0
        assert 'supabase.co' in supabase_url
        assert supabase_key.startswith('eyJ')
        
        print(f"✅ Supabase URL configured: {supabase_url}")
        print(f"✅ Supabase key configured: {supabase_key[:20]}...")

@patch('flask_app.lib.supabase.create_client')
def test_supabase_client_creation(mock_create_client):
    """Test that Supabase client can be created"""
    app = create_app()
    with app.app_context():
        # Mock the Supabase client
        mock_client = MagicMock()
        mock_create_client.return_value = mock_client
        
        # Test client creation
        client = get_supabase_client()
        assert client is not None
        
        # Verify create_client was called with correct parameters
        mock_create_client.assert_called_once_with(
            'https://hejmgfqamugwnvapisjn.supabase.co',
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhlam1nZnFhbXVnd252YXBpc2puIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEzMDg2MjIsImV4cCI6MjA2Njg4NDYyMn0.d-q7mgkWAL5PTYs9YvyH4c-j1PY4IrwUQyHaNzx8azc'
        )
        print("✅ Supabase client creation test passed")

def test_credentials_in_environment():
    """Test that credentials are accessible in Flask app context"""
    app = create_app()
    with app.app_context():
        # Test OpenAI API key
        openai_key = app.config.get('OPENAI_API_KEY')
        assert openai_key is not None
        
        # Test Supabase credentials
        supabase_url = app.config.get('SUPABASE_URL')
        supabase_key = app.config.get('SUPABASE_ANON_KEY')
        assert supabase_url is not None
        assert supabase_key is not None
        
        print("✅ All credentials are accessible in Flask app context")

if __name__ == '__main__':
    # Run tests
    print("🧪 Testing hardcoded credentials...")
    
    try:
        test_openai_api_key_configured()
        test_supabase_credentials_configured()
        test_supabase_client_creation()
        test_credentials_in_environment()
        print("\n🎉 All credential tests passed!")
    except Exception as e:
        print(f"\n❌ Test failed: {e}")
        sys.exit(1) 