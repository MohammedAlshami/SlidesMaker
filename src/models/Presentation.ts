import mongoose from 'mongoose';

export interface IPresentation {
  _id?: string;
  presentationId?: string;
  title: string;
  description?: string;
  htmlContent: string;
  pptxgenjsCode?: string;  // NEW: Combined PptxGenJS code for all slides
  sessionId: string;
  userEmail: string;
  slideCount?: number;
  slideIds?: string[]; // References to slides in separate collection
  metadata: {
    topic?: string;
    audience?: string;
    duration?: string;
    style?: string;
    researchResults?: number;
    researchStepsCompleted?: number;
    enhancedProcess?: boolean;
    slideFiles?: {
      slideId: string;
      templateId?: string;
    }[];
  };
  createdAt: Date;
  updatedAt: Date;
}

// Slide schema moved to separate Slide model

const PresentationSchema = new mongoose.Schema({
  presentationId: {
    type: String,
    required: true,
    unique: true,
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
  },
  htmlContent: {
    type: String,
    required: true,
  },
  pptxgenjsCode: {
    type: String,
    required: false,  // NEW: Combined PptxGenJS code field
  },
  sessionId: {
    type: String,
    required: true,
  },
  userEmail: {
    type: String,
    required: true,
    index: true,
  },
  slideCount: {
    type: Number,
    required: true,
  },
  slideIds: [String], // References to slides in separate collection
  metadata: {
    topic: String,
    audience: String,
    duration: String,
    style: String,
    researchResults: Number,
    researchStepsCompleted: Number,
    enhancedProcess: Boolean,
    slideFiles: [{
      slideId: String,
      templateId: String,
    }],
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

PresentationSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

export default mongoose.models.Presentation || 
  mongoose.model<IPresentation>('Presentation', PresentationSchema);