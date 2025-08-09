#!/usr/bin/env python3
"""
Test script to debug job processor issues
"""

import asyncio
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from flask_app import create_app
from models.job_queue import JobQueue, JobType
from job_processor import JobProcessor

def test_job_processor():
    """Test the job processor directly"""
    print("🔧 Testing job processor...")
    
    # Create Flask app
    app = create_app()
    
    with app.app_context():
        print("✅ Flask app context created")
        
        # Check for pending jobs
        pending_jobs = JobQueue.find_pending_jobs(limit=10)
        print(f"📊 Found {len(pending_jobs)} pending jobs")
        
        for job in pending_jobs:
            print(f"🔍 Job {job.job_id}: type={job.job_type}, status={job.status}, input_data={job.input_data}")
        
        if not pending_jobs:
            print("⚠️ No pending jobs found. Creating a test job...")
            
            # Create a test research job
            test_job = JobQueue.create_research_job(
                session_id="test_session_debug",
                user_email="debug@example.com",
                topic="artificial intelligence",
                context="test research job for debugging"
            )
            test_job.save()
            print(f"✅ Created test job: {test_job.job_id}")
            
            # Refresh pending jobs
            pending_jobs = JobQueue.find_pending_jobs(limit=10)
            print(f"📊 After creating test job, found {len(pending_jobs)} pending jobs")
        
        # Test processing one job
        if pending_jobs:
            job_to_test = pending_jobs[0]
            print(f"🧪 Testing job processor with job: {job_to_test.job_id}")
            
            # Create job processor
            processor = JobProcessor(app)
            
            async def test_process_job():
                try:
                    print("🚀 Starting job processing test...")
                    await processor._process_job(job_to_test)
                    print("✅ Job processing completed successfully")
                except Exception as e:
                    print(f"❌ Job processing failed: {e}")
                    import traceback
                    traceback.print_exc()
            
            # Run the async test
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            try:
                loop.run_until_complete(test_process_job())
            finally:
                loop.close()

if __name__ == "__main__":
    test_job_processor()