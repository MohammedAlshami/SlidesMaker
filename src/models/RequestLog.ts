import mongoose, { Document, Schema } from 'mongoose';

export interface IRequestLog extends Document {
  userEmail: string;
  endpoint: string;
  method: string;
  payload: any;
  response: any;
  statusCode: number;
  userAgent?: string;
  ipAddress?: string;
  duration: number;
  timestamp: Date;
  sessionId?: string;
  error?: string;
  progressSteps?: any[]; // Add progress steps tracking
}

const RequestLogSchema = new Schema<IRequestLog>({
  userEmail: { type: String, required: false, default: 'anonymous', index: true },
  endpoint: { type: String, required: true, index: true },
  method: { type: String, required: true },
  payload: { type: Schema.Types.Mixed },
  response: { type: Schema.Types.Mixed },
  statusCode: { type: Number, required: true, index: true },
  userAgent: { type: String },
  ipAddress: { type: String },
  duration: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now, index: true },
  sessionId: { type: String, index: true },
  error: { type: String },
  progressSteps: { type: Array },
});

// Add compound indexes for better query performance
RequestLogSchema.index({ userEmail: 1, timestamp: -1 });
RequestLogSchema.index({ endpoint: 1, timestamp: -1 });
RequestLogSchema.index({ sessionId: 1, timestamp: -1 });

export default mongoose.models.RequestLog || mongoose.model<IRequestLog>('RequestLog', RequestLogSchema);