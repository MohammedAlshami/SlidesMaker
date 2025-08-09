import mongoose from 'mongoose';

export interface IImage {
  _id?: string;
  title: string;
  imageUrl: string;
  query: string;
  alt: string;
  width: number;
  height: number;
  color: string;
  unsplashId: string;
  createdAt: Date;
  updatedAt: Date;
}

const ImageSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  imageUrl: {
    type: String,
    required: true,
  },
  query: {
    type: String,
    required: true,
    index: true, // Index for fast lookups by search query
  },
  alt: {
    type: String,
    required: true,
  },
  width: {
    type: Number,
    required: true,
  },
  height: {
    type: Number,
    required: true,
  },
  color: {
    type: String,
    default: '#f3f4f6',
  },
  unsplashId: {
    type: String,
    required: true,
    unique: true,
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

ImageSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

// Create compound index for efficient querying
ImageSchema.index({ query: 1, createdAt: -1 });

export default mongoose.models.Image ||
  mongoose.model<IImage>('Image', ImageSchema);