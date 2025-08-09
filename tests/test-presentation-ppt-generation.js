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
  testName: 'Presentation PPT Generation Test'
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
    path.join(__dirname, `test-presentation-ppt-generation-errors-${timestamp}.json`), 
    JSON.stringify(testErrors, null, 2)
  );
  
  // Save server errors
  fs.writeFileSync(
    path.join(__dirname, `test-presentation-ppt-generation-server-errors-${timestamp}.json`), 
    JSON.stringify(serverErrors, null, 2)
  );
  
  console.log(`✅ Error logs saved: test-presentation-ppt-generation-errors-${timestamp}.json, test-presentation-ppt-generation-server-errors-${timestamp}.json`);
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

async function runPresentationPPTGenerationTest() {
  let browser;
  let page;
  let serverProcess;
  const startTime = Date.now();
  
  try {
    console.log('🚀 Starting Presentation PPT Generation Test...');
    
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
    
    // Monitor for research step (required before PPT generation)
    console.log('🔬 Monitoring for research step...');
    let researchFound = false;
    let maxWaitTime = 60000; // 60 seconds
    let elapsedTime = 0;
    const checkInterval = 2000; // Check every 2 seconds
    
    while (elapsedTime < maxWaitTime && !researchFound) {
      const serverStillRunning = await isServerRunning();
      if (!serverStillRunning) {
        throw new Error('Server crashed during test execution');
      }
      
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
                 text.includes('download') ||
                 text.includes('slides') ||
                 text.includes('content');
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
    
    // Monitor for PPT generation specifically
    console.log('📄 Monitoring for PPT generation...');
    let pptGenerationFound = false;
    elapsedTime = 0;
    
    while (elapsedTime < maxWaitTime && !pptGenerationFound) {
      const serverStillRunning = await isServerRunning();
      if (!serverStillRunning) {
        throw new Error('Server crashed during PPT generation');
      }
      
      const pptIndicators = await page.$$eval('*', (elements) => {
        return elements.some(el => {
          const text = el.textContent?.toLowerCase() || '';
          return text.includes('ppt') || 
                 text.includes('powerpoint') || 
                 text.includes('pptx') ||
                 text.includes('download') ||
                 text.includes('file') ||
                 text.includes('export') ||
                 text.includes('generating ppt') ||
                 text.includes('creating powerpoint');
        });
      });
      
      if (pptIndicators) {
        pptGenerationFound = true;
        console.log('✅ PPT generation detected!');
        testErrors.testResults.stepsCompleted.push('ppt_generation');
        break;
      }
      
      await page.waitForTimeout(checkInterval);
      elapsedTime += checkInterval;
      console.log(`⏳ Still waiting for PPT generation... (${elapsedTime/1000}s elapsed)`);
    }
    
    if (!pptGenerationFound) {
      throw new Error('PPT generation not detected within timeout period');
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
               text.includes('success') ||
               text.includes('presentation ready') ||
               text.includes('download ready') ||
               text.includes('file ready');
      });
    });
    
    if (completionIndicators) {
      console.log('✅ Completion detected!');
      testErrors.testResults.stepsCompleted.push('end');
    }
    
    // Check for download link or button
    console.log('🔍 Looking for download link or button...');
    const downloadElements = await page.$$eval('*', (elements) => {
      return elements
        .filter(el => {
          const text = el.textContent?.toLowerCase() || '';
          const href = el.href || '';
          return text.includes('download') || 
                 text.includes('ppt') || 
                 text.includes('powerpoint') ||
                 text.includes('pptx') ||
                 href.includes('.pptx') ||
                 href.includes('download');
        })
        .map(el => ({
          tagName: el.tagName,
          text: el.textContent,
          href: el.href || ''
        }));
    });
    
    if (downloadElements.length > 0) {
      console.log('✅ Download elements found:', downloadElements);
      testErrors.testResults.stepsCompleted.push('download_ready');
    }
    
    testErrors.testResults.passed = true;
    testErrors.testResults.totalDuration = Date.now() - startTime;
    
    console.log('🎉 Presentation PPT Generation Test completed successfully!');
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
          path: path.join(__dirname, `test-presentation-ppt-generation-error-${Date.now()}.png`),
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
runPresentationPPTGenerationTest(); 