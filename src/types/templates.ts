export interface TemplateSlide {
  slideId: string;
  title: string;
  previewImageUrl: string;
  htmlContent: string;
  pptxgenjsCode: string;
  order: number;
}

export interface Template {
  _id: string;
  name: string;
  category: string;
  description: string;
  slides: TemplateSlide[];
  createdAt: string;
  updatedAt: string;
}

export interface ContentAnalysis {
  textDensity: 'low' | 'medium' | 'high';
  bulletPointCount: number;
  titleLength: number;
  totalCharacterCount: number;
  imageNeeds: {
    count: number;
    type: 'decorative' | 'informational' | 'hero';
    topics: string[];
  };
  structureType: 'simple' | 'detailed' | 'complex';
  hierarchyNeeds: 'flat' | 'structured' | 'multi-level';
}

export interface TemplateMatch {
  template: Template;
  score: number;
  reasons: string[];
  adjustments: string[];
}

export interface SlideTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  htmlContent: string;
  pptxgenjsCode: string;
}

export interface ResearchStep {
  id: string;
  name: string;
  description: string;
  estimatedTime: number;
  status: 'pending' | 'in-progress' | 'completed' | 'failed';
  result?: any;
  error?: string;
}

export interface ResearchPhase {
  id?: string;
  name?: string;
  description?: string;
  steps: ResearchStep[];
  currentStep: number;
  totalSteps: number;
  startTime: number;
  endTime?: number;
  status: 'pending' | 'in-progress' | 'completed' | 'failed';
}

export interface TemplateResponse {
  success: boolean;
  template?: Template;
  templates?: Template[];
  error?: string;
}

export interface CreateTemplateRequest {
  name: string;
  category: string;
  description: string;
  slides: TemplateSlide[];
}

export interface UpdateTemplateRequest {
  name?: string;
  category?: string;
  description?: string;
  slides?: TemplateSlide[];
}

export interface TemplateFilters {
  category?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface TemplateStats {
  totalTemplates: number;
  totalSlides: number;
  categories: {
    [category: string]: number;
  };
}

// Template categories
export const TEMPLATE_CATEGORIES = [
  'business',
  'creative', 
  'minimalist',
  'modern',
  'classic'
] as const;

export type TemplateCategory = typeof TEMPLATE_CATEGORIES[number];

// Template card props for UI
export interface TemplateCardProps {
  template: Template;
  onClick: (template: Template) => void;
  onEdit?: (template: Template) => void;
  onDelete?: (template: Template) => void;
}

// Template modal props for UI
export interface TemplateModalProps {
  template: Template;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: (template: Template) => void;
}

// Slide preview props for UI
export interface SlidePreviewProps {
  slide: TemplateSlide;
  isSelected: boolean;
  onClick: (slide: TemplateSlide) => void;
  size?: 'small' | 'medium' | 'large';
}

// Template gallery props for UI
export interface TemplateGalleryProps {
  template: Template;
  selectedSlideId?: string;
  onSlideSelect: (slide: TemplateSlide) => void;
}

// Code viewer props for UI
export interface CodeViewerProps {
  htmlContent: string;
  pptxgenjsCode: string;
  activeTab: 'html' | 'pptxgenjs';
  onTabChange: (tab: 'html' | 'pptxgenjs') => void;
}