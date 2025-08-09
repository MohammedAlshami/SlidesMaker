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
  testSessions: [
    {
      title: 'AI in Business Research',
      message: 'Research the impact of AI on business operations and productivity'
    },
    {
      title: 'Climate Change Research',
      message: 'Research the effects of climate change on global economies'
    },
    {
      title: 'Marketing Strategy Research',
      message: 'Research effective digital marketing strategies for small businesses'
    }
  ]
};

// Error logging
const testErrors = {
  timestamp: new Date().toISOString(),
  testName: 'Search Chat Test',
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
    path.join(__dirname, `test-search-chat-errors-${timestamp}.json`), 
    JSON.stringify(testErrors, null, 2)
  );
  
  // Save server errors
  fs.writeFileSync(
    path.join(__dirname, `test-search-chat-server-errors-${timestamp}.json`), 
    JSON.stringify(serverErrors, null, 2)
  );
  
  console.log(`✅ Error logs saved: test-search-chat-errors-${timestamp}.json, test-search-chat-server-errors-${timestamp}.json`);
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

// Function to kill server
const killServer = async () => {
  return new Promise((resolve) => {
    exec('npx kill-port 3000', (error) => {
      if (error) {
        console.log('⚠️ No server running on port 3000');
      } else {
        console.log('✅ Killed server on port 3000');
      }
      resolve();
    });
  });
};

// Function to start server
const startServer = () => {
  return new Promise((resolve, reject) => {
    console.log('🚀 Starting development server...');
    
    const serverProcess = spawn('npm', ['run', 'dev'], {
      cwd: process.cwd(),
      stdio: ['pipe', 'pipe', 'pipe'],
      shell: true
    });
    
    let serverReady = false;
    const timeout = setTimeout(() => {
      if (!serverReady) {
        serverProcess.kill();
        reject(new Error('Server startup timeout'));
      }
    }, 30000);
    
    serverProcess.stdout.on('data', (data) => {
      const output = data.toString();
      console.log(`📡 Server: ${output.trim()}`);
      
      if (output.includes('Ready') || output.includes('Local:') || output.includes('localhost:3000')) {
        serverReady = true;
        clearTimeout(timeout);
        console.log('✅ Server is ready');
        resolve(serverProcess);
      }
    });
    
    serverProcess.stderr.on('data', (data) => {
      const output = data.toString();
      console.log(`⚠️ Server Error: ${output.trim()}`);
      serverErrors.logs.push({
        timestamp: new Date().toISOString(),
        type: 'stderr',
        message: output.trim()
      });
    });
    
    serverProcess.on('error', (error) => {
      logError('server', error, 'Server startup error');
      reject(error);
    });
    
    serverProcess.on('exit', (code) => {
      if (code !== 0) {
        logError('server', `Server exited with code ${code}`, 'Server exit');
      }
    });
  });
};

// Function to check server health
const checkServerHealth = async () => {
  return new Promise((resolve) => {
    http.get(`${TEST_CONFIG.baseUrl}/api/test-db`, (res) => {
      resolve(res.statusCode === 200);
    }).on('error', () => {
      resolve(false);
    });
  });
};

// Function to create test sessions
const createTestSessions = async (page) => {
  console.log('📝 Creating test sessions...');
  
  for (const session of TEST_CONFIG.testSessions) {
    console.log(`Creating session: ${session.title}`);
    
    // Find chat input
    const chatInput = await page.$('textarea, input[type="text"], [contenteditable="true"]');
    if (!chatInput) {
      throw new Error('Chat input not found');
    }
    
    // Clear input and type message
    await chatInput.click();
    await page.keyboard.down('Control');
    await page.keyboard.press('KeyA');
    await page.keyboard.up('Control');
    await chatInput.type(session.message);
    
    // Find and click send button
    let sendButton = await page.$('button[type="submit"]');
    if (!sendButton) {
      sendButton = await page.evaluateHandle(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        return buttons.find(button => {
          const text = button.textContent?.toLowerCase() || '';
          return text.includes('send') || text.includes('submit');
        });
      });
    }
    
    if (!sendButton || (await sendButton.evaluate(el => el)) === null) {
      throw new Error('Send button not found');
    }
    
    await sendButton.click();
    
    // Wait for initial response
    await page.waitForTimeout(3000);
    
    // Wait for research to complete (look for research completion indicators)
    console.log(`⏳ Waiting for research to complete for: ${session.title}`);
    let researchCompleted = false;
    let maxWaitTime = 60000; // 60 seconds
    let elapsedTime = 0;
    const checkInterval = 2000; // Check every 2 seconds
    
    while (elapsedTime < maxWaitTime && !researchCompleted) {
      // Check for research completion indicators
      const researchIndicators = await page.$$eval('*', (elements) => {
        return elements.some(el => {
          const text = el.textContent?.toLowerCase() || '';
          return text.includes('research complete') || 
                 text.includes('research findings') ||
                 text.includes('research summary') ||
                 text.includes('research results') ||
                 text.includes('research completed');
        });
      });
      
      if (researchIndicators) {
        researchCompleted = true;
        console.log(`✅ Research completed for: ${session.title}`);
        break;
      }
      
      await page.waitForTimeout(checkInterval);
      elapsedTime += checkInterval;
      console.log(`⏳ Still waiting for research... (${elapsedTime/1000}s elapsed)`);
    }
    
    if (!researchCompleted) {
      console.log(`⚠️ Research may not have completed for: ${session.title}, continuing...`);
    }
    
    // Wait a bit before next session
    await page.waitForTimeout(2000);
  }
  
  console.log('✅ Test sessions created');
};

// Function to test search functionality
const testSearchFunctionality = async (page) => {
  console.log('🔍 Testing search functionality...');
  
  // Test 1: Open search modal via button
  console.log('Testing search modal via button...');
  const searchButton = await page.$('button[title*="Search"], button:has-text("Search Chats"), button:has-text("Search")');
  if (!searchButton) {
    throw new Error('Search button not found');
  }
  
  await searchButton.click();
  await page.waitForTimeout(1000);
  
  // Check if modal is visible
  const modal = await page.$('[class*="fixed inset-0 z-50"], [class*="fixed inset-0"]');
  if (!modal) {
    throw new Error('Search modal not found after clicking search button');
  }
  
  console.log('✅ Search modal opened via button');
  
  // Test 2: Close modal and reopen via keyboard shortcut
  console.log('Testing keyboard shortcut...');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  
  // Press Ctrl+K to open search
  await page.keyboard.down('Control');
  await page.keyboard.press('KeyK');
  await page.keyboard.up('Control');
  await page.waitForTimeout(1000);
  
  // Check if modal is visible again
  const modalAfterShortcut = await page.$('[class*="fixed inset-0 z-50"], [class*="fixed inset-0"]');
  if (!modalAfterShortcut) {
    throw new Error('Search modal not found after keyboard shortcut');
  }
  
  console.log('✅ Search modal opened via keyboard shortcut');
  
  // Test 3: Search functionality
  console.log('Testing search input...');
  const searchInput = await page.$('input[placeholder*="Search"]');
  if (!searchInput) {
    throw new Error('Search input not found');
  }
  
  // Type search query
  await searchInput.click();
  await searchInput.type('Research');
  await page.waitForTimeout(1000);
  
  // Check if results are filtered
  const results = await page.$$('[class*="cursor-pointer hover:border-blue-300"]');
  if (results.length === 0) {
    throw new Error('No search results found');
  }
  
  console.log(`✅ Found ${results.length} search results`);
  
  // Test 4: Click on a search result
  console.log('Testing search result selection...');
  await results[0].click();
  await page.waitForTimeout(1000);
  
  // Check if modal closed and session loaded
  const modalAfterClick = await page.$('[class*="fixed inset-0 z-50"], [class*="fixed inset-0"]');
  if (modalAfterClick) {
    throw new Error('Search modal did not close after selecting result');
  }
  
  console.log('✅ Search result selection works');
  
  // Test 5: Search with no results
  console.log('Testing search with no results...');
  await page.keyboard.down('Control');
  await page.keyboard.press('KeyK');
  await page.keyboard.up('Control');
  await page.waitForTimeout(1000);
  
  const searchInput2 = await page.$('input[placeholder*="Search"]');
  await searchInput2.click();
  await searchInput2.type('NonExistentSession12345');
  await page.waitForTimeout(1000);
  
  // Check for "no results" message
  const noResults = await page.$('text="No chats found matching your search"');
  if (!noResults) {
    throw new Error('No results message not shown for non-existent search');
  }
  
  console.log('✅ No results handling works');
  
  // Close modal
  await page.keyboard.press('Escape');
  
  console.log('✅ All search functionality tests passed');
};

async function runSearchChatTest() {
  let browser;
  let page;
  let serverProcess;
  const startTime = Date.now();
  
  try {
    console.log('🚀 Starting Search Chat Test...');
    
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
    
    console.log('📱 Navigating to chat page...');
    
    // Go to chat page
    await page.goto(`${TEST_CONFIG.baseUrl}/chat`, {
      waitUntil: 'networkidle2',
      timeout: TEST_CONFIG.timeout
    });
    
    console.log('✅ Page loaded successfully');
    
    // Wait for authentication to complete and page to be fully loaded
    console.log('🔐 Waiting for authentication to complete...');
    await page.waitForTimeout(3000);
    
    // Wait for chat input to be available
    console.log('🔍 Waiting for chat input to be available...');
    await page.waitForSelector('textarea, input[type="text"], [contenteditable="true"]', { timeout: 10000 });
    
    // Wait a bit more for any async operations
    await page.waitForTimeout(2000);
    
    // Create test sessions
    await createTestSessions(page);
    
    // Test search functionality
    await testSearchFunctionality(page);
    
    // Mark test as successful
    testErrors.testResults.passed = true;
    testErrors.testResults.stepsCompleted = [
      'Server started successfully',
      'Page loaded and authenticated',
      'Test sessions created',
      'Search modal opened via button',
      'Search modal opened via keyboard shortcut',
      'Search functionality tested',
      'Search result selection tested',
      'No results handling tested'
    ];
    testErrors.testResults.totalDuration = Date.now() - startTime;
    
    console.log('✅ Search Chat Test completed successfully!');
    
  } catch (error) {
    logError('test', error, 'Main test error');
    testErrors.testResults.passed = false;
    testErrors.testResults.totalDuration = Date.now() - startTime;
    
    console.error('❌ Search Chat Test failed:', error.message);
  } finally {
    // Cleanup
    if (browser) {
      await browser.close();
      console.log('🔒 Browser closed');
    }
    
    if (serverProcess) {
      serverProcess.kill();
      console.log('🔒 Server process killed');
    }
    
    // Save error logs
    saveErrors();
    
    // Exit with appropriate code
    process.exit(testErrors.testResults.passed ? 0 : 1);
  }
}

// Run the test
if (require.main === module) {
  runSearchChatTest();
}

module.exports = { runSearchChatTest };
