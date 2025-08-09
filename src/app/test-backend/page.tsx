'use client';

import React, { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api';
import { config } from '@/lib/config';

export default function TestBackend() {
  const [status, setStatus] = useState<string>('Testing...');
  const [error, setError] = useState<string | null>(null);
  const [healthData, setHealthData] = useState<any>(null);

  useEffect(() => {
    testBackendConnection();
  }, []);

  const testBackendConnection = async () => {
    try {
      setStatus('Testing backend connection...');
      setError(null);
      
      // Test health check
      const health = await apiClient.healthCheck();
      setHealthData(health);
      setStatus('✅ Backend connection successful!');
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      setError(errorMessage);
      setStatus('❌ Backend connection failed');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto">
        <div className="bg-white shadow rounded-lg p-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Backend Connection Test
          </h1>
          
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-700">Configuration</h2>
              <p className="text-sm text-gray-600">
                Backend URL: {config.backend.baseUrl}
              </p>
            </div>
            
            <div>
              <h2 className="text-lg font-semibold text-gray-700">Status</h2>
              <p className={`text-sm ${status.includes('✅') ? 'text-green-600' : status.includes('❌') ? 'text-red-600' : 'text-yellow-600'}`}>
                {status}
              </p>
            </div>
            
            {error && (
              <div>
                <h2 className="text-lg font-semibold text-gray-700">Error</h2>
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}
            
            {healthData && (
              <div>
                <h2 className="text-lg font-semibold text-gray-700">Health Check Response</h2>
                <pre className="text-sm bg-gray-100 p-2 rounded">
                  {JSON.stringify(healthData, null, 2)}
                </pre>
              </div>
            )}
            
            <button
              onClick={testBackendConnection}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 transition-colors"
            >
              Test Again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
} 