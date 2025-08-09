import mongoose, { Schema, Document } from 'mongoose';

export interface IPrompt extends Document {
  id: string;
  name: string;
  description: string;
  content: string;
  variables: string[]; // Variables that can be replaced in the prompt
  category: 'system' | 'generation' | 'analysis' | 'enhancement';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PromptSchema = new Schema<IPrompt>({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String, required: true },
  content: { type: String, required: true },
  variables: [{ type: String }],
  category: { 
    type: String, 
    required: true,
    enum: ['system', 'generation', 'analysis', 'enhancement']
  },
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

// Create index for faster queries
PromptSchema.index({ category: 1 });
PromptSchema.index({ isActive: 1 });
PromptSchema.index({ id: 1 });

export default mongoose.models.Prompt || mongoose.model<IPrompt>('Prompt', PromptSchema, 'prompts');