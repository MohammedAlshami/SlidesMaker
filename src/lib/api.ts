import { config, getApiPath } from './config';

// Types for API requests and responses
export interface ChatRequest {
  message: string;
  session_id: string;
  user_email?: string;
  type?: 'chat' | 'research';
  conversation_history?: Array<{
    role: string;
    content: string;
    timestamp: Date;
  }>;
  template_chosen?: string; // Template ID if a template is selected
  files?: Array<{
    name: string;
    url: string;
  }>; // Array of uploaded files with their Supabase URLs
}

export interface ChatResponse {
  message: string;
  type?: 'normal' | 'research' | 'presentation';
  actions?: {
    startResearch?: boolean;
    startGeneration?: boolean;
    showResearchCanvas?: boolean;
  };
  metadata?: {
    topic?: string | null;
    slideCount?: number | null;
    audience?: string | null;
    isDirectRequest?: boolean;
  };
  session_id: string;
  job_id?: string;
  status?: string;
}

export interface Session {
  session_id: string;
  title: string;
  created_at?: string;
  updated_at?: string;
  messages?: any[];
}

export interface SessionRequest {
  title: string;
  sessionId?: string; // Optional since backend now generates it
  user_email?: string;
}

export interface ResearchRequest {
  query?: string;
  topic?: string;
  session_id: string;
  user_email?: string;
  context?: string;
}

export interface ResearchResponse {
  job_id: string;
  status: string;
  message?: string;
}

// Generic API client
class ApiClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = config.backend.baseUrl;
    console.log('🔧 ApiClient initialized with baseUrl:', this.baseUrl);
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    console.log('🌐 Making request to:', url);
    
    const defaultHeaders = {
      'Content-Type': 'application/json',
    };

    const config: RequestInit = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      console.log('📡 Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ API request failed:', response.status, errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      // Handle empty responses
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = await response.json();
        console.log('✅ API response data:', data);
        return data;
      } else {
        console.log('✅ API response (no JSON)');
        return {} as T;
      }
    } catch (error) {
      console.error(`❌ API request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  // Chat API
  async sendChatMessage(request: ChatRequest): Promise<ChatResponse> {
    console.log('💬 Sending chat message:', request);
    return this.request<ChatResponse>(getApiPath('/chat'), {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  // Sessions API
  async getSessions(userEmail?: string): Promise<Session[]> {
    const params = userEmail ? `?user_email=${encodeURIComponent(userEmail)}` : '';
    console.log('📋 Getting sessions for user:', userEmail);
    return this.request<Session[]>(getApiPath(`/sessions${params}`));
  }

  async getSession(sessionId: string, userEmail?: string): Promise<Session> {
    const params = userEmail ? `?user_email=${encodeURIComponent(userEmail)}` : '';
    console.log('📋 Getting session:', sessionId, 'for user:', userEmail);
    return this.request<Session>(getApiPath(`/sessions/${sessionId}${params}`));
  }

  async createSession(request: SessionRequest): Promise<Session> {
    console.log('📋 Creating session:', request);
    return this.request<Session>(getApiPath('/sessions'), {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  // Research API
  async startResearch(request: ResearchRequest): Promise<ResearchResponse> {
    console.log('🔬 Starting research:', request);
    return this.request<ResearchResponse>(getApiPath('/research'), {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async getResearchStatus(jobId: string): Promise<ResearchResponse> {
    console.log('🔬 Getting research status for job:', jobId);
    return this.request<ResearchResponse>(getApiPath(`/research/${jobId}/status`));
  }

  // Health check
  async healthCheck(): Promise<{ status: string; message: string }> {
    console.log('🏥 Checking health...');
    return this.request<{ status: string; message: string }>('/health');
  }
}

// Export singleton instance
export const apiClient = new ApiClient(); 