const puppeteer = require('puppeteer');

// Test configuration
const TEST_CONFIG = {
  baseUrl: 'http://localhost:3000',
  timeout: 10000,
  waitForTimeout: 2000,
};

async function testFrontendSessionPersistence() {
  let browser;
  let page;
  
  try {
    console.log('🚀 Starting Frontend Session Persistence Test...');
    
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
    
    // Check if we're on the chat page
    const currentUrl = page.url();
    console.log('📍 Current URL:', currentUrl);
    
    if (!currentUrl.includes('/chat')) {
      throw new Error('Not on chat page');
    }
    
    // Look for chat input
    console.log('🔍 Looking for chat input...');
    const chatInput = await page.$('textarea, input[type="text"], [contenteditable="true"]');
    
    if (!chatInput) {
      throw new Error('Chat input not found on page');
    }
    
    console.log('✅ Chat input found');
    
    // Check if there are any existing messages (from previous sessions)
    const existingMessages = await page.$$eval('.mb-6', (elements) => {
      return elements.map(el => el.textContent);
    });
    
    console.log('📝 Existing messages found:', existingMessages.length);
    existingMessages.forEach((msg, i) => {
      console.log(`Message ${i + 1}: ${msg.substring(0, 100)}...`);
    });
    
    // Type a test message
    const testMessage = 'Hello, this is a test message for frontend session persistence.';
    console.log(`💬 Typing test message: "${testMessage}"`);
    await chatInput.type(testMessage);
    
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
    await page.waitForTimeout(3000);
    
    // Check if message appears in chat
    const messages = await page.$$eval('.mb-6', (elements) => {
      return elements.map(el => el.textContent);
    });
    
    console.log('📝 Messages after sending:', messages.length);
    messages.forEach((msg, i) => {
      console.log(`Message ${i + 1}: ${msg.substring(0, 100)}...`);
    });
    
    // Check if our test message is there
    const testMessageFound = messages.some(msg => 
      msg.toLowerCase().includes('hello, this is a test message')
    );
    
    if (testMessageFound) {
      console.log('✅ Test message found in chat!');
    } else {
      console.log('❌ Test message not found in chat');
    }
    
    // Now refresh the page to test persistence
    console.log('🔄 Refreshing page to test session persistence...');
    await page.reload({ waitUntil: 'networkidle2' });
    
    // Wait for page to load
    await page.waitForTimeout(3000);
    
    // Check if messages are still there after refresh
    const messagesAfterRefresh = await page.$$eval('.mb-6', (elements) => {
      return elements.map(el => el.textContent);
    });
    
    console.log('📝 Messages after refresh:', messagesAfterRefresh.length);
    messagesAfterRefresh.forEach((msg, i) => {
      console.log(`Message ${i + 1} after refresh: ${msg.substring(0, 100)}...`);
    });
    
    // Check if our test message is still there after refresh
    const testMessageFoundAfterRefresh = messagesAfterRefresh.some(msg => 
      msg.toLowerCase().includes('hello, this is a test message')
    );
    
    if (testMessageFoundAfterRefresh) {
      console.log('✅ Session persistence working! Messages preserved after refresh.');
    } else {
      console.log('❌ Session persistence failed! Messages lost after refresh.');
      throw new Error('Session persistence test failed - messages not preserved');
    }
    
    console.log('🎉 Frontend session persistence test completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    
    // Take screenshot on error
    if (page) {
      try {
        await page.screenshot({ 
          path: `test-frontend-session-error-${Date.now()}.png`,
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
testFrontendSessionPersistence();
