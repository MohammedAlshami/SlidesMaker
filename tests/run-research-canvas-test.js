const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Running Research Canvas Test...');
console.log('='.repeat(50));

const testProcess = spawn('node', ['test-research-canvas.js'], {
  cwd: __dirname,
  stdio: 'inherit'
});

testProcess.on('close', (code) => {
  if (code === 0) {
    console.log('✅ Research Canvas Test passed');
  } else {
    console.log(`❌ Research Canvas Test failed with exit code ${code}`);
  }
  process.exit(code);
});

testProcess.on('error', (error) => {
  console.error('💥 Error running Research Canvas Test:', error.message);
  process.exit(1);
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Test interrupted by user');
  testProcess.kill();
  process.exit(1);
}); 