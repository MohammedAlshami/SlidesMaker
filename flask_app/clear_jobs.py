#!/usr/bin/env python3
"""
Script to clear all jobs from the job_queue collection in MongoDB
"""

import os
import sys
from pymongo import MongoClient

def clear_all_jobs():
    """Clear all jobs from the job_queue collection"""
    
    # Get MongoDB connection details from environment
    MONGO_URI = os.environ.get('MONGO_URI')
    MONGO_DB_NAME = os.environ.get('MONGO_DB_NAME', 'SlidesAi')
    
    if not MONGO_URI:
        print("❌ Error: MONGO_URI environment variable not set")
        sys.exit(1)
    
    try:
        # Connect to MongoDB
        print(f"🔌 Connecting to MongoDB: {MONGO_URI}")
        mongo_client = MongoClient(MONGO_URI)
        mongo_db = mongo_client[MONGO_DB_NAME]
        
        # Check if job_queue collection exists
        collections = mongo_db.list_collection_names()
        if 'job_queue' not in collections:
            print("ℹ️  job_queue collection does not exist - nothing to clear")
            return
        
        # Count jobs before deletion
        job_count = mongo_db.job_queue.count_documents({})
        print(f"📊 Found {job_count} jobs in the database")
        
        if job_count == 0:
            print("ℹ️  No jobs to clear")
            return
        
        # Confirm deletion
        confirm = input(f"⚠️  Are you sure you want to delete all {job_count} jobs? (yes/no): ")
        if confirm.lower() != 'yes':
            print("❌ Operation cancelled")
            return
        
        # Delete all jobs
        result = mongo_db.job_queue.delete_many({})
        
        print(f"✅ Successfully deleted {result.deleted_count} jobs from the database")
        
        # Verify deletion
        remaining_jobs = mongo_db.job_queue.count_documents({})
        print(f"📊 Remaining jobs: {remaining_jobs}")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        sys.exit(1)
    finally:
        if 'mongo_client' in locals():
            mongo_client.close()

if __name__ == "__main__":
    clear_all_jobs()
