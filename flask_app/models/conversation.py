from datetime import datetime
from bson import ObjectId
from flask import current_app

class Conversation:
    def __init__(self, session_id, user_email, title="New Chat", messages=None, 
                 research_phase=None, research_findings=None, created_at=None, 
                 updated_at=None, last_activity=None):
        self.session_id = session_id
        self.user_email = user_email
        self.title = title
        self.messages = messages or []
        self.research_phase = research_phase or {
            'steps': [],
            'current_step': 0,
            'total_steps': 0,
            'start_time': datetime.now().timestamp()
        }
        self.research_findings = research_findings
        self.created_at = created_at or datetime.now()
        self.updated_at = updated_at or datetime.now()
        self.last_activity = last_activity or datetime.now()

    def to_dict(self):
        """Convert conversation to dictionary with proper datetime handling"""
        def serialize_datetime(dt):
            """Helper function to serialize datetime objects"""
            if dt is None:
                return None
            if isinstance(dt, datetime):
                return dt.isoformat()
            return str(dt)
        
        # Ensure research_phase is serializable
        research_phase = self.research_phase
        if research_phase and isinstance(research_phase, dict):
            # Convert any datetime objects in research_phase
            serialized_research_phase = {}
            for key, value in research_phase.items():
                if isinstance(value, datetime):
                    serialized_research_phase[key] = serialize_datetime(value)
                else:
                    serialized_research_phase[key] = value
        else:
            serialized_research_phase = research_phase
        
        # Ensure research_findings is serializable
        research_findings = self.research_findings
        if research_findings and isinstance(research_findings, dict):
            # Convert any datetime objects in research_findings
            serialized_research_findings = {}
            for key, value in research_findings.items():
                if isinstance(value, datetime):
                    serialized_research_findings[key] = serialize_datetime(value)
                else:
                    serialized_research_findings[key] = value
        else:
            serialized_research_findings = research_findings
        
        # Ensure messages are serializable
        serialized_messages = []
        if self.messages:
            for message in self.messages:
                serialized_message = {}
                for key, value in message.items():
                    if isinstance(value, datetime):
                        serialized_message[key] = serialize_datetime(value)
                    else:
                        serialized_message[key] = value
                serialized_messages.append(serialized_message)
        
        return {
            'session_id': self.session_id,
            'sessionId': self.session_id,  # Also include camelCase for MongoDB compatibility
            'user_email': self.user_email,
            'title': self.title,
            'messages': serialized_messages,
            'research_phase': serialized_research_phase,
            'research_findings': serialized_research_findings,
            'created_at': serialize_datetime(self.created_at),
            'updated_at': serialize_datetime(self.updated_at),
            'last_activity': serialize_datetime(self.last_activity)
        }

    @classmethod
    def from_dict(cls, data):
        """Create conversation from dictionary with proper datetime handling"""
        # Handle datetime fields
        created_at = data.get('created_at')
        if isinstance(created_at, str):
            try:
                created_at = datetime.fromisoformat(created_at.replace('Z', '+00:00'))
            except:
                created_at = datetime.now()
        
        updated_at = data.get('updated_at')
        if isinstance(updated_at, str):
            try:
                updated_at = datetime.fromisoformat(updated_at.replace('Z', '+00:00'))
            except:
                updated_at = datetime.now()
        
        last_activity = data.get('last_activity')
        if isinstance(last_activity, str):
            try:
                last_activity = datetime.fromisoformat(last_activity.replace('Z', '+00:00'))
            except:
                last_activity = datetime.now()
        
        return cls(
            session_id=data['session_id'],
            user_email=data['user_email'],
            title=data.get('title', 'New Chat'),
            messages=data.get('messages', []),
            research_phase=data.get('research_phase'),
            research_findings=data.get('research_findings'),
            created_at=created_at,
            updated_at=updated_at,
            last_activity=last_activity
        )

    def save(self):
        """Save conversation to database with proper error handling"""
        try:
            mongo_db = current_app.config.get('MONGO_DB')
            if mongo_db is None:
                raise Exception("MongoDB connection not available")
            
            # Debug logging
            current_app.logger.debug(f"Saving conversation: session_id={self.session_id}, user_email={self.user_email}")
            
            # Validate required fields
            if not self.session_id:
                current_app.logger.error(f"session_id is None when saving conversation! user_email={self.user_email}")
                raise ValueError("session_id is required for conversation")
            if not self.user_email:
                current_app.logger.error(f"user_email is None when saving conversation! session_id={self.session_id}")
                raise ValueError("user_email is required for conversation")
            
            data = self.to_dict()
            # Debug: Check data before saving
            current_app.logger.debug(f"Conversation data to save: session_id={data.get('session_id')}")
            
            # Ensure datetime fields are properly set
            data['updated_at'] = datetime.now().isoformat()
            data['last_activity'] = datetime.now().isoformat()
            
            # Try to find existing conversation first
            existing = mongo_db.conversations.find_one({
                '$or': [
                    {'session_id': self.session_id, 'user_email': self.user_email},
                    {'sessionId': self.session_id, 'user_email': self.user_email}
                ]
            })
            
            if existing:
                # Update existing document
                result = mongo_db.conversations.update_one(
                    {'_id': existing['_id']},
                    {'$set': data}
                )
            else:
                # Insert new document
                data['_id'] = f"{self.session_id}_{self.user_email}"  # Custom ID to avoid conflicts
                result = mongo_db.conversations.insert_one(data)
            return result
        except Exception as e:
            current_app.logger.error(f"Error saving conversation: {e}")
            raise e

    @classmethod
    def find_one(cls, session_id, user_email):
        """Find conversation by session_id and user_email"""
        try:
            mongo_db = current_app.config.get('MONGO_DB')
            if mongo_db is None:
                return None
            
            data = mongo_db.conversations.find_one({
                '$or': [
                    {'session_id': session_id, 'user_email': user_email},
                    {'sessionId': session_id, 'user_email': user_email}
                ]
            })
            return cls.from_dict(data) if data else None
        except Exception as e:
            current_app.logger.error(f"Error finding conversation: {e}")
            return None

    @classmethod
    def find_by_user(cls, user_email, limit=50):
        """Find conversations by user_email"""
        try:
            mongo_db = current_app.config.get('MONGO_DB')
            if mongo_db is None:
                return []
            
            cursor = mongo_db.conversations.find(
                {'user_email': user_email}
            ).sort('last_activity', -1).limit(limit)
            
            return [cls.from_dict(data) for data in cursor]
        except Exception as e:
            current_app.logger.error(f"Error finding conversations by user: {e}")
            return []

    def add_message(self, role, content):
        """Add a message to the conversation"""
        message = {
            'role': role,
            'content': content,
            'timestamp': datetime.now()
        }
        self.messages.append(message)
        self.last_activity = datetime.now()
        return self.save()

    def get_summary(self):
        """Get conversation summary"""
        if not self.messages:
            return 'New conversation'
        
        # Get the first user message as summary
        first_user_message = next((msg for msg in self.messages if msg['role'] == 'user'), None)
        if first_user_message:
            content = first_user_message['content']
            return content[:50] + '...' if len(content) > 50 else content
        
        return 'New conversation' 