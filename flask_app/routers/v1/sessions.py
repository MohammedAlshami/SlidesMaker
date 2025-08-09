from flask import Blueprint, request, jsonify, current_app
import logging
from datetime import datetime
import uuid
from flask_app.models.conversation import Conversation
from flask_app.models.research_session import ResearchSession

sessions_bp = Blueprint('sessions', __name__)
logger = logging.getLogger(__name__)

def serialize_datetime(dt):
    """Helper function to serialize datetime objects"""
    if dt is None:
        return None
    if isinstance(dt, datetime):
        return dt.isoformat()
    return str(dt)

@sessions_bp.route('/', methods=['GET'])
def get_sessions():
    """Get all sessions for user"""
    try:
        user_email = request.args.get('user_email', 'anonymous@example.com')
        
        conversations = Conversation.find_by_user(user_email)
        research_sessions = ResearchSession.find_by_user(user_email)
        
        # Combine and format sessions
        sessions = []
        
        # Add conversations
        for conv in conversations:
            sessions.append({
                'session_id': conv.session_id,
                'type': 'conversation',
                'title': conv.title,
                'created_at': serialize_datetime(conv.created_at),
                'updated_at': serialize_datetime(conv.updated_at),
                'message_count': len(conv.messages),
                'messages': conv.messages
            })
        
        # Add research sessions
        for research in research_sessions:
            sessions.append({
                'session_id': research.session_id,
                'type': 'research',
                'title': research.topic,
                'created_at': serialize_datetime(research.created_at),
                'updated_at': serialize_datetime(research.updated_at),
                'status': research.status
            })
        
        # Sort by updated_at descending
        sessions.sort(key=lambda x: x['updated_at'] or '', reverse=True)
        
        return jsonify(sessions)
        
    except Exception as e:
        logger.error(f"Get sessions error: {e}")
        return jsonify({'error': 'Failed to get sessions'}), 500

@sessions_bp.route('/', methods=['POST'])
def create_session():
    """Create a new session"""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        title = data.get('title', 'New Chat')
        user_email = data.get('user_email', 'anonymous@example.com')
        
        # Generate a new UUID for session_id
        session_id = str(uuid.uuid4())
        
        # Check if session already exists (shouldn't happen with UUIDs, but just in case)
        existing_conversation = Conversation.find_one(session_id, user_email)
        if existing_conversation:
            return jsonify({
                'session_id': existing_conversation.session_id,
                'title': existing_conversation.title,
                'created_at': serialize_datetime(existing_conversation.created_at),
                'updated_at': serialize_datetime(existing_conversation.updated_at),
                'messages': existing_conversation.messages
            })
        
        # Create new conversation
        conversation = Conversation(
            session_id=session_id,
            user_email=user_email,
            title=title
        )
        
        # Save the conversation
        try:
            conversation.save()
            logger.info(f"Created new session {session_id} for user {user_email}")
        except Exception as save_error:
            logger.error(f"Failed to save conversation: {save_error}")
            return jsonify({'error': 'Failed to save session'}), 500
        
        return jsonify({
            'session_id': conversation.session_id,
            'title': conversation.title,
            'created_at': serialize_datetime(conversation.created_at),
            'updated_at': serialize_datetime(conversation.updated_at),
            'messages': conversation.messages
        }), 201
        
    except Exception as e:
        logger.error(f"Create session error: {e}")
        return jsonify({'error': 'Failed to create session'}), 500

@sessions_bp.route('/<session_id>', methods=['GET'])
def get_session(session_id):
    """Get session by ID"""
    try:
        user_email = request.args.get('user_email', 'anonymous@example.com')
        
        # Try to find as conversation
        conversation = Conversation.find_one(session_id, user_email)
        if conversation:
            return jsonify({
                'session_id': session_id,
                'type': 'conversation',
                'title': conversation.title,
                'created_at': serialize_datetime(conversation.created_at),
                'updated_at': serialize_datetime(conversation.updated_at),
                'messages': conversation.messages
            })
        
        # Try to find as research session
        research_session = ResearchSession.find_one(session_id, user_email)
        if research_session:
            return jsonify({
                'session_id': session_id,
                'type': 'research',
                'title': research_session.topic,
                'created_at': serialize_datetime(research_session.created_at),
                'updated_at': serialize_datetime(research_session.updated_at),
                'status': research_session.status
            })
        
        return jsonify({'error': 'Session not found'}), 404
        
    except Exception as e:
        logger.error(f"Get session error: {e}")
        return jsonify({'error': 'Failed to get session'}), 500 