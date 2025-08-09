"""
Supabase client configuration for Flask backend
"""
import os
from supabase import create_client, Client
from flask import current_app

def get_supabase_client() -> Client:
    """
    Get Supabase client instance
    """
    try:
        # Get credentials from Flask app config
        try:
            supabase_url = current_app.config.get('SUPABASE_URL')
            supabase_key = current_app.config.get('SUPABASE_ANON_KEY')
        except RuntimeError:
            # Not in app context, use environment variables
            supabase_url = os.environ.get('SUPABASE_URL')
            supabase_key = os.environ.get('SUPABASE_ANON_KEY')
        
        if not supabase_url or not supabase_key:
            raise ValueError("Supabase credentials not configured")
        
        # Create and return Supabase client
        supabase: Client = create_client(supabase_url, supabase_key)
        return supabase
        
    except Exception as e:
        print(f"Error creating Supabase client: {e}")
        raise

def verify_supabase_connection():
    """
    Verify Supabase connection
    """
    try:
        client = get_supabase_client()
        # Try a simple query to verify connection
        response = client.table('users').select('id').limit(1).execute()
        return True
    except Exception as e:
        print(f"Supabase connection failed: {e}")
        return False 