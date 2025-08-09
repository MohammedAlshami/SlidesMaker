import mongoose from 'mongoose';

export interface ISlide {
  _id?: string;
  slideId: string;
  presentationId: string;
  title: string;
  content: string;
  htmlContent: string;
  pptxgenjsCode?: string;  // NEW: PptxGenJS code for this slide
  order: number;
  templateId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SlideSchema = new mongoose.Schema({
  slideId: {
    type: String,
    required: true,
    unique: true,
  },
  presentationId: {
    type: String,
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  htmlContent: {
    type: String,
    required: true,
  },
  pptxgenjsCode: {
    type: String,
    required: false,  // NEW: PptxGenJS code field
  },
  order: {
    type: Number,
    required: true,
  },
  templateId: {
    type: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

SlideSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

// Create compound index for efficient querying
SlideSchema.index({ presentationId: 1, order: 1 });

export default mongoose.models.Slide || 
  mongoose.model<ISlide>('Slide', SlideSchema); 