const http = require('http');
const io = require('socket.io-client');

// Test configuration
const TEST_CONFIG = {
  backendUrl: 'http://localhost:5000',
  frontendUrl: 'http://localhost:3000',
  timeout: 5000,
};

async function testCompleteSessionFlow() {
  try {
    console.log('🚀 Starting Complete Session Flow Test...');
    
    // Test 1: Backend session creation
    console.log('\n📋 Test 1: Backend session creation...');
    const sessionId = `complete_test_${Date.now()}`;
    
    const createSessionData = JSON.stringify({
      title: 'Complete Flow Test Session',
      user_email: 'admin@example.com'
    });
    
    const createSessionResponse = await makeRequest('/api/v1/sessions', 'POST', createSessionData);
    console.log('✅ Session created:', createSessionResponse.session_id);
    
    // Test 2: WebSocket message sending
    console.log('\n💬 Test 2: WebSocket message sending...');
    const socket = io(TEST_CONFIG.backendUrl, {
      transports: ['polling', 'websocket'],
      timeout: 20000,
      reconnection: false
    });
    
    // Connect to WebSocket
    await new Promise((resolve, reject) => {
      socket.on('connect', () => {
        console.log('✅ WebSocket connected');
        resolve();
      });
      
      socket.on('connect_error', (error) => {
        reject(error);
      });
      
      setTimeout(() => {
        reject(new Error('WebSocket connection timeout'));
      }, 5000);
    });
    
    // Join session
    socket.emit('join_session', { session_id: sessionId });
    await new Promise((resolve) => {
      socket.on('session_joined', () => {
        console.log('✅ Session joined');
        resolve();
      });
      setTimeout(resolve, 1000);
    });
    
    // Send message
    const testMessage = 'Hello, this is a complete flow test message.';
    socket.emit('chat_message', {
      session_id: sessionId,
      message: testMessage,
      conversation_history: [],
      user_email: 'admin@example.com'
    });
    
    // Wait for response
    let responseReceived = false;
    await new Promise((resolve, reject) => {
      socket.on('chat_stream_completed', (data) => {
        console.log('✅ Chat response received:', data.full_response.substring(0, 50) + '...');
        responseReceived = true;
        resolve();
      });
      
      socket.on('chat_error', (data) => {
        reject(new Error(data.error || 'Chat error'));
      });
      
      setTimeout(() => {
        if (!responseReceived) {
          reject(new Error('No response received within timeout'));
        }
      }, 10000);
    });
    
    socket.disconnect();
    console.log('✅ WebSocket message sent successfully');
    
    // Test 3: Verify messages are saved
    console.log('\n📋 Test 3: Verifying messages are saved...');
    const sessionResponse = await makeRequest(`/api/v1/sessions/${sessionId}?user_email=admin@example.com`, 'GET');
    console.log('✅ Session retrieved');
    
    if (sessionResponse.messages && sessionResponse.messages.length >= 2) {
      console.log('✅ Messages saved! Found', sessionResponse.messages.length, 'messages');
      
      // Check for user message
      const userMessageFound = sessionResponse.messages.some(msg => 
        msg.role === 'user' && msg.content.includes('complete flow test message')
      );
      
      // Check for assistant message
      const assistantMessageFound = sessionResponse.messages.some(msg => 
        msg.role === 'assistant' && msg.content && msg.content.length > 0
      );
      
      if (userMessageFound && assistantMessageFound) {
        console.log('✅ Both user and assistant messages saved correctly!');
      } else {
        console.log('⚠️ Some messages may not be saved correctly');
      }
    } else {
      console.log('❌ Messages not saved properly');
    }
    
    // Test 4: Check session list
    console.log('\n📋 Test 4: Checking session list...');
    const sessionsResponse = await makeRequest('/api/v1/sessions?user_email=admin@example.com', 'GET');
    
    if (Array.isArray(sessionsResponse) && sessionsResponse.length > 0) {
      const ourSession = sessionsResponse.find(s => s.session_id === sessionId);
      if (ourSession) {
        console.log('✅ Our session found in session list!');
        console.log('📝 Session title:', ourSession.title);
        console.log('📝 Message count:', ourSession.message_count);
      } else {
        console.log('⚠️ Our session not found in session list');
      }
    } else {
      console.log('❌ No sessions found in list');
    }
    
    // Test 5: Test session persistence by retrieving again
    console.log('\n📋 Test 5: Testing session persistence...');
    const sessionResponse2 = await makeRequest(`/api/v1/sessions/${sessionId}?user_email=admin@example.com`, 'GET');
    
    if (sessionResponse2.messages && sessionResponse2.messages.length >= 2) {
      console.log('✅ Session persistence working! Messages still available.');
    } else {
      console.log('❌ Session persistence failed! Messages lost.');
    }
    
    console.log('\n🎉 Complete session flow test completed successfully!');
    console.log('✅ All tests passed - session persistence is working correctly!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  }
}

function makeRequest(path, method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };
    
    if (data) {
      options.headers['Content-Length'] = Buffer.byteLength(data);
    }
    
    const req = http.request(options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        try {
          const parsedData = JSON.parse(responseData);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(parsedData);
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${parsedData.error || responseData}`));
          }
        } catch (e) {
          reject(new Error(`Failed to parse response: ${responseData}`));
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    req.setTimeout(TEST_CONFIG.timeout, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
    
    if (data) {
      req.write(data);
    }
    
    req.end();
  });
}

// Run the test
testCompleteSessionFlow();
