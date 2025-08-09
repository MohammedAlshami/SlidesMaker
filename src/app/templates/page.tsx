"use client";

import React, { useState, useEffect } from "react";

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

export default function TemplatesPage() {
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("for-you");
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [previewModalVisible, setPreviewModalVisible] = useState(false);
  const [selectedSlideIndex, setSelectedSlideIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"preview" | "html" | "pptxgenjs">("preview");

  // Predefined categories with display names
  const predefinedCategories = [
    { key: "for-you", name: "For you" },
    { key: "starred", name: "Starred" },
    { key: "business", name: "Business" },
    { key: "social-media", name: "Social Media" },
    { key: "education", name: "Education" },
    { key: "video", name: "Video" },
    { key: "marketing", name: "Marketing" },
    { key: "print-products", name: "Print Products" },
    { key: "cards-invitations", name: "Cards & Invitations" },
  ];

  useEffect(() => {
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
        setError(
          err instanceof Error ? err.message : "Failed to load templates"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTemplates();
  }, []);

  const deleteTemplate = async (templateId: string) => {
    try {
      const response = await fetch(`/api/templates/${templateId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setTemplates((prev) => prev.filter((t) => t._id !== templateId));
        setSelectedTemplate(null);
      }
    } catch (error) {
      console.error("Error deleting template:", error);
    }
  };

  const filteredTemplates =
    selectedCategory === "for-you"
      ? templates
      : templates.filter((t) => t.category === selectedCategory);

  const categories =
    templates && templates.length > 0
      ? Array.from(new Set(templates.map((t) => t.category)))
      : [];

  const getCategoryIcon = (category: string) => {
    const icons: { [key: string]: JSX.Element } = {
      "for-you": (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ),
      starred: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
        </svg>
      ),
      business: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clipRule="evenodd" />
        </svg>
      ),
      "social-media": (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
        </svg>
      ),
      education: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838l-2.727 1.17 1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z" />
        </svg>
      ),
      video: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
        </svg>
      ),
      marketing: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
        </svg>
      ),
      "print-products": (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a2 2 0 002 2h6a2 2 0 002-2v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z" clipRule="evenodd" />
        </svg>
      ),
      "cards-invitations": (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
        </svg>
      ),
    };
    return icons[category] || (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
      </svg>
    );
  };

  const getCategoryColor = (category: string) => {
    const colors: { [key: string]: string } = {
      "for-you": "bg-purple-100 text-purple-800 border-purple-300",
      starred: "bg-gray-100 text-gray-800 border-gray-300",
      business: "bg-teal-100 text-teal-800 border-teal-300",
      "social-media": "bg-red-100 text-red-800 border-red-300",
      education: "bg-pink-100 text-pink-800 border-pink-300",
      video: "bg-purple-100 text-purple-800 border-purple-300",
      "print-products": "bg-purple-100 text-purple-800 border-purple-300",
      "cards-invitations": "bg-green-100 text-green-800 border-green-300",
      creative: "bg-green-100 text-green-800",
      academic: "bg-purple-100 text-purple-800",
      technical: "bg-orange-100 text-orange-800",
      marketing: "bg-cyan-100 text-cyan-800",
    };
    return colors[category] || "bg-gray-100 text-gray-800 border-gray-300";
  };

  const renderTemplateCard = (template: Template) => {
    const previewImage = template.slides.length > 0 ? template.slides[0].previewImageUrl : null;
    
    return (
      <div
        key={template._id}
        className="group cursor-pointer transition-transform duration-200 hover:scale-105"
        onClick={() => {
          setSelectedTemplate(template);
          setSelectedSlideIndex(0);
          setPreviewModalVisible(true);
        }}
      >
        <div className="relative">
          {previewImage ? (
            <div className="aspect-video w-full overflow-hidden rounded-xl border border-gray-200">
              <img
                alt={template.name}
                src={previewImage}
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="aspect-video w-full rounded-xl border border-gray-200 bg-gray-100 flex items-center justify-center">
              <div className="text-gray-400 text-center">
                <svg className="w-12 h-12 mx-auto mb-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                </svg>
                <p className="text-sm">No Preview</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center flex-col">
        <p className="text-red-600 mb-4">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Back Arrow - Top Left Corner */}
      <button
        onClick={() => (window.location.href = "/")}
        className="absolute top-6 left-6 p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors bg-white border border-gray-200 shadow-sm z-10"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Category Filter */}
        <div className="mb-8">
          <div className="mb-4">
            <h2 className="text-2xl font-bold text-gray-900">Templates</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            {predefinedCategories.map((category) => {
              const categoryCount = templates.filter(
                (t) => t.category === category.key
              ).length;
              const isSelected = selectedCategory === category.key;
              return (
                <button
                  key={category.key}
                  onClick={() => setSelectedCategory(category.key)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 border ${
                    isSelected
                      ? "bg-purple-100 text-purple-800 border-purple-300 shadow-sm"
                      : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
                  }`}
                >
                  <span className={`${isSelected ? "text-purple-600" : "text-gray-500"}`}>
                    {getCategoryIcon(category.key)}
                  </span>
                  <span>{category.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Templates Grid */}
        {filteredTemplates && filteredTemplates.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 gap-6">
            {filteredTemplates.map((template) => renderTemplateCard(template))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="text-gray-400 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No templates found</h3>
            <p className="text-gray-600">Templates will appear here once created</p>
          </div>
        )}
      </div>

      {/* Template Preview Modal */}
      {previewModalVisible && selectedTemplate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4">
          <div className="bg-white rounded-2xl w-full max-w-6xl max-h-[95vh] flex flex-col overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-3 sm:p-4 border-b border-gray-200 flex-shrink-0">
              <div className="min-w-0 flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 truncate">{selectedTemplate.name}</h2>
                <p className="text-gray-600 text-xs sm:text-sm truncate">{selectedTemplate.description}</p>
              </div>
              <button
                onClick={() => setPreviewModalVisible(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0 ml-2 sm:ml-4"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 flex flex-col min-h-0">
              {/* Main Preview Area */}
              <div className="flex-1 p-3 sm:p-4">
                <div className="h-full flex flex-col">
                  {/* Large Preview */}
                  <div className="mb-3 sm:mb-4">
                    <div className="aspect-video w-full rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                      <img
                        src={selectedTemplate.slides[selectedSlideIndex].previewImageUrl}
                        alt={selectedTemplate.slides[selectedSlideIndex].title}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  </div>

                  {/* Thumbnail Navigation */}
                  <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
                    <button
                      disabled={selectedSlideIndex === 0}
                      onClick={() => setSelectedSlideIndex(selectedSlideIndex - 1)}
                      className={`p-1.5 sm:p-2 rounded-lg transition-colors flex-shrink-0 ${
                        selectedSlideIndex === 0
                          ? "text-gray-300 cursor-not-allowed"
                          : "text-gray-600 hover:bg-gray-100"
                      }`}
                    >
                      <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>

                    <div className="flex-1 flex space-x-1.5 sm:space-x-2 overflow-x-auto scrollbar-hide">
                      {selectedTemplate.slides.map((slide, index) => (
                        <button
                          key={slide.slideId}
                          onClick={() => setSelectedSlideIndex(index)}
                          className={`flex-shrink-0 aspect-video w-16 sm:w-20 rounded-lg overflow-hidden border-2 transition-all ${
                            selectedSlideIndex === index
                              ? "border-purple-500 scale-105"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <img
                            src={slide.previewImageUrl}
                            alt={slide.title}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>

                    <button
                      disabled={selectedSlideIndex === selectedTemplate.slides.length - 1}
                      onClick={() => setSelectedSlideIndex(selectedSlideIndex + 1)}
                      className={`p-1.5 sm:p-2 rounded-lg transition-colors flex-shrink-0 ${
                        selectedSlideIndex === selectedTemplate.slides.length - 1
                          ? "text-gray-300 cursor-not-allowed"
                          : "text-gray-600 hover:bg-gray-100"
                      }`}
                    >
                      <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
