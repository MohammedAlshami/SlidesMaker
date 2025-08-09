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
  testMessage: 'Create a 2-slide presentation about "The Future of AI in Business" for business professionals.',
  expectedSteps: [
    'chatbot',
    'research', 
    'structure',
    'generator',
    'end'
  ]
};

// Error logging
const testErrors = {
  timestamp: new Date().toISOString(),
  testName: 'Chat Flow Test',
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
    path.join(__dirname, `test-chat-flow-errors-${timestamp}.json`), 
    JSON.stringify(testErrors, null, 2)
  );
  
  // Save server errors
  fs.writeFileSync(
    path.join(__dirname, `test-chat-flow-server-errors-${timestamp}.json`), 
    JSON.stringify(serverErrors, null, 2)
  );
  
  console.log(`✅ Error logs saved: test-chat-flow-errors-${timestamp}.json, test-chat-flow-server-errors-${timestamp}.json`);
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
      // Windows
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
      // Unix/Linux/Mac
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
    let serverOutput = '';
    
    serverProcess.stdout.on('data', (data) => {
      const output = data.toString();
      serverOutput += output;
      console.log(`📡 Server: ${output.trim()}`);
      
      // Check if server is ready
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
    
    serverProcess.on('exit', (code) => {
      if (code !== 0) {
        console.error(`❌ Server exited with code ${code}`);
        logError('server', `Server exited with code ${code}`, 'Server process exit');
      }
    });
    
    // Timeout after 30 seconds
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

async function runChatFlowTest() {
  let browser;
  let page;
  let serverProcess;
  const startTime = Date.now();
  
  try {
    console.log('🚀 Starting Chat Flow Test...');
    
    // Check if server is already running
    console.log('🔍 Checking if server is already running...');
    const serverRunning = await isServerRunning();
    
    if (serverRunning) {
      console.log('⚠️ Server is already running, killing it...');
      await killServer();
      // Wait a bit for the process to be killed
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
      headless: false, // Set to true for production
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
            logError('server', `API Error ${response.status()}: ${responseText}`, response.url());
          }
        } catch (e) {
          // Ignore text parsing errors
        }
      }
    });
    
    console.log('📱 Navigating to chat page...');
    
    // Go directly to chat page (bypassing login)
    await page.goto(`${TEST_CONFIG.baseUrl}/chat`, {
      waitUntil: 'networkidle2',
      timeout: TEST_CONFIG.timeout
    });
    
    console.log('✅ Page loaded successfully');
    
    // Wait for the page to be fully loaded and authentication to complete
    await page.waitForTimeout(TEST_CONFIG.waitForTimeout);
    
    // Wait for authentication to complete (look for user email or auth completion)
    console.log('🔐 Waiting for authentication to complete...');
    let authCompleted = false;
    let authWaitTime = 0;
    const maxAuthWaitTime = 30000; // 30 seconds
    
    while (authWaitTime < maxAuthWaitTime && !authCompleted) {
      // Check if we're still on login page or if auth is complete
      const currentUrl = page.url();
      if (currentUrl.includes('/login')) {
        console.log('⏳ Still on login page, waiting for auto-login...');
        await page.waitForTimeout(2000);
        authWaitTime += 2000;
      } else {
        // Check for user email or other auth indicators
        const authIndicators = await page.$$eval('*', (elements) => {
          return elements.some(el => {
            const text = el.textContent?.toLowerCase() || '';
            return text.includes('@example.com') || 
                   text.includes('admin') ||
                   text.includes('welcome') ||
                   text.includes('hello');
          });
        });
        
        if (authIndicators) {
          authCompleted = true;
          console.log('✅ Authentication completed');
          break;
        }
        
        await page.waitForTimeout(2000);
        authWaitTime += 2000;
        console.log(`⏳ Still waiting for auth... (${authWaitTime/1000}s elapsed)`);
      }
    }
    
    if (!authCompleted) {
      throw new Error('Authentication did not complete within timeout period');
    }
    
    // Check if we're on the right page
    const pageTitle = await page.title();
    console.log(`📄 Page title: ${pageTitle}`);
    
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
    
    // Wait for initial response
    console.log('⏳ Waiting for initial response...');
    await page.waitForTimeout(3000);
    
    // Monitor for research step
    console.log('🔬 Monitoring for research step...');
    let researchFound = false;
    let maxWaitTime = 60000; // 60 seconds
    let elapsedTime = 0;
    const checkInterval = 2000; // Check every 2 seconds
    
    while (elapsedTime < maxWaitTime && !researchFound) {
      // Check if server is still running
      const serverStillRunning = await isServerRunning();
      if (!serverStillRunning) {
        throw new Error('Server crashed during test execution');
      }
      
      // Look for research indicators
      const researchIndicators = await page.$$eval('*', (elements) => {
        return elements.some(el => {
          const text = el.textContent?.toLowerCase() || '';
          return text.includes('research') || 
                 text.includes('searching') || 
                 text.includes('analyzing') ||
                 text.includes('web search') ||
                 text.includes('finding sources');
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
            return text.includes('error') || 
                   text.includes('failed') || 
                   text.includes('unauthorized') ||
                   text.includes('not found');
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
    
    // Monitor for structure generation
    console.log('🏗️ Monitoring for structure generation...');
    let structureFound = false;
    elapsedTime = 0;
    
    while (elapsedTime < maxWaitTime && !structureFound) {
      // Check if server is still running
      const serverStillRunning = await isServerRunning();
      if (!serverStillRunning) {
        throw new Error('Server crashed during structure generation');
      }
      
      const structureIndicators = await page.$$eval('*', (elements) => {
        return elements.some(el => {
          const text = el.textContent?.toLowerCase() || '';
          return text.includes('structure') || 
                 text.includes('template') || 
                 text.includes('slide') ||
                 text.includes('generating') ||
                 text.includes('planning');
        });
      });
      
      if (structureIndicators) {
        structureFound = true;
        console.log('✅ Structure generation detected!');
        testErrors.testResults.stepsCompleted.push('structure');
        break;
      }
      
      await page.waitForTimeout(checkInterval);
      elapsedTime += checkInterval;
      console.log(`⏳ Still waiting for structure generation... (${elapsedTime/1000}s elapsed)`);
    }
    
    if (!structureFound) {
      throw new Error('Structure generation not detected within timeout period');
    }
    
    // Monitor for presentation generation
    console.log('📊 Monitoring for presentation generation...');
    let generationFound = false;
    elapsedTime = 0;
    
    while (elapsedTime < maxWaitTime && !generationFound) {
      // Check if server is still running
      const serverStillRunning = await isServerRunning();
      if (!serverStillRunning) {
        throw new Error('Server crashed during presentation generation');
      }
      
      const generationIndicators = await page.$$eval('*', (elements) => {
        return elements.some(el => {
          const text = el.textContent?.toLowerCase() || '';
          return text.includes('presentation') || 
                 text.includes('generating') || 
                 text.includes('creating') ||
                 text.includes('finalizing') ||
                 text.includes('download');
        });
      });
      
      if (generationIndicators) {
        generationFound = true;
        console.log('✅ Presentation generation detected!');
        testErrors.testResults.stepsCompleted.push('generator');
        break;
      }
      
      await page.waitForTimeout(checkInterval);
      elapsedTime += checkInterval;
      console.log(`⏳ Still waiting for presentation generation... (${elapsedTime/1000}s elapsed)`);
    }
    
    if (!generationFound) {
      throw new Error('Presentation generation not detected within timeout period');
    }
    
    // Wait for completion
    console.log('⏳ Waiting for completion...');
    await page.waitForTimeout(10000);
    
    // Check for completion indicators
    const completionIndicators = await page.$$eval('*', (elements) => {
      return elements.some(el => {
        const text = el.textContent?.toLowerCase() || '';
        return text.includes('complete') || 
               text.includes('ready') || 
               text.includes('finished') ||
               text.includes('done') ||
               text.includes('success');
      });
    });
    
    if (completionIndicators) {
      console.log('✅ Completion detected!');
      testErrors.testResults.stepsCompleted.push('end');
    }
    
    // Test completed successfully
    testErrors.testResults.passed = true;
    testErrors.testResults.totalDuration = Date.now() - startTime;
    
    console.log('🎉 Test completed successfully!');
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
          path: path.join(__dirname, `test-chat-flow-error-${Date.now()}.png`),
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
runChatFlowTest(); 