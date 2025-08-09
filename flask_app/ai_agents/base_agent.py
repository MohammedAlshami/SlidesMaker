from abc import ABC, abstractmethod
import logging
from typing import Dict, Any, Optional
from flask import current_app

class BaseAgent(ABC):
    """Base class for all AI agents"""
    
    def __init__(self, name: str):
        self.name = name
        self.logger = logging.getLogger(f"ai_agent.{name}")
        # Get OpenAI API key from Flask app config or environment
        try:
            self.openai_api_key = current_app.config.get('OPENAI_API_KEY')
        except RuntimeError:
            # Not in app context, try to get from environment
            import os
            self.openai_api_key = os.environ.get('OPENAI_API_KEY')
        
        if not self.openai_api_key:
            self.logger.warning("OpenAI API key not configured")
        else:
            self.logger.info("OpenAI API key configured successfully")
    
    @abstractmethod
    async def process(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Process input data and return results"""
        pass
    
    def log_info(self, message: str, **kwargs):
        """Log info message"""
        self.logger.info(f"[{self.name}] {message}", extra=kwargs)
    
    def log_error(self, message: str, error: Optional[Exception] = None, **kwargs):
        """Log error message"""
        if error:
            self.logger.error(f"[{self.name}] {message}: {str(error)}", extra=kwargs)
        else:
            self.logger.error(f"[{self.name}] {message}", extra=kwargs)
    
    def log_warning(self, message: str, **kwargs):
        """Log warning message"""
        self.logger.warning(f"[{self.name}] {message}", extra=kwargs)
    
    def validate_input(self, required_fields: list, input_data: Dict[str, Any]) -> bool:
        """Validate that required fields are present in input data"""
        missing_fields = [field for field in required_fields if field not in input_data]
        if missing_fields:
            self.log_error(f"Missing required fields: {missing_fields}")
            return False
        return True 