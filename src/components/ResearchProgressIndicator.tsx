'use client';

import { useState, useEffect } from 'react';
import { getApiUrl, config } from '@/lib/config';
import websocketService, { ResearchProgress, ResearchCompleted } from '@/lib/websocket';

interface ResearchProgressIndicatorProps {
  isVisible: boolean;
  sessionId: string;
  topic?: string;
  onComplete?: (results: any) => void;
  onError?: (error: string) => void;
  onOpenCanvas?: () => void;
  isCanvasOpen?: boolean;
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
  onError, 
  onOpenCanvas,
  isCanvasOpen = false
}: ResearchProgressIndicatorProps) {
  const [researchData, setResearchData] = useState<ResearchData | null>(null);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isWebSocketConnected, setIsWebSocketConnected] = useState(false);

  // WebSocket event handlers
  const handleResearchProgress = (data: ResearchProgress) => {
    console.log('🔬 WebSocket research progress:', data);
    
    const transformedData: ResearchData = {
      status: data.status,
      progress: {
        progress: data.progress || 0,
        foundSources: 0, // Will be updated from completed event
        currentQueryText: data.current_query || ''
      }
    };
    
    setResearchData(transformedData);
  };

  const handleResearchCompleted = (data: ResearchCompleted) => {
    console.log('🔬 WebSocket research completed:', data);
    
    const transformedData: ResearchData = {
      status: 'completed',
      progress: {
        progress: 100,
        foundSources: data.total_sources,
        currentQueryText: 'Research completed!'
      },
      results: {
        totalSources: data.total_sources,
        queries: 1, // Single query as per requirements
        results: data.results.length,
        findings: data.findings
      }
    };
    
    setResearchData(transformedData);
    onComplete?.(data.findings);
  };

  const handleResearchError = (data: any) => {
    console.error('🔬 WebSocket research error:', data);
    onError?.(data.error || 'Research failed');
  };

  // useEffect to handle visibility changes and WebSocket setup
  useEffect(() => {
    if (!isVisible) {
      console.log('❌ ResearchProgressIndicator not visible, cleaning up');
      setStartTime(null);
      setElapsedTime(0);
      return;
    }

    // Start timer when research begins
    setStartTime(new Date());
    
    // Join WebSocket session
    websocketService.joinSession(sessionId);
    setIsWebSocketConnected(websocketService.isConnected());
    
    // Set up WebSocket event listeners
    websocketService.on('research_progress', handleResearchProgress);
    websocketService.on('research_completed', handleResearchCompleted);
    websocketService.on('research_error', handleResearchError);
    websocketService.on('connected', () => setIsWebSocketConnected(true));
    websocketService.on('disconnected', () => setIsWebSocketConnected(false));
    
    console.log('🔍 ResearchProgressIndicator visible, WebSocket listeners set up');
    
    // Cleanup function
    return () => {
      websocketService.off('research_progress');
      websocketService.off('research_completed');
      websocketService.off('research_error');
      websocketService.off('connected');
      websocketService.off('disconnected');
    };
  }, [isVisible, sessionId]);

  // Don't hide the component when research is completed
  // Keep it visible to show the "Open Canvas" button
  if (!isVisible && researchData?.status !== 'completed') {
    return null;
  }

  // If this is a restored research session, show the completed state
  if (isVisible && !researchData && topic) {
    return (
      <div className="flex justify-start fade-in w-full" data-testid="research-progress" data-status="completed">
        <div className="w-full p-4 rounded-2xl bg-white border border-gray-100 text-gray-900">
          <div className="flex items-start justify-between">
            <div className="flex items-start">
              <div className="w-6 h-6 mr-3 mt-1 flex-shrink-0">
                <div className="w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900 mb-2">
                  Research complete!
                </h4>
                <div className="text-sm text-gray-600">
                  Research for "{topic}" has been completed successfully.
                </div>
              </div>
            </div>
            {onOpenCanvas && (
              <button
                onClick={onOpenCanvas}
                className="ml-4 px-4 py-2 bg-yellow-400 text-black font-medium rounded-lg hover:bg-yellow-500 transition-colors"
              >
                {isCanvasOpen ? 'Close Canvas' : 'Open Canvas'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Timer effect to update elapsed time
  useEffect(() => {
    if (!startTime) return;

    const timer = setInterval(() => {
      const now = new Date();
      const elapsed = Math.floor((now.getTime() - startTime.getTime()) / 1000);
      setElapsedTime(elapsed);
    }, 1000);

    return () => clearInterval(timer);
  }, [startTime]);



  // Always show if research is completed, even if not currently visible
  if (!isVisible && researchData?.status !== 'completed') {
    return null;
  }

  const formatTime = (ms: number) => {
    return (ms / 1000).toFixed(1) + 's';
  };

  const calculateETA = (elapsed: number, progress: number): string => {
    if (progress <= 0) return 'Calculating...';
    const totalTime = (elapsed / progress) * 100;
    const remaining = totalTime - elapsed;
    return formatTime(remaining * 1000);
  };

  if (!researchData) {
    // Check if we have elapsed time but no data - this means research might be completed
    if (elapsedTime > 2) { // If more than 2 seconds have passed, assume completion
      return (
        <div className="flex justify-start fade-in w-full" data-testid="research-progress" data-status="completed">
          <div className="w-full p-4 rounded-2xl bg-white border border-gray-100 text-gray-900">
            <div className="flex items-start justify-between">
              <div className="flex items-start">
                <div className="w-6 h-6 mr-3 mt-1 flex-shrink-0">
                  <div className="w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 mb-2">
                    Research complete!
                  </h4>
                  <div className="text-sm text-gray-600">
                    Research for "{topic}" has been completed successfully.
                  </div>
                </div>
              </div>
              {onOpenCanvas && (
                <button
                  onClick={onOpenCanvas}
                  className="ml-4 px-4 py-2 bg-yellow-400 text-black font-medium rounded-lg hover:bg-yellow-500 transition-colors"
                >
                  {isCanvasOpen ? 'Close Canvas' : 'Open Canvas'}
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="flex justify-start fade-in w-full" data-testid="research-progress" data-status="in_progress">
        <div className="w-full p-4 rounded-2xl bg-white border border-gray-100 text-gray-900">
          <div className="flex items-start">
            <div className="w-6 h-6 mr-3 mt-1 flex-shrink-0">
              <svg className="w-6 h-6 animate-spin text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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

  // Check if research is completed but we don't have detailed data
  if (researchData.status === 'completed' && !researchData.results) {
    return (
      <div className="flex justify-start fade-in w-full" data-testid="research-progress" data-status="completed">
        <div className="w-full p-4 rounded-2xl bg-white border border-gray-100 text-gray-900">
          <div className="flex items-start justify-between">
            <div className="flex items-start">
              <div className="w-6 h-6 mr-3 mt-1 flex-shrink-0">
                <div className="w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900 mb-2">
                  Research complete!
                </h4>
                <div className="text-sm text-gray-600">
                  Research for "{topic}" has been completed successfully.
                </div>
              </div>
            </div>
            {onOpenCanvas && (
              <button
                onClick={onOpenCanvas}
                className="ml-4 px-4 py-2 bg-yellow-400 text-black font-medium rounded-lg hover:bg-yellow-500 transition-colors"
              >
                {isCanvasOpen ? 'Close Canvas' : 'Open Canvas'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const progress = researchData.progress;

  return (
    <div className="flex justify-start fade-in w-full" data-testid="research-progress" data-status={researchData.status}>
      <div className="w-full p-4 rounded-2xl bg-white border border-gray-100 text-gray-900">
        <div className="flex items-start">
          <div className="w-6 h-6 mr-3 mt-1 flex-shrink-0">
            {researchData.status === 'completed' ? (
              <div className="w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center">
                <svg className="w-4 h-4 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            ) : researchData.status === 'error' ? (
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6 animate-spin text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            )}
          </div>
          
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-gray-900 mb-3">
              {researchData.status === 'completed' ? 'Research complete!' :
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
                  Elapsed: {researchData.status === 'completed' ? 'Research completed' : `${formatTime(elapsedTime * 1000)}`}
                </span>
                {researchData.status === 'in_progress' && progress.progress > 0 && (
                  <span>
                    ETA: {calculateETA(elapsedTime, progress.progress)}
                  </span>
                )}
              </div>
            </div>

            {/* Results Summary */}
            {researchData.status === 'completed' && (
              <div className="mt-4 p-3 bg-green-50 rounded-lg">
                <div className="text-sm text-green-800 font-medium mb-2">
                  Research Complete!
                </div>
                <div className="text-xs text-green-700 space-y-1">
                  {researchData.results ? (
                    <>
                      <div>• Found {researchData.results.totalSources} sources</div>
                      <div>• Research findings saved to chat</div>
                    </>
                  ) : (
                    <div>• Research completed successfully</div>
                  )}
                </div>
                {onOpenCanvas && (
                  <button
                    onClick={onOpenCanvas}
                    className="mt-3 px-4 py-2 bg-yellow-400 text-black font-medium rounded-lg hover:bg-yellow-500 transition-colors"
                  >
                    {isCanvasOpen ? 'Close Canvas' : 'Open Canvas'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
} 