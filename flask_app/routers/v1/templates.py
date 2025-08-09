from flask import Blueprint, request, jsonify, current_app
import logging
from flask_app.models.template import Template

templates_bp = Blueprint('templates', __name__)
logger = logging.getLogger(__name__)

@templates_bp.route('/', methods=['GET'])
def get_templates():
    """Get all available templates"""
    try:
        templates = Template.find_all()
        return jsonify([template.to_dict() for template in templates])
        
    except Exception as e:
        logger.error(f"Get templates error: {e}")
        return jsonify({'error': 'Failed to get templates'}), 500

@templates_bp.route('/<template_id>', methods=['GET'])
def get_template(template_id):
    """Get template by ID"""
    try:
        template = Template.find_one(template_id)
        if not template:
            return jsonify({'error': 'Template not found'}), 404
        
        return jsonify(template.to_dict())
        
    except Exception as e:
        logger.error(f"Get template error: {e}")
        return jsonify({'error': 'Failed to get template'}), 500 