from datetime import datetime
from bson import ObjectId
from flask import current_app
from enum import Enum

class JobStatus(Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"

class JobType(Enum):
    RESEARCH = "research"
    PRESENTATION_GENERATION = "presentation_generation"

class JobQueue:
    def __init__(self, job_id=None, job_type=None, session_id=None, user_email=None,
                 input_data=None, status=JobStatus.PENDING, result=None, error=None,
                 created_at=None, started_at=None, completed_at=None, priority=0):
        self.job_id = job_id or f"job_{datetime.now().timestamp()}_{ObjectId()}"
        self.job_type = job_type
        self.session_id = session_id
        self.user_email = user_email
        self.input_data = input_data or {}
        self.status = status
        self.result = result
        self.error = error
        self.created_at = created_at or datetime.now()
        self.started_at = started_at
        self.completed_at = completed_at
        self.priority = priority

    def to_dict(self):
        return {
            'job_id': self.job_id,
            'job_type': self.job_type.value if isinstance(self.job_type, JobType) else self.job_type,
            'session_id': self.session_id,
            'user_email': self.user_email,
            'input_data': self.input_data,
            'status': self.status.value if isinstance(self.status, JobStatus) else self.status,
            'result': self.result,
            'error': self.error,
            'created_at': self.created_at,
            'started_at': self.started_at,
            'completed_at': self.completed_at,
            'priority': self.priority
        }

    @classmethod
    def from_dict(cls, data):
        return cls(
            job_id=data['job_id'],
            job_type=JobType(data['job_type']) if isinstance(data['job_type'], str) else data['job_type'],
            session_id=data['session_id'],
            user_email=data['user_email'],
            input_data=data.get('input_data', {}),
            status=JobStatus(data['status']) if isinstance(data['status'], str) else data['status'],
            result=data.get('result'),
            error=data.get('error'),
            created_at=data.get('created_at'),
            started_at=data.get('started_at'),
            completed_at=data.get('completed_at'),
            priority=data.get('priority', 0)
        )

    def save(self):
        """Save job to database"""
        mongo_db = current_app.config['MONGO_DB']
        data = self.to_dict()
        
        result = mongo_db.job_queue.update_one(
            {'job_id': self.job_id},
            {'$set': data},
            upsert=True
        )
        return result

    @classmethod
    def find_one(cls, job_id):
        """Find job by job_id"""
        mongo_db = current_app.config['MONGO_DB']
        data = mongo_db.job_queue.find_one({'job_id': job_id})
        return cls.from_dict(data) if data else None

    @classmethod
    def find_pending_jobs(cls, job_type=None, limit=10):
        """Find pending jobs, optionally filtered by type"""
        mongo_db = current_app.config['MONGO_DB']
        query = {'status': JobStatus.PENDING.value}
        if job_type:
            query['job_type'] = job_type.value if isinstance(job_type, JobType) else job_type
        
        cursor = mongo_db.job_queue.find(query).sort([
            ('priority', -1),
            ('created_at', 1)
        ]).limit(limit)
        
        return [cls.from_dict(data) for data in cursor]

    @classmethod
    def find_by_session(cls, session_id, limit=50):
        """Find jobs by session_id"""
        mongo_db = current_app.config['MONGO_DB']
        cursor = mongo_db.job_queue.find(
            {'session_id': session_id}
        ).sort('created_at', -1).limit(limit)
        
        return [cls.from_dict(data) for data in cursor]

    @classmethod
    def find_by_user(cls, user_email, limit=50):
        """Find jobs by user_email"""
        mongo_db = current_app.config['MONGO_DB']
        cursor = mongo_db.job_queue.find(
            {'user_email': user_email}
        ).sort('created_at', -1).limit(limit)
        
        return [cls.from_dict(data) for data in cursor]

    @classmethod
    def find_by_user_and_type(cls, user_email, job_type, limit=50):
        """Find jobs by user_email and job_type"""
        mongo_db = current_app.config['MONGO_DB']
        query = {
            'user_email': user_email,
            'job_type': job_type.value if isinstance(job_type, JobType) else job_type
        }
        cursor = mongo_db.job_queue.find(query).sort('created_at', -1).limit(limit)
        
        return [cls.from_dict(data) for data in cursor]

    def update_status(self, status, result=None, error=None):
        """Update job status"""
        self.status = status
        if status == JobStatus.IN_PROGRESS:
            self.started_at = datetime.now()
        elif status in [JobStatus.COMPLETED, JobStatus.FAILED]:
            self.completed_at = datetime.now()
        
        if result is not None:
            self.result = result
        if error is not None:
            self.error = error
        
        return self.save()

    def mark_in_progress(self):
        """Mark job as in progress"""
        return self.update_status(JobStatus.IN_PROGRESS)

    def mark_completed(self, result):
        """Mark job as completed"""
        return self.update_status(JobStatus.COMPLETED, result=result)

    def mark_failed(self, error):
        """Mark job as failed"""
        return self.update_status(JobStatus.FAILED, error=error)

    @classmethod
    def create_research_job(cls, session_id, user_email, topic, context, priority=0):
        """Create a research job"""
        return cls(
            job_type=JobType.RESEARCH,
            session_id=session_id,
            user_email=user_email,
            input_data={
                'session_id': session_id,
                'topic': topic,
                'context': context
            },
            priority=priority
        )

    @classmethod
    def create_presentation_job(cls, session_id, user_email, topic, slide_count, 
                               research_findings, metadata=None, priority=0):
        """Create a presentation generation job"""
        return cls(
            job_type=JobType.PRESENTATION_GENERATION,
            session_id=session_id,
            user_email=user_email,
            input_data={
                'session_id': session_id,
                'topic': topic,
                'slide_count': slide_count,
                'research_findings': research_findings,
                'metadata': metadata or {}
            },
            priority=priority
        ) 