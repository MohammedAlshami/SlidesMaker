import mongoose, { Schema, Document } from 'mongoose';

export interface ISlideTemplate extends Document {
  id: string;
  category: string;
  description: string;
  code: string; // The actual React component code as a string
  html_content?: string; // HTML content for the template
  pptxgenjs_code?: string; // PptxGenJS code for the template
  image_preview_url?: string; // URL for the preview image
}

const SlideTemplateSchema = new Schema<ISlideTemplate>({
  id: { type: String, required: true, unique: true },
  category: { type: String, required: true },
  description: { type: String, required: true },
  code: { type: String, required: true },
  html_content: { type: String, required: false },
  pptxgenjs_code: { type: String, required: false },
  image_preview_url: { type: String, required: false }
}, {
  timestamps: false // We don't need timestamps for the simplified schema
});

// Create index for faster queries
SlideTemplateSchema.index({ category: 1 });
SlideTemplateSchema.index({ id: 1 });

export default mongoose.models.SlideTemplate || mongoose.model<ISlideTemplate>('SlideTemplate', SlideTemplateSchema, 'slide_templates');