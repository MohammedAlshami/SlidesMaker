import pytest
import asyncio
from unittest.mock import Mock, patch
from ..ai_agents.chatbot import ChatbotAgent

class TestChatbotAgent:
    """Test cases for ChatbotAgent"""
    
    @pytest.fixture
    def chatbot_agent(self):
        """Create a ChatbotAgent instance for testing"""
        return ChatbotAgent()
    
    @pytest.fixture
    def sample_input(self):
        """Sample input data for testing"""
        return {
            'message': 'I want to create a presentation about AI',
            'session_id': 'test_session_123',
            'conversation_history': [
                {'role': 'user', 'content': 'Hello'},
                {'role': 'assistant', 'content': 'Hi! How can I help you?'}
            ]
        }
    
    @pytest.mark.asyncio
    async def test_process_chat_message(self, chatbot_agent, sample_input):
        """Test processing a chat message"""
        with patch.object(chatbot_agent, '_get_ai_response') as mock_response:
            mock_response.return_value = '''
            {
                "message": "I'll help you create a presentation about AI!",
                "type": "normal",
                "actions": {
                    "startResearch": false,
                    "startGeneration": false,
                    "showResearchCanvas": false
                },
                "metadata": {
                    "topic": "AI",
                    "slideCount": null,
                    "audience": null,
                    "isDirectRequest": false
                }
            }
            '''
            
            result = await chatbot_agent.process(sample_input)
            
            assert 'message' in result
            assert 'type' in result
            assert 'actions' in result
            assert 'metadata' in result
            assert result['type'] == 'normal'
    
    @pytest.mark.asyncio
    async def test_process_chat_message_with_research_request(self, chatbot_agent):
        """Test processing a chat message that triggers research"""
        input_data = {
            'message': 'I need to research more about machine learning',
            'session_id': 'test_session_123',
            'conversation_history': []
        }
        
        with patch.object(chatbot_agent, '_get_ai_response') as mock_response:
            mock_response.return_value = '''
            {
                "message": "I'll help you research machine learning!",
                "type": "research",
                "actions": {
                    "startResearch": true,
                    "startGeneration": false,
                    "showResearchCanvas": true
                },
                "metadata": {
                    "topic": "machine learning",
                    "slideCount": null,
                    "audience": null,
                    "isDirectRequest": false
                }
            }
            '''
            
            result = await chatbot_agent.process(input_data)
            
            assert result['type'] == 'research'
            assert result['actions']['startResearch'] is True
            assert result['actions']['showResearchCanvas'] is True
    
    @pytest.mark.asyncio
    async def test_process_chat_message_with_presentation_request(self, chatbot_agent):
        """Test processing a chat message that triggers presentation generation"""
        input_data = {
            'message': 'Create a 5-slide presentation about AI for business audience',
            'session_id': 'test_session_123',
            'conversation_history': []
        }
        
        with patch.object(chatbot_agent, '_get_ai_response') as mock_response:
            mock_response.return_value = '''
            {
                "message": "I'll create a 5-slide presentation about AI for business audience!",
                "type": "presentation",
                "actions": {
                    "startResearch": false,
                    "startGeneration": true,
                    "showResearchCanvas": false
                },
                "metadata": {
                    "topic": "AI",
                    "slideCount": 5,
                    "audience": "business",
                    "isDirectRequest": true
                }
            }
            '''
            
            result = await chatbot_agent.process(input_data)
            
            assert result['type'] == 'presentation'
            assert result['actions']['startGeneration'] is True
            assert result['metadata']['slideCount'] == 5
            assert result['metadata']['audience'] == 'business'
    
    def test_validate_input(self, chatbot_agent):
        """Test input validation"""
        # Valid input
        valid_input = {
            'message': 'test message',
            'session_id': 'test_session',
            'conversation_history': []
        }
        assert chatbot_agent.validate_input(['message', 'session_id', 'conversation_history'], valid_input) is True
        
        # Invalid input - missing required field
        invalid_input = {
            'message': 'test message',
            'session_id': 'test_session'
            # Missing conversation_history
        }
        assert chatbot_agent.validate_input(['message', 'session_id', 'conversation_history'], invalid_input) is False
    
    def test_parse_structured_response(self, chatbot_agent):
        """Test parsing structured JSON response"""
        # Valid JSON response
        valid_response = '''
        {
            "message": "Test response",
            "type": "normal",
            "actions": {
                "startResearch": false,
                "startGeneration": false,
                "showResearchCanvas": false
            },
            "metadata": {
                "topic": null,
                "slideCount": null,
                "audience": null,
                "isDirectRequest": false
            }
        }
        '''
        
        result = chatbot_agent._parse_structured_response(valid_response)
        assert result['message'] == 'Test response'
        assert result['type'] == 'normal'
        assert 'actions' in result
        assert 'metadata' in result
        
        # Invalid JSON response
        invalid_response = 'Invalid JSON response'
        result = chatbot_agent._parse_structured_response(invalid_response)
        assert 'message' in result  # Should return fallback response
        assert result['type'] == 'normal' 