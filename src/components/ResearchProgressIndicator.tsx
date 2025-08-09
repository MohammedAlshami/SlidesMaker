'use client';

import { useState, useEffect } from 'react';
import { getApiUrl, config } from '@/lib/config';

interface ResearchProgressIndicatorProps {
  isVisible: boolean;
  sessionId: string;
  topic?: string;
  onComplete?: (results: any) => void;
  onError?: (error: string) => void;
}

interface ResearchData {
  status: 'pending' | 'in_progress' | 'completed' | 'error';
  progress: {
    progress: number;
    foundSources: number;
    currentQueryText: string;
  };
  results?: {
    totalSources: number;
    queries: number;
    results: number;
    findings?: {
      summary: string;
      keyFindings: string[];
      sources: any[];
      recommendations: string[];
    };
  };
  error?: string;
}

export default function ResearchProgressIndicator({ 
  isVisible, 
  sessionId, 
  topic, 
  onComplete, 
  onError 
}: ResearchProgressIndicatorProps) {
  const [researchData, setResearchData] = useState<ResearchData | null>(null);
  const [pollingInterval, setPollingInterval] = useState<NodeJS.Timeout | null>(null);

  // Function to fetch research progress from Flask backend
  const fetchResearchProgress = async (): Promise<ResearchData | null> => {
    try {
      const url = `${getApiUrl(`/research/sessions/${sessionId}`)}?user_email=${encodeURIComponent(config.defaultUser.email)}`;
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          // Research session doesn't exist yet, this is normal during initial setup
          console.log('🔍 Research session not found yet, continuing to poll...');
          return null;
        }
        console.log('❌ Research progress fetch failed:', response.status, response.statusText);
        return null;
      }

      const data = await response.json();
      console.log('🔬 Research progress fetched:', data);
      
      // Transform Flask backend data to match expected format
      const transformedData: ResearchData = {
        status: data.status || 'pending',
        progress: {
          progress: data.total_sources > 0 ? Math.min((data.total_sources / 10) * 100, 100) : 0,
          foundSources: data.total_sources || 0,
          currentQueryText: data.queries && data.queries.length > 0 ? data.queries[data.queries.length - 1] : ''
        },
        results: data.findings ? {
          totalSources: data.total_sources || 0,
          queries: data.queries ? data.queries.length : 0,
          results: data.results ? data.results.length : 0,
          findings: data.findings
        } : undefined
      };
      
      return transformedData;
    } catch (error) {
      console.error('❌ Error fetching research progress:', error);
      return null;
    }
  };

  // useEffect to handle visibility changes
  useEffect(() => {
    if (!isVisible) {
      console.log('❌ ResearchProgressIndicator not visible, cleaning up');
      if (pollingInterval) {
        clearInterval(pollingInterval);
        setPollingInterval(null);
      }
      return;
    }

    // Only start polling for progress, don't start research
    console.log('🔍 ResearchProgressIndicator visible, starting progress polling');
    
    // Start polling for progress immediately
    const pollProgress = async () => {
      const interval = setInterval(async () => {
        const progress = await fetchResearchProgress();
        if (progress) {
          console.log('🔬 Polling progress:', progress.status, progress.progress?.progress);
          setResearchData(progress);
          
          // Check if research is complete
          if (progress.status === 'completed') {
            clearInterval(interval);
            setPollingInterval(null);
            console.log('🔬 Research completed, calling onComplete with:', progress.results || { totalSources: 0 });
            onComplete?.(progress.results || { totalSources: 0 });
          } else if (progress.status === 'error') {
            clearInterval(interval);
            setPollingInterval(null);
            onError?.(progress.error || 'Research failed');
          }
        }
      }, 5000); // Poll every 5 seconds instead of every second
      
      setPollingInterval(interval);
    };

    // Start polling immediately
    pollProgress();
  }, [isVisible, sessionId]);

  useEffect(() => {
    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, [pollingInterval]);

  if (!isVisible) {
    return null;
  }

  const formatTime = (ms: number) => {
    return (ms / 1000).toFixed(1) + 's';
  };

  if (!researchData) {
    return (
      <div className="flex justify-start fade-in w-full">
        <div className="w-full p-4 rounded-2xl bg-white border border-gray-100 text-gray-900">
          <div className="flex items-start">
            <div className="w-6 h-6 mr-3 mt-1 flex-shrink-0">
              <svg className="w-6 h-6 animate-spin text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900 mb-2">
                Starting research...
              </h4>
              <div className="text-sm text-gray-600">
                Preparing to research "{topic}"...
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const progress = researchData.progress;

  return (
    <div className="flex justify-start fade-in w-full">
      <div className="w-full p-4 rounded-2xl bg-white border border-gray-100 text-gray-900">
        <div className="flex items-start">
          <div className="w-6 h-6 mr-3 mt-1 flex-shrink-0">
            {researchData.status === 'completed' ? (
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : researchData.status === 'error' ? (
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6 animate-spin text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            )}
          </div>
          
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-gray-900 mb-3">
              {researchData.status === 'completed' ? 'Research complete! ✅' :
               researchData.status === 'error' ? 'Research failed ❌' :
               `Researching "${topic}"...`}
            </h4>
            
            {/* Current Query */}
            {progress.currentQueryText && researchData.status === 'in_progress' && (
              <div className="mb-3 p-3 bg-blue-50 rounded-lg">
                <div className="text-sm text-blue-800 font-medium mb-1">
                  Current Search:
                </div>
                <div className="text-sm text-blue-700">
                  "{progress.currentQueryText}"
                </div>
              </div>
            )}

            {/* Progress Bar */}
            <div className="mb-4">
              <div className="flex justify-between items-center text-xs text-gray-600 mb-1">
                <span>Research Progress</span>
                <span>{progress.progress.toFixed(0)}%</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-300 ease-out ${
                    researchData.status === 'error' ? 'bg-red-500' :
                    researchData.status === 'completed' ? 'bg-green-500' :
                    'bg-gradient-to-r from-blue-500 to-green-500'
                  }`}
                  style={{ 
                    width: `${progress.progress}%` 
                  }}
                ></div>
              </div>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-1 gap-4 text-sm">
              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="text-gray-600">Sources Found</div>
                <div className="font-semibold text-gray-900">{progress.foundSources}</div>
              </div>
            </div>

            {/* Timing */}
            <div className="mt-4 pt-3 border-t border-gray-200">
              <div className="flex justify-between items-center text-xs text-gray-500">
                <span>
                  Elapsed: {researchData.status === 'completed' ? 'Research completed' : 'In progress...'}
                </span>
              </div>
            </div>

            {/* Results Summary */}
            {researchData.status === 'completed' && researchData.results && (
              <div className="mt-4 p-3 bg-green-50 rounded-lg">
                <div className="text-sm text-green-800 font-medium mb-2">
                  Research Complete! ✅
                </div>
                <div className="text-xs text-green-700 space-y-1">
                  <div>• Found {researchData.results.totalSources} sources</div>
                  <div>• Research findings saved to chat</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
} 