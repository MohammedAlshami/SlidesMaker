from datetime import datetime
from bson import ObjectId
from flask import current_app

class TemplateSlide:
    def __init__(self, slide_id, title, preview_image_url, html_content, pptxgenjs_code, order):
        self.slide_id = slide_id
        self.title = title
        self.preview_image_url = preview_image_url
        self.html_content = html_content
        self.pptxgenjs_code = pptxgenjs_code
        self.order = order

    def to_dict(self):
        return {
            'slide_id': self.slide_id,
            'title': self.title,
            'preview_image_url': self.preview_image_url,
            'html_content': self.html_content,
            'pptxgenjs_code': self.pptxgenjs_code,
            'order': self.order
        }

    @classmethod
    def from_dict(cls, data):
        return cls(
            slide_id=data['slide_id'],
            title=data['title'],
            preview_image_url=data['preview_image_url'],
            html_content=data['html_content'],
            pptxgenjs_code=data['pptxgenjs_code'],
            order=data['order']
        )

class Template:
    def __init__(self, template_id, name, category, description, slides=None, created_at=None, updated_at=None):
        self.template_id = template_id
        self.name = name
        self.category = category
        self.description = description
        self.slides = slides or []
        self.created_at = created_at or datetime.now()
        self.updated_at = updated_at or datetime.now()

    def to_dict(self):
        return {
            'template_id': self.template_id,
            'name': self.name,
            'category': self.category,
            'description': self.description,
            'slides': [slide.to_dict() for slide in self.slides],
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }

    @classmethod
    def from_dict(cls, data):
        slides = [TemplateSlide.from_dict(slide_data) for slide_data in data.get('slides', [])]
        return cls(
            template_id=data['template_id'],
            name=data['name'],
            category=data['category'],
            description=data['description'],
            slides=slides,
            created_at=data.get('created_at'),
            updated_at=data.get('updated_at')
        )

    def save(self):
        """Save template to database"""
        mongo_db = current_app.config['MONGO_DB']
        data = self.to_dict()
        data['updated_at'] = datetime.now()
        
        result = mongo_db.templates.update_one(
            {'template_id': self.template_id},
            {'$set': data},
            upsert=True
        )
        return result

    @classmethod
    def find_one(cls, template_id):
        """Find template by template_id"""
        mongo_db = current_app.config['MONGO_DB']
        data = mongo_db.templates.find_one({'template_id': template_id})
        return cls.from_dict(data) if data else None

    @classmethod
    def find_all(cls):
        """Find all templates"""
        mongo_db = current_app.config['MONGO_DB']
        cursor = mongo_db.templates.find()
        return [cls.from_dict(data) for data in cursor]

    @classmethod
    def find_by_category(cls, category):
        """Find templates by category"""
        mongo_db = current_app.config['MONGO_DB']
        cursor = mongo_db.templates.find({'category': category})
        return [cls.from_dict(data) for data in cursor]

    def get_slide_by_id(self, slide_id):
        """Get slide by ID from this template"""
        return next((slide for slide in self.slides if slide.slide_id == slide_id), None)

    def add_slide(self, slide):
        """Add a slide to this template"""
        if isinstance(slide, dict):
            slide = TemplateSlide.from_dict(slide)
        self.slides.append(slide)
        self.slides.sort(key=lambda x: x.order)
        return self.save()

    def remove_slide(self, slide_id):
        """Remove a slide from this template"""
        initial_length = len(self.slides)
        self.slides = [slide for slide in self.slides if slide.slide_id != slide_id]
        if len(self.slides) < initial_length:
            return self.save()
        return None

    def update_slide(self, slide_id, updates):
        """Update a slide in this template"""
        slide = self.get_slide_by_id(slide_id)
        if slide:
            for key, value in updates.items():
                if hasattr(slide, key):
                    setattr(slide, key, value)
            return self.save()
        return None

    @property
    def slide_count(self):
        """Get the number of slides in this template"""
        return len(self.slides) 