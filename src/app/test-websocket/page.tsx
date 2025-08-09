'use client';

import { useState, useEffect } from 'react';
import websocketService from '@/lib/websocket';

export default function WebSocketTest() {
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<string[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [sessionId] = useState('test-session-' + Date.now());

  useEffect(() => {
    // Join session
    websocketService.joinSession(sessionId);

    // Set up event listeners
    const handleConnected = () => {
      setIsConnected(true);
      addMessage('Connected to WebSocket');
    };

    const handleDisconnected = () => {
      setIsConnected(false);
      addMessage('Disconnected from WebSocket');
    };

    const handleChatStreamStarted = (data: any) => {
      addMessage(`Chat stream started: ${JSON.stringify(data)}`);
    };

    const handleChatStreamChunk = (data: any) => {
      addMessage(`Chat chunk: ${data.chunk}`);
    };

    const handleChatStreamCompleted = (data: any) => {
      addMessage(`Chat completed: ${data.full_response}`);
    };

    const handleResearchStarted = (data: any) => {
      addMessage(`Research started: ${JSON.stringify(data)}`);
    };

    const handleResearchProgress = (data: any) => {
      addMessage(`Research progress: ${data.message} (${data.progress}%)`);
    };

    const handleResearchCompleted = (data: any) => {
      addMessage(`Research completed: ${data.total_sources} sources found`);
    };

    const handleResearchError = (data: any) => {
      addMessage(`Research error: ${data.error}`);
    };

    // Register event listeners
    websocketService.on('connected', handleConnected);
    websocketService.on('disconnected', handleDisconnected);
    websocketService.on('chat_stream_started', handleChatStreamStarted);
    websocketService.on('chat_stream_chunk', handleChatStreamChunk);
    websocketService.on('chat_stream_completed', handleChatStreamCompleted);
    websocketService.on('research_started', handleResearchStarted);
    websocketService.on('research_progress', handleResearchProgress);
    websocketService.on('research_completed', handleResearchCompleted);
    websocketService.on('research_error', handleResearchError);

    // Check initial connection status
    setIsConnected(websocketService.isConnected());

    return () => {
      websocketService.off('connected');
      websocketService.off('disconnected');
      websocketService.off('chat_stream_started');
      websocketService.off('chat_stream_chunk');
      websocketService.off('chat_stream_completed');
      websocketService.off('research_started');
      websocketService.off('research_progress');
      websocketService.off('research_completed');
      websocketService.off('research_error');
    };
  }, [sessionId]);

  const addMessage = (message: string) => {
    setMessages(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const sendMessage = () => {
    if (!inputMessage.trim()) return;
    
    addMessage(`Sending: ${inputMessage}`);
    websocketService.sendChatMessage({
      session_id: sessionId,
      message: inputMessage,
      conversation_history: [],
      user_email: 'test@example.com'
    });
    setInputMessage('');
  };

  const startResearch = () => {
    addMessage('Starting research...');
    websocketService.startResearch({
      session_id: sessionId,
      topic: 'AI and Machine Learning',
      context: 'Testing research functionality',
      user_email: 'test@example.com'
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">WebSocket Test</h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Connection Status */}
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">Connection Status</h2>
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
              </div>
              <div>
                <p className="text-sm text-gray-600">Session ID: {sessionId}</p>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">Controls</h2>
            <div className="space-y-4">
              <div>
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Enter a message..."
                  className="w-full p-2 border border-gray-300 rounded"
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                />
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={sendMessage}
                  disabled={!isConnected || !inputMessage.trim()}
                  className="px-4 py-2 bg-blue-500 text-white rounded disabled:bg-gray-300"
                >
                  Send Message
                </button>
                <button
                  onClick={startResearch}
                  disabled={!isConnected}
                  className="px-4 py-2 bg-green-500 text-white rounded disabled:bg-gray-300"
                >
                  Start Research
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="mt-8 bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Event Log</h2>
          <div className="h-96 overflow-y-auto bg-gray-50 p-4 rounded">
            {messages.length === 0 ? (
              <p className="text-gray-500">No events yet...</p>
            ) : (
              <div className="space-y-1">
                {messages.map((message, index) => (
                  <div key={index} className="text-sm font-mono">
                    {message}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
