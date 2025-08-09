const puppeteer = require('puppeteer');

// Test configuration
const TEST_CONFIG = {
  baseUrl: 'http://localhost:3000',
  timeout: 10000,
  waitForTimeout: 1000,
  testMessage: 'Hello, this is a test message for session persistence.',
};

async function testSessionPersistence() {
  let browser;
  let page;
  
  try {
    console.log('🚀 Starting Session Persistence Test...');
    
    // Launch browser
    browser = await puppeteer.launch({
      headless: false,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      defaultViewport: { width: 1920, height: 1080 }
    });
    
    page = await browser.newPage();
    
    // Enable request/response logging
    await page.setRequestInterception(true);
    page.on('request', (request) => {
      if (request.url().includes('/api/')) {
        console.log(`📡 API Request: ${request.method()} ${request.url()}`);
      }
      request.continue();
    });
    
    page.on('response', async (response) => {
      if (response.url().includes('/api/')) {
        try {
          const responseText = await response.text();
          if (response.status() >= 400) {
            console.error(`❌ API Error ${response.status()}: ${responseText}`);
          }
        } catch (e) {
          // Ignore text parsing errors
        }
      }
    });
    
    console.log('📱 Navigating to chat page...');
    
    // Go directly to chat page
    await page.goto(`${TEST_CONFIG.baseUrl}/chat`, {
      waitUntil: 'networkidle2',
      timeout: TEST_CONFIG.timeout
    });
    
    console.log('✅ Page loaded successfully');
    
    // Wait for page to be ready
    await page.waitForTimeout(TEST_CONFIG.waitForTimeout);
    
    // Look for chat input
    console.log('🔍 Looking for chat input...');
    const chatInput = await page.$('textarea, input[type="text"], [contenteditable="true"]');
    
    if (!chatInput) {
      throw new Error('Chat input not found on page');
    }
    
    console.log('✅ Chat input found');
    
    // Type the test message
    console.log(`💬 Typing test message: "${TEST_CONFIG.testMessage}"`);
    await chatInput.type(TEST_CONFIG.testMessage);
    
    // Find and click send button
    console.log('🔍 Looking for send button...');
    let sendButton = await page.$('button[type="submit"]');
    
    if (!sendButton) {
      // Try to find button with text content "Send" or "Submit"
      sendButton = await page.evaluateHandle(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        return buttons.find(button => {
          const text = button.textContent?.toLowerCase() || '';
          return text.includes('send') || text.includes('submit');
        });
      });
      
      if (!sendButton || (await sendButton.evaluate(el => el)) === null) {
        throw new Error('Send button not found');
      }
    }
    
    console.log('✅ Send button found, clicking...');
    await sendButton.click();
    
    // Wait for response
    console.log('⏳ Waiting for response...');
    await page.waitForTimeout(2000);
    
    // Check if message appears in chat
    const messages = await page.$$eval('.mb-6', (elements) => {
      return elements.map(el => el.textContent);
    });
    
    console.log('📝 Found messages:', messages.length);
    messages.forEach((msg, i) => {
      console.log(`Message ${i + 1}: ${msg.substring(0, 100)}...`);
    });
    
    // Now refresh the page to test persistence
    console.log('🔄 Refreshing page to test session persistence...');
    await page.reload({ waitUntil: 'networkidle2' });
    
    // Wait for page to load
    await page.waitForTimeout(2000);
    
    // Check if messages are still there after refresh
    const messagesAfterRefresh = await page.$$eval('.mb-6', (elements) => {
      return elements.map(el => el.textContent);
    });
    
    console.log('📝 Messages after refresh:', messagesAfterRefresh.length);
    messagesAfterRefresh.forEach((msg, i) => {
      console.log(`Message ${i + 1} after refresh: ${msg.substring(0, 100)}...`);
    });
    
    // Check if our test message is still there
    const testMessageFound = messagesAfterRefresh.some(msg => 
      msg.toLowerCase().includes('hello') || msg.toLowerCase().includes('test message')
    );
    
    if (testMessageFound) {
      console.log('✅ Session persistence working! Messages preserved after refresh.');
    } else {
      console.log('❌ Session persistence failed! Messages lost after refresh.');
      throw new Error('Session persistence test failed - messages not preserved');
    }
    
    console.log('🎉 Session persistence test completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    
    // Take screenshot on error
    if (page) {
      try {
        await page.screenshot({ 
          path: `test-session-persistence-error-${Date.now()}.png`,
          fullPage: true 
        });
        console.log('📸 Error screenshot saved');
      } catch (screenshotError) {
        console.error('Failed to take screenshot:', screenshotError);
      }
    }
    
    process.exit(1);
  } finally {
    // Close browser
    if (browser) {
      await browser.close();
    }
  }
}

// Run the test
testSessionPersistence();
