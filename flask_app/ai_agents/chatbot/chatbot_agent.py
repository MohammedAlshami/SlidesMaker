import json
import logging
from typing import Dict, Any, List
from datetime import datetime
from openai import OpenAI
from ..base_agent import BaseAgent
from flask import current_app
from flask_app.models.conversation import Conversation
from .agent_prompt import CHATBOT_PROMPT

class ChatbotAgent(BaseAgent):
    """AI agent responsible for handling chat conversations"""
    
    def __init__(self):
        super().__init__("chatbot")
        self.client = OpenAI(api_key=self.openai_api_key) if self.openai_api_key else None
        self.model = "gpt-4o-mini"
        self.temperature = 0.7
        self.max_tokens = 16000
    
    async def process(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Process chat message and return structured response"""
        try:
            # Validate input
            required_fields = ['message', 'session_id', 'conversation_history']
            if not self.validate_input(required_fields, input_data):
                return {'error': 'Missing required fields'}
            
            message = input_data['message']
            session_id = input_data['session_id']
            conversation_history = input_data['conversation_history']
            template_chosen = input_data.get('template_chosen')  # Template ID if selected
            files = input_data.get('files', [])  # Array of uploaded files
            
            self.log_info(f"Processing chat message for session {session_id}")
            
            # Create structured chat prompt
            structured_prompt = self._create_structured_prompt(message, conversation_history, template_chosen, files)
            
            # Get AI response
            response = await self._get_ai_response(structured_prompt)
            
            # Parse structured response
            parsed_response = self._parse_structured_response(response)
            
            # Ensure proper message categorization
            if parsed_response.get('actions', {}).get('startResearch'):
                parsed_response['type'] = 'research'
            elif parsed_response.get('actions', {}).get('startGeneration'):
                parsed_response['type'] = 'presentation'
            else:
                parsed_response['type'] = 'normal'
            
            # Save messages to database for session persistence
            self._save_messages_to_database(session_id, message, parsed_response.get('message', ''), input_data.get('user_email', 'anonymous@example.com'))
            
            self.log_info(f"Chat response generated: type={parsed_response.get('type')}")
            
            return parsed_response
            
        except Exception as e:
            self.log_error("Error processing chat message", error=e)
            return {
                'error': 'Failed to process chat message',
                'message': 'I understand you want to create a presentation. Let me help you with that!',
                'type': 'normal',
                'actions': {
                    'startResearch': False,
                    'startGeneration': False,
                    'showResearchCanvas': False
                },
                'metadata': {
                    'topic': None,
                    'slideCount': None,
                    'audience': None,
                    'isDirectRequest': False
                }
            }
    
    def _create_structured_prompt(self, message: str, conversation_history: List[Dict], template_chosen: str = None, files: List[Dict] = None) -> str:
        """Create structured prompt for the AI"""
        # Convert conversation history to text
        history_text = ""
        if conversation_history:
            for msg in conversation_history[-10:]:  # Last 10 messages
                # Handle different possible formats
                role = msg.get('role', 'user')
                content = msg.get('content', '')
                if role == 'user':
                    history_text += f"User: {content}\n"
                elif role == 'assistant':
                    history_text += f"Assistant: {content}\n"
        
        # Format template information
        template_info = f"Template ID: {template_chosen}" if template_chosen else "No template selected"
        
        # Format files information
        files_info = ""
        if files and len(files) > 0:
            files_list = []
            for file in files:
                files_list.append(f"- {file.get('name', 'Unknown file')}: {file.get('url', 'No URL')}")
            files_info = "\n".join(files_list)
        else:
            files_info = "No files uploaded"
        
        prompt = CHATBOT_PROMPT.format(
            conversation_history=history_text,
            user_message=message,
            template_chosen=template_info,
            files=files_info
        )
        
        return prompt
    
    async def _get_ai_response(self, prompt: str) -> str:
        """Get response from OpenAI"""
        if not self.client:
            raise Exception("OpenAI client not configured")
        
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": "You are a helpful and friendly presentation assistant. You help users create engaging slide presentations by understanding their needs, researching topics, and generating presentations. Always respond conversationally and naturally to user messages while following the required JSON format."},
                {"role": "user", "content": prompt}
            ],
            temperature=self.temperature,
            max_tokens=self.max_tokens
        )
        
        return response.choices[0].message.content
    
    def _parse_structured_response(self, response: str) -> Dict[str, Any]:
        """Parse the structured JSON response from AI"""
        try:
            # Try to extract JSON from response
            response = response.strip()
            
            # Remove markdown code blocks if present
            if response.startswith('```json'):
                response = response[7:]
            if response.endswith('```'):
                response = response[:-3]
            
            response = response.strip()
            
            # Parse JSON
            parsed = json.loads(response)
            
            # Validate structure
            required_fields = ['message', 'type', 'actions', 'metadata']
            for field in required_fields:
                if field not in parsed:
                    raise ValueError(f"Missing required field: {field}")
            
            # Ensure actions and metadata are properly structured
            if not isinstance(parsed.get('actions'), dict):
                parsed['actions'] = {
                    'startResearch': False,
                    'startGeneration': False,
                    'showResearchCanvas': False
                }
            
            if not isinstance(parsed.get('metadata'), dict):
                parsed['metadata'] = {
                    'topic': None,
                    'slideCount': None,
                    'audience': None,
                    'isDirectRequest': False
                }
            
            return parsed
            
        except (json.JSONDecodeError, ValueError) as e:
            self.log_error(f"Failed to parse structured response: {e}")
            self.log_error(f"Raw response: {response}")
            
            # Try to extract a meaningful message from the response
            fallback_message = "I understand you want to create a presentation. Let me help you with that!"
            
            # If the response contains any text that looks like a message, use it
            if response and len(response) > 10:
                # Try to extract a simple message from the response
                lines = response.split('\n')
                for line in lines:
                    line = line.strip()
                    if line and not line.startswith('{') and not line.startswith('```') and len(line) > 5:
                        fallback_message = line
                        break
            
            return {
                'message': fallback_message,
                'type': 'normal',
                'actions': {
                    'startResearch': False,
                    'startGeneration': False,
                    'showResearchCanvas': False
                },
                'metadata': {
                    'topic': None,
                    'slideCount': None,
                    'audience': None,
                    'isDirectRequest': False
                }
            }
    
    def _save_messages_to_database(self, session_id: str, user_message: str, assistant_message: str, user_email: str):
        """Save messages to database for session persistence"""
        try:
            # Find or create conversation
            conversation = Conversation.find_one(session_id, user_email)
            if not conversation:
                # Create new conversation
                title = user_message[:50] + "..." if len(user_message) > 50 else user_message
                conversation = Conversation(
                    session_id=session_id,
                    user_email=user_email,
                    title=title
                )
            
            # Add user message
            conversation.messages.append({
                'role': 'user',
                'content': user_message,
                'timestamp': datetime.now()
            })
            
            # Add assistant message
            conversation.messages.append({
                'role': 'assistant',
                'content': assistant_message,
                'timestamp': datetime.now()
            })
            
            # Save to database
            conversation.save()
            self.log_info(f"Saved messages to database for session {session_id}")
            
        except Exception as e:
            self.log_error(f"Failed to save messages to database: {e}")
            # Don't fail the entire request if saving fails 