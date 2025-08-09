from flask import Blueprint, request, jsonify, current_app
import logging
from datetime import datetime

auth_bp = Blueprint('auth', __name__)
logger = logging.getLogger(__name__)

@auth_bp.route('/login', methods=['POST'])
def login():
    """User login"""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        email = data.get('email')
        password = data.get('password')
        
        if not email or not password:
            return jsonify({'error': 'Missing email or password'}), 400
        
        # TODO: Implement proper authentication
        # For now, accept any email/password combination
        if email and password:
            return jsonify({
                'success': True,
                'user': {
                    'email': email
                }
            })
        else:
            return jsonify({'error': 'Invalid credentials'}), 401
        
    except Exception as e:
        logger.error(f"Login error: {e}")
        return jsonify({'error': 'Login failed'}), 500

@auth_bp.route('/register', methods=['POST'])
def register():
    """User registration"""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        email = data.get('email')
        password = data.get('password')
        name = data.get('name', '')
        
        if not email or not password:
            return jsonify({'error': 'Missing email or password'}), 400
        
        # TODO: Implement proper user registration
        return jsonify({
            'success': True,
            'user': {
                'email': email,
                'name': name
            }
        })
        
    except Exception as e:
        logger.error(f"Registration error: {e}")
        return jsonify({'error': 'Registration failed'}), 500

@auth_bp.route('/me', methods=['GET'])
def get_user():
    """Get current user info"""
    try:
        user_email = request.args.get('user_email', 'anonymous@example.com')
        return jsonify({
            'email': user_email,
            'name': user_email.split('@')[0]  # Simple name extraction
        })
        
    except Exception as e:
        logger.error(f"Get user error: {e}")
        return jsonify({'error': 'Failed to get user info'}), 500 