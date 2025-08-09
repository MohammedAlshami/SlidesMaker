const { spawn } = require('child_process');
const path = require('path');

const tests = [
  'test-chat-response.js',
  'test-research.js', 
  'test-research-canvas.js',
  'test-presentation-generation.js',
  'test-presentation-ppt-generation.js',
  'test-chat-flow.js',
  'test-search-chat.js'
];

const results = [];

async function runTest(testFile) {
  return new Promise((resolve) => {
    console.log(`\n🚀 Running ${testFile}...`);
    console.log('='.repeat(50));
    
    const testProcess = spawn('node', [testFile], {
      cwd: __dirname,
      stdio: 'inherit'
    });
    
    testProcess.on('close', (code) => {
      const result = {
        test: testFile,
        passed: code === 0,
        exitCode: code
      };
      
      results.push(result);
      
      if (code === 0) {
        console.log(`✅ ${testFile} passed`);
      } else {
        console.log(`❌ ${testFile} failed with exit code ${code}`);
      }
      
      resolve(result);
    });
    
    testProcess.on('error', (error) => {
      console.error(`💥 Error running ${testFile}:`, error.message);
      results.push({
        test: testFile,
        passed: false,
        error: error.message
      });
      resolve();
    });
  });
}

async function runAllTests() {
  console.log('🎯 Starting all tests...');
  console.log(`📁 Test directory: ${__dirname}`);
  console.log(`📋 Tests to run: ${tests.length}`);
  
  const startTime = Date.now();
  
  for (const test of tests) {
    await runTest(test);
    
    // Wait a bit between tests
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  const totalDuration = Date.now() - startTime;
  
  // Print summary
  console.log('\n' + '='.repeat(50));
  console.log('📊 TEST SUMMARY');
  console.log('='.repeat(50));
  
  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;
  
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`⏱️ Total duration: ${(totalDuration / 1000).toFixed(1)}s`);
  
  results.forEach(result => {
    const status = result.passed ? '✅' : '❌';
    console.log(`${status} ${result.test}`);
  });
  
  console.log('\n📁 Check the tests folder for detailed error logs and screenshots');
  
  // Exit with appropriate code
  process.exit(failed > 0 ? 1 : 0);
}

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Tests interrupted by user');
  process.exit(1);
});

// Run all tests
runAllTests(); 