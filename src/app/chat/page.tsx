'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { apiClient, ChatRequest, ChatResponse } from '@/lib/api';
import { config } from '@/lib/config';
import { uploadFile } from '@/lib/fileUpload';
import websocketService, { ChatStreamChunk, ChatStreamCompleted } from '@/lib/websocket';
import ChatSidebar from '@/components/ChatSidebar';
import ChatInput from '@/components/ChatInput';
import ResearchProgressIndicator from '@/components/ResearchProgressIndicator';
import ChatProgressIndicator from '@/components/ChatProgressIndicator';
import ChatCanvas from '@/components/ChatCanvas';
import TemplateSidePanel from '@/components/TemplateSidePanel';
import { ChatMessagesSkeleton } from '@/components/SkeletonLoader';
import ReactMarkdown from 'react-markdown';
import { ChevronLeft, ChevronRight, MessageSquare, FileText, Search } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  presentationUrl?: string;
  type?: 'message' | 'research-progress' | 'chat-progress';
  messageType?: 'normal' | 'presentation' | 'research';
  progressData?: {
    sessionId?: string;
    status?: string;
    progress?: number;
    currentStep?: string;
  };
}

interface StructuredChatResponse {
  message: string;
  type: 'normal' | 'research' | 'presentation';
  actions: {
    startResearch?: boolean;
    startGeneration?: boolean;
    showResearchCanvas?: boolean;
  };
  metadata: {
    topic?: string | null;
    slideCount?: number | null;
    audience?: string | null;
    isDirectRequest?: boolean;
  };
}

function HomeContent() {
  const searchParams = useSearchParams();

  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');
  const [researchFindings, setResearchFindings] = useState<any>(null);
  const [showResearchCanvas, setShowResearchCanvas] = useState(false);
  const [academicMode, setAcademicMode] = useState(false);
  const [researchSessionId, setResearchSessionId] = useState<string>('');
  const [researchTopic, setResearchTopic] = useState<string>('');
  
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [messagesLoaded, setMessagesLoaded] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [showCopyToast, setShowCopyToast] = useState(false);
  const [showTemplateSidePanel, setShowTemplateSidePanel] = useState(false);
  const [selectedTemplateForInput, setSelectedTemplateForInput] = useState<any>(null);
  
  // WebSocket streaming state
  const [streamingMessage, setStreamingMessage] = useState<string>('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentStreamingMessageId, setCurrentStreamingMessageId] = useState<string>('');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCopyMessage = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setShowCopyToast(true);
      setTimeout(() => setShowCopyToast(false), 2000);
    } catch (error) {
      console.error('Failed to copy message:', error);
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // WebSocket event handlers
  useEffect(() => {
    // Join WebSocket session when sessionId is available
    if (sessionId) {
      websocketService.joinSession(sessionId);
    }

    // Set up WebSocket event listeners
    const handleChatStreamStarted = (data: any) => {
      console.log('💬 Chat stream started:', data);
      setIsStreaming(true);
      setIsLoading(false); // Stop showing thinking indicator when streaming starts
      setStreamingMessage('');
      setCurrentStreamingMessageId(data.message_id);
    };

    const handleChatStreamChunk = (data: ChatStreamChunk) => {
      console.log('💬 Chat stream chunk:', data);
      setStreamingMessage(prev => prev + data.chunk);
    };

    const handleChatStreamCompleted = (data: ChatStreamCompleted) => {
      console.log('💬 Chat stream completed:', data);
      setIsStreaming(false);
      setStreamingMessage('');
      setCurrentStreamingMessageId('');
      
      // Add the completed message to messages
      const assistantMessage: Message = {
        role: 'assistant',
        content: data.full_response,
        timestamp: new Date(),
        type: 'message',
        messageType: 'normal'
      };
      
      setMessages(prev => [...prev, assistantMessage]);
      
      // Handle actions from the response
      if (data.actions?.startResearch) {
        console.log('🔬 Chat agent requested research start');
        
        // Set research session and topic
        const topic = data.metadata?.topic || 'Research topic';
        setResearchSessionId(sessionId);
        setResearchTopic(topic);
        
        // Add research progress message
        const researchProgressMessage: Message = {
          role: 'system',
          content: 'Researching your topic...',
          timestamp: new Date(),
          type: 'research-progress',
          messageType: 'research',
          progressData: {
            sessionId: sessionId,
            status: 'starting'
          }
        };
        
        setMessages(prev => [...prev, researchProgressMessage]);
        
        // Start research via WebSocket
        websocketService.startResearch({
          session_id: sessionId,
          topic: topic,
          context: `Researching for presentation: ${data.full_response}`,
          user_email: config.defaultUser.email
        });
      }
    };

    const handleChatError = (data: any) => {
      console.error('💬 Chat error:', data);
      setIsStreaming(false);
      setIsLoading(false); // Make sure to reset loading state
      setStreamingMessage('');
      setCurrentStreamingMessageId('');
      
      // Add error message
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date(),
        type: 'message',
        messageType: 'normal'
      };
      
      setMessages(prev => [...prev, errorMessage]);
    };

    // Register event listeners
    websocketService.on('chat_stream_started', handleChatStreamStarted);
    websocketService.on('chat_stream_chunk', handleChatStreamChunk);
    websocketService.on('chat_stream_completed', handleChatStreamCompleted);
    websocketService.on('chat_error', handleChatError);

    // Cleanup function
    return () => {
      websocketService.off('chat_stream_started');
      websocketService.off('chat_stream_chunk');
      websocketService.off('chat_stream_completed');
      websocketService.off('chat_error');
    };
  }, [sessionId]);

  // Initialize session and URL
  useEffect(() => {
    const currentSessionId = searchParams.get('session');
    
    if (currentSessionId) {
      // Use existing session from URL
      setSessionId(currentSessionId);
      loadSessionMessages(currentSessionId);
    } else {
      // Create new session through backend
      createNewSession();
    }
    
    setIsInitializing(false);
  }, [searchParams]);

  // Create a new session through the backend
  const createNewSession = async () => {
    try {
      console.log('🔄 Creating new session through backend...');
      
      // Create session in Flask backend
      const newSession = await apiClient.createSession({
        title: 'New Chat',
        user_email: config.defaultUser.email
      });
      
      console.log('✅ New session created:', newSession);
      
      // Set the session ID from the backend response
      setSessionId(newSession.session_id);
      
      // Update URL without page reload
      const newUrl = `/chat?session=${newSession.session_id}`;
      window.history.replaceState({}, '', newUrl);
      
      // Initialize with welcome message
      const welcomeMessage: Message = {
        role: 'assistant',
        content: "Hello! I'm here to help you create amazing presentations. I'll ask you a few questions to understand what you need, and then I'll generate a professional slide deck for you.\n\nTo get started, could you tell me what topic you'd like to present about?",
        timestamp: new Date(),
        messageType: 'normal'
      };
      setMessages([welcomeMessage]);
      setMessagesLoaded(true);
    } catch (error) {
      console.error('❌ Error creating session:', error);
      // Fallback to welcome message even if session creation fails
      const welcomeMessage: Message = {
        role: 'assistant',
        content: "Hello! I'm here to help you create amazing presentations. I'll ask you a few questions to understand what you need, and then I'll generate a professional slide deck for you.\n\nTo get started, could you tell me what topic you'd like to present about?",
        timestamp: new Date(),
        messageType: 'normal'
      };
      setMessages([welcomeMessage]);
      setMessagesLoaded(true);
    }
  };

  const loadSessionMessages = async (sessionId: string) => {
    try {
      console.log('🔄 Loading session messages for:', sessionId);
      
      // Use Flask backend to get session
      const session = await apiClient.getSession(sessionId, config.defaultUser.email);
      
      if (session && session.messages) {
        // Convert backend messages to frontend format
        const convertedMessages: Message[] = session.messages.map(msg => ({
          role: msg.role,
          content: msg.content,
          timestamp: new Date(msg.timestamp),
          type: 'message',
          messageType: 'normal'
        }));
        
        setMessages(convertedMessages);
        setMessagesLoaded(true);
        console.log('✅ Session messages loaded:', convertedMessages.length);
      } else {
        // No existing messages, start with welcome message
        const welcomeMessage: Message = {
          role: 'assistant',
          content: "Hello! I'm here to help you create amazing presentations. I'll ask you a few questions to understand what you need, and then I'll generate a professional slide deck for you.\n\nTo get started, could you tell me what topic you'd like to present about?",
          timestamp: new Date(),
          messageType: 'normal'
        };
        setMessages([welcomeMessage]);
        setMessagesLoaded(true);
      }
    } catch (error) {
      console.error('Error loading session:', error);
      
      // Check if it's a 404 error (session not found)
      if (error instanceof Error && error.message.includes('404')) {
        console.log('🔄 Session not found, creating new session...');
        
        try {
          // Create a new session
          const newSession = await apiClient.createSession({
            title: 'New Chat',
            user_email: config.defaultUser.email
          });
          
          console.log('✅ New session created:', newSession);
          
          // Update the session ID and URL
          setSessionId(newSession.session_id);
          const newUrl = `/chat?session=${newSession.session_id}`;
          window.history.replaceState({}, '', newUrl);
          
          // Initialize with welcome message
          const welcomeMessage: Message = {
            role: 'assistant',
            content: "Hello! I'm here to help you create amazing presentations. I'll ask you a few questions to understand what you need, and then I'll generate a professional slide deck for you.\n\nTo get started, could you tell me what topic you'd like to present about?",
            timestamp: new Date(),
            messageType: 'normal'
          };
          setMessages([welcomeMessage]);
          setMessagesLoaded(true);
        } catch (createError) {
          console.error('❌ Error creating new session:', createError);
          // Fallback to welcome message even if session creation fails
          const welcomeMessage: Message = {
            role: 'assistant',
            content: "Hello! I'm here to help you create amazing presentations. I'll ask you a few questions to understand what you need, and then I'll generate a professional slide deck for you.\n\nTo get started, could you tell me what topic you'd like to present about?",
            timestamp: new Date(),
            messageType: 'normal'
          };
          setMessages([welcomeMessage]);
          setMessagesLoaded(true);
        }
      } else {
        // Other errors, fallback to welcome message
        const welcomeMessage: Message = {
          role: 'assistant',
          content: "Hello! I'm here to help you create amazing presentations. I'll ask you a few questions to understand what you need, and then I'll generate a professional slide deck for you.\n\nTo get started, could you tell me what topic you'd like to present about?",
          timestamp: new Date(),
          messageType: 'normal'
        };
        setMessages([welcomeMessage]);
        setResearchFindings(null);
        setShowResearchCanvas(false);
        setMessagesLoaded(true);
      }
    }
  };

  // Handle session selection
  const handleSessionSelect = (newSessionId: string) => {
    setSessionId(newSessionId);
    setMessagesLoaded(false);
    
    // Update URL - use /chat route
    const newUrl = `/chat?session=${newSessionId}`;
    window.history.replaceState({}, '', newUrl);
    
    // Load the selected session's messages
    loadSessionMessages(newSessionId);
  };

  // Handle new session creation
  const handleNewSession = async () => {
    // Create new session through backend
    await createNewSession();
  };

  const handleSubmit = async (message: string, files?: File[], templateId?: string) => {
    console.log('🚀 handleSubmit called with:', message, 'files:', files?.length || 0, 'templateId:', templateId);
    
    if (!message.trim() || isLoading || isStreaming || !sessionId) {
      console.log('❌ handleSubmit blocked:', { 
        messageEmpty: !message.trim(), 
        isLoading, 
        isStreaming,
        noSessionId: !sessionId 
      });
      return;
    }

    // Upload files first if any
    let uploadedFiles: Array<{name: string, url: string}> = [];
    if (files && files.length > 0) {
      console.log('📁 Uploading files before sending message');
      try {
        for (const file of files) {
          const uploadedFile = await uploadFile(file);
          if (uploadedFile) {
            uploadedFiles.push({
              name: uploadedFile.name,
              url: uploadedFile.url
            });
          }
        }
        console.log('✅ Files uploaded successfully:', uploadedFiles);
      } catch (error) {
        console.error('❌ File upload failed:', error);
        // Continue with message even if file upload fails
      }
    }

    const userMessage: Message = {
      role: 'user',
      content: message.trim(),
      timestamp: new Date(),
      type: 'message',
      messageType: 'normal'
    };

    const currentMessages = messages;
    console.log('📝 Current messages count:', currentMessages.length);
    
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    console.log('⏳ Set loading to true - showing thinking indicator');

    try {
      console.log('🌐 Sending message via WebSocket');
      
      // Wait for WebSocket connection before sending
      await websocketService.waitForConnection();
      
      // Send message via WebSocket
      websocketService.sendChatMessage({
        session_id: sessionId,
        message: message.trim(),
        conversation_history: currentMessages.map(msg => ({
          role: msg.role,
          content: msg.content,
          timestamp: msg.timestamp
        })),
        user_email: config.defaultUser.email
      });
      
      console.log('✅ Message sent via WebSocket');
      
    } catch (error) {
      console.error('❌ WebSocket message failed:', error);
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date(),
        type: 'message',
        messageType: 'normal'
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      console.log('✅ Set loading to false');
    }
  };

  const handleResearchComplete = (findings: any) => {
    console.log('🔬 Research completed:', findings);
    setResearchFindings(findings);
    
    // Add research completion message
    const completionMessage: Message = {
      role: 'assistant',
      content: `Research completed! I found ${findings.keyFindings?.length || 0} key findings about ${findings.topic || 'your topic'}. You can view the detailed research findings in the canvas.`,
      timestamp: new Date(),
      type: 'message',
      messageType: 'research'
    };
    setMessages(prev => [...prev, completionMessage]);
  };

  const handleResearchError = (error: any) => {
    console.error('❌ Research error:', error);
    
    // Remove research progress message
    setMessages(prev => prev.filter(msg => msg.type !== 'research-progress'));
    
    // Add error message
    const errorMessage: Message = {
      role: 'assistant',
      content: 'Sorry, I encountered an error while researching your topic. Please try again.',
      timestamp: new Date(),
      type: 'message',
      messageType: 'normal'
    };
    setMessages(prev => [...prev, errorMessage]);
  };

  const handleProgressComplete = (result: any) => {
    console.log('🎨 Progress completed:', result);
    
    // Remove progress message
    setMessages(prev => prev.filter(msg => msg.type !== 'chat-progress'));
    
    // Add completion message
    const completionMessage: Message = {
      role: 'assistant',
      content: 'Presentation generation completed! You can now view and download your presentation.',
      timestamp: new Date(),
      type: 'message',
      messageType: 'presentation'
    };
    setMessages(prev => [...prev, completionMessage]);
  };

  const handleProgressError = (error: any) => {
    console.error('❌ Progress error:', error);
    
    // Remove progress message
    setMessages(prev => prev.filter(msg => msg.type !== 'chat-progress'));
    
    // Add error message
    const errorMessage: Message = {
      role: 'assistant',
      content: 'Sorry, I encountered an error while generating your presentation. Please try again.',
      timestamp: new Date(),
      type: 'message',
      messageType: 'normal'
    };
    setMessages(prev => [...prev, errorMessage]);
  };

  const formatMessageContent = (content: string) => {
    return (
      <ReactMarkdown
        components={{
          p: ({ children }) => <p className="mb-2">{children}</p>,
          ul: ({ children }) => <ul className="list-disc list-inside mb-2">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal list-inside mb-2">{children}</ol>,
          li: ({ children }) => <li className="mb-1">{children}</li>,
          strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
          em: ({ children }) => <em className="italic">{children}</em>,
          code: ({ children }) => <code className="bg-gray-200 px-1 py-0.5 rounded text-sm">{children}</code>,
          pre: ({ children }) => <pre className="bg-gray-100 p-2 rounded text-sm overflow-x-auto">{children}</pre>,
        }}
      >
        {content}
      </ReactMarkdown>
    );
  };

  if (isInitializing) {
    return <ChatMessagesSkeleton />;
  }

  return (
    <div className="flex h-screen bg-white overflow-hidden" style={{ height: '100dvh' }}>
      {/* Sidebar */}
      <ChatSidebar
        currentSessionId={sessionId}
        onSessionSelect={handleSessionSelect}
        onNewSession={handleNewSession}
        collapsed={showTemplateSidePanel ? true : sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* Main Content */}
      <div className="flex-1 flex min-h-0 h-full">
        {/* Chat Section */}
        <div className={`flex flex-col min-h-0 h-full transition-all duration-500 ease-in-out ${
          researchFindings ? 'w-1/2 pr-4' : showTemplateSidePanel ? 'w-1/2 pr-4' : 'w-full'
        }`}>
          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-8 min-h-0">
            {!messagesLoaded ? (
              <ChatMessagesSkeleton />
            ) : (
              <div className="max-w-3xl mx-auto">
                {messages.map((message, index) => {
                  // Handle progress indicators
                  if (message.type === 'research-progress') {
                    return (
                      <div key={index} className="mb-6">
                        <ResearchProgressIndicator
                          isVisible={true}
                          sessionId={researchSessionId || sessionId}
                          topic={researchTopic}
                          onComplete={handleResearchComplete}
                          onError={handleResearchError}
                          onOpenCanvas={() => setShowResearchCanvas(true)}
                          isCanvasOpen={showResearchCanvas}
                        />
                      </div>
                    );
                  }

                  if (message.type === 'chat-progress') {
                    return (
                      <div key={index} className="mb-6">
                        <ChatProgressIndicator
                          isVisible={true}
                          sessionId={sessionId}
                          onComplete={handleProgressComplete}
                          onError={handleProgressError}
                        />
                      </div>
                    );
                  }

                                     // Regular message rendering
                   return (
                     <div key={index} className={`mb-6 ${message.role === 'user' ? 'text-right' : 'text-left'}`}>
                       <div className={`inline-block max-w-3xl px-4 py-3 rounded-lg ${
                         message.role === 'user' 
                           ? 'bg-gray-200 text-gray-900' 
                           : 'text-gray-900'
                       }`}>
                         {message.role === 'assistant' ? (
                           <div className="prose prose-sm max-w-none">
                             {formatMessageContent(message.content)}
                           </div>
                         ) : (
                           <div className="whitespace-pre-wrap">{message.content}</div>
                         )}
                       </div>
                                               {message.role === 'assistant' && (
                          <div className="flex items-center gap-2 mt-2">
                            <button
                              onClick={() => handleCopyMessage(message.content)}
                              className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 active:bg-gray-200 active:scale-95 rounded-lg transition-all duration-200 ease-in-out transform hover:scale-105"
                              title="Copy message"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                              </svg>
                            </button>
                          </div>
                        )}
                     </div>
                   );
                })}
                
                {/* Streaming message display */}
                {isStreaming && streamingMessage && (
                  <div className="mb-6 text-left">
                    <div className="inline-block max-w-3xl px-4 py-3 rounded-lg text-gray-900">
                      <div className="prose prose-sm max-w-none">
                        {formatMessageContent(streamingMessage)}
                        <span className="inline-block w-2 h-4 bg-gray-900 animate-pulse ml-1"></span>
                      </div>
                    </div>
                  </div>
                )}
                
                {isLoading && !isStreaming && (
                  <div className="mb-6 text-left">
                    <div className="inline-block max-w-3xl px-4 py-3 rounded-lg text-gray-900">
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                        <span>Thinking...</span>
                      </div>
                    </div>
                  </div>
                )}
                {/* Debug info */}
                {process.env.NODE_ENV === 'development' && (
                  <div className="text-xs text-gray-500 mb-2">
                    Debug: isLoading={isLoading.toString()}, isStreaming={isStreaming.toString()}
                  </div>
                )}
                
                <div ref={messagesEndRef} />
                
                {/* Research Findings Button */}
                {researchFindings && !showResearchCanvas && (
                  <div className="mb-6 text-center">
                    <button
                      onClick={() => setShowResearchCanvas(true)}
                      className="inline-flex items-center space-x-2 px-4 py-2 bg-yellow-400 text-black font-medium rounded-lg hover:bg-yellow-500 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      <span>Open Canvas</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Chat Input */}
          <div className="p-4 sm:p-6">
            <ChatInput
              onSubmit={handleSubmit}
              isLoading={isLoading}
              isStreaming={isStreaming}
              academicMode={academicMode}
              onAcademicModeToggle={setAcademicMode}
              onTemplatePanelOpen={() => setShowTemplateSidePanel(true)}
              onTemplateSelect={(template) => {
                console.log('Template selected in ChatInput:', template);
                setSelectedTemplateForInput(template);
                setShowTemplateSidePanel(false);
              }}
              selectedTemplate={selectedTemplateForInput}
            />
          </div>
        </div>

                {/* Canvas Section */}
        {researchFindings && showResearchCanvas && (
          <div className="w-1/2 pl-4 pr-4 py-4 transition-all duration-500 ease-in-out">
            <div className="h-full">
              <ChatCanvas
                isOpen={true}
                onClose={() => setShowResearchCanvas(false)}
                sessionId={researchSessionId || sessionId}
                researchFindings={researchFindings}
                messages={messages}
              />
            </div>
          </div>
        )}

        {/* Template Side Panel */}
        {showTemplateSidePanel && (
          <div className="w-1/2 pl-4 pr-4 py-4 transition-all duration-500 ease-in-out">
            <div className="h-full">
              <TemplateSidePanel
                isOpen={true}
                onClose={() => setShowTemplateSidePanel(false)}
                onTemplateSelect={(template) => {
                  console.log('Template selected:', template);
                  setSelectedTemplateForInput(template);
                  setShowTemplateSidePanel(false);
                }}
              />
            </div>
          </div>
        )}
       </div>
       
               {/* Copy Toast Notification */}
        {showCopyToast && (
          <div className="fixed bottom-4 right-4 z-50 bg-[#FFED52] text-black px-4 py-2 rounded-lg shadow-lg flex items-center space-x-2 animate-in slide-in-from-bottom-2 duration-300">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span className="text-sm">Message copied to clipboard!</span>
          </div>
        )}
     </div>
   );
 }

export default function Home() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <HomeContent />
    </Suspense>
  );
}