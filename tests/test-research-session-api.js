const fetch = require('node-fetch');

const TEST_CONFIG = {
  backendUrl: 'http://localhost:5000'
};

async function testResearchSessionAPI() {
  console.log('🚀 Starting Research Session API Test...\n');
  
  try {
    // Test 1: Check if research sessions endpoint exists
    console.log('📋 Test 1: Checking research sessions endpoint...');
    
    const sessionId = 'test_research_session_' + Date.now();
    const userEmail = 'admin@example.com';
    
    // Try to get a non-existent research session
    const response = await fetch(`${TEST_CONFIG.backendUrl}/api/v1/research/sessions/${sessionId}?user_email=${userEmail}`);
    
    console.log('📋 Response status:', response.status);
    const responseText = await response.text();
    console.log('📋 Response body:', responseText);
    
    if (response.status === 404) {
      console.log('✅ Research sessions endpoint exists (correctly returns 404 for non-existent session)');
    } else {
      console.log('❌ Unexpected response from research sessions endpoint');
    }
    
    // Test 2: Check if we can create a research session manually
    console.log('\n📋 Test 2: Testing research session creation...');
    
    // Try to create a research session by calling the research endpoint
    const createResponse = await fetch(`${TEST_CONFIG.backendUrl}/api/v1/research`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        session_id: sessionId,
        topic: 'Test research topic',
        context: 'Test research context',
        user_email: userEmail
      })
    });
    
    console.log('📋 Create response status:', createResponse.status);
    const createResponseText = await createResponse.text();
    console.log('📋 Create response body:', createResponseText);
    
    if (createResponse.status === 200 || createResponse.status === 201) {
      console.log('✅ Research session creation endpoint exists');
    } else {
      console.log('❌ Research session creation failed');
    }
    
    // Test 3: Check if the session was created
    console.log('\n📋 Test 3: Checking if session was created...');
    
    const checkResponse = await fetch(`${TEST_CONFIG.backendUrl}/api/v1/research/sessions/${sessionId}?user_email=${userEmail}`);
    
    console.log('📋 Check response status:', checkResponse.status);
    const checkResponseText = await checkResponse.text();
    console.log('📋 Check response body:', checkResponseText);
    
    if (checkResponse.status === 200) {
      console.log('✅ Research session was created successfully');
    } else {
      console.log('❌ Research session was not created');
    }
    
    console.log('\n✅ Research Session API Test completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testResearchSessionAPI().catch(console.error);
