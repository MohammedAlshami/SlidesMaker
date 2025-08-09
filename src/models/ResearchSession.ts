import mongoose, { Schema, Document } from 'mongoose';

export interface IResearchSession extends Document {
  sessionId: string;
  userEmail: string;
  topic: string;
  queries: Array<{
    id: string;
    query: string;
    type: 'topic' | 'audience' | 'content' | 'visual' | 'citation';
    priority: 'high' | 'medium' | 'low';
  }>;
  results: Array<{
    queryId: string;
    query: string;
    results: string[];
    sources: Array<{
      url: string;
      title: string;
      snippet: string;
      relevance: number;
      domain: string;
    }>;
    summary: string;
    timestamp: Date;
  }>;
  status: 'pending' | 'in_progress' | 'completed' | 'error';
  startTime: Date;
  endTime?: Date;
  totalSources: number;
  findings?: {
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
}

const ResearchSessionSchema = new Schema<IResearchSession>({
  sessionId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  userEmail: {
    type: String,
    required: true,
    index: true
  },
  topic: {
    type: String,
    required: true
  },
  queries: [{
    id: String,
    query: String,
    type: {
      type: String,
      enum: ['topic', 'audience', 'content', 'visual', 'citation'],
      default: 'topic'
    },
    priority: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium'
    }
  }],
  results: [{
    queryId: String,
    query: String,
    results: [String],
    sources: [{
      url: String,
      title: String,
      snippet: String,
      relevance: Number,
      domain: String
    }],
    summary: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed', 'error'],
    default: 'pending'
  },
  startTime: {
    type: Date,
    default: Date.now
  },
  endTime: Date,
  totalSources: {
    type: Number,
    default: 0
  },
  findings: {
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
  }
}, {
  timestamps: true
});

// Create compound index for efficient queries
ResearchSessionSchema.index({ sessionId: 1, userEmail: 1 });

export default mongoose.models.ResearchSession || mongoose.model<IResearchSession>('ResearchSession', ResearchSessionSchema); 