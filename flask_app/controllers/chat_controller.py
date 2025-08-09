import logging
from typing import Dict, Any, Optional
from ..models.conversation import Conversation
from ..models.job_queue import JobQueue, JobType
from ..ai_agents.chatbot import ChatbotAgent

logger = logging.getLogger(__name__)

class ChatController:
    """Controller for chat-related operations"""
    
    @staticmethod
    async def process_chat_message(user_email: str, message: str, session_id: str, 
                                 conversation_history: list) -> Dict[str, Any]:
        """Process a chat message and return response"""
        try:
            # Get or create conversation
            conversation = Conversation.find_one(session_id, user_email)
            if not conversation:
                conversation = Conversation(
                    session_id=session_id,
                    user_email=user_email,
                    title=message[:50] + "..." if len(message) > 50 else message
                )
            
            # Add user message to conversation
            conversation.add_message('user', message)
            
            # Process with chatbot agent
            chatbot_agent = ChatbotAgent()
            response = await chatbot_agent.process({
                'message': message,
                'session_id': session_id,
                'conversation_history': conversation_history
            })
            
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
            
            return response
            
        except Exception as e:
            logger.error(f"Error processing chat message: {e}")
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
    
    @staticmethod
    def get_conversation(session_id: str, user_email: str) -> Optional[Dict[str, Any]]:
        """Get conversation by session ID"""
        try:
            conversation = Conversation.find_one(session_id, user_email)
            if not conversation:
                return None
            
            return conversation.to_dict()
            
        except Exception as e:
            logger.error(f"Error getting conversation: {e}")
            return None
    
    @staticmethod
    def get_conversations(user_email: str) -> list:
        """Get all conversations for user"""
        try:
            conversations = Conversation.find_by_user(user_email)
            return [conv.to_dict() for conv in conversations]
            
        except Exception as e:
            logger.error(f"Error getting conversations: {e}")
            return [] 