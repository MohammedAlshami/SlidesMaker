import json
import logging
from datetime import datetime
from flask import request
from flask_socketio import SocketIO, emit, join_room, leave_room
from flask_app.models.research_session import ResearchSession
from flask_app.models.job_queue import JobQueue, JobType, JobStatus
from flask_app.ai_agents.research.research_agent import ResearchAgent
from flask_app.ai_agents.chatbot.chatbot_agent import ChatbotAgent

logger = logging.getLogger(__name__)

class SocketHandler:
    def __init__(self, socketio: SocketIO):
        self.socketio = socketio
        self.research_agent = ResearchAgent()
        self.chatbot_agent = ChatbotAgent()
        self.active_sessions = {}  # Track active sessions
        
    def init_app(self, app):
        """Initialize the socket handler with the Flask app"""
        self.app = app
        
        @self.socketio.on('connect')
        def handle_connect():
            logger.info(f"Client connected: {request.sid}")
            print(f"🔌 WebSocket client connected: {request.sid}")
            print(f"🔌 Request headers: {dict(request.headers)}")
            emit('connected', {'status': 'connected', 'sid': request.sid})
        
        @self.socketio.on('disconnect')
        def handle_disconnect():
            logger.info(f"Client disconnected: {request.sid}")
            print(f"🔌 WebSocket client disconnected: {request.sid}")
            # Clean up any active sessions for this client
            for session_id, data in list(self.active_sessions.items()):
                if data.get('client_sid') == request.sid:
                    del self.active_sessions[session_id]
        
        @self.socketio.on('join_session')
        def handle_join_session(data):
            """Join a specific session room"""
            session_id = data.get('session_id')
            if session_id:
                join_room(session_id)
                logger.info(f"Client {request.sid} joined session {session_id}")
                emit('session_joined', {'session_id': session_id}, room=session_id)
        
        @self.socketio.on('leave_session')
        def handle_leave_session(data):
            """Leave a specific session room"""
            session_id = data.get('session_id')
            if session_id:
                leave_room(session_id)
                logger.info(f"Client {request.sid} left session {session_id}")
        
        @self.socketio.on('start_research')
        def handle_start_research(data):
            """Start research process via WebSocket"""
            try:
                session_id = data.get('session_id')
                topic = data.get('topic')
                context = data.get('context', '')
                user_email = data.get('user_email', 'anonymous@example.com')
                
                if not session_id or not topic:
                    emit('research_error', {'error': 'Missing required fields'}, room=request.sid)
                    return
                
                logger.info(f"Starting research via WebSocket for session {session_id}, topic: {topic}")
                
                # Join the session room
                join_room(session_id)
                
                # Track this session
                self.active_sessions[session_id] = {
                    'client_sid': request.sid,
                    'topic': topic,
                    'status': 'starting',
                    'start_time': datetime.now()
                }
                
                # Emit research started event
                emit('research_started', {
                    'session_id': session_id,
                    'topic': topic,
                    'status': 'starting'
                }, room=session_id)
                
                # Start research in background
                self.socketio.start_background_task(
                    self._execute_research_background,
                    session_id, topic, context, user_email
                )
                
            except Exception as e:
                logger.error(f"Error starting research: {e}")
                emit('research_error', {'error': str(e)}, room=request.sid)
        
        @self.socketio.on('chat_message')
        def handle_chat_message(data):
            """Handle chat messages with streaming response"""
            try:
                session_id = data.get('session_id')
                message = data.get('message')
                conversation_history = data.get('conversation_history', [])
                user_email = data.get('user_email', 'anonymous@example.com')
                
                print(f"💬 Received chat message: {message[:50]}... for session {session_id}")
                print(f"💬 Data received: {data}")
                
                if not session_id or not message:
                    print(f"❌ Missing required fields: session_id={session_id}, message={message}")
                    emit('chat_error', {'error': 'Missing required fields'}, room=request.sid)
                    return
                
                logger.info(f"Processing chat message for session {session_id}: {message[:50]}...")
                
                # Join the session room
                join_room(session_id)
                
                # Start streaming chat response in background
                self.socketio.start_background_task(
                    self._stream_chat_response,
                    session_id, message, conversation_history, user_email
                )
                
            except Exception as e:
                logger.error(f"Error processing chat message: {e}")
                print(f"❌ Error processing chat message: {e}")
                emit('chat_error', {'error': str(e)}, room=request.sid)
    
    def _execute_research_background(self, session_id: str, topic: str, context: str, user_email: str):
        """Execute research in background and emit progress updates"""
        try:
            logger.info(f"🔬 Starting research execution for session {session_id}")
            print(f"🔬 Starting research execution for session {session_id}")
            print(f"🔬 Topic: {topic}")
            print(f"🔬 Context: {context}")
            print(f"🔬 User email: {user_email}")
            
            # Use Flask app context for emit operations
            with self.app.app_context():
                # Import ResearchSession model
                from flask_app.models.research_session import ResearchSession
                
                # Create or find research session in database
                research_session = ResearchSession.find_one(session_id, user_email)
                if not research_session:
                    print(f"🔬 Creating new research session for {session_id}")
                    try:
                        research_session = ResearchSession(
                            session_id=session_id,
                            user_email=user_email,
                            topic=topic
                        )
                        save_result = research_session.save()
                        print(f"✅ Research session created: {session_id}, save result: {save_result}")
                    except Exception as save_error:
                        print(f"❌ Error creating research session: {save_error}")
                        import traceback
                        print(f"❌ TRACEBACK: {traceback.format_exc()}")
                        # Continue without research session
                        research_session = None
                else:
                    print(f"🔬 Found existing research session: {session_id}")
                
                # Check if session exists in active_sessions
                if session_id not in self.active_sessions:
                    print(f"⚠️ Session {session_id} not found in active_sessions, creating it")
                    self.active_sessions[session_id] = {
                        'client_sid': None,
                        'topic': topic,
                        'status': 'starting',
                        'start_time': datetime.now()
                    }
                
                # Update status to in progress
                self.active_sessions[session_id]['status'] = 'in_progress'
                if research_session:
                    research_session.update_status('in_progress')
                
                self.socketio.emit('research_progress', {
                    'session_id': session_id,
                    'status': 'in_progress',
                    'message': 'Starting research...',
                    'progress': 0
                }, room=session_id)
                
                # Emit research session created
                self.socketio.emit('research_progress', {
                    'session_id': session_id,
                    'status': 'in_progress',
                    'message': f'Researching: {topic}',
                    'progress': 10
                }, room=session_id)
                
                # Execute research using the process method
                input_data = {
                    'session_id': session_id,
                    'topic': topic,
                    'context': context,
                    'user_email': user_email
                }
                
                # Get response from research agent
                import asyncio
                try:
                    print(f"🔬 [SOCKET HANDLER] About to call research agent with input_data: {input_data}")
                    # Create a new event loop for this thread
                    loop = asyncio.new_event_loop()
                    asyncio.set_event_loop(loop)
                    print(f"🔬 [SOCKET HANDLER] Created event loop, calling research agent...")
                    result = loop.run_until_complete(self.research_agent.process(input_data))
                    print(f"🔬 [SOCKET HANDLER] Research agent returned: {result}")
                except Exception as e:
                    logger.error(f"Error in async research processing: {e}")
                    print(f"❌ [SOCKET HANDLER] Research agent error: {e}")
                    import traceback
                    print(f"❌ [SOCKET HANDLER] TRACEBACK: {traceback.format_exc()}")
                    result = {
                        'error': 'Failed to process research',
                        'success': False,
                        'status': 'error'
                    }
                
                # Check if research was successful
                print(f"🔬 [SOCKET HANDLER] Research agent result: {result}")
                if result.get('success') and result.get('status') == 'completed':
                    print(f"✅ [SOCKET HANDLER] Research completed successfully for session {session_id}")
                    
                    # Update research session with findings
                    findings = {
                        'summary': result.get('synthesis', {}).get('summary', 'Research completed successfully'),
                        'key_findings': result.get('synthesis', {}).get('key_findings', ['Research findings available']),
                        'sources': result.get('results', [{}])[0].get('sources', []) if result.get('results') else [],
                        'recommendations': result.get('synthesis', {}).get('recommendations', ['Review the research findings'])
                    }
                    
                    if research_session:
                        research_session.update_findings(findings)
                        research_session.update_status('completed')
                        print(f"✅ Research session updated with findings: {session_id}")
                    else:
                        print(f"⚠️ No research session to update for {session_id}")
                    
                    # Emit completion
                    self.socketio.emit('research_completed', {
                        'session_id': session_id,
                        'status': 'completed',
                        'results': result.get('results', []),
                        'total_sources': result.get('total_sources', 0),
                        'findings': {
                            'summary': findings['summary'],
                            'keyFindings': findings['key_findings'],
                            'sources': findings['sources'],
                            'recommendations': findings['recommendations']
                        }
                    }, room=session_id)
                    
                    # Update session status
                    self.active_sessions[session_id]['status'] = 'completed'
                else:
                    print(f"❌ [SOCKET HANDLER] Research failed for session {session_id}: {result.get('error', 'Unknown error')}")
                    
                    if research_session:
                        # Update research session with error
                        research_session.update_status('error')
                    
                    # Emit error
                    error_msg = result.get('error', 'Research failed')
                    self.socketio.emit('research_error', {
                        'session_id': session_id,
                        'error': error_msg
                    }, room=session_id)
                    self.active_sessions[session_id]['status'] = 'error'
            
        except Exception as e:
            logger.error(f"❌ Research execution failed: {e}")
            with self.app.app_context():
                # Try to update research session with error
                try:
                    from flask_app.models.research_session import ResearchSession
                    research_session = ResearchSession.find_one(session_id, user_email)
                    if research_session:
                        research_session.update_status('error')
                except Exception as update_error:
                    logger.error(f"Failed to update research session status: {update_error}")
                
                self.socketio.emit('research_error', {
                    'session_id': session_id,
                    'error': str(e)
                }, room=session_id)
                self.active_sessions[session_id]['status'] = 'error'
    
    def _stream_chat_response(self, session_id: str, message: str, conversation_history: list, user_email: str):
        """Stream chat response in real-time"""
        try:
            logger.info(f"💬 Starting chat response streaming for session {session_id}")
            print(f"💬 Starting chat response streaming for session {session_id}")
            
            # Use Flask app context for emit operations
            with self.app.app_context():
                # Emit streaming started
                self.socketio.emit('chat_stream_started', {
                    'session_id': session_id,
                    'message_id': f'msg_{datetime.now().timestamp()}'
                }, room=session_id)
                
                # Process with chatbot agent
                input_data = {
                    'session_id': session_id,
                    'message': message,
                    'conversation_history': conversation_history,
                    'user_email': user_email
                }
                
                # Get response from chatbot agent
                import asyncio
                try:
                    # Create a new event loop for this thread
                    loop = asyncio.new_event_loop()
                    asyncio.set_event_loop(loop)
                    response = loop.run_until_complete(self.chatbot_agent.process(input_data))
                except Exception as e:
                    logger.error(f"Error in async chatbot processing: {e}")
                    response = {
                        'error': 'Failed to process message',
                        'message': 'I understand you want to create a presentation. Let me help you with that!',
                        'type': 'normal',
                        'actions': {
                            'startResearch': False,
                            'startGeneration': False,
                            'showResearchCanvas': False
                        },
                        'metadata': {
                            'topic': None,
                            'slideCount': None,
                            'audience': None,
                            'isDirectRequest': False
                        }
                    }
                finally:
                    if loop:
                        loop.close()
                
                if response.get('error'):
                    self.socketio.emit('chat_error', {
                        'session_id': session_id,
                        'error': response.get('error', 'Failed to process message')
                    }, room=session_id)
                else:
                    # Stream the response character by character
                    response_text = response.get('message', '')
                    
                    # Emit response in chunks for streaming effect
                    chunk_size = 10
                    for i in range(0, len(response_text), chunk_size):
                        chunk = response_text[i:i + chunk_size]
                        self.socketio.emit('chat_stream_chunk', {
                            'session_id': session_id,
                            'chunk': chunk,
                            'is_complete': i + chunk_size >= len(response_text)
                        }, room=session_id)
                        
                        # Small delay for streaming effect
                        import time
                        time.sleep(0.05)
                    
                    # Emit completion
                    self.socketio.emit('chat_stream_completed', {
                        'session_id': session_id,
                        'full_response': response_text,
                        'actions': response.get('actions', {}),
                        'metadata': response.get('metadata', {})
                    }, room=session_id)
                    
                    # Check if research should be started
                    print(f"🔬 [SOCKET HANDLER] Checking research actions: {response.get('actions', {})}")
                    if response.get('actions', {}).get('startResearch'):
                        logger.info(f"🔬 Chat agent requested research start for session {session_id}")
                        print(f"🔬 [SOCKET HANDLER] Research triggered for session {session_id}")
                        topic = response.get('metadata', {}).get('topic', 'Research topic')
                        context = f"Researching for presentation: {response_text}"
                        print(f"🔬 [SOCKET HANDLER] Topic: {topic}, Context: {context}")
                        
                        # Initialize session in active_sessions if not exists
                        if session_id not in self.active_sessions:
                            self.active_sessions[session_id] = {
                                'client_sid': None,  # Will be set by the background task
                                'topic': topic,
                                'status': 'starting',
                                'start_time': datetime.now()
                            }
                        
                        # Start research in background
                        print(f"🔬 [SOCKET HANDLER] Starting research background task...")
                        self.socketio.start_background_task(
                            self._execute_research_background,
                            session_id, topic, context, user_email
                        )
                        print(f"🔬 [SOCKET HANDLER] Research background task started")
                    else:
                        print(f"🔬 [SOCKET HANDLER] No research triggered - startResearch: {response.get('actions', {}).get('startResearch')}")
                
        except Exception as e:
            logger.error(f"❌ Chat streaming failed: {e}")
            with self.app.app_context():
                self.socketio.emit('chat_error', {
                    'session_id': session_id,
                    'error': str(e)
                }, room=session_id)
