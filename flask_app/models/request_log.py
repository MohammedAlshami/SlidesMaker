from datetime import datetime
from bson import ObjectId
from flask import current_app

class RequestLog:
    def __init__(self, user_email=None, endpoint=None, method=None, payload=None,
                 response=None, status_code=200, user_agent=None, ip_address=None,
                 session_id=None, error=None, start_time=None, duration=None,
                 progress_steps=None, created_at=None):
        self.user_email = user_email or 'anonymous'
        self.endpoint = endpoint
        self.method = method
        self.payload = payload
        self.response = response
        self.status_code = status_code
        self.user_agent = user_agent
        self.ip_address = ip_address
        self.session_id = session_id
        self.error = error
        self.start_time = start_time or datetime.now()
        self.duration = duration
        self.progress_steps = progress_steps or []
        self.created_at = created_at or datetime.now()

    def to_dict(self):
        return {
            'user_email': self.user_email,
            'endpoint': self.endpoint,
            'method': self.method,
            'payload': self.payload,
            'response': self.response,
            'status_code': self.status_code,
            'user_agent': self.user_agent,
            'ip_address': self.ip_address,
            'session_id': self.session_id,
            'error': self.error,
            'start_time': self.start_time,
            'duration': self.duration,
            'progress_steps': self.progress_steps,
            'created_at': self.created_at
        }

    @classmethod
    def from_dict(cls, data):
        return cls(
            user_email=data.get('user_email', 'anonymous'),
            endpoint=data.get('endpoint'),
            method=data.get('method'),
            payload=data.get('payload'),
            response=data.get('response'),
            status_code=data.get('status_code', 200),
            user_agent=data.get('user_agent'),
            ip_address=data.get('ip_address'),
            session_id=data.get('session_id'),
            error=data.get('error'),
            start_time=data.get('start_time'),
            duration=data.get('duration'),
            progress_steps=data.get('progress_steps', []),
            created_at=data.get('created_at')
        )

    def save(self):
        """Save request log to database"""
        mongo_db = current_app.config['MONGO_DB']
        data = self.to_dict()
        
        # Calculate duration if not set
        if not self.duration and self.start_time:
            self.duration = (datetime.now() - self.start_time).total_seconds() * 1000
        
        data['duration'] = self.duration
        
        result = mongo_db.request_logs.insert_one(data)
        return result

    @classmethod
    def find_by_user(cls, user_email, limit=100):
        """Find request logs by user_email"""
        mongo_db = current_app.config['MONGO_DB']
        cursor = mongo_db.request_logs.find(
            {'user_email': user_email}
        ).sort('created_at', -1).limit(limit)
        
        return [cls.from_dict(data) for data in cursor]

    @classmethod
    def find_by_session(cls, session_id, limit=100):
        """Find request logs by session_id"""
        mongo_db = current_app.config['MONGO_DB']
        cursor = mongo_db.request_logs.find(
            {'session_id': session_id}
        ).sort('created_at', -1).limit(limit)
        
        return [cls.from_dict(data) for data in cursor]

    @classmethod
    def find_errors(cls, limit=100):
        """Find request logs with errors"""
        mongo_db = current_app.config['MONGO_DB']
        cursor = mongo_db.request_logs.find(
            {'error': {'$exists': True, '$ne': None}}
        ).sort('created_at', -1).limit(limit)
        
        return [cls.from_dict(data) for data in cursor]

    def add_progress_step(self, step, progress, timestamp=None):
        """Add a progress step to the log"""
        if timestamp is None:
            timestamp = datetime.now()
        
        self.progress_steps.append({
            'step': step,
            'progress': progress,
            'timestamp': timestamp
        })

    def set_error(self, error, status_code=500):
        """Set error information"""
        self.error = error
        self.status_code = status_code

    def setResponse(self, response, status_code=200):
        """Set response information"""
        self.response = response
        self.status_code = status_code 