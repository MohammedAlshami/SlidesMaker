#!/usr/bin/env python3
"""
Script to run chat tests and save results to JSON format
"""

import json
import sys
import os
from datetime import datetime
from pathlib import Path

def run_chat_tests_with_json():
    """Run chat tests and save results to JSON file"""
    
    # Create results directory if it doesn't exist
    results_dir = Path("test_results")
    results_dir.mkdir(exist_ok=True)
    
    # Generate timestamp for filename
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    results_file = results_dir / f"chat_test_results_{timestamp}.json"
    
    # Run pytest with JSON reporting for chat tests only
    import pytest
    
    # Configure pytest to output JSON for chat tests only
    pytest_args = [
        "tests/test_chatbot_agent.py",
        "-v",
        "--json-report",
        f"--json-report-file={results_file}",
        "--json-report-indent=2"
    ]
    
    print(f"Running chat tests and saving results to: {results_file}")
    print("=" * 60)
    
    # Run the tests
    exit_code = pytest.main(pytest_args)
    
    # Read and enhance the JSON results
    if results_file.exists():
        with open(results_file, 'r', encoding='utf-8') as f:
            results = json.load(f)
        
        # Add additional metadata
        results['test_suite'] = 'SlidesMaker Chat Tests'
        results['timestamp'] = datetime.now().isoformat()
        results['test_type'] = 'chat_tests'
        
        # Create a simplified summary
        tests = results.get('tests', [])
        results['summary'] = {
            'total_tests': len(tests),
            'passed': len([t for t in tests if t.get('outcome') == 'passed']),
            'failed': len([t for t in tests if t.get('outcome') == 'failed']),
            'skipped': len([t for t in tests if t.get('outcome') == 'skipped']),
            'errors': len([t for t in tests if t.get('outcome') == 'error'])
        }
        
        # Calculate success rate
        total = results['summary']['total_tests']
        if total > 0:
            results['summary']['success_rate'] = (results['summary']['passed'] / total) * 100
        else:
            results['summary']['success_rate'] = 0
        
        # Add test details
        results['test_details'] = []
        for test in tests:
            test_detail = {
                'name': test.get('nodeid', ''),
                'outcome': test.get('outcome', ''),
                'duration': test.get('call', {}).get('duration', 0),
                'passed': test.get('outcome') == 'passed',
                'failed': test.get('outcome') == 'failed'
            }
            results['test_details'].append(test_detail)
        
        # Save enhanced results
        with open(results_file, 'w', encoding='utf-8') as f:
            json.dump(results, f, indent=2, ensure_ascii=False)
        
        # Print summary
        print(f"\n{'='*60}")
        print(f"CHAT TEST RESULTS SAVED TO: {results_file}")
        print(f"{'='*60}")
        print(f"Total Chat Tests: {results['summary']['total_tests']}")
        print(f"Passed: {results['summary']['passed']}")
        print(f"Failed: {results['summary']['failed']}")
        print(f"Skipped: {results['summary']['skipped']}")
        print(f"Success Rate: {results['summary']['success_rate']:.1f}%")
        print(f"{'='*60}")
        
        # Print individual test results
        print("\nIndividual Test Results:")
        print("-" * 40)
        for test in results['test_details']:
            status = "✅ PASS" if test['passed'] else "❌ FAIL"
            print(f"{status} - {test['name']} ({test['duration']:.3f}s)")
        
        return exit_code, results_file
    else:
        print("Error: JSON results file was not created")
        return exit_code, None

if __name__ == "__main__":
    exit_code, results_file = run_chat_tests_with_json()
    sys.exit(exit_code) 