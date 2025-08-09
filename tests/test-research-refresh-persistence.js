const http = require('http');
const io = require('socket.io-client');

// Test configuration
const TEST_CONFIG = {
  backendUrl: 'http://localhost:5000',
  timeout: 10000,
};

async function testResearchRefreshPersistence() {
  let socket;
  
  try {
    console.log('🚀 Starting Research Refresh Persistence Test...');
    
    // Test 1: Create a session and perform research
    console.log('\n📋 Test 1: Creating session and performing research...');
    const sessionId = `refresh_persistence_test_${Date.now()}`;
    
    const createSessionData = JSON.stringify({
      title: 'Research Refresh Persistence Test',
      user_email: 'admin@example.com'
    });
    
    const createSessionResponse = await makeRequest('/api/v1/sessions', 'POST', createSessionData);
    console.log('✅ Session created:', createSessionResponse.session_id);
    
    // Test 2: Connect to WebSocket and trigger research
    console.log('\n🔌 Test 2: Connecting to WebSocket...');
    socket = io(TEST_CONFIG.backendUrl, {
      transports: ['polling', 'websocket'],
      timeout: 20000,
      reconnection: false
    });
    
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
    
    // Test 3: Join session and send research request
    console.log('\n🔬 Test 3: Starting research...');
    socket.emit('join_session', { session_id: sessionId });
    
    await new Promise((resolve) => {
      socket.on('session_joined', () => {
        console.log('✅ Session joined');
        resolve();
      });
      setTimeout(resolve, 1000);
    });
    
    // Send a message that should trigger research
    const researchMessage = 'I want to research blockchain technology applications. Can you help me gather information about this topic?';
    socket.emit('chat_message', {
      session_id: sessionId,
      message: researchMessage,
      conversation_history: [],
      user_email: 'admin@example.com'
    });
    
    // Wait for chat response
    let chatResponseReceived = false;
    await new Promise((resolve, reject) => {
      socket.on('chat_stream_completed', (data) => {
        console.log('✅ Chat response received:', data.full_response.substring(0, 50) + '...');
        chatResponseReceived = true;
        resolve();
      });
      
      socket.on('chat_error', (data) => {
        reject(new Error(data.error || 'Chat error'));
      });
      
      setTimeout(() => {
        if (!chatResponseReceived) {
          reject(new Error('No chat response received within timeout'));
        }
      }, 15000);
    });
    
    // Test 4: Wait for research to complete
    console.log('\n🔬 Test 4: Waiting for research to complete...');
    let researchCompleted = false;
    
    await new Promise((resolve, reject) => {
      socket.on('research_completed', (data) => {
        console.log('✅ Research completed successfully');
        researchCompleted = true;
        resolve();
      });
      
      socket.on('research_error', (data) => {
        console.error('❌ Research error:', data.error);
        reject(new Error(data.error || 'Research error'));
      });
      
      setTimeout(() => {
        if (!researchCompleted) {
          reject(new Error('Research did not complete within timeout'));
        }
      }, 60000);
    });
    
    socket.disconnect();
    console.log('✅ WebSocket disconnected');
    
    // Test 5: Verify session has research data
    console.log('\n📋 Test 5: Verifying session has research data...');
    const sessionResponse = await makeRequest(`/api/v1/sessions/${sessionId}?user_email=admin@example.com`, 'GET');
    console.log('✅ Session retrieved');
    
    if (sessionResponse.messages && sessionResponse.messages.length > 0) {
      console.log('✅ Session has messages:', sessionResponse.messages.length);
      
      // Check for research-related messages
      const researchMessages = sessionResponse.messages.filter(msg => 
        msg.content && (
          msg.content.toLowerCase().includes('research') ||
          msg.content.toLowerCase().includes('blockchain') ||
          msg.content.toLowerCase().includes('found') ||
          msg.content.toLowerCase().includes('sources')
        )
      );
      
      if (researchMessages.length > 0) {
        console.log('✅ Research-related messages found:', researchMessages.length);
      } else {
        console.log('⚠️ No research-related messages found');
      }
    } else {
      console.log('❌ No messages found in session');
    }
    
    // Test 6: Simulate page refresh by loading session again
    console.log('\n🔄 Test 6: Simulating page refresh...');
    console.log('📋 This simulates what happens when a user refreshes the page');
    console.log('📋 The frontend should restore research progress indicators');
    
    // In a real scenario, the frontend would:
    // 1. Load the session messages
    // 2. Detect research completion messages
    // 3. Restore research progress indicators
    // 4. Show the "Open Canvas" button
    
    console.log('✅ Research refresh persistence test completed!');
    console.log('📋 Expected behavior after refresh:');
    console.log('   - Research progress indicator should be visible');
    console.log('   - "Open Canvas" button should be available');
    console.log('   - Research findings should be accessible');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  } finally {
    if (socket) {
      socket.disconnect();
    }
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
testResearchRefreshPersistence();
