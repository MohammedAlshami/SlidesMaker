from marshmallow import Schema, fields, validate

class PresentationMetadataSchema(Schema):
    topic = fields.Str()
    audience = fields.Str()
    duration = fields.Str()
    style = fields.Str()
    research_results = fields.Int()
    research_steps_completed = fields.Int()
    enhanced_process = fields.Bool()
    slide_files = fields.List(fields.Dict())

class PresentationSchema(Schema):
    presentation_id = fields.Str(required=True)
    title = fields.Str(required=True)
    description = fields.Str()
    html_content = fields.Str()
    pptxgenjs_code = fields.Str()
    session_id = fields.Str(required=True)
    user_email = fields.Email(required=True)
    slide_count = fields.Int(required=True)
    slide_ids = fields.List(fields.Str())
    metadata = fields.Nested(PresentationMetadataSchema)
    created_at = fields.DateTime()
    updated_at = fields.DateTime() 