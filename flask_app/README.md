# SlidesMaker Flask API

A Flask-based backend API for the SlidesMaker presentation generation application.

## Structure

```
flask_app/
├── __init__.py                 # Flask app factory and configuration
├── models/                     # Database models
│   ├── conversation.py
│   ├── presentation.py
│   ├── slide.py
│   ├── template.py
│   ├── research_session.py
│   ├── request_log.py
│   └── job_queue.py
├── schemas/                    # Database schemas and validation
│   ├── conversation_schema.py
│   └── presentation_schema.py
├── ai_agents/                  # AI agents organized by type
│   ├── base_agent.py
│   ├── chatbot/               # Chatbot agent
│   │   ├── __init__.py
│   │   ├── chatbot_agent.py
│   │   └── agent_prompt.py
│   ├── research/              # Research agent
│   │   ├── __init__.py
│   │   ├── research_agent.py
│   │   └── agent_prompt.py
│   └── presentation_generator/ # Presentation generator agent
│       ├── __init__.py
│       ├── presentation_generator_agent.py
│       └── agent_prompt.py
├── routers/                   # API routes organized by version
│   └── v1/
│       ├── chat.py
│       ├── research.py
│       ├── presentations.py
│       ├── templates.py
│       ├── sessions.py
│       └── auth.py
├── controllers/               # Business logic controllers
│   └── chat_controller.py
├── job_processor.py          # Background job processing
├── tests/                    # Test cases
│   └── test_chatbot_agent.py
├── requirements.txt
└── README.md
```

## Features

- **AI Agents**: Modular AI agents using LangChain with JSON output parsers
  - Chatbot Agent: Handles conversation and determines user intent
  - Research Agent: Conducts research using AI-powered search
  - Presentation Generator Agent: Creates presentation structures

- **Job Scheduling**: Background job processing for research and presentation generation
  - Jobs are queued in MongoDB
  - Processed sequentially with priority support
  - Real-time status updates

- **RESTful API**: Versioned API endpoints (v1)
  - Chat endpoints for conversation handling
  - Research endpoints for research management
  - Presentation endpoints for presentation generation
  - Template endpoints for slide templates
  - Session endpoints for user sessions
  - Auth endpoints for authentication

- **Logging**: Comprehensive logging system
  - Request/response logging
  - Error tracking
  - Performance monitoring

## Setup

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Environment variables**:
   Create a `.env` file with:
   ```
   SECRET_KEY=your-secret-key
   MONGO_URI=mongodb://localhost:27017/slidesmaker
   JWT_SECRET_KEY=your-jwt-secret
   OPENAI_API_KEY=your-openai-api-key
   ```

3. **Run the application**:
   ```bash
   python -m flask run
   ```

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/register` - User registration
- `GET /api/v1/auth/me` - Get current user info

### Chat
- `POST /api/v1/chat/` - Send chat message
- `GET /api/v1/chat/sessions/<session_id>` - Get conversation
- `GET /api/v1/chat/sessions` - Get all conversations

### Research
- `POST /api/v1/research/` - Start research job
- `GET /api/v1/research/<job_id>/status` - Get research status
- `GET /api/v1/research/sessions/<session_id>` - Get research session
- `GET /api/v1/research/jobs` - Get research jobs

### Presentations
- `POST /api/v1/presentations/` - Generate presentation
- `GET /api/v1/presentations/<job_id>/status` - Get generation status
- `GET /api/v1/presentations/<presentation_id>` - Get presentation
- `GET /api/v1/presentations/` - Get all presentations
- `GET /api/v1/presentations/<presentation_id>/download` - Download presentation

### Templates
- `GET /api/v1/templates/` - Get all templates
- `GET /api/v1/templates/<template_id>` - Get template

### Sessions
- `GET /api/v1/sessions/` - Get all sessions
- `GET /api/v1/sessions/<session_id>` - Get session

## Job Processing

The application uses a background job processor that:

1. **Queues jobs**: Research and presentation generation requests are queued in MongoDB
2. **Processes sequentially**: Jobs are processed one at a time to avoid resource conflicts
3. **Updates status**: Real-time status updates for job progress
4. **Handles errors**: Comprehensive error handling and logging

## Testing

Run tests with pytest:
```bash
pytest flask_app/tests/
```

## AI Agents

### Chatbot Agent
- Uses LangChain with JSON output parsers
- Determines user intent and triggers appropriate actions
- Returns structured responses with metadata

### Research Agent
- Generates research queries using LangChain
- Executes web searches (simulated with AI)
- Synthesizes research findings

### Presentation Generator Agent
- Creates presentation structures based on research findings
- Generates slide content and layouts
- Uses templates for consistent design

## Logging

The application includes comprehensive logging:
- Request/response logging
- Error tracking
- Performance monitoring
- AI agent activity logging

Logs are stored in `logs/slidesmaker.log` and also output to console. 