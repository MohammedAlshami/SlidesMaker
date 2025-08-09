const puppeteer = require('puppeteer');

const TEST_CONFIG = {
  baseUrl: 'http://localhost:3000',
  backendUrl: 'http://localhost:5000'
};

async function testResearchSessionCreation() {
  console.log('🚀 Starting Research Session Creation Test...\n');
  
  const browser = await puppeteer.launch({ 
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  try {
    const page = await browser.newPage();
    
    // Test 1: Create session and trigger research
    console.log('📋 Test 1: Creating session and triggering research...');
    
    // Navigate to chat page
    await page.goto(`${TEST_CONFIG.baseUrl}/chat`, { waitUntil: 'networkidle0' });
    
    // Wait for page to load
    await page.waitForSelector('textarea[placeholder*="message"]', { timeout: 10000 });
    
    // Type research request
    await page.type('textarea[placeholder*="message"]', 'I want to research blockchain technology applications. Can you help me gather information about this topic?');
    
    // Send message
    await page.keyboard.press('Enter');
    
    // Wait for response
    await page.waitForFunction(() => {
      const messages = document.querySelectorAll('[data-testid="message"]');
      return messages.length >= 2; // At least user message and bot response
    }, { timeout: 15000 });
    
    console.log('✅ Research request sent');
    
    // Wait a bit for research to start
    await page.waitForTimeout(2000);
    
    // Test 2: Check if research session was created
    console.log('\n📋 Test 2: Checking if research session was created...');
    
    // Get the session ID from the URL
    const sessionId = await page.evaluate(() => {
      const urlParams = new URLSearchParams(window.location.search);
      return urlParams.get('session');
    });
    
    console.log(`📋 Session ID: ${sessionId}`);
    
    // Check if research session exists
    const response = await page.evaluate(async (sessionId) => {
      try {
        const res = await fetch(`${TEST_CONFIG.backendUrl}/api/v1/research/sessions/${sessionId}?user_email=admin@example.com`);
        if (res.ok) {
          return await res.json();
        } else {
          return { error: res.statusText };
        }
      } catch (error) {
        return { error: error.message };
      }
    }, sessionId);
    
    console.log('📋 Research session response:', response);
    
    if (response.error) {
      console.log('❌ Research session not found:', response.error);
    } else {
      console.log('✅ Research session found:', response);
    }
    
    // Test 3: Wait for research to complete and check again
    console.log('\n📋 Test 3: Waiting for research to complete...');
    
    // Wait for research completion (look for research progress indicator)
    await page.waitForFunction(() => {
      const researchElements = document.querySelectorAll('[data-testid="research-progress"]');
      return researchElements.length > 0;
    }, { timeout: 30000 });
    
    console.log('✅ Research progress indicator found');
    
    // Wait a bit more for completion
    await page.waitForTimeout(5000);
    
    // Check research session again
    const finalResponse = await page.evaluate(async (sessionId) => {
      try {
        const res = await fetch(`${TEST_CONFIG.backendUrl}/api/v1/research/sessions/${sessionId}?user_email=admin@example.com`);
        if (res.ok) {
          return await res.json();
        } else {
          return { error: res.statusText };
        }
      } catch (error) {
        return { error: error.message };
      }
    }, sessionId);
    
    console.log('📋 Final research session response:', finalResponse);
    
    if (finalResponse.error) {
      console.log('❌ Research session still not found after completion');
    } else {
      console.log('✅ Research session found after completion:', finalResponse);
    }
    
    console.log('\n✅ Research session creation test completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await browser.close();
  }
}

testResearchSessionCreation().catch(console.error);
