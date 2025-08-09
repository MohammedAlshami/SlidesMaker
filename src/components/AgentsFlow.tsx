'use client';

import React, { useCallback, useMemo, useState, useEffect } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  MarkerType,
  Position,
  addEdge,
  NodeTypes,
  NodeProps,
  Handle,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';

interface AgentNodeData {
  label: string;
  description: string;
  responsibilities: string[];
  keyFeatures: string[];
  stepNumber: number;
  status?: 'pending' | 'active' | 'completed' | 'error';
  duration?: string;
  results?: string;
  progress?: number;
}

interface ResearchResult {
  queryId: string;
  query: string;
  results: string[];
  sources: any[];
  summary: string;
}

interface PresentationStructure {
  presentationId: string;
  title: string;
  description: string;
  selectedTemplate: {
    id: string;
    name: string;
    category: string;
    description: string;
  };
  slides: any[];
  researchFindings: string;
  metadata: {
    topic: string;
    audience?: string;
    duration?: string;
    style?: string;
  };
}

interface BackendProgress {
  status: 'not_started' | 'in_progress' | 'completed' | 'error';
  progress: number;
  steps: Array<{
    id: string;
    name: string;
    status: 'pending' | 'in_progress' | 'completed' | 'error';
    progress: number;
    duration: number;
  }>;
  currentStep: {
    id: string;
    name: string;
  } | null;
  estimatedTime: number;
}

interface StartNodeData {
  onClick?: () => void;
  isProcessing?: boolean;
}

const CustomNode: React.FC<NodeProps<AgentNodeData>> = ({ data, selected }) => {
  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'active':
        return 'bg-yellow-500';
      case 'completed':
        return 'bg-green-500';
      case 'error':
        return 'bg-red-500';
      default:
        return 'bg-gray-400';
    }
  };

  const getStatusText = (status?: string) => {
    switch (status) {
      case 'active':
        return 'Running...';
      case 'completed':
        return 'Done';
      case 'error':
        return 'Error';
      default:
        return 'Pending';
    }
  };

  return (
    <div
      className={`p-4 rounded-lg shadow-lg border-2 transition-all duration-300 relative ${
        selected ? 'scale-105 shadow-xl' : 'hover:scale-102'
      }`}
      style={{
        background: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.85) 100%)',
        backdropFilter: 'blur(10px)',
        minWidth: '300px',
        maxWidth: '400px',
      }}
    >
      {/* Source Handle */}
      <Handle
        type="target"
        position={Position.Left}
        style={{ background: '#555' }}
      />
      
      {/* Target Handle */}
      <Handle
        type="source"
        position={Position.Right}
        style={{ background: '#555' }}
      />
      
      {/* Step Number Badge */}
      <div className={`absolute -top-3 -left-3 w-10 h-10 ${getStatusColor(data.status)} text-white rounded-full flex items-center justify-center font-bold text-sm shadow-lg border-2 border-white`}>
        {data.stepNumber}
      </div>
      
      {/* Status Indicator */}
      {data.status && (
        <div className={`absolute -top-1 -right-1 w-4 h-4 ${getStatusColor(data.status)} rounded-full border-2 border-white shadow-sm`}></div>
      )}
      
      <div className="mb-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-800">{data.label}</h3>
          {data.status && (
            <span className={`text-xs px-2 py-1 rounded-full ${
              data.status === 'completed' ? 'bg-green-100 text-green-700' :
              data.status === 'active' ? 'bg-yellow-100 text-yellow-700' :
              data.status === 'error' ? 'bg-red-100 text-red-700' :
              'bg-gray-100 text-gray-700'
            }`}>
              {getStatusText(data.status)}
            </span>
          )}
        </div>
        <p className="text-sm text-gray-600">{data.description}</p>
        {data.duration && (
          <p className="text-xs text-gray-500 mt-1">⏱️ {data.duration}</p>
        )}
        {data.progress !== undefined && data.status === 'active' && (
          <div className="mt-2">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-yellow-500 h-2 rounded-full transition-all duration-300" 
                style={{ width: `${data.progress}%` }}
              ></div>
            </div>
            <p className="text-xs text-gray-500 mt-1">{data.progress}% complete</p>
          </div>
        )}
      </div>
      
      {/* Results Section */}
      {data.results && (
        <div className="mb-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <h4 className="text-sm font-semibold text-blue-700 mb-2">Results:</h4>
          <div className="text-xs text-blue-600 max-h-32 overflow-y-auto">
            {data.results.split('\n').map((line, index) => (
              <div key={index} className="mb-1">
                {line.startsWith('•') ? (
                  <span className="flex items-start">
                    <span className="text-blue-500 mr-1">•</span>
                    {line.substring(1)}
                  </span>
                ) : (
                  line
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      
      <div className="mb-3">
        <h4 className="text-sm font-semibold text-gray-700 mb-1">Responsibilities:</h4>
        <ul className="text-xs text-gray-600 space-y-1">
          {data.responsibilities.slice(0, 2).map((resp, index) => (
            <li key={index} className="flex items-start">
              <span className="text-blue-500 mr-1">•</span>
              {resp}
            </li>
          ))}
          {data.responsibilities.length > 2 && (
            <li className="text-gray-500 italic">+{data.responsibilities.length - 2} more...</li>
          )}
        </ul>
      </div>
      
      <div>
        <h4 className="text-sm font-semibold text-gray-700 mb-1">Key Features:</h4>
        <ul className="text-xs text-gray-600 space-y-1">
          {data.keyFeatures.slice(0, 2).map((feature, index) => (
            <li key={index} className="flex items-start">
              <span className="text-green-500 mr-1">✓</span>
              {feature}
            </li>
          ))}
          {data.keyFeatures.length > 2 && (
            <li className="text-gray-500 italic">+{data.keyFeatures.length - 2} more...</li>
          )}
        </ul>
      </div>
    </div>
  );
};

const StartNode: React.FC<NodeProps<StartNodeData>> = ({ selected, data }) => {
  const handleClick = () => {
    if (data.onClick) {
      data.onClick();
    }
  };

  return (
    <div
      className={`p-4 rounded-lg shadow-lg border-2 transition-all duration-300 relative cursor-pointer ${
        selected ? 'scale-105 shadow-xl' : 'hover:scale-102'
      }`}
      style={{
        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        border: '2px solid #047857',
        borderRadius: '12px',
        minWidth: '200px',
        maxWidth: '240px',
      }}
    >
      {/* Target Handle */}
      <Handle
        type="source"
        position={Position.Right}
        style={{ background: '#10b981' }}
      />
      
      <div className="absolute -top-3 -left-3 w-10 h-10 bg-green-500 text-white rounded-full flex items-center justify-center font-bold text-sm shadow-lg border-2 border-white">
        ▶
      </div>
      
      <div className="text-center">
        <h3 className="text-lg font-bold text-white">START</h3>
        <p className="text-sm text-green-100">Click to Generate Presentation</p>
        <button 
          className="mt-2 px-4 py-2 bg-white text-green-600 rounded-lg font-semibold hover:bg-green-50 transition-all duration-200 shadow-md hover:shadow-lg active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={(e) => {
            e.stopPropagation();
            handleClick();
          }}
          disabled={data.isProcessing}
        >
          {data.isProcessing ? (
            <>
              <span className="animate-spin mr-2">⏳</span>
              Processing...
            </>
          ) : (
            <>
              🚀 Generate 2-Slide Presentation
            </>
          )}
        </button>
      </div>
    </div>
  );
};

const EndNode: React.FC<NodeProps> = ({ selected }) => {
  return (
    <div
      className={`p-4 rounded-lg shadow-lg border-2 transition-all duration-300 relative ${
        selected ? 'scale-105 shadow-xl' : 'hover:scale-102'
      }`}
      style={{
        background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
        border: '2px solid #b91c1c',
        borderRadius: '12px',
        minWidth: '200px',
        maxWidth: '240px',
      }}
    >
      {/* Source Handle */}
      <Handle
        type="target"
        position={Position.Left}
        style={{ background: '#ef4444' }}
      />
      
      <div className="absolute -top-3 -left-3 w-10 h-10 bg-red-500 text-white rounded-full flex items-center justify-center font-bold text-sm shadow-lg border-2 border-white">
        ■
      </div>
      
      <div className="text-center">
        <h3 className="text-lg font-bold text-white">END</h3>
        <p className="text-sm text-red-100">Final Presentation Ready</p>
      </div>
    </div>
  );
};

const nodeTypes: NodeTypes = {
  custom: CustomNode,
  start: StartNode,
  end: EndNode,
};

const AgentsFlow: React.FC = () => {
  const { user } = useAuth();
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [backendProgress, setBackendProgress] = useState<BackendProgress | null>(null);

  const updateNodeStatus = useCallback((nodeId: string, status: 'pending' | 'active' | 'completed' | 'error', results?: string, progress?: number) => {
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === nodeId) {
          return {
            ...node,
            data: {
              ...node.data,
              status,
              results,
              progress,
            },
          };
        }
        return node;
      })
    );
  }, [setNodes]);

  // Function to get the current session token
  const getAuthToken = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      return session?.access_token;
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  }, []);

  // Function to fetch backend progress
  const fetchBackendProgress = useCallback(async (sessionId: string) => {
    try {
      const token = await getAuthToken();
      if (!token) {
        console.error('No auth token available');
        return null;
      }

      const response = await fetch(`/api/progress/${sessionId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const progress: BackendProgress = await response.json();
        setBackendProgress(progress);
        return progress;
      }
    } catch (error) {
      console.error('Error fetching backend progress:', error);
    }
    return null;
  }, [getAuthToken]);

  // Function to start real presentation generation
  const startRealGeneration = useCallback(async () => {
    if (isProcessing || !user) return;
    
    setIsProcessing(true);
    setCurrentStep('chatbot');

    try {
      const token = await getAuthToken();
      if (!token) {
        throw new Error('No authentication token available');
      }

      // Step 1: Create a new session and start generation
      const sessionResponse = await fetch('/api/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: 'AI in Business Presentation',
          message: 'Create a 2-slide presentation about "The Future of AI in Business" for business professionals.'
        }),
      });

      if (!sessionResponse.ok) {
        throw new Error('Failed to create session');
      }

      const sessionData = await sessionResponse.json();
      const newSessionId = sessionData.sessionId;
      setSessionId(newSessionId);

      // Step 2: Start the actual presentation generation
      const generationResponse = await fetch('/api/generate-presentation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          sessionId: newSessionId,
          slideCount: 2,
          topic: 'The Future of AI in Business',
          audience: 'Business professionals'
        }),
      });

      if (!generationResponse.ok) {
        throw new Error('Failed to start generation');
      }

      // Step 3: Start polling for progress
      const pollProgress = async () => {
        const progress = await fetchBackendProgress(newSessionId);
        if (progress) {
          updateProgressFromBackend(progress);
        }
        
        if (progress?.status === 'completed' || progress?.status === 'error') {
          setIsProcessing(false);
          setCurrentStep(null);
          return;
        }
        
        // Continue polling every 2 seconds
        setTimeout(() => pollProgress(), 2000);
      };

      pollProgress();

    } catch (error) {
      console.error('Error during generation:', error);
      updateNodeStatus(currentStep || 'chatbot', 'error', `Error: ${error instanceof Error ? error.message : 'Unknown error'}`, 0);
      setIsProcessing(false);
      setCurrentStep(null);
    }
  }, [isProcessing, currentStep, fetchBackendProgress, user, getAuthToken]);

  // Function to update nodes based on backend progress
  const updateProgressFromBackend = useCallback((progress: BackendProgress) => {
    // Map backend steps to our nodes
    const stepMapping: { [key: string]: string } = {
      'database_connected': 'chatbot',
      'user_authenticated': 'chatbot',
      'request_parsed': 'chatbot',
      'conversation_loaded': 'chatbot',
      'slide_count_analyzed': 'chatbot',
      'research_analyzed': 'research',
      'structure_generation_started': 'structure',
      'structure_generated': 'structure',
      'slide_generation_started': 'generator',
      'slides_generated': 'generator',
      'database_save_started': 'generator',
      'database_save_completed': 'generator',
      'memory_store_started': 'generator',
      'memory_store_completed': 'generator',
      'complete': 'end'
    };

    // Update each node based on backend progress
    progress.steps.forEach((step) => {
      const nodeId = stepMapping[step.id];
      if (nodeId) {
        const status = step.status === 'in_progress' ? 'active' : 
                      step.status === 'completed' ? 'completed' : 
                      step.status === 'error' ? 'error' : 'pending';
        
        const results = step.status === 'completed' ? 
          `Step completed: ${step.name}\nProgress: ${step.progress}%\nDuration: ${step.duration}s` : 
          step.status === 'in_progress' ? `Currently: ${step.name}` : undefined;
        
        updateNodeStatus(nodeId, status, results, step.progress);
      }
    });

    // Update current step
    if (progress.currentStep) {
      const nodeId = stepMapping[progress.currentStep.id];
      if (nodeId) {
        setCurrentStep(nodeId);
      }
    }

    // Update overall progress
    if (progress.status === 'completed') {
      updateNodeStatus('end', 'completed', 'Presentation ready for download!', 100);
    } else if (progress.status === 'error') {
      updateNodeStatus(currentStep || 'chatbot', 'error', 'Generation failed', 0);
    }
  }, [updateNodeStatus, currentStep]);

  const initialNodes: Node[] = useMemo(
    () => [
      {
        id: 'start',
        type: 'start',
        position: { x: 50, y: 300 },
        data: { onClick: startRealGeneration, isProcessing },
      },
      {
        id: 'chatbot',
        type: 'custom',
        position: { x: 350, y: 300 },
        data: {
          label: '1. Chatbot Agent',
          description: 'Handles conversational interactions and orchestrates the workflow',
          responsibilities: [
            'Processes user messages and maintains conversation context',
            'Determines when to trigger presentation generation',
            'Manages session state and user authentication',
            'Provides fast conversational responses'
          ],
          keyFeatures: [
            'Optimized for speed (maxTokens: 500, timeout: 10s)',
            'Simplified system prompts for faster responses',
            'Triggers research and presentation generation workflow'
          ],
          stepNumber: 1,
          status: 'pending',
          duration: '~2s'
        },
        style: {
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          border: '2px solid #4c63d2',
          borderRadius: '12px',
        },
      },
      {
        id: 'research',
        type: 'custom',
        position: { x: 700, y: 300 },
        data: {
          label: '2. Research Agent',
          description: 'Performs web research to gather information for presentations',
          responsibilities: [
            'Analyzes conversation complexity to determine query count (1-5)',
            'Generates research queries based on topic and context',
            'Performs parallel web searches using OpenAI API',
            'Synthesizes research results into comprehensive findings'
          ],
          keyFeatures: [
            'Parallel query execution (70% faster than sequential)',
            'Dynamic query count based on complexity',
            'Real web search integration',
            'Error handling with fallback results'
          ],
          stepNumber: 2,
          status: 'pending',
          duration: '~15s'
        },
        style: {
          background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
          border: '2px solid #e91e63',
          borderRadius: '12px',
        },
      },
      {
        id: 'structure',
        type: 'custom',
        position: { x: 1050, y: 300 },
        data: {
          label: '3. Presentation Structure Generator',
          description: 'Creates structured presentation plans between research and generation',
          responsibilities: [
            'Fetches all templates from database',
            'Analyzes and selects the most appropriate template',
            'Generates structured JSON for each slide',
            'Includes HTML and PptxGenJS code in output'
          ],
          keyFeatures: [
            'Template selection based on topic and research findings',
            'Structured slide planning with template integration',
            'Includes both HTML and PptxGenJS code in output',
            'Fallback mechanisms for error handling'
          ],
          stepNumber: 3,
          status: 'pending',
          duration: '~8s'
        },
        style: {
          background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
          border: '2px solid #2196f3',
          borderRadius: '12px',
        },
      },
      {
        id: 'generator',
        type: 'custom',
        position: { x: 1400, y: 300 },
        data: {
          label: '4. Presentation Generator',
          description: 'Generates the final presentation files (HTML and PPTX)',
          responsibilities: [
            'Takes structured presentation data from Structure Generator',
            'Generates individual slide HTML using template code',
            'Generates PptxGenJS code for PowerPoint creation',
            'Creates main presentation HTML with Reveal.js'
          ],
          keyFeatures: [
            'Uses pre-selected templates and slide structures',
            'Focuses only on presentation logic (no template selection)',
            'Generates both HTML and PowerPoint formats',
            'Progress tracking during generation'
          ],
          stepNumber: 4,
          status: 'pending',
          duration: '~12s'
        },
        style: {
          background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
          border: '2px solid #4caf50',
          borderRadius: '12px',
        },
      },
      {
        id: 'end',
        type: 'end',
        position: { x: 1750, y: 300 },
        data: {},
      },
      {
        id: 'template',
        type: 'custom',
        position: { x: 1050, y: 500 },
        data: {
          label: '3a. Template Service',
          description: 'Manages template database operations',
          responsibilities: [
            'Fetches templates from MongoDB',
            'Provides template data to other agents',
            'Handles template selection and retrieval'
          ],
          keyFeatures: [
            'Database connection management',
            'Template data formatting',
            'Error handling for template operations'
          ],
          stepNumber: 3,
          status: 'pending',
          duration: '~3s'
        },
        style: {
          background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
          border: '2px solid #ff9800',
          borderRadius: '12px',
        },
      },
    ],
    [startRealGeneration, isProcessing]
  );

  const initialEdges: Edge[] = useMemo(
    () => [
      {
        id: 'start-chatbot',
        source: 'start',
        target: 'chatbot',
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#10b981', strokeWidth: 3 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 20,
          height: 20,
          color: '#10b981',
        },
        label: 'User Input',
        labelStyle: { fill: '#10b981', fontWeight: 600 },
        labelBgStyle: { fill: 'white', fillOpacity: 0.8 },
      },
      {
        id: 'chatbot-research',
        source: 'chatbot',
        target: 'research',
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#667eea', strokeWidth: 3 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 20,
          height: 20,
          color: '#667eea',
        },
        label: 'Triggers Research',
        labelStyle: { fill: '#667eea', fontWeight: 600 },
        labelBgStyle: { fill: 'white', fillOpacity: 0.8 },
      },
      {
        id: 'research-structure',
        source: 'research',
        target: 'structure',
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#f093fb', strokeWidth: 3 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 20,
          height: 20,
          color: '#f093fb',
        },
        label: 'Research Findings',
        labelStyle: { fill: '#f093fb', fontWeight: 600 },
        labelBgStyle: { fill: 'white', fillOpacity: 0.8 },
      },
      {
        id: 'structure-generator',
        source: 'structure',
        target: 'generator',
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#4facfe', strokeWidth: 3 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 20,
          height: 20,
          color: '#4facfe',
        },
        label: 'Structured Data + Code',
        labelStyle: { fill: '#4facfe', fontWeight: 600 },
        labelBgStyle: { fill: 'white', fillOpacity: 0.8 },
      },
      {
        id: 'generator-end',
        source: 'generator',
        target: 'end',
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#43e97b', strokeWidth: 3 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 20,
          height: 20,
          color: '#43e97b',
        },
        label: 'Final Presentation',
        labelStyle: { fill: '#43e97b', fontWeight: 600 },
        labelBgStyle: { fill: 'white', fillOpacity: 0.8 },
      },
      {
        id: 'template-structure',
        source: 'template',
        target: 'structure',
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#fa709a', strokeWidth: 3 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 20,
          height: 20,
          color: '#fa709a',
        },
        label: 'Template Data',
        labelStyle: { fill: '#fa709a', fontWeight: 600 },
        labelBgStyle: { fill: 'white', fillOpacity: 0.8 },
      },
    ],
    []
  );

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges]);

  const onConnect = useCallback((params: any) => {
    setEdges((eds) => addEdge(params, eds));
  }, [setEdges]);

  return (
    <div style={{ width: '100vw', height: '100vh', backgroundColor: 'white' }}>
      <div className="absolute top-4 left-4 z-10 bg-white/90 backdrop-blur-sm rounded-lg p-4 shadow-lg">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">SlidesMaker Workflow</h1>
        <p className="text-gray-600 text-sm">
          Real-time workflow showing how agents process data from user input to final presentation
        </p>
        <div className="flex items-center space-x-4 mt-2">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
            <span className="text-xs text-gray-600">Pending</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
            <span className="text-xs text-gray-600">Active</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span className="text-xs text-gray-600">Completed</span>
          </div>
        </div>
        {isProcessing && (
          <div className="mt-2 p-2 bg-blue-50 rounded border border-blue-200">
            <p className="text-sm text-blue-700">
              🔄 Processing: {currentStep ? currentStep.replace('-', ' ').toUpperCase() : 'Initializing...'}
            </p>
            {backendProgress && (
              <p className="text-xs text-blue-600 mt-1">
                Overall Progress: {backendProgress.progress}% | 
                {backendProgress.currentStep ? ` Current: ${backendProgress.currentStep.name}` : ''}
              </p>
            )}
          </div>
        )}
        {!user && (
          <div className="mt-2 p-2 bg-yellow-50 rounded border border-yellow-200">
            <p className="text-sm text-yellow-700">
              ⚠️ Please log in to use the presentation generation feature
            </p>
          </div>
        )}
      </div>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-left"
        className="bg-white"
        defaultViewport={{ x: 0, y: 0, zoom: 0.8 }}
      >
        <Controls />
        <Background color="#f8f9fa" gap={16} />
      </ReactFlow>
    </div>
  );
};

export default AgentsFlow; 