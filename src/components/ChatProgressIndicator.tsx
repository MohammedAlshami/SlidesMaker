'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

interface StepResult {
  type: 'text' | 'image' | 'html' | 'research' | 'structure';
  content?: string;
  imageUrl?: string;
  bullets?: string[];
  title?: string;
  slideNumber?: number;
}

interface ProgressStep {
  id: string;
  name: string;
  status: 'pending' | 'active' | 'completed' | 'error';
  duration?: number;
  progress?: number;
  expanded?: boolean;
}

interface ProgressData {
  status: 'not_started' | 'in_progress' | 'completed' | 'completed_visible' | 'error';
  progress: number;
  steps: ProgressStep[];
  currentStep: { id: string; name: string } | null;
  estimatedTime: number;
  presentationId?: string;
  error?: string;
}

interface ChatProgressIndicatorProps {
  isVisible: boolean;
  sessionId: string;
  onComplete?: (presentationId: string, presentationUrl: string, title: string) => void;
  onError?: (error: string) => void;
}

export default function ChatProgressIndicator({ isVisible, sessionId, onComplete, onError }: ChatProgressIndicatorProps) {
  console.log('🎯 ChatProgressIndicator called with:', { isVisible, sessionId });
  
  const [progressData, setProgressData] = useState<ProgressData | null>(null);
  const [pollingInterval, setPollingInterval] = useState<NodeJS.Timeout | null>(null);

  // Function to get access token - hardcoded for admin
  const getAccessToken = async (): Promise<string | null> => {
    // Return a dummy token since authentication is disabled
    return 'admin-token';
  };

  // Function to fetch progress from backend
  const fetchProgress = async (): Promise<ProgressData | null> => {
    try {
      console.log('🔍 Fetching progress for sessionId:', sessionId);
      
      const response = await fetch(`/api/progress/${sessionId}`, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        console.error('❌ Failed to fetch progress:', response.status);
        return null;
      }

      const data = await response.json();
      console.log('📊 Received progress data:', JSON.stringify(data, null, 2));
      
      if (data.steps && data.steps.length > 0) {
        console.log(`📋 Progress steps found: ${data.steps.length} steps`);
        data.steps.forEach((step: any, index: number) => {
          console.log(`  Step ${index + 1}: ${step.name} (${step.status})`);
        });
      } else {
        console.log('⚠️ No steps found in progress data');
      }
      
      return data;
    } catch (error) {
      console.error('❌ Error fetching progress:', error);
      return null;
    }
  };

  // Function to toggle step expansion
  const toggleStepExpansion = (stepId: string) => {
    setProgressData(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        steps: prev.steps.map(step => 
          step.id === stepId 
            ? { ...step, expanded: !step.expanded }
            : step
        )
      };
    });
  };

  // useEffect to handle visibility changes
  useEffect(() => {
    if (!isVisible) {
      console.log('❌ ChatProgressIndicator not visible, cleaning up');
      if (pollingInterval) {
        clearInterval(pollingInterval);
        setPollingInterval(null);
      }
      return;
    }

    // Only start polling for progress, don't start generation
    console.log('🔍 ChatProgressIndicator visible, starting progress polling');
    
    // Start polling for progress immediately
    const pollProgress = async () => {
      const interval = setInterval(async () => {
        const progress = await fetchProgress();
        if (progress) {
          setProgressData(progress);
          
          // Check if generation is complete
          if ((progress.status === 'completed' || progress.status === 'completed_visible') && progress.presentationId) {
            clearInterval(interval);
            setPollingInterval(null);
            
            // Call completion callback
            const presentationUrl = `/presentation/${progress.presentationId}`;
            console.log('🔗 Calling onComplete with:', progress.presentationId, presentationUrl);
            onComplete?.(progress.presentationId, presentationUrl, 'Your Presentation');
          } else if (progress.status === 'error') {
            clearInterval(interval);
            setPollingInterval(null);
            onError?.(progress.error || 'Failed to generate presentation');
          }
        }
      }, 1000); // Poll every second
      
      setPollingInterval(interval);
    };

    // Start polling immediately
    pollProgress();
  }, [isVisible]);

  // Cleanup polling interval on unmount
  useEffect(() => {
    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, [pollingInterval]);

  const getStepDuration = (step: ProgressStep) => {
    if (step.status === 'active' && step.duration) {
      return formatTime(step.duration * 1000);
    }
    return '';
  };

  if (!isVisible) {
    console.log('❌ ChatProgressIndicator not visible, returning null');
    return null;
  }
  
  console.log('✅ ChatProgressIndicator rendering with progress data:', progressData);

  const formatTime = (ms: number) => {
    return (ms / 1000).toFixed(1) + 's';
  };

  if (!progressData) {
    return (
      <div className="flex justify-start fade-in w-full">
        <div className="w-full p-4 rounded-2xl bg-white border border-gray-100 text-gray-900">
          <div className="flex items-start">
            <div className="w-6 h-6 mr-3 mt-1 flex-shrink-0">
              <svg className="w-6 h-6 animate-spin text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900 mb-3">
                Initializing presentation generation...
              </h4>
              <div className="text-sm text-gray-600">
                Setting up the generation process...
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const completedSteps = progressData.steps.filter(s => s.status === 'completed').length;
  const totalSteps = progressData.steps.length;

  return (
    <div className="flex justify-start fade-in w-full">
      <div className="w-full p-4 rounded-2xl bg-white border border-gray-100 text-gray-900">
        <div className="flex items-start">
          <div className="w-6 h-6 mr-3 mt-1 flex-shrink-0">
            <svg className="w-6 h-6 animate-spin text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </div>
          
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-gray-900 mb-3">
              {progressData.status === 'completed' || progressData.status === 'completed_visible' ? 'Presentation generation complete!' :
               progressData.status === 'error' ? 'Generation failed' :
               `Generating your presentation... (${completedSteps}/${totalSteps} steps)`}
            </h4>
            
            <div className="space-y-1">
              {progressData.steps.map((step, index) => (
                <div key={step.id || index} className="border border-gray-200 rounded-lg overflow-hidden">
                  {/* Step header - clickable accordion */}
                  <button
                    onClick={() => toggleStepExpansion(step.id)}
                    className="w-full flex items-center p-3 text-left hover:bg-gray-50 transition-colors"
                  >
                    {/* Step indicator */}
                    <div className="flex items-center mr-3 flex-shrink-0">
                      {step.status === 'completed' ? (
                        <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                          <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                      ) : step.status === 'active' ? (
                        <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                      ) : step.status === 'error' ? (
                        <div className="w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
                          <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                          </svg>
                        </div>
                      ) : (
                        <div className="w-4 h-4 border-2 border-gray-300 rounded-full"></div>
                      )}
                    </div>

                    {/* Step content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className={`text-sm font-medium ${
                          step.status === 'active' ? 'text-blue-900' :
                          step.status === 'completed' ? 'text-gray-900' :
                          step.status === 'error' ? 'text-red-900' :
                          'text-gray-500'
                        }`}>
                          {step.name}
                        </span>
                        
                        {/* Timer and ETA */}
                        <div className="flex items-center space-x-2 text-xs flex-shrink-0">
                          {step.status === 'active' && (
                            <span className="text-blue-600 font-mono">
                              {getStepDuration(step)}
                            </span>
                          )}
                          {step.status === 'completed' && step.duration && (
                            <span className="text-green-600 font-mono">
                              {step.duration.toFixed(1)}s
                            </span>
                          )}
                          {step.status === 'pending' && step.duration && (
                            <span className="text-gray-400">
                              ~{step.duration}s
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Accordion arrow */}
                    <div className="ml-3 flex-shrink-0">
                      <svg 
                        className={`w-4 h-4 text-gray-400 transition-transform ${step.expanded ? 'transform rotate-180' : ''}`} 
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </button>

                  {/* Expandable content */}
                  {step.expanded && (
                    <div className="px-3 pb-3 border-t border-gray-100">
                      <div className="text-xs text-gray-600 mt-2 mb-2">
                        {step.status === 'completed' ? 'Step completed successfully' :
                         step.status === 'active' ? 'Currently processing...' :
                         step.status === 'error' ? 'Step failed' :
                         'Waiting to start...'}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Overall progress */}
            <div className="mt-4 pt-3 border-t border-gray-200">
              <div className="flex justify-between items-center text-xs text-gray-600 mb-1">
                <span>Overall Progress</span>
                <span>{progressData.progress}%</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-300 ease-out ${
                    progressData.status === 'error' ? 'bg-red-500' :
                    progressData.status === 'completed' ? 'bg-green-500' :
                    'bg-gradient-to-r from-blue-500 to-green-500'
                  }`}
                  style={{ 
                    width: `${progressData.progress}%` 
                  }}
                ></div>
              </div>
              <div className="flex justify-between items-center text-xs text-gray-500 mt-1">
                <span>
                  Elapsed: {progressData.estimatedTime ? formatTime(progressData.estimatedTime * 1000) : '0.0s'}
                </span>
                <span>
                  Est. Total: ~{progressData.estimatedTime ? formatTime(progressData.estimatedTime * 1000) : '30s'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}