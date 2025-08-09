export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  sessionId: string;
}

export interface PresentationMetadata {
  topic: string;
  audience?: string;
  duration?: string;
  style?: string;
}

export interface Slide {
  title: string;
  content: string;
  order: number;
}

export interface Presentation {
  _id?: string;
  title: string;
  description?: string;
  htmlContent: string;
  sessionId: string;
  slides: Slide[];
  metadata: PresentationMetadata;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatResponse {
  message: string;
  isGenerating?: boolean;
  presentationId?: string;
  presentationUrl?: string;
}

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}