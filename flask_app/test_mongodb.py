#!/usr/bin/env python3
"""
Test script to check MongoDB connection
"""

from pymongo import MongoClient
import logging

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def test_mongodb_connection():
    """Test MongoDB connection"""
    try:
        # MongoDB connection string
        MONGO_URI = 'mongodb+srv://arabicarena:PkV3TWWwnjbhC8p0@cluster0.tlx307v.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0'
        
        # Create client
        logger.info("Creating MongoDB client...")
        mongo_client = MongoClient(MONGO_URI)
        
        # Test connection
        logger.info("Testing connection...")
        mongo_client.admin.command('ping')
        logger.info("✅ MongoDB connection successful!")
        
        # Get database
        mongo_db = mongo_client['SlidesAi']
        logger.info(f"✅ Database 'SlidesAi' accessed successfully!")
        
        # Test collection access
        conversations = mongo_db.conversations
        logger.info(f"✅ Collection 'conversations' accessed successfully!")
        
        # Test a simple operation
        count = conversations.count_documents({})
        logger.info(f"✅ Found {count} documents in conversations collection")
        
        return True
        
    except Exception as e:
        logger.error(f"❌ MongoDB connection failed: {e}")
        return False

if __name__ == '__main__':
    test_mongodb_connection() 