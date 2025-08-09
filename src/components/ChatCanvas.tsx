'use client';

import React, { useState, useEffect, useRef } from 'react';
import { X, FileText, Search, Presentation } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface ChatCanvasProps {
  isOpen: boolean;
  onClose: () => void;
  sessionId: string;
  researchFindings?: {
    summary: string;
    keyFindings: string[];
    sources: Array<{
      url: string;
      title: string;
      snippet: string;
      relevance: number;
      domain: string;
    }>;
    recommendations: string[];
  };
  messages?: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: Date;
    type?: 'message' | 'research-progress' | 'chat-progress';
    progressData?: {
      sessionId?: string;
      status?: string;
      progress?: number;
      currentStep?: string;
    };
  }>;
}

type TabType = 'research' | 'slides-content' | 'presentation-slides';

export default function ChatCanvas({ 
  isOpen, 
  onClose, 
  sessionId, 
  researchFindings,
  messages = []
}: ChatCanvasProps) {
  const [activeTab, setActiveTab] = useState<TabType>('research');
  const canvasRef = useRef<HTMLDivElement>(null);

  // Debug logging for research findings
  useEffect(() => {
    console.log('🔍 ChatCanvas received researchFindings:', researchFindings);
    if (researchFindings) {
      console.log('🔍 Research findings structure:', {
        summary: researchFindings.summary,
        keyFindings: researchFindings.keyFindings,
        sources: researchFindings.sources,
        recommendations: researchFindings.recommendations
      });
    }
  }, [researchFindings]);

  // Handle escape key to close canvas
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const tabs = [
    { id: 'research' as TabType, label: 'Research Findings', icon: Search },
    { id: 'slides-content' as TabType, label: 'Slides Content', icon: FileText },
    { id: 'presentation-slides' as TabType, label: 'Presentation Slides', icon: Presentation },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'research':
        return (
          <div className="h-full overflow-y-auto p-4 min-h-0">
            <div className="max-w-4xl mx-auto">
              {researchFindings ? (
                <div className="space-y-6">
                  {/* Summary */}
                  <div className="bg-white rounded-lg border border-gray-200 p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Research Summary</h3>
                    <div className="prose prose-sm max-w-none">
                      <ReactMarkdown>{researchFindings.summary || 'No summary available'}</ReactMarkdown>
                    </div>
                  </div>

                  {/* Key Findings */}
                  {researchFindings.keyFindings && researchFindings.keyFindings.length > 0 && (
                    <div className="bg-white rounded-lg border border-gray-200 p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-3">Key Findings</h3>
                      <ul className="space-y-2">
                        {researchFindings.keyFindings.map((finding, index) => (
                          <li key={index} className="flex items-start space-x-2">
                            <span className="text-blue-500 mt-1">•</span>
                            <span className="text-gray-700">{finding}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Sources */}
                  {researchFindings.sources && researchFindings.sources.length > 0 && (
                    <div className="bg-white rounded-lg border border-gray-200 p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-3">
                        Sources ({researchFindings.sources.length})
                      </h3>
                      <div className="space-y-3">
                        {researchFindings.sources.map((source, index) => (
                          <div key={index} className="border-l-4 border-blue-200 pl-4">
                            <a
                              href={source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-800 font-medium"
                            >
                              {source.title}
                            </a>
                            <p className="text-sm text-gray-500 mt-1">{source.domain}</p>
                            {source.snippet && (
                              <p className="text-sm text-gray-600 mt-1">{source.snippet}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recommendations */}
                  {researchFindings.recommendations && researchFindings.recommendations.length > 0 && (
                    <div className="bg-white rounded-lg border border-gray-200 p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-3">Recommendations</h3>
                      <ul className="space-y-2">
                        {researchFindings.recommendations.map((recommendation, index) => (
                          <li key={index} className="flex items-start space-x-2">
                            <span className="text-green-500 mt-1">•</span>
                            <span className="text-gray-700">{recommendation}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  <Search className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>No research findings available yet.</p>
                  <p className="text-sm">Research findings will appear here once research is completed.</p>
                </div>
              )}
            </div>
          </div>
        );

      case 'slides-content':
        return (
          <div className="h-full overflow-y-auto p-4 min-h-0">
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Slides Content</h3>
                <div className="text-center text-gray-500 py-8">
                  <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>Slides content will appear here once generated.</p>
                  <p className="text-sm">This will show the structured content for your presentation slides.</p>
                </div>
              </div>
            </div>
          </div>
        );

      case 'presentation-slides':
        return (
          <div className="h-full overflow-y-auto p-4 min-h-0">
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Presentation Slides</h3>
                <div className="text-center text-gray-500 py-8">
                  <Presentation className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>Presentation slides will appear here once generated.</p>
                  <p className="text-sm">This will show the actual presentation slides and preview.</p>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="h-full flex flex-col bg-white rounded-lg shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 rounded-t-lg flex-shrink-0">
        <div className="flex items-center space-x-4">
          <div className="flex space-x-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <X className="w-5 h-5 text-gray-600" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden min-h-0">
        {renderTabContent()}
      </div>
    </div>
  );
} 