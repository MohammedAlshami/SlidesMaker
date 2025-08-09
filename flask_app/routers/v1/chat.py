from flask import Blueprint, request, jsonify, current_app
import logging
import asyncio
from datetime import datetime
from flask_app.models.conversation import Conversation
from flask_app.models.job_queue import JobQueue, JobType
from flask_app.ai_agents.chatbot import ChatbotAgent
from flask_app.models.request_log import RequestLog
from flask_app.models.research_session import ResearchSession

chat_bp = Blueprint('chat', __name__)
logger = logging.getLogger(__name__)

@chat_bp.route('/', methods=['POST'])
def chat():
    """Handle chat messages"""
    try:
        # Parse request
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        message = data.get('message')
        session_id = data.get('session_id')
        user_email = data.get('user_email', 'anonymous@example.com')  # Default user if not provided
        template_chosen = data.get('template_chosen')  # Template ID if selected
        files = data.get('files', [])  # Array of uploaded files
        
        if not message or not session_id:
            return jsonify({'error': 'Missing required fields'}), 400
        
        # Create request log
        request_log = RequestLog(
            user_email=user_email,
            endpoint='/api/v1/chat',
            method='POST',
            payload=data,
            session_id=session_id
        )
        
        # Get or create conversation
        conversation = Conversation.find_one(session_id, user_email)
        if not conversation:
            conversation = Conversation(
                session_id=session_id,
                user_email=user_email,
                title=message[:50] + "..." if len(message) > 50 else message
            )
            # Debug: Log conversation details before saving
            logger.info(f"Creating new conversation: session_id={conversation.session_id}, user_email={conversation.user_email}")
        
        # Add user message to conversation
        conversation.add_message('user', message)
        
        # Get conversation history from the database
        conversation_history = []
        if conversation.messages:
            # Convert messages to the format expected by the chatbot agent
            for msg in conversation.messages:
                conversation_history.append({
                    'role': msg['role'],
                    'content': msg['content']
                })
        
        # Process with chatbot agent (run async in sync context)
        chatbot_agent = ChatbotAgent()
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        try:
            response = loop.run_until_complete(chatbot_agent.process({
                'message': message,
                'session_id': session_id,
                'conversation_history': conversation_history,
                'template_chosen': template_chosen,
                'files': files
            }))
        finally:
            loop.close()
        
        # Add assistant response to conversation
        if 'message' in response:
            conversation.add_message('assistant', response['message'])
        
        # Check if research or presentation generation is needed
        if response.get('actions', {}).get('startResearch'):
            # Create research job
            research_job = JobQueue.create_research_job(
                session_id=session_id,
                user_email=user_email,
                topic=response.get('metadata', {}).get('topic', message),
                context=message
            )
            research_job.save()
            logger.info(f"Created research job {research_job.job_id}")
            
            # Also create research session for tracking progress
            research_session = ResearchSession(
                session_id=session_id,
                user_email=user_email,
                topic=response.get('metadata', {}).get('topic', message)
            )
            research_session.save()
            logger.info(f"Created research session for session {session_id}")
        
        elif response.get('actions', {}).get('startGeneration'):
            # Create presentation generation job
            presentation_job = JobQueue.create_presentation_job(
                session_id=session_id,
                user_email=user_email,
                topic=response.get('metadata', {}).get('topic', message),
                slide_count=response.get('metadata', {}).get('slideCount', 3),
                research_findings="",  # Will be populated from research results
                metadata=response.get('metadata', {})
            )
            presentation_job.save()
            logger.info(f"Created presentation job {presentation_job.job_id}")
        
        # Log request
        request_log.setResponse(response, 200)
        request_log.save()
        
        return jsonify(response)
        
    except Exception as e:
        logger.error(f"Error in chat endpoint: {e}")
        # Log the error in the request log
        if 'request_log' in locals():
            request_log.set_error(str(e), 500)
            request_log.save()
        return jsonify({'error': 'Internal server error'}), 500

@chat_bp.route('/sessions/<session_id>', methods=['GET'])
def get_conversation(session_id):
    """Get conversation for a specific session"""
    try:
        user_email = request.args.get('user_email', 'anonymous@example.com')
        conversation = Conversation.find_one(session_id, user_email)
        
        if not conversation:
            return jsonify({'error': 'Conversation not found'}), 404
        
        return jsonify(conversation.to_dict())
        
    except Exception as e:
        logger.error(f"Error getting conversation: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@chat_bp.route('/sessions', methods=['GET'])
def get_conversations():
    """Get all conversations for a user"""
    try:
        user_email = request.args.get('user_email', 'anonymous@example.com')
        conversations = Conversation.find_by_user(user_email)
        
        return jsonify([conv.to_dict() for conv in conversations])
        
    except Exception as e:
        logger.error(f"Error getting conversations: {e}")
        return jsonify({'error': 'Internal server error'}), 500 