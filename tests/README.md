# Test Suite Documentation

This folder contains automated tests for the SlidesMaker application. The tests are designed to verify different aspects of the presentation generation workflow.

## Test Files

### 1. `test-chat-response.js`
**Purpose**: Tests basic chat functionality and response generation
- **What it tests**: Chat input, message sending, and initial response detection
- **Success criteria**: Chat response is detected within timeout period
- **Duration**: ~30-60 seconds

### 2. `test-research.js`
**Purpose**: Tests research functionality
- **What it tests**: Research step detection, research completion
- **Success criteria**: Research step is detected and completed
- **Duration**: ~60-120 seconds

### 3. `test-presentation-generation.js`
**Purpose**: Tests full presentation generation workflow
- **What it tests**: Research → Structure → Presentation generation → Completion
- **Success criteria**: All steps are completed successfully
- **Duration**: ~120-300 seconds

### 4. `test-presentation-ppt-generation.js`
**Purpose**: Tests PPT file generation and download functionality
- **What it tests**: Full workflow + PPT generation + Download detection
- **Success criteria**: PPT generation is detected and download elements are found
- **Duration**: ~180-360 seconds

### 5. `test-chat-flow.js`
**Purpose**: Comprehensive end-to-end test (original test)
- **What it tests**: Complete workflow from chat to final presentation
- **Success criteria**: All steps completed successfully
- **Duration**: ~300-600 seconds

## Running Tests

### Prerequisites
- Node.js installed
- Puppeteer installed (`npm install puppeteer`)
- Application dependencies installed (`npm install`)

### Individual Test Execution
```bash
# Run chat response test
node tests/test-chat-response.js

# Run research test
node tests/test-research.js

# Run presentation generation test
node tests/test-presentation-generation.js

# Run PPT generation test
node tests/test-presentation-ppt-generation.js

# Run comprehensive test
node tests/test-chat-flow.js
```

### Test Output
Each test generates:
1. **Error logs**: JSON files containing test errors, server errors, browser errors, etc.
2. **Screenshots**: PNG files captured on test failures
3. **Console output**: Real-time progress and status updates

## Error Logging

All tests save detailed error information to JSON files in the `tests` folder:

- `test-{name}-errors-{timestamp}.json` - Test-specific errors
- `test-{name}-server-errors-{timestamp}.json` - Server errors and logs
- `test-{name}-error-{timestamp}.png` - Screenshots on failure

## Test Configuration

Each test uses the following configuration:
- **Base URL**: `http://localhost:3000`
- **Timeout**: 30 seconds for page loads
- **Wait Timeout**: 2 seconds for general waits
- **Max Wait Time**: 60 seconds for step detection
- **Check Interval**: 2 seconds for polling

## Server Management

Tests automatically:
1. Check if server is already running
2. Kill existing server processes if found
3. Start a fresh development server
4. Wait for server to be ready and healthy
5. Monitor server health during test execution
6. Clean up server processes after test completion

## Test Flow

1. **Server Setup**: Check, kill, start, and verify server
2. **Browser Launch**: Launch Puppeteer browser with error listeners
3. **Page Navigation**: Navigate to chat page
4. **Chat Interaction**: Find input, type message, click send
5. **Step Monitoring**: Monitor for specific workflow steps
6. **Error Handling**: Capture and log all errors
7. **Cleanup**: Close browser, kill server, save logs

## Troubleshooting

### Common Issues
1. **Server not starting**: Check if port 3000 is available
2. **Browser not launching**: Ensure Puppeteer is installed
3. **Tests timing out**: Increase timeout values in test configuration
4. **Authentication issues**: Tests bypass authentication (disabled)

### Debug Mode
Tests run in non-headless mode by default for debugging. To run headless:
```javascript
browser = await puppeteer.launch({
  headless: true, // Change to true for headless mode
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
  defaultViewport: { width: 1920, height: 1080 }
});
```

## Test Results

Tests exit with:
- **Exit code 0**: Test passed successfully
- **Exit code 1**: Test failed

Check the generated JSON files for detailed error information and screenshots for visual debugging. 