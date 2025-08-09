from marshmallow import Schema, fields, validate

class MessageSchema(Schema):
    role = fields.Str(required=True, validate=validate.OneOf(['user', 'assistant']))
    content = fields.Str(required=True)
    timestamp = fields.DateTime()

class ResearchStepSchema(Schema):
    id = fields.Str(required=True)
    name = fields.Str(required=True)
    description = fields.Str(required=True)
    status = fields.Str(validate=validate.OneOf(['pending', 'in_progress', 'completed', 'error']))
    result = fields.Str()
    estimated_time = fields.Int()

class ResearchPhaseSchema(Schema):
    steps = fields.List(fields.Nested(ResearchStepSchema))
    current_step = fields.Int()
    total_steps = fields.Int()
    start_time = fields.Float()

class ResearchSourceSchema(Schema):
    url = fields.Str()
    title = fields.Str()
    snippet = fields.Str()
    relevance = fields.Int()
    domain = fields.Str()

class ResearchFindingsSchema(Schema):
    summary = fields.Str()
    key_findings = fields.List(fields.Str())
    sources = fields.List(fields.Nested(ResearchSourceSchema))
    recommendations = fields.List(fields.Str())

class ConversationSchema(Schema):
    session_id = fields.Str(required=True)
    user_email = fields.Email(required=True)
    title = fields.Str()
    messages = fields.List(fields.Nested(MessageSchema))
    research_phase = fields.Nested(ResearchPhaseSchema)
    research_findings = fields.Nested(ResearchFindingsSchema)
    created_at = fields.DateTime()
    updated_at = fields.DateTime()
    last_activity = fields.DateTime() 