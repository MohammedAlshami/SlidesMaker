from datetime import datetime
from bson import ObjectId
from flask import current_app

class Slide:
    def __init__(self, slide_id, presentation_id, title, content, html_content, 
                 order, pptxgenjs_code=None, template_id=None, created_at=None, updated_at=None):
        self.slide_id = slide_id
        self.presentation_id = presentation_id
        self.title = title
        self.content = content
        self.html_content = html_content
        self.pptxgenjs_code = pptxgenjs_code
        self.order = order
        self.template_id = template_id
        self.created_at = created_at or datetime.now()
        self.updated_at = updated_at or datetime.now()

    def to_dict(self):
        return {
            'slide_id': self.slide_id,
            'presentation_id': self.presentation_id,
            'title': self.title,
            'content': self.content,
            'html_content': self.html_content,
            'pptxgenjs_code': self.pptxgenjs_code,
            'order': self.order,
            'template_id': self.template_id,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }

    @classmethod
    def from_dict(cls, data):
        return cls(
            slide_id=data['slide_id'],
            presentation_id=data['presentation_id'],
            title=data['title'],
            content=data['content'],
            html_content=data['html_content'],
            pptxgenjs_code=data.get('pptxgenjs_code'),
            order=data['order'],
            template_id=data.get('template_id'),
            created_at=data.get('created_at'),
            updated_at=data.get('updated_at')
        )

    def save(self):
        """Save slide to database"""
        mongo_db = current_app.config['MONGO_DB']
        data = self.to_dict()
        data['updated_at'] = datetime.now()
        
        result = mongo_db.slides.update_one(
            {'slide_id': self.slide_id},
            {'$set': data},
            upsert=True
        )
        return result

    @classmethod
    def find_one(cls, slide_id):
        """Find slide by slide_id"""
        mongo_db = current_app.config['MONGO_DB']
        data = mongo_db.slides.find_one({'slide_id': slide_id})
        return cls.from_dict(data) if data else None

    @classmethod
    def find_by_presentation(cls, presentation_id):
        """Find slides by presentation_id, ordered by order"""
        mongo_db = current_app.config['MONGO_DB']
        cursor = mongo_db.slides.find(
            {'presentation_id': presentation_id}
        ).sort('order', 1)
        
        return [cls.from_dict(data) for data in cursor]

    @classmethod
    def find_by_presentation_and_order(cls, presentation_id, order):
        """Find slide by presentation_id and order"""
        mongo_db = current_app.config['MONGO_DB']
        data = mongo_db.slides.find_one({
            'presentation_id': presentation_id,
            'order': order
        })
        return cls.from_dict(data) if data else None

    def delete(self):
        """Delete slide from database"""
        mongo_db = current_app.config['MONGO_DB']
        result = mongo_db.slides.delete_one({'slide_id': self.slide_id})
        return result.deleted_count > 0

    @classmethod
    def delete_by_presentation(cls, presentation_id):
        """Delete all slides for a presentation"""
        mongo_db = current_app.config['MONGO_DB']
        result = mongo_db.slides.delete_many({'presentation_id': presentation_id})
        return result.deleted_count 