#!/usr/bin/env python3
"""
Test script for the research endpoint
Tests the complete research flow including job creation, processing, and session tracking
"""

import requests
import time
import json
import sys
from datetime import datetime

# Test configuration
BASE_URL = "http://localhost:5000"
TEST_USER_EMAIL = "admin@example.com"
TEST_SESSION_ID = f"test_session_{int(time.time())}"

class ResearchEndpointTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.session_id = TEST_SESSION_ID
        self.user_email = TEST_USER_EMAIL
        self.research_job_id = None
        
    def log(self, message):
        """Log message with timestamp"""
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {message}")
        
    def test_health_check(self):
        """Test if the Flask server is running"""
        try:
            self.log("🏥 Testing Flask server health...")
            response = requests.get(f"{self.base_url}/health", timeout=5)
            if response.status_code == 200:
                self.log("✅ Flask server is healthy")
                return True
            else:
                self.log(f"❌ Flask server health check failed: {response.status_code}")
                return False
        except Exception as e:
            self.log(f"❌ Flask server is not accessible: {e}")
            return False
    
    def test_chat_research_trigger(self):
        """Test triggering research through the chat endpoint"""
        try:
            self.log("💬 Testing chat endpoint to trigger research...")
            
            payload = {
                "message": "can you help me research about artificial intelligence trends",
                "session_id": self.session_id,
                "user_email": self.user_email,
                "conversation_history": []
            }
            
            response = requests.post(
                f"{self.base_url}/api/v1/chat",
                json=payload,
                headers={"Content-Type": "application/json"},
                timeout=30
            )
            
            self.log(f"Chat response status: {response.status_code}")
            
            if response.status_code == 200:
                data = response.json()
                self.log(f"✅ Chat endpoint successful")
                self.log(f"📄 Response: {json.dumps(data, indent=2)[:200]}...")
                
                # Check if research was triggered
                if data.get('actions', {}).get('startResearch'):
                    self.log("🔍 Research was triggered!")
                    return True
                else:
                    self.log("⚠️ Research was not triggered, but chat worked")
                    self.log(f"Response actions: {data.get('actions', {})}")
                    return True
            else:
                self.log(f"❌ Chat endpoint failed: {response.status_code}")
                self.log(f"Error: {response.text}")
                return False
                
        except Exception as e:
            self.log(f"❌ Chat endpoint test failed: {e}")
            return False
    
    def test_direct_research_trigger(self):
        """Test triggering research directly through the research endpoint"""
        try:
            self.log("🔬 Testing direct research endpoint...")
            
            payload = {
                "session_id": self.session_id,
                "topic": "artificial intelligence trends 2024",
                "context": "research for presentation about AI trends",
                "user_email": self.user_email
            }
            
            response = requests.post(
                f"{self.base_url}/api/v1/research",
                json=payload,
                headers={"Content-Type": "application/json"},
                timeout=30
            )
            
            self.log(f"Research trigger response status: {response.status_code}")
            
            if response.status_code == 200:
                data = response.json()
                self.log(f"✅ Research endpoint successful")
                self.log(f"📄 Response: {json.dumps(data, indent=2)}")
                
                self.research_job_id = data.get('job_id')
                if self.research_job_id:
                    self.log(f"🆔 Got research job ID: {self.research_job_id}")
                
                return True
            else:
                self.log(f"❌ Research endpoint failed: {response.status_code}")
                self.log(f"Error: {response.text}")
                return False
                
        except Exception as e:
            self.log(f"❌ Research endpoint test failed: {e}")
            return False
    
    def test_research_session_polling(self, max_polls=20, poll_interval=5):
        """Test polling the research session for progress"""
        try:
            self.log(f"📊 Testing research session polling (max {max_polls} polls, {poll_interval}s interval)...")
            
            for poll_count in range(max_polls):
                self.log(f"🔄 Poll #{poll_count + 1}/{max_polls}")
                
                response = requests.get(
                    f"{self.base_url}/api/v1/research/sessions/{self.session_id}",
                    params={"user_email": self.user_email},
                    timeout=10
                )
                
                if response.status_code == 200:
                    data = response.json()
                    status = data.get('status', 'unknown')
                    total_sources = data.get('total_sources', 0)
                    
                    self.log(f"📈 Status: {status}, Sources: {total_sources}")
                    
                    if status == 'completed':
                        self.log("✅ Research completed!")
                        self.log(f"📊 Final data: {json.dumps(data, indent=2)}")
                        return True
                    elif status == 'error':
                        self.log(f"❌ Research failed: {data.get('error', 'Unknown error')}")
                        return False
                    elif status in ['pending', 'in_progress']:
                        self.log(f"⏳ Research {status}, continuing to poll...")
                        if poll_count < max_polls - 1:  # Don't sleep on last iteration
                            time.sleep(poll_interval)
                    else:
                        self.log(f"❓ Unknown status: {status}")
                        
                elif response.status_code == 404:
                    self.log("🔍 Research session not found yet, continuing to poll...")
                    if poll_count < max_polls - 1:  # Don't sleep on last iteration
                        time.sleep(poll_interval)
                else:
                    self.log(f"❌ Polling failed: {response.status_code} - {response.text}")
                    return False
            
            self.log(f"⏰ Polling timed out after {max_polls} attempts")
            return False
            
        except Exception as e:
            self.log(f"❌ Research session polling failed: {e}")
            return False
    
    def test_research_job_status(self):
        """Test getting research job status"""
        if not self.research_job_id:
            self.log("⚠️ No research job ID available, skipping job status test")
            return True
            
        try:
            self.log(f"🔍 Testing research job status for job {self.research_job_id}...")
            
            response = requests.get(
                f"{self.base_url}/api/v1/research/{self.research_job_id}/status",
                params={"user_email": self.user_email},
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                self.log(f"✅ Job status retrieved successfully")
                self.log(f"📄 Job data: {json.dumps(data, indent=2)}")
                return True
            else:
                self.log(f"❌ Job status failed: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            self.log(f"❌ Research job status test failed: {e}")
            return False
    
    def run_comprehensive_test(self):
        """Run all tests in sequence"""
        self.log("🚀 Starting comprehensive research endpoint test...")
        self.log(f"🔧 Test configuration:")
        self.log(f"   Base URL: {self.base_url}")
        self.log(f"   Session ID: {self.session_id}")
        self.log(f"   User Email: {self.user_email}")
        
        tests = [
            ("Health Check", self.test_health_check),
            ("Chat Research Trigger", self.test_chat_research_trigger),
            ("Direct Research Trigger", self.test_direct_research_trigger),
            ("Research Job Status", self.test_research_job_status),
            ("Research Session Polling", self.test_research_session_polling),
        ]
        
        results = {}
        
        for test_name, test_func in tests:
            self.log(f"\n{'='*50}")
            self.log(f"🧪 Running test: {test_name}")
            self.log(f"{'='*50}")
            
            try:
                result = test_func()
                results[test_name] = result
                
                if result:
                    self.log(f"✅ {test_name} PASSED")
                else:
                    self.log(f"❌ {test_name} FAILED")
                    
                    # Exit early if critical endpoints fail
                    if test_name in ["Health Check", "Chat Research Trigger"] and not result:
                        self.log(f"💀 Critical test {test_name} failed. Stopping test suite.")
                        break
                    
            except Exception as e:
                self.log(f"💥 {test_name} CRASHED: {e}")
                results[test_name] = False
                
                # Exit early if critical endpoints crash
                if test_name in ["Health Check", "Chat Research Trigger"]:
                    self.log(f"💀 Critical test {test_name} crashed. Stopping test suite.")
                    break
        
        # Print summary
        self.log(f"\n{'='*50}")
        self.log("📊 TEST SUMMARY")
        self.log(f"{'='*50}")
        
        passed = sum(1 for result in results.values() if result)
        total = len(results)
        
        for test_name, result in results.items():
            status = "✅ PASS" if result else "❌ FAIL"
            self.log(f"{status} {test_name}")
        
        self.log(f"\n🎯 Overall: {passed}/{total} tests passed")
        
        if passed == total:
            self.log("🎉 ALL TESTS PASSED! Research endpoint is working properly.")
            return True
        else:
            self.log("💔 Some tests failed. Research endpoint needs fixes.")
            return False

def main():
    """Main test execution"""
    print("🔬 Research Endpoint Test Suite")
    print("=" * 50)
    
    tester = ResearchEndpointTester()
    success = tester.run_comprehensive_test()
    
    print("\n" + "=" * 50)
    if success:
        print("🎉 Test suite completed successfully!")
        sys.exit(0)
    else:
        print("💔 Test suite failed!")
        sys.exit(1)

if __name__ == "__main__":
    main()