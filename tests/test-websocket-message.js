const io = require('socket.io-client');

// Test configuration
const TEST_CONFIG = {
  baseUrl: 'http://localhost:5000',
  timeout: 10000,
};

async function testWebSocketMessagePersistence() {
  let socket;
  
  try {
    console.log('🚀 Starting WebSocket Message Persistence Test...');
    
    // Connect to WebSocket
    console.log('🔌 Connecting to WebSocket...');
    socket = io(TEST_CONFIG.baseUrl, {
      transports: ['polling', 'websocket'],
      timeout: 20000,
      reconnection: false
    });
    
    // Wait for connection
    await new Promise((resolve, reject) => {
      socket.on('connect', () => {
        console.log('✅ WebSocket connected');
        resolve();
      });
      
      socket.on('connect_error', (error) => {
        console.error('❌ WebSocket connection failed:', error);
        reject(error);
      });
      
      setTimeout(() => {
        reject(new Error('WebSocket connection timeout'));
      }, 5000);
    });
    
    // Create a session first
    console.log('📋 Creating session...');
    const sessionId = `test_session_${Date.now()}`;
    
    // Join the session
    console.log('🔗 Joining session:', sessionId);
    socket.emit('join_session', { session_id: sessionId });
    
    // Wait for session join confirmation
    await new Promise((resolve) => {
      socket.on('session_joined', (data) => {
        console.log('✅ Session joined:', data);
        resolve();
      });
      
      setTimeout(resolve, 1000);
    });
    
    // Send a chat message
    console.log('💬 Sending chat message...');
    const testMessage = 'Hello, this is a test message for WebSocket persistence.';
    
    socket.emit('chat_message', {
      session_id: sessionId,
      message: testMessage,
      conversation_history: [],
      user_email: 'admin@example.com'
    });
    
    // Wait for response
    let responseReceived = false;
    let fullResponse = '';
    
    await new Promise((resolve, reject) => {
      socket.on('chat_stream_started', (data) => {
        console.log('✅ Chat stream started:', data);
      });
      
      socket.on('chat_stream_chunk', (data) => {
        console.log('📝 Received chunk:', data.chunk);
        fullResponse += data.chunk;
      });
      
      socket.on('chat_stream_completed', (data) => {
        console.log('✅ Chat stream completed:', data);
        responseReceived = true;
        resolve();
      });
      
      socket.on('chat_error', (data) => {
        console.error('❌ Chat error:', data);
        reject(new Error(data.error || 'Chat error'));
      });
      
      setTimeout(() => {
        if (!responseReceived) {
          reject(new Error('No response received within timeout'));
        }
      }, 10000);
    });
    
    console.log('✅ WebSocket message sent and response received');
    console.log('📝 Full response:', fullResponse);
    
    // Now check if the message was saved by retrieving the session
    console.log('📋 Checking if message was saved...');
    const http = require('http');
    
    const sessionResponse = await new Promise((resolve, reject) => {
      const req = http.request({
        hostname: 'localhost',
        port: 5000,
        path: `/api/v1/sessions/${sessionId}?user_email=admin@example.com`,
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      }, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            resolve(parsed);
          } catch (e) {
            reject(new Error(`Failed to parse response: ${data}`));
          }
        });
      });
      
      req.on('error', reject);
      req.setTimeout(5000, () => {
        req.destroy();
        reject(new Error('Request timeout'));
      });
      
      req.end();
    });
    
    console.log('📋 Session retrieved:', sessionResponse);
    
    if (sessionResponse.messages && sessionResponse.messages.length > 0) {
      console.log('✅ Messages saved! Found', sessionResponse.messages.length, 'messages');
      
      // Check if our test message is there
      const testMessageFound = sessionResponse.messages.some(msg => 
        msg.content && msg.content.includes('Hello, this is a test message')
      );
      
      if (testMessageFound) {
        console.log('✅ Test message found in saved messages!');
      } else {
        console.log('⚠️ Test message not found in saved messages');
      }
      
      // Check if assistant response is there
      const assistantResponseFound = sessionResponse.messages.some(msg => 
        msg.role === 'assistant' && msg.content && msg.content.length > 0
      );
      
      if (assistantResponseFound) {
        console.log('✅ Assistant response found in saved messages!');
      } else {
        console.log('⚠️ Assistant response not found in saved messages');
      }
      
    } else {
      console.log('❌ No messages found in session');
    }
    
    console.log('🎉 WebSocket message persistence test completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  } finally {
    // Disconnect WebSocket
    if (socket) {
      socket.disconnect();
      console.log('🔌 WebSocket disconnected');
    }
  }
}

// Run the test
testWebSocketMessagePersistence();
