'use client';

import { useState, useRef, useEffect } from 'react';
import { uploadFile, UploadedFile } from '@/lib/fileUpload';
import TemplatesDropdown from './TemplatesDropdown';

interface Template {
  _id: string;
  name: string;
  category: string;
  description: string;
  slides: any[];
  createdAt: string;
  updatedAt: string;
}

interface ChatInputProps {
  onSubmit: (message: string, files?: File[]) => void;
  isLoading: boolean;
  academicMode?: boolean;
  onAcademicModeToggle?: (enabled: boolean) => void;
}

export default function ChatInput({ onSubmit, isLoading, academicMode = false, onAcademicModeToggle }: ChatInputProps) {
  const [input, setInput] = useState('');
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [showTemplatesDropdown, setShowTemplatesDropdown] = useState(false);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    
    onSubmit(input.trim(), pendingFiles.length > 0 ? pendingFiles : undefined);
    setInput('');
    setPendingFiles([]);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setPendingFiles(prev => [...prev, files[0]]);
    }
    // Reset the input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeFile = (index: number) => {
    setPendingFiles(prev => prev.filter((_, i) => i !== index));
  };

  const removeSelectedTemplate = () => {
    setSelectedTemplate(null);
  };

  const adjustTextareaHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 80)}px`;
    }
  };

  const fetchTemplates = async () => {
    try {
      setLoadingTemplates(true);
      const response = await fetch('/api/templates');
      if (response.ok) {
        const data = await response.json();
        setTemplates(data);
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
    } finally {
      setLoadingTemplates(false);
    }
  };

  const handleTemplateSelect = (template: Template) => {
    setSelectedTemplate(template);
    setShowTemplatesDropdown(false);
  };

  const handleTemplatesClick = () => {
    if (!showTemplatesDropdown) {
      fetchTemplates();
    }
    setShowTemplatesDropdown(!showTemplatesDropdown);
  };

  useEffect(() => {
    adjustTextareaHeight();
  }, [input]);

  return (
    <div className="bg-white px-2 pb-4 pt-2 flex-shrink-0">
      <div className="max-w-3xl mx-auto">
        <form onSubmit={handleSubmit}>
          <div className="p-2 border border-gray-200 rounded-3xl focus-within:ring-1 focus-within:ring-gray-300 focus-within:border-gray-300">
            {/* Selected items display (templates and files) */}
            {(selectedTemplate || pendingFiles.length > 0) && (
              <div className="flex items-center gap-2 px-3 pb-1 flex-wrap">
                {/* Selected Template */}
                {selectedTemplate && (
                  <div className="flex items-center gap-2 bg-blue-50 px-2 py-1 rounded-lg text-xs border border-blue-200">
                    <div className="w-6 h-6 rounded border border-blue-200 overflow-hidden bg-white flex items-center justify-center">
                      {selectedTemplate.slides.length > 0 && selectedTemplate.slides[0].previewImageUrl ? (
                        <img
                          alt={selectedTemplate.name}
                          src={selectedTemplate.slides[0].previewImageUrl}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <svg className="w-3 h-3 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                        </svg>
                      )}
                    </div>
                    <span className="text-blue-700 font-medium">{selectedTemplate.name}</span>
                    <button
                      type="button"
                      onClick={removeSelectedTemplate}
                      className="text-blue-400 hover:text-blue-600"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                )}
                
                {/* Pending Files */}
                {pendingFiles.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-1 bg-gray-100 px-2 py-1 rounded-lg text-xs"
                  >
                    <svg className="w-3 h-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <span className="text-gray-700 truncate max-w-20">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
            
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message here..."
              className="w-full px-3 pt-1 pb-1 resize-none bg-white text-gray-900 placeholder-gray-500 border-0 focus:outline-none scrollbar-hide max-h-32"
              rows={1}
              disabled={isLoading}
            />
            
            <div className="flex items-center justify-between p-1">
              <div className="flex items-center gap-1">
                {/* Upload File Button */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-1.5 text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-1 focus:ring-gray-300 rounded-lg hover:border-gray-300 transition-colors"
                    title="Upload file"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  </button>
                </div>

                {/* Templates Button */}
                <div className="flex items-center gap-1">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={handleTemplatesClick}
                      className="p-1.5 text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-1 focus:ring-gray-300 rounded-lg hover:border-gray-300 transition-colors"
                      title="Choose template"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    </button>

                    {/* Templates Dropdown */}
                    <TemplatesDropdown
                      isOpen={showTemplatesDropdown}
                      onClose={() => setShowTemplatesDropdown(false)}
                      onTemplateSelect={handleTemplateSelect}
                      loadingTemplates={loadingTemplates}
                      templates={templates}
                    />
                  </div>
                </div>

                {/* Academic Mode Toggle */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAcademicModeToggle?.(!academicMode)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-2 ${
                      academicMode 
                        ? 'bg-[#FFED52]' 
                        : 'bg-gray-200'
                    }`}
                    title={academicMode ? "Academic mode enabled" : "Enable academic mode"}
                  >
                    <span
                      className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                        academicMode ? 'translate-x-5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <span className={`text-xs font-medium ${
                    academicMode ? 'text-gray-700' : 'text-gray-500'
                  }`}>
                    Academic Mode
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileInputChange}
                  className="hidden"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                />
              </div>
              
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="bg-[#FFED52] text-black w-8 h-8 rounded-full hover:bg-gray-800 focus:outline-none focus:ring-1 focus:ring-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0 flex items-center justify-center"
              >
                {isLoading ? (
                  <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></div>
                    <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" style={{animationDelay: '0.1s'}}></div>
                    <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                  </div>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}