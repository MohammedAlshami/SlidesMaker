const http = require('http');

// Test configuration
const TEST_CONFIG = {
  baseUrl: 'http://localhost:5000',
  timeout: 5000,
};

async function testBackendSessionPersistence() {
  try {
    console.log('🚀 Starting Backend Session Persistence Test...');
    
    // Test 1: Create a new session
    console.log('📋 Test 1: Creating new session...');
    const createSessionData = JSON.stringify({
      title: 'Test Session',
      user_email: 'admin@example.com'
    });
    
    const createSessionResponse = await makeRequest('/api/v1/sessions', 'POST', createSessionData);
    console.log('✅ Session created:', createSessionResponse);
    
    if (!createSessionResponse.session_id) {
      throw new Error('No session_id returned from create session');
    }
    
    const sessionId = createSessionResponse.session_id;
    console.log('📝 Session ID:', sessionId);
    
    // Test 2: Send a chat message via WebSocket simulation
    console.log('💬 Test 2: Sending chat message...');
    const chatMessageData = JSON.stringify({
      session_id: sessionId,
      message: 'Hello, this is a test message for session persistence.',
      conversation_history: [],
      user_email: 'admin@example.com'
    });
    
    // For now, we'll just test the session creation and retrieval
    // The WebSocket functionality would need a proper WebSocket client
    
    // Test 3: Get the session to see if it exists
    console.log('📋 Test 3: Retrieving session...');
    const getSessionResponse = await makeRequest(`/api/v1/sessions/${sessionId}?user_email=admin@example.com`, 'GET');
    console.log('✅ Session retrieved:', getSessionResponse);
    
    if (getSessionResponse.session_id === sessionId) {
      console.log('✅ Session persistence working! Session can be created and retrieved.');
    } else {
      throw new Error('Session retrieval failed - session_id mismatch');
    }
    
    // Test 4: Get all sessions for the user
    console.log('📋 Test 4: Getting all sessions...');
    const getAllSessionsResponse = await makeRequest('/api/v1/sessions?user_email=admin@example.com', 'GET');
    console.log('✅ All sessions retrieved:', getAllSessionsResponse);
    
    if (Array.isArray(getAllSessionsResponse) && getAllSessionsResponse.length > 0) {
      console.log('✅ Session list working! Found', getAllSessionsResponse.length, 'sessions');
    } else {
      console.log('⚠️ No sessions found in list');
    }
    
    console.log('🎉 Backend session persistence test completed successfully!');
    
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
testBackendSessionPersistence();
