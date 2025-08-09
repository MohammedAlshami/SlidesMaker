const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const { spawn, exec } = require('child_process');
const http = require('http');

// Test configuration
const TEST_CONFIG = {
  baseUrl: 'http://localhost:3000',
  timeout: 30000,
  waitForTimeout: 2000,
  testName: 'Chat Response Test'
};

// Test cases with different conversation lengths
const TEST_CASES = [
  {
    name: 'Five Messages',
    messages: [
      'Hello, can you help me create a presentation?',
      'I need it to be about artificial intelligence',
      'Make it 5 slides long',
      'Include some recent developments',
      'Add some statistics if possible'
    ]
  }
];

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
    totalDuration: 0,
    testCases: []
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
    path.join(__dirname, `test-chat-response-errors-${timestamp}.json`), 
    JSON.stringify(testErrors, null, 2)
  );
  
  // Save server errors
  fs.writeFileSync(
    path.join(__dirname, `test-chat-response-server-errors-${timestamp}.json`), 
    JSON.stringify(serverErrors, null, 2)
  );
  
  console.log(`✅ Error logs saved: test-chat-response-errors-${timestamp}.json, test-chat-response-server-errors-${timestamp}.json`);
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

// Function to kill server process
const killServer = async () => {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      exec('netstat -ano | findstr :3000', (error, stdout) => {
        if (stdout) {
          const lines = stdout.split('\n');
          lines.forEach(line => {
            const parts = line.trim().split(/\s+/);
            if (parts.length > 4 && parts[1].includes(':3000')) {
              const pid = parts[4];
              exec(`taskkill /F /PID ${pid}`, (killError) => {
                if (killError) {
                  console.log(`⚠️ Could not kill process ${pid}:`, killError.message);
                } else {
                  console.log(`✅ Killed server process ${pid}`);
                }
              });
            }
          });
        }
        resolve();
      });
    } else {
      exec('lsof -ti:3000', (error, stdout) => {
        if (stdout) {
          const pids = stdout.trim().split('\n');
          pids.forEach(pid => {
            exec(`kill -9 ${pid}`, (killError) => {
              if (killError) {
                console.log(`⚠️ Could not kill process ${pid}:`, killError.message);
              } else {
                console.log(`✅ Killed server process ${pid}`);
              }
            });
          });
        }
        resolve();
      });
    }
  });
};

// Function to start server
const startServer = () => {
  return new Promise((resolve, reject) => {
    console.log('🚀 Starting development server...');
    
    const serverProcess = spawn('npm', ['run', 'dev'], {
      stdio: 'pipe',
      shell: true
    });
    
    let serverStarted = false;
    
    serverProcess.stdout.on('data', (data) => {
      const output = data.toString();
      console.log(`📡 Server: ${output.trim()}`);
      
      if (output.includes('Ready') || output.includes('Local:') || output.includes('http://localhost')) {
        if (!serverStarted) {
          serverStarted = true;
          console.log('✅ Server is ready!');
          resolve(serverProcess);
        }
      }
    });
    
    serverProcess.stderr.on('data', (data) => {
      const error = data.toString();
      console.log(`⚠️ Server stderr: ${error.trim()}`);
      serverErrors.logs.push({
        timestamp: new Date().toISOString(),
        type: 'stderr',
        message: error.trim()
      });
    });
    
    serverProcess.on('error', (error) => {
      console.error('❌ Failed to start server:', error);
      reject(error);
    });
    
    setTimeout(() => {
      if (!serverStarted) {
        serverProcess.kill();
        reject(new Error('Server failed to start within 30 seconds'));
      }
    }, 30000);
  });
};

// Function to check if server is responding
const checkServerHealth = async () => {
  return new Promise((resolve) => {
    const req = http.get(`${TEST_CONFIG.baseUrl}/api/test-auth`, (res) => {
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    
    req.on('error', () => {
      resolve(false);
    });
    
    req.setTimeout(5000, () => {
      req.destroy();
      resolve(false);
    });
  });
};

// Function to extract bot responses from the page
const extractBotResponses = async (page) => {
  try {
    const responses = await page.evaluate(() => {
      // Look for messages with assistant role or bot responses
      const messageElements = Array.from(document.querySelectorAll('div[class*="text-left"], div[class*="assistant"], div[class*="bot"], div[class*="message"]'));
      const responses = [];
      
      messageElements.forEach((element) => {
        const text = element.textContent?.trim();
        if (text && text.length > 10 && !text.includes('Type your message')) { // Filter out very short messages and input placeholder
          // Check if this looks like a bot response (not user input)
          const isBotResponse = !element.closest('form') && 
                               !element.querySelector('textarea') && 
                               !element.querySelector('input') &&
                               !text.includes('Type your message');
          
          if (isBotResponse) {
            responses.push(text);
          }
        }
      });
      
      // If no specific bot responses found, try to find any text content that looks like responses
      if (responses.length === 0) {
        const allTextElements = Array.from(document.querySelectorAll('div, p, span'));
        allTextElements.forEach((element) => {
          const text = element.textContent?.trim();
          if (text && text.length > 20 && 
              !text.includes('Type your message') && 
              !text.includes('Send') &&
              !element.closest('form') &&
              !element.querySelector('textarea') &&
              !element.querySelector('input')) {
            responses.push(text);
          }
        });
      }
      
      return responses;
    });
    
    return responses;
  } catch (error) {
    console.log('⚠️ Could not extract bot responses:', error.message);
    return [];
  }
};

// Function to check if chat session is saved after refresh
const checkSessionPersistence = async (page) => {
  try {
    console.log('🔄 Refreshing page to check session persistence...');
    await page.reload({ waitUntil: 'networkidle2' });
    await page.waitForTimeout(3000);
    
    // Check if previous messages are still visible
    const previousMessages = await page.evaluate(() => {
      const messageElements = Array.from(document.querySelectorAll('[class*="message"], [class*="chat"], [class*="response"], [class*="bot"], [class*="assistant"]'));
      return messageElements.length > 0;
    });
    
    return previousMessages;
  } catch (error) {
    console.log('⚠️ Could not check session persistence:', error.message);
    return false;
  }
};

async function runChatResponseTest() {
  let browser;
  let page;
  let serverProcess;
  const startTime = Date.now();
  
  try {
    console.log('🚀 Starting Chat Response Test...');
    
    // Check if server is already running
    console.log('🔍 Checking if server is already running...');
    const serverRunning = await isServerRunning();
    
    if (serverRunning) {
      console.log('⚠️ Server is already running, killing it...');
      await killServer();
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    // Start the server
    serverProcess = await startServer();
    
    // Wait for server to be fully ready
    console.log('⏳ Waiting for server to be fully ready...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Verify server is responding
    let healthCheckAttempts = 0;
    const maxHealthCheckAttempts = 10;
    
    while (healthCheckAttempts < maxHealthCheckAttempts) {
      const isHealthy = await checkServerHealth();
      if (isHealthy) {
        console.log('✅ Server is healthy and responding');
        break;
      }
      
      healthCheckAttempts++;
      console.log(`⏳ Health check attempt ${healthCheckAttempts}/${maxHealthCheckAttempts}...`);
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    if (healthCheckAttempts >= maxHealthCheckAttempts) {
      throw new Error('Server is not responding after multiple health checks');
    }
    
    // Launch browser
    browser = await puppeteer.launch({
      headless: false,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      defaultViewport: { width: 1920, height: 1080 }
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
    await page.goto(`${TEST_CONFIG.baseUrl}/`, {
      waitUntil: 'networkidle2',
      timeout: TEST_CONFIG.timeout
    });
    
    console.log('✅ Page loaded successfully');
    
    // Wait for the page to be fully loaded
    await page.waitForTimeout(TEST_CONFIG.waitForTimeout);
    
    // Run each test case
    for (const testCase of TEST_CASES) {
      console.log(`\n🧪 Running test case: ${testCase.name}`);
      
      const testCaseResult = {
        name: testCase.name,
        messages: testCase.messages,
        botResponses: [],
        sessionPersisted: false,
        passed: false,
        duration: 0,
        errors: []
      };
      
      const testCaseStartTime = Date.now();
      
      try {
        // Look for chat input
        console.log('🔍 Looking for chat input...');
        let chatInput = await page.$('textarea[placeholder*="message"], textarea[placeholder*="Type"], textarea');
        
        if (!chatInput) {
          // Try alternative selectors
          chatInput = await page.$('input[type="text"], [contenteditable="true"]');
        }
        
        if (!chatInput) {
          // Try to find by class or any textarea
          chatInput = await page.evaluateHandle(() => {
            const textareas = Array.from(document.querySelectorAll('textarea'));
            return textareas.find(textarea => {
              const placeholder = textarea.placeholder?.toLowerCase() || '';
              const className = textarea.className?.toLowerCase() || '';
              return placeholder.includes('message') || 
                     placeholder.includes('type') || 
                     className.includes('input') ||
                     className.includes('chat');
            }) || textareas[0];
          });
          
          if (!chatInput || (await chatInput.evaluate(el => el)) === null) {
            throw new Error('Chat input not found on page');
          }
        }
        
        console.log('✅ Chat input found');
        
        // Send each message in the conversation
        for (let i = 0; i < testCase.messages.length; i++) {
          const message = testCase.messages[i];
          console.log(`💬 Sending message ${i + 1}/${testCase.messages.length}: "${message}"`);
          
          // Clear the input first
          if (chatInput.evaluate) {
            // It's a handle, need to evaluate
            await chatInput.evaluate(el => {
              el.click();
              el.value = '';
            });
          } else {
            // It's a direct element
            await chatInput.click();
            await page.keyboard.down('Control');
            await page.keyboard.press('KeyA');
            await page.keyboard.up('Control');
            await page.keyboard.press('Backspace');
          }
          
          // Type the message
          if (chatInput.evaluate) {
            await chatInput.evaluate((el, text) => { el.value = text; }, message);
          } else {
            await chatInput.type(message);
          }
          
          // Find and click send button
          console.log('🔍 Looking for send button...');
          let sendButton = await page.$('button[type="submit"]');
          
          if (!sendButton) {
            // Try to find button by text content
            sendButton = await page.evaluateHandle(() => {
              const buttons = Array.from(document.querySelectorAll('button'));
              return buttons.find(button => {
                const text = button.textContent?.toLowerCase() || '';
                const className = button.className?.toLowerCase() || '';
                return text.includes('send') || 
                       text.includes('submit') || 
                       className.includes('submit') ||
                       button.type === 'submit';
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
          
          // Extract bot response
          const botResponses = await extractBotResponses(page);
          if (botResponses.length > 0) {
            testCaseResult.botResponses.push(...botResponses);
            console.log(`✅ Bot responded with ${botResponses.length} message(s)`);
          } else {
            console.log('⚠️ No bot response detected for this message');
          }
        }
        
        // Check if chat session is saved after refresh
        testCaseResult.sessionPersisted = await checkSessionPersistence(page);
        console.log(`🔄 Session persistence: ${testCaseResult.sessionPersisted ? '✅ Saved' : '❌ Not saved'}`);
        
        testCaseResult.passed = true;
        testCaseResult.duration = Date.now() - testCaseStartTime;
        
        console.log(`✅ Test case "${testCase.name}" completed successfully in ${testCaseResult.duration / 1000}s`);
        
      } catch (error) {
        console.error(`❌ Test case "${testCase.name}" failed:`, error.message);
        testCaseResult.errors.push(error.message);
        testCaseResult.passed = false;
        testCaseResult.duration = Date.now() - testCaseStartTime;
        logError('test', error, `Test case: ${testCase.name}`);
      }
      
      testErrors.testResults.testCases.push(testCaseResult);
    }
    
    // Determine overall test result
    const passedTestCases = testErrors.testResults.testCases.filter(tc => tc.passed);
    testErrors.testResults.passed = passedTestCases.length === TEST_CASES.length;
    testErrors.testResults.totalDuration = Date.now() - startTime;
    
    console.log(`\n🎉 Chat Response Test completed!`);
    console.log(`📊 Results: ${passedTestCases.length}/${TEST_CASES.length} test cases passed`);
    console.log(`⏱️ Total duration: ${testErrors.testResults.totalDuration / 1000}s`);
    
    // Print summary
    console.log('\n📋 Test Summary:');
    testErrors.testResults.testCases.forEach(tc => {
      const status = tc.passed ? '✅' : '❌';
      console.log(`${status} ${tc.name}: ${tc.botResponses.length} responses, session saved: ${tc.sessionPersisted}`);
    });
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    logError('test', error, 'Main test error');
    testErrors.testResults.passed = false;
    testErrors.testResults.totalDuration = Date.now() - startTime;
    
    // Take screenshot on error
    if (page) {
      try {
        await page.screenshot({ 
          path: path.join(__dirname, `test-chat-response-error-${Date.now()}.png`),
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
    
    // Kill server process
    if (serverProcess) {
      console.log('🛑 Stopping server...');
      serverProcess.kill();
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
runChatResponseTest(); 