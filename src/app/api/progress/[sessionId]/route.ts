import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import RequestLog from '@/models/RequestLog';
import { config } from '@/lib/config';

export async function GET(
  req: NextRequest,
  { params }: { params: { sessionId: string } }
) {
  try {
    await connectDB();
    
    const { sessionId } = params;
    
    console.log(`🔍 Progress API: Looking for logs with sessionId=${sessionId}, userEmail=${config.defaultUser.email}, endpoint=/api/generate-presentation`);
    
    // Get recent logs for this session
    const logs = await RequestLog.find({
      sessionId,
      userEmail: config.defaultUser.email,
      endpoint: '/api/generate-presentation'
    })
    .sort({ timestamp: -1 })
    .limit(10)
    .lean();

    console.log(`🔍 Progress API: Found ${logs.length} logs`);
    if (logs.length > 0) {
      console.log(`🔍 Progress API: Latest log:`, {
        endpoint: logs[0].endpoint,
        sessionId: logs[0].sessionId,
        userEmail: logs[0].userEmail,
        timestamp: logs[0].timestamp,
        response: logs[0].response
      });
    }

    if (logs.length === 0) {
      console.log(`🔍 Progress API: No logs found, returning not_started`);
      return NextResponse.json({
        status: 'not_started',
        progress: 0,
        steps: [],
        currentStep: null,
        estimatedTime: 0
      });
    }

    const latestLog = logs[0];
    
    // Parse the response to determine progress based on actual backend steps
    let progress = 0;
    let steps: any[] = [];
    let currentStep = null;
    let estimatedTime = 0;

    // Define the actual backend steps based on the generate-presentation route
    const backendSteps = [
      { id: 'database_connected', name: 'Connecting to database', progress: 10, duration: 1 },
      { id: 'user_authenticated', name: 'Authenticating user', progress: 20, duration: 1 },
      { id: 'request_parsed', name: 'Parsing request', progress: 25, duration: 1 },
      { id: 'conversation_loaded', name: 'Loading conversation', progress: 30, duration: 2 },
      { id: 'slide_count_analyzed', name: 'Analyzing slide count', progress: 35, duration: 3 },
      { id: 'research_analyzed', name: 'Processing research data', progress: 40, duration: 2 },
      { id: 'structure_generation_started', name: 'Generating presentation structure', progress: 45, duration: 15 },
      { id: 'structure_generated', name: 'Structure completed', progress: 60, duration: 5 },
      { id: 'slide_generation_started', name: 'Creating slides', progress: 65, duration: 20 },
      { id: 'slides_generated', name: 'Slides completed', progress: 80, duration: 5 },
      { id: 'database_save_started', name: 'Saving to database', progress: 85, duration: 3 },
      { id: 'database_save_completed', name: 'Database save completed', progress: 90, duration: 2 },
      { id: 'memory_store_started', name: 'Storing in memory', progress: 95, duration: 2 },
      { id: 'memory_store_completed', name: 'Memory storage completed', progress: 98, duration: 1 },
      { id: 'complete', name: 'Generation complete', progress: 100, duration: 1 }
    ];

    if (latestLog.response?.success) {
      // Generation completed successfully
      progress = 100;
      steps = backendSteps.map(step => ({
        ...step,
        status: 'completed' as const
      }));
      currentStep = { id: 'complete', name: 'Generation complete' };
      estimatedTime = latestLog.duration || 0;
    } else if (latestLog.response?.step === 'complete') {
      // Generation completed (final step reached)
      progress = 100;
      steps = backendSteps.map(step => ({
        ...step,
        status: 'completed' as const
      }));
      currentStep = { id: 'complete', name: 'Generation complete' };
      estimatedTime = latestLog.duration || 0;
    } else if (latestLog.error) {
      // Generation failed
      progress = 0;
      steps = [
        { id: 'error', name: 'Generation failed', status: 'error' as const, duration: 0 }
      ];
      currentStep = { id: 'error', name: 'Generation failed' };
    } else {
      // Generation in progress - determine current step based on latest log response
      const latestResponse = latestLog.response;
      let currentStepIndex = 0;
      
      if (latestResponse) {
        // Find the current step based on the latest progress update
        const stepId = latestResponse.step;
        const stepIndex = backendSteps.findIndex(step => step.id === stepId);
        if (stepIndex !== -1) {
          currentStepIndex = stepIndex;
          progress = backendSteps[stepIndex].progress;
        }
      }
      
      // If we have progress steps in the log, use them
      if (latestLog.progressSteps && latestLog.progressSteps.length > 0) {
        console.log(`🔍 Progress API: Found ${latestLog.progressSteps.length} progress steps in log`);
        
        // Map the progress steps to our backend steps
        steps = backendSteps.map((step, index) => {
          const progressStep = latestLog.progressSteps.find((ps: any) => ps.step === step.id);
          if (progressStep) {
            return {
              ...step,
              status: 'completed' as const
            };
          } else if (index === currentStepIndex) {
            return {
              ...step,
              status: 'active' as const
            };
          } else {
            return {
              ...step,
              status: 'pending' as const
            };
          }
        });
        
        // Find the latest completed step
        const latestProgressStep = latestLog.progressSteps[latestLog.progressSteps.length - 1];
        if (latestProgressStep) {
          const stepIndex = backendSteps.findIndex(step => step.id === latestProgressStep.step);
          if (stepIndex !== -1) {
            currentStepIndex = stepIndex;
            progress = latestProgressStep.progress || backendSteps[stepIndex].progress;
          }
        }
      } else {
        // Fallback to the old logic
        steps = backendSteps.map((step, index) => ({
          ...step,
          status: index < currentStepIndex ? 'completed' as const : 
                  index === currentStepIndex ? 'active' as const : 'pending' as const
        }));
      }
      
      currentStep = { 
        id: backendSteps[currentStepIndex]?.id || 'unknown', 
        name: backendSteps[currentStepIndex]?.name || 'Processing' 
      };
      estimatedTime = Date.now() - latestLog.startTime;
    }

    return NextResponse.json({
      status: latestLog.response?.success || latestLog.response?.step === 'complete' ? 'completed_visible' : 
              latestLog.error ? 'error' : 'in_progress',
      progress,
      steps,
      currentStep,
      estimatedTime,
      presentationId: latestLog.response?.presentationId,
      error: latestLog.error
    });

  } catch (error) {
    console.error('Error fetching progress:', error);
    return NextResponse.json(
      { error: 'Failed to fetch progress' },
      { status: 500 }
    );
  }
} 