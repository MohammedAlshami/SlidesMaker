from datetime import datetime
from bson import ObjectId
from flask import current_app

class ResearchSession:
    def __init__(self, session_id, user_email, topic, queries=None, results=None,
                 status='pending', start_time=None, end_time=None, total_sources=0,
                 findings=None, created_at=None, updated_at=None):
        self.session_id = session_id
        self.user_email = user_email
        self.topic = topic
        self.queries = queries or []
        self.results = results or []
        self.status = status
        self.start_time = start_time or datetime.now()
        self.end_time = end_time
        self.total_sources = total_sources
        self.findings = findings or {
            'summary': None,
            'key_findings': [],
            'sources': [],
            'recommendations': []
        }
        self.created_at = created_at or datetime.now()
        self.updated_at = updated_at or datetime.now()

    def to_dict(self):
        def serialize_datetime(dt):
            """Helper function to serialize datetime objects"""
            if dt is None:
                return None
            if isinstance(dt, datetime):
                return dt.isoformat()
            return str(dt)
        
        return {
            'session_id': self.session_id,
            'user_email': self.user_email,
            'topic': self.topic,
            'queries': self.queries,
            'results': self.results,
            'status': self.status,
            'start_time': serialize_datetime(self.start_time),
            'end_time': serialize_datetime(self.end_time),
            'total_sources': self.total_sources,
            'findings': self.findings,
            'created_at': serialize_datetime(self.created_at),
            'updated_at': serialize_datetime(self.updated_at)
        }

    @classmethod
    def from_dict(cls, data):
        def deserialize_datetime(dt_str):
            """Helper function to deserialize datetime strings"""
            if dt_str is None:
                return None
            if isinstance(dt_str, datetime):
                return dt_str
            if isinstance(dt_str, str):
                try:
                    return datetime.fromisoformat(dt_str.replace('Z', '+00:00'))
                except:
                    return datetime.now()
            return datetime.now()
        
        return cls(
            session_id=data['session_id'],
            user_email=data['user_email'],
            topic=data['topic'],
            queries=data.get('queries', []),
            results=data.get('results', []),
            status=data.get('status', 'pending'),
            start_time=deserialize_datetime(data.get('start_time')),
            end_time=deserialize_datetime(data.get('end_time')),
            total_sources=data.get('total_sources', 0),
            findings=data.get('findings'),
            created_at=deserialize_datetime(data.get('created_at')),
            updated_at=deserialize_datetime(data.get('updated_at'))
        )

    def save(self):
        """Save research session to database"""
        try:
            print(f"💾 [RESEARCH SESSION] Attempting to save session: {self.session_id}")
            mongo_db = current_app.config.get('MONGO_DB')
            if mongo_db is None:
                print(f"❌ [RESEARCH SESSION] MongoDB connection not available")
                raise Exception("MongoDB connection not available")
            
            print(f"✅ [RESEARCH SESSION] MongoDB connection available")
            data = self.to_dict()
            data['updated_at'] = datetime.now().isoformat()
            print(f"📄 [RESEARCH SESSION] Data to save: {data}")
            
            result = mongo_db.research_sessions.update_one(
                {'session_id': self.session_id},
                {'$set': data},
                upsert=True
            )
            print(f"✅ [RESEARCH SESSION] Save result: {result}")
            return result
        except Exception as e:
            print(f"❌ [RESEARCH SESSION] Error saving research session: {e}")
            current_app.logger.error(f"Error saving research session: {e}")
            raise e

    @classmethod
    def find_one(cls, session_id, user_email=None):
        """Find research session by session_id and optionally user_email"""
        try:
            mongo_db = current_app.config.get('MONGO_DB')
            if mongo_db is None:
                return None
            
            # Build query based on provided parameters
            query = {'session_id': session_id}
            if user_email:
                query['user_email'] = user_email
            
            data = mongo_db.research_sessions.find_one(query)
            return cls.from_dict(data) if data else None
        except Exception as e:
            current_app.logger.error(f"Error finding research session: {e}")
            return None

    @classmethod
    def find_by_user(cls, user_email, limit=50):
        """Find research sessions by user_email"""
        try:
            mongo_db = current_app.config.get('MONGO_DB')
            if mongo_db is None:
                return []
            
            cursor = mongo_db.research_sessions.find(
                {'user_email': user_email}
            ).sort('created_at', -1).limit(limit)
            
            return [cls.from_dict(data) for data in cursor]
        except Exception as e:
            current_app.logger.error(f"Error finding research sessions by user: {e}")
            return []

    def add_query(self, query):
        """Add a research query"""
        self.queries.append(query)
        return self.save()

    def add_result(self, result):
        """Add a research result"""
        self.results.append(result)
        self.total_sources += len(result.get('sources', []))
        return self.save()

    def update_status(self, status):
        """Update research session status"""
        self.status = status
        if status in ['completed', 'error']:
            self.end_time = datetime.now()
        return self.save()

    def update_findings(self, findings):
        """Update research findings"""
        self.findings = findings
        return self.save()

    def get_progress(self):
        """Get research progress information"""
        completed_queries = len(self.results)
        total_queries = len(self.queries)
        progress = (completed_queries / total_queries * 100) if total_queries > 0 else 0
        
        return {
            'session_id': self.session_id,
            'status': self.status,
            'current_query': completed_queries + 1,
            'total_queries': total_queries,
            'completed_queries': completed_queries,
            'found_sources': self.total_sources,
            'progress': progress,
            'current_query_text': self.queries[completed_queries].get('query', '') if completed_queries < total_queries else '',
            'estimated_time_remaining': 5 if self.status == 'in_progress' else 0
        } 