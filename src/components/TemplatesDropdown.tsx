'use client';

import { useState, useEffect, useRef } from 'react';

interface Template {
  _id: string;
  name: string;
  category: string;
  description: string;
  slides: any[];
  createdAt: string;
  updatedAt: string;
}

interface TemplatesDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  onTemplateSelect: (template: Template) => void;
  loadingTemplates: boolean;
  templates: Template[];
}

export default function TemplatesDropdown({
  isOpen,
  onClose,
  onTemplateSelect,
  loadingTemplates,
  templates
}: TemplatesDropdownProps) {
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div 
      ref={dropdownRef}
      className="absolute bottom-full  p-2 left-0 mb-16 w-[700px] bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto"
    >
      <div className="p-2">
        <h3 className="text-sm font-medium text-gray-900">Choose Template</h3>
      </div>
      <div className="p-1">
        {loadingTemplates ? (
          <div className="flex items-center justify-center py-4">
            <div className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin"></div>
          </div>
        ) : templates.length > 0 ? (
          templates.map((template) => {
            const previewImage = template.slides.length > 0 ? template.slides[0].previewImageUrl : null;
            
            return (
              <button
                key={template._id}
                onClick={() => onTemplateSelect(template)}
                className="w-full max-w-xs text-left p-2 hover:bg-gray-50 rounded-lg transition-colors"
              >
                <div className="w-full flex flex-col items-center gap-2">
                  {/* Preview Image */}
                  <div className="w-full flex-shrink-0">
                    {previewImage ? (
                      <div className="w-full h-40 overflow-hidden rounded-lg border border-gray-200">
                        <img
                          alt={template.name}
                          src={previewImage}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-24 h-24 rounded-lg border border-gray-200 bg-gray-100 flex items-center justify-center">
                        <div className="text-gray-400">
                          <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Template Info */}
                  <div className="flex-1 min-w-0 text-center">
                    <div className="text-sm font-medium text-gray-900 truncate">{template.name}</div>
                    <div className="text-xs text-gray-500 truncate">{template.category}</div>
                  </div>
                </div>
              </button>
            );
          })
        ) : (
          <div className="text-center py-4 text-gray-500 text-sm">
            No templates available
          </div>
        )}
      </div>
    </div>
  );
} 