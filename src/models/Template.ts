import mongoose, { Document, Schema } from 'mongoose';

export interface TemplateSlide {
  slideId: string;
  title: string;
  previewImageUrl: string;
  htmlContent: string;
  pptxgenjsCode: string;
  order: number;
}

export interface Template extends Document {
  _id: string;
  name: string;
  category: string;
  description: string;
  slides: TemplateSlide[];
  createdAt: Date;
  updatedAt: Date;
}

const TemplateSlideSchema = new Schema<TemplateSlide>({
  slideId: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  previewImageUrl: {
    type: String,
    required: true,
  },
  htmlContent: {
    type: String,
    required: true,
  },
  pptxgenjsCode: {
    type: String,
    required: true,
  },
  order: {
    type: Number,
    required: true,
  },
});

const TemplateSchema = new Schema<Template>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
    },
    category: {
      type: String,
      required: true,
      enum: ['business', 'creative', 'minimalist', 'modern', 'classic'],
    },
    description: {
      type: String,
      required: true,
    },
    slides: {
      type: [TemplateSlideSchema],
      required: true,
      validate: {
        validator: function(slides: TemplateSlide[]) {
          return slides && slides.length > 0;
        },
        message: 'Template must have at least one slide',
      },
    },
  },
  {
    timestamps: true,
    collection: 'templates',
  }
);

// Index for efficient querying
TemplateSchema.index({ category: 1 });
TemplateSchema.index({ name: 1 });

// Virtual for slide count
TemplateSchema.virtual('slideCount').get(function() {
  return this.slides.length;
});

// Method to get slide by ID
TemplateSchema.methods.getSlideById = function(slideId: string): TemplateSlide | undefined {
  return this.slides.find((slide: TemplateSlide) => slide.slideId === slideId);
};

// Method to add slide
TemplateSchema.methods.addSlide = function(slide: TemplateSlide): void {
  this.slides.push(slide);
  this.slides.sort((a: TemplateSlide, b: TemplateSlide) => a.order - b.order);
};

// Method to remove slide
TemplateSchema.methods.removeSlide = function(slideId: string): boolean {
  const initialLength = this.slides.length;
  this.slides = this.slides.filter((slide: TemplateSlide) => slide.slideId !== slideId);
  return this.slides.length < initialLength;
};

// Method to update slide
TemplateSchema.methods.updateSlide = function(slideId: string, updates: Partial<TemplateSlide>): boolean {
  const slideIndex = this.slides.findIndex((slide: TemplateSlide) => slide.slideId === slideId);
  if (slideIndex === -1) return false;
  
  this.slides[slideIndex] = { ...this.slides[slideIndex], ...updates };
  return true;
};

// Static method to find templates by category
TemplateSchema.statics.findByCategory = function(category: string) {
  return this.find({ category });
};

// Static method to find templates with minimum slide count
TemplateSchema.statics.findByMinSlideCount = function(minCount: number) {
  return this.find({
    $expr: { $gte: [{ $size: "$slides" }, minCount] }
  });
};

export default mongoose.models.Template || mongoose.model<Template>('Template', TemplateSchema); 