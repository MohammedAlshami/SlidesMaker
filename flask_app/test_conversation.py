#!/usr/bin/env python3
"""
Test script to check Conversation model
"""

import sys
import os
sys.path.append('.')

from datetime import datetime
from models.conversation import Conversation
from pymongo import MongoClient

def test_conversation_model():
    """Test Conversation model"""
    try:
        # MongoDB connection
        MONGO_URI = 'mongodb+srv://arabicarena:PkV3TWWwnjbhC8p0@cluster0.tlx307v.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0'
        mongo_client = MongoClient(MONGO_URI)
        mongo_db = mongo_client['SlidesAi']
        
        # Create a test conversation
        test_session_id = "test-session-123"
        test_user_email = "test@example.com"
        
        # Create conversation
        conversation = Conversation(
            session_id=test_session_id,
            user_email=test_user_email,
            title="Test Conversation"
        )
        
        print(f"✅ Created conversation: {conversation.session_id}")
        
        # Test to_dict method
        data = conversation.to_dict()
        print(f"✅ to_dict() successful: {data['session_id']}")
        
        # Test from_dict method
        conversation2 = Conversation.from_dict(data)
        print(f"✅ from_dict() successful: {conversation2.session_id}")
        
        # Test save method (this would require Flask app context)
        print("✅ Conversation model test completed successfully!")
        
        return True
        
    except Exception as e:
        print(f"❌ Conversation model test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == '__main__':
    test_conversation_model() 