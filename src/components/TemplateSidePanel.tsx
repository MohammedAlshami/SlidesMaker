'use client';

import { useState, useEffect } from 'react';

interface TemplateSlide {
  slideId: string;
  title: string;
  previewImageUrl: string;
  htmlContent: string;
  pptxgenjsCode: string;
  order: number;
}

interface Template {
  _id: string;
  name: string;
  category: string;
  description: string;
  slides: TemplateSlide[];
  createdAt: string;
  updatedAt: string;
}

interface TemplateSidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  onTemplateSelect: (template: Template) => void;
}

export default function TemplateSidePanel({
  isOpen,
  onClose,
  onTemplateSelect
}: TemplateSidePanelProps) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [selectedSlideIndex, setSelectedSlideIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    if (isOpen) {
      fetchTemplates();
    }
  }, [isOpen]);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/templates");
      if (!response.ok) {
        throw new Error("Failed to fetch templates");
      }
      const data = await response.json();
      setTemplates(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load templates");
    } finally {
      setLoading(false);
    }
  };

  const handleTemplateSelect = (template: Template) => {
    onTemplateSelect(template);
    onClose();
  };

  // Get unique categories from templates
  const categories = ['all', ...Array.from(new Set(templates.map(t => t.category)))];

  // Filter templates based on search and category
  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || template.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (!isOpen) return null;

     return (
     <div className="w-full h-full bg-white overflow-hidden flex flex-col  border border-gray-200  rounded-lg ">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900">Templates</h2>
        <button
          onClick={onClose}
          className="p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <p className="text-red-600 mb-4">{error}</p>
              <button
                onClick={fetchTemplates}
                className="px-4 py-2 bg-[#FFED52] text-black rounded-lg hover:bg-yellow-400 font-medium"
              >
                Retry
              </button>
            </div>
          </div>
        ) : (
          <div className={`h-full ${selectedTemplate ? 'flex' : ''}`}>
            {/* Template List */}
            <div className={`${selectedTemplate ? 'w-1/2 border-r border-gray-200' : 'w-full'} overflow-y-auto`}>
               <div className="p-4">
                 <h3 className="text-lg font-medium text-gray-900 mb-4">Choose a Template</h3>
                 
                 {/* Search and Filters */}
                 <div className="mb-4 space-y-3">
                   {/* Search Input */}
                   <div className="relative">
                     <input
                       type="text"
                       placeholder="Search templates..."
                       value={searchQuery}
                       onChange={(e) => setSearchQuery(e.target.value)}
                       className="w-full px-3 py-2 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                     />
                     <svg className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                     </svg>
                   </div>
                   
                   {/* Category Filter */}
                   <div className="flex flex-wrap gap-2">
                     {categories.map((category) => (
                       <button
                         key={category}
                         onClick={() => setSelectedCategory(category)}
                         className={`px-3 py-1 text-xs rounded-full border transition-colors ${
                           selectedCategory === category
                             ? 'bg-blue-500 text-white border-blue-500'
                             : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                         }`}
                       >
                         {category === 'all' ? 'All' : category}
                       </button>
                     ))}
                   </div>
                 </div>
                 
                                   <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredTemplates.map((template) => (
                                             <div
                         key={template._id}
                                                   className="p-2 rounded-lg border border-gray-200 cursor-pointer transition-all hover:border-blue-500 hover:bg-blue-50"
                         onClick={() => setSelectedTemplate(template)}
                       >
                        {/* Preview Image */}
                        <div className="w-full aspect-video rounded-lg overflow-hidden mb-2">
                          {template.slides.length > 0 && template.slides[0].previewImageUrl ? (
                            <img
                              src={template.slides[0].previewImageUrl}
                              alt={template.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                              <svg className="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                              </svg>
                            </div>
                          )}
                        </div>
                        
                        {/* Template Info */}
                        <div className="text-center">
                          <h4 className="text-xs font-medium text-gray-900 mb-1 truncate">{template.name}</h4>
                          <p className="text-xs text-gray-500 mb-1 truncate">{template.category}</p>
                          <p className="text-xs text-gray-400">{template.slides.length} slides</p>
                        </div>
                      </div>
                    ))}
                  </div>
               </div>
             </div>

             {/* Template Details */}
             {selectedTemplate && (
               <div className="w-1/2 flex flex-col">
                 {/* Template Header */}
                 <div className="p-4 border-b border-gray-200">
                   <h3 className="text-lg font-semibold text-gray-900">{selectedTemplate.name}</h3>
                   <p className="text-sm text-gray-600 mt-1">{selectedTemplate.description}</p>
                   <div className="flex items-center justify-between mt-3">
                     <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                       {selectedTemplate.category}
                     </span>
                     <button
                       onClick={() => handleTemplateSelect(selectedTemplate)}
                       className="px-4 py-2 bg-[#FFED52] text-black rounded-lg hover:bg-yellow-400 transition-colors text-sm font-medium"
                     >
                       Use Template
                     </button>
                   </div>
                 </div>

                 {/* Slides Preview */}
                 <div className="flex-1 overflow-y-auto p-4">
                   <h4 className="text-sm font-medium text-gray-900 mb-3">Slides Preview</h4>
                   <div className="space-y-3">
                     {selectedTemplate.slides.map((slide, index) => (
                       <div
                         key={slide.slideId}
                         className={`p-3 rounded-lg border cursor-pointer transition-all ${
                           selectedSlideIndex === index
                             ? 'border-blue-500 bg-blue-50'
                             : 'border-gray-200 hover:border-gray-300'
                         }`}
                         onClick={() => setSelectedSlideIndex(index)}
                       >
                         <div className="aspect-video w-full overflow-hidden rounded border border-gray-200">
                           {slide.previewImageUrl ? (
                             <img
                               src={slide.previewImageUrl}
                               alt={slide.title}
                               className="w-full h-full object-cover"
                             />
                           ) : (
                             <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                               <svg className="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                 <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                               </svg>
                             </div>
                           )}
                         </div>
                         <p className="text-xs text-gray-600 mt-2 text-center">{slide.title}</p>
                       </div>
                     ))}
                   </div>
                 </div>
               </div>
             )}
          </div>
        )}
      </div>
    </div>
  );
}
