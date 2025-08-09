#!/usr/bin/env python3
"""
Main application file for SlidesMaker Flask API
"""

import os
from dotenv import load_dotenv
from flask_app import create_app

# Load environment variables
load_dotenv()

# Create Flask app
app = create_app()
socketio = app.config['SOCKETIO']

if __name__ == '__main__':
    # Get port from environment or default to 5000
    port = int(os.environ.get('PORT', 5000))
    
    # Run the app with SocketIO
    socketio.run(
        app,
        host='0.0.0.0',
        port=port,
        debug=os.environ.get('FLASK_ENV') == 'development',
        allow_unsafe_werkzeug=True
    ) 