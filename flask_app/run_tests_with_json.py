#!/usr/bin/env python3
"""
Custom test runner that saves test results to JSON format
"""

import json
import sys
import os
import pytest
from datetime import datetime
from pathlib import Path

def run_tests_and_save_results():
    """Run tests and save results to JSON file"""
    
    # Create results directory if it doesn't exist
    results_dir = Path("test_results")
    results_dir.mkdir(exist_ok=True)
    
    # Generate timestamp for filename
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    results_file = results_dir / f"test_results_{timestamp}.json"
    
    # Initialize results structure
    test_results = {
        "timestamp": datetime.now().isoformat(),
        "test_suite": "SlidesMaker Flask API Tests",
        "summary": {
            "total_tests": 0,
            "passed": 0,
            "failed": 0,
            "skipped": 0,
            "errors": 0
        },
        "test_cases": []
    }
    
    # Custom pytest plugin to capture results
    class JsonResultCollector:
        def __init__(self):
            self.results = []
        
        def pytest_runtest_logreport(self, report):
            if report.when == 'call':  # Only capture the actual test call, not setup/teardown
                test_result = {
                    "name": report.nodeid,
                    "outcome": report.outcome,
                    "duration": report.duration,
                    "message": str(report.longrepr) if report.longrepr else None,
                    "passed": report.outcome == "passed",
                    "failed": report.outcome == "failed",
                    "skipped": report.outcome == "skipped"
                }
                self.results.append(test_result)
    
    # Create the collector
    collector = JsonResultCollector()
    
    # Run pytest with our custom plugin
    exit_code = pytest.main([
        "tests/",
        "-v",
        "--tb=short",
        "--json-report",
        "--json-report-file=none"  # Disable default JSON report
    ], plugins=[collector])
    
    # Process results
    for result in collector.results:
        test_results["test_cases"].append(result)
        test_results["summary"]["total_tests"] += 1
        
        if result["passed"]:
            test_results["summary"]["passed"] += 1
        elif result["failed"]:
            test_results["summary"]["failed"] += 1
        elif result["skipped"]:
            test_results["summary"]["skipped"] += 1
        else:
            test_results["summary"]["errors"] += 1
    
    # Calculate success rate
    if test_results["summary"]["total_tests"] > 0:
        test_results["summary"]["success_rate"] = (
            test_results["summary"]["passed"] / test_results["summary"]["total_tests"] * 100
        )
    else:
        test_results["summary"]["success_rate"] = 0
    
    # Save results to JSON file
    with open(results_file, 'w', encoding='utf-8') as f:
        json.dump(test_results, f, indent=2, ensure_ascii=False)
    
    # Print summary
    print(f"\n{'='*60}")
    print(f"TEST RESULTS SAVED TO: {results_file}")
    print(f"{'='*60}")
    print(f"Total Tests: {test_results['summary']['total_tests']}")
    print(f"Passed: {test_results['summary']['passed']}")
    print(f"Failed: {test_results['summary']['failed']}")
    print(f"Skipped: {test_results['summary']['skipped']}")
    print(f"Success Rate: {test_results['summary']['success_rate']:.1f}%")
    print(f"{'='*60}")
    
    return exit_code, results_file

if __name__ == "__main__":
    exit_code, results_file = run_tests_and_save_results()
    sys.exit(exit_code) 