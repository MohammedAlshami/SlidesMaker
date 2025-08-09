from datetime import datetime
from bson import ObjectId
from flask import current_app

class Presentation:
    def __init__(self, presentation_id, title, session_id, user_email, slide_count=1,
                 description=None, html_content=None, pptxgenjs_code=None, slide_ids=None,
                 metadata=None, created_at=None, updated_at=None):
        self.presentation_id = presentation_id
        self.title = title
        self.description = description
        self.html_content = html_content
        self.pptxgenjs_code = pptxgenjs_code
        self.session_id = session_id
        self.user_email = user_email
        self.slide_count = slide_count
        self.slide_ids = slide_ids or []
        self.metadata = metadata or {
            'topic': None,
            'audience': None,
            'duration': None,
            'style': None,
            'research_results': 0,
            'research_steps_completed': 0,
            'enhanced_process': False,
            'slide_files': []
        }
        self.created_at = created_at or datetime.now()
        self.updated_at = updated_at or datetime.now()

    def to_dict(self):
        return {
            'presentation_id': self.presentation_id,
            'title': self.title,
            'description': self.description,
            'html_content': self.html_content,
            'pptxgenjs_code': self.pptxgenjs_code,
            'session_id': self.session_id,
            'user_email': self.user_email,
            'slide_count': self.slide_count,
            'slide_ids': self.slide_ids,
            'metadata': self.metadata,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }

    @classmethod
    def from_dict(cls, data):
        return cls(
            presentation_id=data['presentation_id'],
            title=data['title'],
            description=data.get('description'),
            html_content=data.get('html_content'),
            pptxgenjs_code=data.get('pptxgenjs_code'),
            session_id=data['session_id'],
            user_email=data['user_email'],
            slide_count=data.get('slide_count', 1),
            slide_ids=data.get('slide_ids', []),
            metadata=data.get('metadata', {}),
            created_at=data.get('created_at'),
            updated_at=data.get('updated_at')
        )

    def save(self):
        """Save presentation to database"""
        mongo_db = current_app.config['MONGO_DB']
        data = self.to_dict()
        data['updated_at'] = datetime.now()
        
        result = mongo_db.presentations.update_one(
            {'presentation_id': self.presentation_id},
            {'$set': data},
            upsert=True
        )
        return result

    @classmethod
    def find_one(cls, presentation_id):
        """Find presentation by presentation_id"""
        mongo_db = current_app.config['MONGO_DB']
        data = mongo_db.presentations.find_one({'presentation_id': presentation_id})
        return cls.from_dict(data) if data else None

    @classmethod
    def find_by_session(cls, session_id):
        """Find presentations by session_id"""
        mongo_db = current_app.config['MONGO_DB']
        cursor = mongo_db.presentations.find({'session_id': session_id})
        return [cls.from_dict(data) for data in cursor]

    @classmethod
    def find_by_user(cls, user_email, limit=50):
        """Find presentations by user_email"""
        mongo_db = current_app.config['MONGO_DB']
        cursor = mongo_db.presentations.find(
            {'user_email': user_email}
        ).sort('created_at', -1).limit(limit)
        
        return [cls.from_dict(data) for data in cursor]

    def add_slide_id(self, slide_id):
        """Add a slide ID to the presentation"""
        if slide_id not in self.slide_ids:
            self.slide_ids.append(slide_id)
            self.slide_count = len(self.slide_ids)
            return self.save()
        return None

    def remove_slide_id(self, slide_id):
        """Remove a slide ID from the presentation"""
        if slide_id in self.slide_ids:
            self.slide_ids.remove(slide_id)
            self.slide_count = len(self.slide_ids)
            return self.save()
        return None 