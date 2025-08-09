from flask import Blueprint, request, jsonify, current_app
import logging
from datetime import datetime
from flask_app.models.presentation import Presentation
from flask_app.models.job_queue import JobQueue, JobType, JobStatus
from flask_app.models.request_log import RequestLog

presentations_bp = Blueprint('presentations', __name__)
logger = logging.getLogger(__name__)

@presentations_bp.route('/', methods=['POST'])
def generate_presentation():
    """Start a presentation generation job"""
    try:
        # Parse request
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        session_id = data.get('session_id')
        topic = data.get('topic')
        slide_count = data.get('slide_count', 3)
        research_findings = data.get('research_findings', '')
        metadata = data.get('metadata', {})
        user_email = data.get('user_email', 'anonymous@example.com')
        
        if not session_id or not topic:
            return jsonify({'error': 'Missing required fields'}), 400
        
        # Create request log
        request_log = RequestLog(
            user_email=user_email,
            endpoint='/api/v1/presentations',
            method='POST',
            payload=data,
            session_id=session_id
        )
        
        # Create presentation generation job
        presentation_job = JobQueue.create_presentation_job(
            session_id=session_id,
            user_email=user_email,
            topic=topic,
            slide_count=slide_count,
            research_findings=research_findings,
            metadata=metadata
        )
        presentation_job.save()
        
        logger.info(f"Created presentation job {presentation_job.job_id} for session {session_id}")
        
        response = {
            'success': True,
            'job_id': presentation_job.job_id,
            'session_id': session_id,
            'status': 'pending',
            'message': 'Presentation generation job created successfully'
        }
        
        # Log request
        request_log.setResponse(response, 200)
        request_log.save()
        
        return jsonify(response)
        
    except Exception as e:
        logger.error(f"Generate presentation error: {e}")
        if 'request_log' in locals():
            request_log.set_error(str(e), 500)
            request_log.save()
        
        return jsonify({'error': 'Failed to start presentation generation'}), 500

@presentations_bp.route('/<job_id>/status', methods=['GET'])
def get_presentation_status(job_id):
    """Get presentation generation job status"""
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
            'created_at': job.created_at.isoformat() if hasattr(job, 'created_at') and job.created_at else None,
            'completed_at': job.completed_at.isoformat() if hasattr(job, 'completed_at') and job.completed_at else None,
            'result': job.result if hasattr(job, 'result') else None
        }
        
        return jsonify(response)
        
    except Exception as e:
        logger.error(f"Get presentation status error: {e}")
        return jsonify({'error': 'Failed to get presentation status'}), 500

@presentations_bp.route('/<presentation_id>', methods=['GET'])
def get_presentation(presentation_id):
    """Get presentation by ID"""
    try:
        user_email = request.args.get('user_email', 'anonymous@example.com')
        
        # Get presentation
        presentation = Presentation.find_one(presentation_id)
        if not presentation:
            return jsonify({'error': 'Presentation not found'}), 404
        
        # Check if user owns this presentation
        if presentation.user_email != user_email:
            return jsonify({'error': 'Unauthorized'}), 403
        
        return jsonify(presentation.to_dict())
        
    except Exception as e:
        logger.error(f"Get presentation error: {e}")
        return jsonify({'error': 'Failed to get presentation'}), 500

@presentations_bp.route('/', methods=['GET'])
def get_presentations():
    """Get all presentations for user"""
    try:
        user_email = request.args.get('user_email', 'anonymous@example.com')
        
        # Get presentations
        presentations = Presentation.find_by_user(user_email)
        
        return jsonify([presentation.to_dict() for presentation in presentations])
        
    except Exception as e:
        logger.error(f"Get presentations error: {e}")
        return jsonify({'error': 'Failed to get presentations'}), 500

@presentations_bp.route('/<presentation_id>/download', methods=['GET'])
def download_presentation(presentation_id):
    """Download presentation as PPTX"""
    try:
        user_email = request.args.get('user_email', 'anonymous@example.com')
        
        # Get presentation
        presentation = Presentation.find_one(presentation_id)
        if not presentation:
            return jsonify({'error': 'Presentation not found'}), 404
        
        # Check if user owns this presentation
        if presentation.user_email != user_email:
            return jsonify({'error': 'Unauthorized'}), 403
        
        # TODO: Implement PPTX generation and download
        return jsonify({
            'message': 'Download functionality not implemented yet',
            'presentation_id': presentation_id
        })
        
    except Exception as e:
        logger.error(f"Download presentation error: {e}")
        return jsonify({'error': 'Failed to download presentation'}), 500 