#!/usr/bin/env python3
"""
Test runner that saves results to JSON format using pytest-json-report
"""

import json
import sys
import os
from datetime import datetime
from pathlib import Path

def run_tests_with_json_output():
    """Run tests and save results to JSON file"""
    
    # Create results directory if it doesn't exist
    results_dir = Path("test_results")
    results_dir.mkdir(exist_ok=True)
    
    # Generate timestamp for filename
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    results_file = results_dir / f"test_results_{timestamp}.json"
    
    # Run pytest with JSON reporting
    import pytest
    
    # Configure pytest to output JSON
    pytest_args = [
        "tests/",
        "-v",
        "--json-report",
        f"--json-report-file={results_file}",
        "--json-report-indent=2"
    ]
    
    print(f"Running tests and saving results to: {results_file}")
    print("=" * 60)
    
    # Run the tests
    exit_code = pytest.main(pytest_args)
    
    # Read and enhance the JSON results
    if results_file.exists():
        with open(results_file, 'r', encoding='utf-8') as f:
            results = json.load(f)
        
        # Add additional metadata
        results['test_suite'] = 'SlidesMaker Flask API Tests'
        results['timestamp'] = datetime.now().isoformat()
        results['summary'] = {
            'total_tests': len(results.get('tests', [])),
            'passed': len([t for t in results.get('tests', []) if t.get('outcome') == 'passed']),
            'failed': len([t for t in results.get('tests', []) if t.get('outcome') == 'failed']),
            'skipped': len([t for t in results.get('tests', []) if t.get('outcome') == 'skipped']),
            'errors': len([t for t in results.get('tests', []) if t.get('outcome') == 'error'])
        }
        
        # Calculate success rate
        total = results['summary']['total_tests']
        if total > 0:
            results['summary']['success_rate'] = (results['summary']['passed'] / total) * 100
        else:
            results['summary']['success_rate'] = 0
        
        # Save enhanced results
        with open(results_file, 'w', encoding='utf-8') as f:
            json.dump(results, f, indent=2, ensure_ascii=False)
        
        # Print summary
        print(f"\n{'='*60}")
        print(f"TEST RESULTS SAVED TO: {results_file}")
        print(f"{'='*60}")
        print(f"Total Tests: {results['summary']['total_tests']}")
        print(f"Passed: {results['summary']['passed']}")
        print(f"Failed: {results['summary']['failed']}")
        print(f"Skipped: {results['summary']['skipped']}")
        print(f"Success Rate: {results['summary']['success_rate']:.1f}%")
        print(f"{'='*60}")
        
        return exit_code, results_file
    else:
        print("Error: JSON results file was not created")
        return exit_code, None

if __name__ == "__main__":
    exit_code, results_file = run_tests_with_json_output()
    sys.exit(exit_code) 