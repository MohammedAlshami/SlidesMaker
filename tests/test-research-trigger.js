const puppeteer = require('puppeteer');

const TEST_CONFIG = {
  baseUrl: 'http://localhost:3000',
  backendUrl: 'http://localhost:5000'
};

async function testResearchTrigger() {
  console.log('🚀 Starting Research Trigger Test...\n');
  
  const browser = await puppeteer.launch({ 
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  try {
    const page = await browser.newPage();
    
    // Enable console logging
    page.on('console', msg => console.log('BROWSER:', msg.text()));
    
    // Test 1: Navigate to chat and send research request
    console.log('📋 Test 1: Sending research request...');
    
    // Determine which port Next.js is using (3000 or 3001)
    const targetBase = TEST_CONFIG.baseUrl;
    const fallbackBase = 'http://localhost:3001';
    let navigated = false;
    try {
      await page.goto(`${targetBase}/chat`, { waitUntil: 'networkidle2', timeout: 10000 });
      navigated = true;
    } catch {}
    if (!navigated) {
      try {
        await page.goto(`${fallbackBase}/chat`, { waitUntil: 'networkidle2', timeout: 15000 });
        navigated = true;
      } catch (e) {
        console.error('Failed to navigate to chat page on both ports');
        throw e;
      }
    }
    
    // Wait for page to load
    await page.waitForSelector('textarea[placeholder*="message"]', { timeout: 20000 });
    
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
    
    // Wait a bit for processing
    await page.waitForTimeout(3000);
    
    // Test 2: Check if research progress indicator appears
    console.log('\n📋 Test 2: Checking for research progress indicator...');
    await page.waitForSelector('[data-testid="research-progress"]', { timeout: 15000 });
    console.log('✅ Research progress indicator found');

    // Test 3: Wait for research to complete (data-status="completed")
    console.log('\n📋 Test 3: Waiting for research to complete...');
    await page.waitForFunction(() => {
      const el = document.querySelector('[data-testid="research-progress"]');
      return el && el.getAttribute('data-status') === 'completed';
    }, { timeout: 20000 });
    console.log('✅ Research marked completed');

    // Test 4: Refresh the page and ensure the research component still exists
    console.log('\n📋 Test 4: Refreshing the page to verify persistence...');
    await page.reload({ waitUntil: 'networkidle0' });
    await page.waitForSelector('[data-testid="research-progress"]', { timeout: 10000 });
    const statusAfterReload = await page.$eval('[data-testid="research-progress"]', el => el.getAttribute('data-status'));
    console.log(`✅ Research component persisted after refresh (status=${statusAfterReload})`);

    console.log('\n✅ Research trigger test completed and passed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await browser.close();
  }
}

testResearchTrigger().catch(console.error);
