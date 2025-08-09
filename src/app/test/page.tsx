'use client';

import { useState, useEffect } from 'react';
import ResearchProgressIndicator from "@/components/ResearchProgressIndicator";
import ChatCanvas from "@/components/ChatCanvas";

const page = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [sessionId, setSessionId] = useState('test-session-123');
  const [topic, setTopic] = useState('AI and Machine Learning');
  const [showCanvas, setShowCanvas] = useState(false);

  // Mock research findings for demonstration
  const mockResearchFindings = {
    summary: "This research explores the current state of AI and Machine Learning technologies, focusing on recent developments in deep learning, natural language processing, and their applications across various industries.",
    keyFindings: [
      "AI adoption has increased by 270% in the last 4 years across enterprises",
      "Machine learning models are becoming more accessible through cloud platforms",
      "Natural language processing has seen significant breakthroughs with transformer models",
      "AI ethics and responsible AI development are becoming critical concerns"
    ],
    sources: [
      {
        url: "https://example.com/ai-adoption-2024",
        title: "Enterprise AI Adoption Trends 2024",
        snippet: "Comprehensive study showing 270% increase in AI adoption...",
        relevance: 0.95,
        domain: "research.com"
      },
      {
        url: "https://example.com/ml-cloud-platforms",
        title: "Cloud-Based Machine Learning Platforms",
        snippet: "Analysis of major cloud providers and their ML offerings...",
        relevance: 0.88,
        domain: "techreview.com"
      }
    ],
    recommendations: [
      "Focus on practical AI applications rather than theoretical concepts",
      "Include case studies of successful AI implementations",
      "Address ethical considerations and responsible AI development",
      "Highlight future trends and emerging technologies"
    ]
  };

  // Simulate research progress
  useEffect(() => {
    if (isVisible) {
      // Simulate research completion after 2 seconds
      const timer = setTimeout(() => {
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [isVisible]);

  return (
    <div className="p-8 space-y-6">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Research Progress Indicator Test</h1>
        
        <div className="space-y-2">
          <label className="block text-sm font-medium">
            Topic:
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="ml-2 px-3 py-1 border rounded"
            />
          </label>
          
          <label className="block text-sm font-medium">
            Session ID:
            <input
              type="text"
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              className="ml-2 px-3 py-1 border rounded"
            />
          </label>
        </div>

        <div className="space-x-4">
          <button
            onClick={() => setIsVisible(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Start Research Simulation
          </button>
          
          <button
            onClick={() => setIsVisible(false)}
            className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
          >
            Stop Simulation
          </button>

          <button
            onClick={() => setShowCanvas(!showCanvas)}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          >
            {showCanvas ? 'Hide' : 'Show'} Research Canvas
          </button>
        </div>
      </div>

      <ResearchProgressIndicator 
        isVisible={isVisible}
        sessionId={sessionId}
        topic={topic}
        onComplete={(results) => {
          console.log('Research completed with results:', results);
        }}
        onError={(error) => {
          console.error('Research failed:', error);
        }}
        onOpenCanvas={() => setShowCanvas(!showCanvas)}
        isCanvasOpen={showCanvas}
      />

      {/* ChatCanvas Component */}
      <ChatCanvas
        isOpen={showCanvas}
        onClose={() => setShowCanvas(false)}
        sessionId={sessionId}
        researchFindings={mockResearchFindings}
      />
    </div>
  );
};

export default page;