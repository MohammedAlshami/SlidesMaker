from flask import Blueprint, request, jsonify, current_app
import logging
from datetime import datetime
from flask_app.models.research_session import ResearchSession
from flask_app.models.job_queue import JobQueue, JobType, JobStatus
from flask_app.models.request_log import RequestLog

research_bp = Blueprint('research', __name__)
logger = logging.getLogger(__name__)

@research_bp.route('/', methods=['POST'])
def start_research():
    """Start a research job"""
    try:
        # Parse request
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        session_id = data.get('session_id')
        topic = data.get('topic')
        context = data.get('context', '')
        user_email = data.get('user_email', 'anonymous@example.com')
        
        if not session_id or not topic:
            return jsonify({'error': 'Missing required fields'}), 400
        
        # Create request log
        request_log = RequestLog(
            user_email=user_email,
            endpoint='/api/v1/research',
            method='POST',
            payload=data,
            session_id=session_id
        )
        
        # Create research job
        research_job = JobQueue.create_research_job(
            session_id=session_id,
            user_email=user_email,
            topic=topic,
            context=context
        )
        research_job.save()
        
        logger.info(f"Created research job {research_job.job_id} for session {session_id}")
        
        # Create research session
        research_session = ResearchSession(
            session_id=session_id,
            user_email=user_email,
            topic=topic
        )
        research_session.save()
        
        response = {
            'success': True,
            'job_id': research_job.job_id,
            'session_id': session_id,
            'status': 'pending',
            'message': 'Research job created successfully'
        }
        
        # Log request
        request_log.setResponse(response, 200)
        request_log.save()
        
        return jsonify(response)
        
    except Exception as e:
        logger.error(f"Start research error: {e}")
        if 'request_log' in locals():
            request_log.set_error(str(e), 500)
            request_log.save()
        
        return jsonify({'error': 'Failed to start research'}), 500

@research_bp.route('/<job_id>/status', methods=['GET'])
def get_research_status(job_id):
    """Get research job status"""
    try:
        user_email = request.args.get('user_email', 'anonymous@example.com')
        
        # Get job
        job = JobQueue.find_one(job_id)
        if not job:
            return jsonify({'error': 'Job not found'}), 404
        
        # Check if user owns this job
        if job.user_email != user_email:
            return jsonify({'error': 'Unauthorized'}), 403
        
        response = {
            'job_id': job.job_id,
            'status': job.status.value if hasattr(job.status, 'value') else job.status,
            'session_id': job.session_id,
            'topic': job.input_data.get('topic', 'Unknown') if job.input_data else 'Unknown',
            'created_at': job.created_at.isoformat() if job.created_at else None,
            'updated_at': getattr(job, 'updated_at', job.created_at).isoformat() if getattr(job, 'updated_at', job.created_at) else None,
            'result': job.result if hasattr(job, 'result') else None
        }
        
        return jsonify(response)
        
    except Exception as e:
        logger.error(f"Get research status error: {e}")
        return jsonify({'error': 'Failed to get research status'}), 500

@research_bp.route('/sessions/<session_id>', methods=['GET'])
def get_research_session(session_id):
    """Get research session"""
    try:
        user_email = request.args.get('user_email', 'anonymous@example.com')
        
        # Get research session
        research_session = ResearchSession.find_one(session_id, user_email)
        if not research_session:
            return jsonify({'error': 'Research session not found'}), 404
        
        return jsonify(research_session.to_dict())
        
    except Exception as e:
        logger.error(f"Get research session error: {e}")
        return jsonify({'error': 'Failed to get research session'}), 500

@research_bp.route('/jobs', methods=['GET'])
def get_research_jobs():
    """Get all research jobs for user"""
    try:
        user_email = request.args.get('user_email', 'anonymous@example.com')
        
        # Get jobs
        jobs = JobQueue.find_by_user_and_type(user_email, JobType.RESEARCH)
        
        response = []
        for job in jobs:
            response.append({
                'job_id': job.job_id,
                'status': job.status.value if hasattr(job.status, 'value') else job.status,
                'session_id': job.session_id,
                'topic': job.input_data.get('topic', 'Unknown') if job.input_data else 'Unknown',
                'created_at': job.created_at.isoformat() if job.created_at else None,
                'updated_at': getattr(job, 'updated_at', job.created_at).isoformat() if getattr(job, 'updated_at', job.created_at) else None
            })
        
        return jsonify(response)
        
    except Exception as e:
        logger.error(f"Get research jobs error: {e}")
        return jsonify({'error': 'Failed to get research jobs'}), 500 