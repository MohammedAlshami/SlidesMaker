#!/usr/bin/env python3
"""
Test script to verify hardcoded credentials are working
"""

import os
import sys

# Add the current directory to Python path
sys.path.insert(0, os.path.dirname(__file__))

def test_credentials():
    """Test that credentials are properly configured"""
    print("🧪 Testing hardcoded credentials...")
    
    try:
        # Import Flask app
        from flask_app import create_app
        
        # Create app
        app = create_app()
        
        with app.app_context():
            # Test OpenAI API key
            openai_key = app.config.get('OPENAI_API_KEY')
            if openai_key:
                print(f"✅ OpenAI API key configured: {openai_key[:20]}...")
            else:
                print("❌ OpenAI API key not configured")
                return False
            
            # Test Supabase credentials
            supabase_url = app.config.get('SUPABASE_URL')
            supabase_key = app.config.get('SUPABASE_ANON_KEY')
            
            if supabase_url and supabase_key:
                print(f"✅ Supabase URL configured: {supabase_url}")
                print(f"✅ Supabase key configured: {supabase_key[:20]}...")
            else:
                print("❌ Supabase credentials not configured")
                return False
            
            # Test Supabase client creation
            try:
                from lib.supabase import get_supabase_client
                client = get_supabase_client()
                print("✅ Supabase client created successfully")
            except Exception as e:
                print(f"❌ Failed to create Supabase client: {e}")
                return False
            
            print("\n🎉 All credentials are working!")
            return True
            
    except Exception as e:
        print(f"❌ Test failed: {e}")
        return False

if __name__ == '__main__':
    success = test_credentials()
    sys.exit(0 if success else 1) 