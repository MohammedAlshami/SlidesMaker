import mongoose from 'mongoose';

export interface IMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface IResearchStep {
  id: string;
  name: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'error';
  result?: string;
  estimatedTime: number;
}

export interface IResearchPhase {
  steps: IResearchStep[];
  currentStep: number;
  totalSteps: number;
  startTime: number;
  endTime?: number;
}

export interface IConversation {
  _id?: string;
  sessionId: string;
  userEmail: string;
  title: string;
  messages: IMessage[];
  researchPhase?: IResearchPhase;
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
  createdAt: Date;
  updatedAt: Date;
  lastActivity: Date;
}

const MessageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant'],
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const ResearchStepSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed', 'error'],
    default: 'pending',
  },
  result: {
    type: String,
  },
  estimatedTime: {
    type: Number,
    required: true,
  },
});

const ResearchPhaseSchema = new mongoose.Schema({
  steps: [ResearchStepSchema],
  currentStep: {
    type: Number,
    default: 0,
  },
  totalSteps: {
    type: Number,
    required: true,
  },
  startTime: {
    type: Number,
    required: true,
  },
  endTime: {
    type: Number,
  },
});

const ConversationSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    unique: true,
  },
  userEmail: {
    type: String,
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
    default: 'New Chat',
  },
  messages: [MessageSchema],
  researchPhase: ResearchPhaseSchema,
  researchFindings: {
    summary: String,
    keyFindings: [String],
    sources: [{
      url: String,
      title: String,
      snippet: String,
      relevance: Number,
      domain: String
    }],
    recommendations: [String]
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  lastActivity: {
    type: Date,
    default: Date.now,
  },
});

ConversationSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  this.lastActivity = new Date();
  next();
});

// Add compound indexes for better query performance
ConversationSchema.index({ userEmail: 1, lastActivity: -1 });
ConversationSchema.index({ userEmail: 1, title: 1 });
ConversationSchema.index({ 'messages.content': 'text' }); // For text search

export default mongoose.models.Conversation || 
  mongoose.model<IConversation>('Conversation', ConversationSchema);