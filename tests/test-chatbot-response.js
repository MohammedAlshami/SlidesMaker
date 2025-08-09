const http = require('http');

// Test configuration
const TEST_CONFIG = {
  backendUrl: 'http://localhost:5000',
  timeout: 10000,
};

async function testChatbotResponse() {
  try {
    console.log('🚀 Starting Chatbot Response Test...');
    
    // Test the chatbot agent directly via HTTP
    const testMessage = 'I want to research artificial intelligence trends in 2024. Can you help me gather information about this topic?';
    
    const requestData = JSON.stringify({
      session_id: 'test_session_123',
      message: testMessage,
      conversation_history: [],
      user_email: 'admin@example.com'
    });
    
    console.log('📤 Sending test message:', testMessage);
    
    const response = await makeRequest('/api/v1/chat', 'POST', requestData);
    console.log('✅ Chatbot response received');
    console.log('📝 Response:', JSON.stringify(response, null, 2));
    
    // Check if research should be started
    if (response.actions && response.actions.startResearch) {
      console.log('✅ Research should be started!');
      console.log('📋 Topic:', response.metadata?.topic);
    } else {
      console.log('❌ Research not triggered');
      console.log('📋 Actions:', response.actions);
    }
    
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
testChatbotResponse();
