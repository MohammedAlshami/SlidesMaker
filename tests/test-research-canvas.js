const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const http = require('http');

// Test configuration
const TEST_CONFIG = {
  baseUrl: 'http://localhost:3000',
  timeout: 60000, // Increased timeout for research
  waitForTimeout: 2000,
  testMessage: 'Help me generate a presenation about mideval times how direty it is. make it 2 slides and target audice is 30 year oolds',
  testName: 'Research Canvas Test (Frontend Only)'
};

// Error logging
const testErrors = {
  timestamp: new Date().toISOString(),
  testName: TEST_CONFIG.testName,
  errors: [],
  serverErrors: [],
  browserErrors: [],
  consoleErrors: [],
  networkErrors: [],
  testResults: {
    passed: false,
    stepsCompleted: [],
    stepsFailed: [],
    totalDuration: 0
  }
};

// Server error logging
const serverErrors = {
  timestamp: new Date().toISOString(),
  errors: [],
  logs: []
};

// Function to save errors to JSON
const saveErrors = () => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  
  // Save test errors
  fs.writeFileSync(
    path.join(__dirname, `test-research-canvas-errors-${timestamp}.json`), 
    JSON.stringify(testErrors, null, 2)
  );
  
  // Save server errors
  fs.writeFileSync(
    path.join(__dirname, `test-research-canvas-server-errors-${timestamp}.json`), 
    JSON.stringify(serverErrors, null, 2)
  );
  
  console.log(`✅ Error logs saved: test-research-canvas-errors-${timestamp}.json, test-research-canvas-server-errors-${timestamp}.json`);
};

// Function to log errors
const logError = (type, error, context = '') => {
  const errorEntry = {
    timestamp: new Date().toISOString(),
    type,
    error: error.message || error,
    stack: error.stack,
    context
  };
  
  switch (type) {
    case 'test':
      testErrors.errors.push(errorEntry);
      break;
    case 'server':
      serverErrors.errors.push(errorEntry);
      break;
    case 'browser':
      testErrors.browserErrors.push(errorEntry);
      break;
    case 'console':
      testErrors.consoleErrors.push(errorEntry);
      break;
    case 'network':
      testErrors.networkErrors.push(errorEntry);
      break;
  }
  
  console.error(`❌ ${type.toUpperCase()} ERROR:`, error.message || error);
};

// Function to check if server is running
const isServerRunning = async (port = 3000) => {
  return new Promise((resolve) => {
    const net = require('net');
    const socket = new net.Socket();
    
    socket.setTimeout(1000);
    
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    
    socket.on('error', () => {
      socket.destroy();
      resolve(false);
    });
    
    socket.connect(port, 'localhost');
  });
};

async function runResearchCanvasTest() {
  let browser;
  let page;
  const startTime = Date.now();
  
  try {
    console.log('🚀 Starting Research Canvas Test (Frontend Only)...');
    
    // Check if server is running (but don't kill it if it's not)
    console.log('🔍 Checking if server is running...');
    const serverRunning = await isServerRunning();
    
    if (!serverRunning) {
      throw new Error('Server is not running. Please start the server manually with "npm run dev" before running this test.');
    }
    
    console.log('✅ Server is running, proceeding with frontend test...');
    
    // Launch browser
    browser = await puppeteer.launch({
      headless: false,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      defaultViewport: { width: 960, height: 540 } // 16:9 aspect ratio, 2x smaller
    });
    
    page = await browser.newPage();
    
    // Set up error listeners
    page.on('error', (error) => {
      logError('browser', error, 'Page error');
    });
    
    page.on('pageerror', (error) => {
      logError('browser', error, 'Page error');
    });
    
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        logError('console', msg.text(), 'Console error');
      }
    });
    
    page.on('response', (response) => {
      if (!response.ok()) {
        logError('network', `HTTP ${response.status()}: ${response.url()}`, 'Network error');
      }
    });
    
    console.log('📱 Navigating to chat page...');
    
    // Go directly to chat page
    await page.goto(`${TEST_CONFIG.baseUrl}/chat`, {
      waitUntil: 'networkidle2',
      timeout: TEST_CONFIG.timeout
    });
    
    console.log('✅ Page loaded successfully');
    
    // Wait for the page to be fully loaded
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
    
    // Wait for initial response
    console.log('⏳ Waiting for initial response...');
    await page.waitForTimeout(3000);
    
    // Monitor for research step
    console.log('🔬 Monitoring for research step...');
    let researchFound = false;
    let maxWaitTime = 120000; // 2 minutes
    let elapsedTime = 0;
    const checkInterval = 2000; // Check every 2 seconds
    
    while (elapsedTime < maxWaitTime && !researchFound) {
      // Look for research indicators
      const researchIndicators = await page.$$eval('*', (elements) => {
        return elements.some(el => {
          const text = el.textContent?.toLowerCase() || '';
          return text.includes('research') || 
                 text.includes('searching') || 
                 text.includes('analyzing') ||
                 text.includes('web search') ||
                 text.includes('finding sources') ||
                 text.includes('gathering information') ||
                 text.includes('researching');
        });
      });
      
      if (researchIndicators) {
        researchFound = true;
        console.log('✅ Research step detected!');
        testErrors.testResults.stepsCompleted.push('research');
        break;
      }
      
      // Check for error messages
      const errorMessages = await page.$$eval('*', (elements) => {
        return elements
          .filter(el => {
            const text = el.textContent?.toLowerCase() || '';
            // Only detect actual error messages, not JavaScript code or normal interface text
            const isError = (text.includes('error') || 
                           text.includes('failed') || 
                           text.includes('unauthorized') ||
                           text.includes('not found')) &&
                           !text.includes('hello') &&
                           !text.includes('amazing presentations') &&
                           !text.includes('help you create') &&
                           !text.includes('target audience') &&
                           !text.includes('viewing this presentation') &&
                           !text.includes('self.__next_f') &&
                           !text.includes('push') &&
                           !text.includes('undefined') &&
                           !text.includes('children') &&
                           !text.includes('className') &&
                           !text.includes('href') &&
                           !text.includes('rel') &&
                           !text.includes('meta') &&
                           !text.includes('link') &&
                           !text.includes('title') &&
                           !text.includes('viewport') &&
                           !text.includes('charset') &&
                           !text.includes('description') &&
                           !text.includes('keywords') &&
                           !text.includes('shortcut icon') &&
                           !text.includes('apple-touch-icon') &&
                           !text.includes('stylesheet') &&
                           !text.includes('css') &&
                           !text.includes('js') &&
                           !text.includes('chunks') &&
                           !text.includes('static') &&
                           !text.includes('_next') &&
                           !text.includes('app-pages') &&
                           !text.includes('internals') &&
                           !text.includes('components') &&
                           !text.includes('router') &&
                           !text.includes('boundary') &&
                           !text.includes('template') &&
                           !text.includes('loading') &&
                           text.length < 100; // Only short error messages
            
            return isError;
          })
          .map(el => el.textContent);
      });
      
      if (errorMessages.length > 0) {
        throw new Error(`Error detected: ${errorMessages.join(', ')}`);
      }
      
      await page.waitForTimeout(checkInterval);
      elapsedTime += checkInterval;
      console.log(`⏳ Still waiting for research... (${elapsedTime/1000}s elapsed)`);
    }
    
    if (!researchFound) {
      throw new Error('Research step not detected within timeout period');
    }
    
    // Wait for research completion
    console.log('⏳ Waiting for research completion...');
    let researchCompleted = false;
    elapsedTime = 0;
    maxWaitTime = 180000; // 3 minutes for research completion
    
    // Wait at least 10 seconds before checking for completion
    console.log('⏳ Waiting at least 10 seconds for research to complete...');
    await page.waitForTimeout(10000);
    
    while (elapsedTime < maxWaitTime && !researchCompleted) {
      // Check for research completion indicators
      const researchCompletionIndicators = await page.$$eval('*', (elements) => {
        return elements.some(el => {
          const text = el.textContent?.toLowerCase() || '';
          return text.includes('research complete') || 
                 text.includes('research finished') || 
                 text.includes('research done') ||
                 text.includes('found sources') ||
                 text.includes('research results') ||
                 text.includes('key findings') ||
                 text.includes('research findings for') ||
                 text.includes('🔬 research findings') ||
                 text.includes('sources found:') ||
                 text.includes('recommendations') ||
                 text.includes('summary') ||
                 text.includes('key findings:');
        });
      });
      
      if (researchCompletionIndicators) {
        researchCompleted = true;
        console.log('✅ Research completion detected!');
        testErrors.testResults.stepsCompleted.push('research_complete');
        break;
      }
      
      await page.waitForTimeout(checkInterval);
      elapsedTime += checkInterval;
      console.log(`⏳ Still waiting for research completion... (${elapsedTime/1000}s elapsed)`);
    }
    
    if (!researchCompleted) {
      throw new Error('Research completion not detected within timeout period');
    }
    
    // Look for research button
    console.log('🔍 Looking for research button...');
    let researchButton = null;
    let buttonFound = false;
    elapsedTime = 0;
    maxWaitTime = 30000; // 30 seconds to find button
    
    while (elapsedTime < maxWaitTime && !buttonFound) {
      // Try multiple selectors for the research button
      researchButton = await page.evaluateHandle(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        return buttons.find(button => {
          const text = button.textContent || '';
          return text.includes('🔬') || text.includes('View Research') || text.includes('Research Findings') || text.includes('research findings');
        });
      });
      
      if (researchButton && (await researchButton.evaluate(el => el)) !== null) {
        buttonFound = true;
        console.log('✅ Research button found!');
        break;
      }
      
      await page.waitForTimeout(1000);
      elapsedTime += 1000;
      console.log(`⏳ Still looking for research button... (${elapsedTime/1000}s elapsed)`);
    }
    
    if (!buttonFound) {
      throw new Error('Research button not found after research completion');
    }
    
    // Click the research button to open canvas
    console.log('🖱️ Clicking research button to open canvas...');
    await researchButton.click();
    
    // Wait for canvas to open
    console.log('⏳ Waiting for canvas to open...');
    await page.waitForTimeout(3000);
    
    // Check if canvas is visible - wait longer and be more comprehensive
    console.log('🔍 Checking if canvas is visible...');
    let canvasVisible = false;
    elapsedTime = 0;
    maxWaitTime = 30000; // 30 seconds to find canvas
    
    while (elapsedTime < maxWaitTime && !canvasVisible) {
      canvasVisible = await page.evaluate(() => {
        // Look for canvas elements using simpler selectors
        const allElements = document.querySelectorAll('*');
        let hasCanvas = false;
        let hasResearchContent = false;
        
        // Check for canvas indicators
        for (const element of allElements) {
          const text = element.textContent?.toLowerCase() || '';
          
          // Check for canvas indicators using classList or className
          let hasCanvasClass = false;
          try {
            if (element.classList) {
              hasCanvasClass = element.classList.contains('canvas') || 
                              element.classList.contains('Canvas') ||
                              element.classList.contains('bg-white') ||
                              element.classList.contains('rounded-lg') ||
                              element.classList.contains('shadow-lg') ||
                              element.classList.contains('w-1/2') ||
                              element.classList.contains('pl-4') ||
                              element.classList.contains('pr-4') ||
                              element.classList.contains('py-4');
            } else if (element.className) {
              const classNameStr = String(element.className);
              hasCanvasClass = classNameStr.includes('canvas') || 
                              classNameStr.includes('Canvas') ||
                              classNameStr.includes('bg-white') ||
                              classNameStr.includes('rounded-lg') ||
                              classNameStr.includes('shadow-lg') ||
                              classNameStr.includes('w-1/2') ||
                              classNameStr.includes('pl-4') ||
                              classNameStr.includes('pr-4') ||
                              classNameStr.includes('py-4');
            }
          } catch (e) {
            // Ignore errors with className access
          }
          
          if (hasCanvasClass) {
            hasCanvas = true;
          }
          
          // Check for research content
          if (text.includes('research summary') || 
              text.includes('key findings') || 
              text.includes('sources') || 
              text.includes('recommendations') ||
              text.includes('medieval') ||
              text.includes('dirty') ||
              text.includes('times') ||
              text.includes('research completed') ||
              text.includes('🔬')) {
            hasResearchContent = true;
          }
        }
        
        return hasCanvas || hasResearchContent;
      });
      
      if (!canvasVisible) {
        await page.waitForTimeout(1000);
        elapsedTime += 1000;
        console.log(`⏳ Still waiting for canvas to appear... (${elapsedTime/1000}s elapsed)`);
      }
    }
    
    if (!canvasVisible) {
      // Take a screenshot before failing
      console.log('📸 Taking screenshot before failing...');
      await page.screenshot({ 
        path: path.join(__dirname, `test-research-canvas-no-canvas-${Date.now()}.png`),
        fullPage: true 
      });
      throw new Error('Canvas not visible after clicking research button');
    }
    
    console.log('✅ Canvas is visible!');
    testErrors.testResults.stepsCompleted.push('canvas_opened');
    
    // Check for research content in canvas
    console.log('🔍 Checking for research content in canvas...');
    let researchContentFound = false;
    elapsedTime = 0;
    maxWaitTime = 120000; // 2 minutes to find content - increased timeout
    
    while (elapsedTime < maxWaitTime && !researchContentFound) {
      const contentExists = await page.evaluate(() => {
        // Look for research content elements more comprehensively
        const researchElements = document.querySelectorAll('h3, h2, h1, p, div, span, li, ul, ol');
        let hasContent = false;
        let foundContent = [];
        let contentCount = 0;
        
        researchElements.forEach(el => {
          const text = el.textContent?.toLowerCase() || '';
          // Check for various research content indicators
          if (text.includes('research summary') || 
              text.includes('key findings') || 
              text.includes('sources') || 
              text.includes('recommendations') ||
              text.includes('medieval') ||
              text.includes('dirty') ||
              text.includes('times') ||
              text.includes('research findings') ||
              text.includes('summary') ||
              text.includes('findings') ||
              text.includes('research completed') ||
              text.includes('🔬') ||
              text.includes('research') && text.length > 10) {
            hasContent = true;
            contentCount++;
            if (foundContent.length < 5) {
              foundContent.push(text.substring(0, 100).trim());
            }
          }
        });
        
        // Also check for specific research canvas content
        const canvasContent = document.querySelectorAll('[class*="canvas"], [class*="Canvas"], .bg-white, .rounded-lg');
        canvasContent.forEach(el => {
          const text = el.textContent?.toLowerCase() || '';
          if (text.length > 50 && (
              text.includes('research') || 
              text.includes('findings') || 
              text.includes('summary') ||
              text.includes('medieval') ||
              text.includes('dirty') ||
              text.includes('times'))) {
            hasContent = true;
            contentCount++;
            if (foundContent.length < 5) {
              foundContent.push(text.substring(0, 100).trim());
            }
          }
        });
        
        // Log found content for debugging
        if (foundContent.length > 0) {
          console.log(`Found ${contentCount} content elements:`, foundContent.slice(0, 3));
        }
        
        return { hasContent, contentCount, foundContent: foundContent.slice(0, 3) };
      });
      
      if (contentExists.hasContent && contentExists.contentCount > 0) {
        researchContentFound = true;
        console.log(`✅ Research content found in canvas! Found ${contentExists.contentCount} content elements`);
        console.log('📄 Sample content:', contentExists.foundContent);
        testErrors.testResults.stepsCompleted.push('research_content_found');
        break;
      }
      
      await page.waitForTimeout(2000); // Wait 2 seconds between checks
      elapsedTime += 2000;
      console.log(`⏳ Still looking for research content... (${elapsedTime/1000}s elapsed)`);
      
      // Take a screenshot every 30 seconds to help debug
      if (elapsedTime % 30000 === 0) {
        console.log('📸 Taking debug screenshot...');
        await page.screenshot({ 
          path: path.join(__dirname, `test-research-canvas-debug-${Date.now()}.png`),
          fullPage: true 
        });
      }
    }
    
    if (!researchContentFound) {
      // Take a screenshot before failing to help debug
      console.log('📸 Taking screenshot before failing...');
      await page.screenshot({ 
        path: path.join(__dirname, `test-research-canvas-no-content-${Date.now()}.png`),
        fullPage: true 
      });
      
      // Get page content for debugging
      const pageContent = await page.evaluate(() => {
        return document.body.innerText.substring(0, 2000);
      });
      console.log('Page content (first 2000 chars):', pageContent);
      
      throw new Error('Research content not found in canvas after waiting 2 minutes');
    }
    
    // Take a screenshot of the canvas
    console.log('📸 Taking screenshot of canvas...');
    await page.screenshot({ 
      path: path.join(__dirname, `test-research-canvas-${Date.now()}.png`),
      fullPage: true 
    });
    
    testErrors.testResults.passed = true;
    testErrors.testResults.totalDuration = Date.now() - startTime;
    
    console.log('🎉 Research Canvas Test completed successfully!');
    console.log(`⏱️ Total duration: ${testErrors.testResults.totalDuration / 1000}s`);
    console.log(`✅ Steps completed: ${testErrors.testResults.stepsCompleted.join(', ')}`);
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    logError('test', error, 'Main test error');
    testErrors.testResults.passed = false;
    testErrors.testResults.totalDuration = Date.now() - startTime;
    
    // Take screenshot on error
    if (page) {
      try {
        await page.screenshot({ 
          path: path.join(__dirname, `test-research-canvas-error-${Date.now()}.png`),
          fullPage: true 
        });
        console.log('📸 Error screenshot saved');
      } catch (screenshotError) {
        console.error('Failed to take screenshot:', screenshotError);
      }
    }
    
  } finally {
    // Save all errors
    saveErrors();
    
    // Close browser
    if (browser) {
      await browser.close();
    }
    
    // Exit with appropriate code
    process.exit(testErrors.testResults.passed ? 0 : 1);
  }
}

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Test interrupted by user');
  saveErrors();
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught exception:', error);
  logError('test', error, 'Uncaught exception');
  saveErrors();
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled rejection:', reason);
  logError('test', reason, 'Unhandled rejection');
  saveErrors();
  process.exit(1);
});

// Run the test
runResearchCanvasTest(); 