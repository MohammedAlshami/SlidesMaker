import connectDB from './mongodb';
import mongoose from 'mongoose';
import { ObjectId } from 'mongodb';

/**
 * Fetches all templates from MongoDB with full slide data
 */
export async function getAllTemplates() {
  try {
    await connectDB();
    // Use the correct database
    const db = mongoose.connection.useDb('SlidesAi');
    const templates = await db.collection('templates').find({}).toArray();
    
    return templates.map((template: any) => ({
      id: template._id,
      name: template.name || template._id,
      category: template.category,
      description: template.description,
      slides: template.slides?.map((slide: any) => ({
        slideId: slide.slideId,
        title: slide.title,
        description: slide.description,
        htmlContent: slide.htmlContent,
        pptxgenjsCode: slide.pptxgenjsCode,
        previewImageUrl: slide.previewImageUrl,
        order: slide.order
      })) || [],
      // Legacy fields for backward compatibility
      code: template.slides?.[0]?.htmlContent || '',
      html_content: template.slides?.[0]?.htmlContent || '',
      pptxgenjs_code: template.slides?.[0]?.pptxgenjsCode || '',
      image_preview_url: template.slides?.[0]?.previewImageUrl || ''
    }));
  } catch (error) {
    console.error('Error fetching templates from database:', error);
    return [];
  }
}

/**
 * Fetches templates by category
 */
export async function getTemplatesByCategory(category: string) {
  try {
    await connectDB();
    const db = mongoose.connection.useDb('SlidesAi');
    const templates = await db.collection('templates').find({ category }).toArray();
    
    return templates.map((template: any) => ({
      id: template._id,
      category: template.category,
      description: template.description,
      code: template.slides?.[0]?.htmlContent || '',
      html_content: template.slides?.[0]?.htmlContent || '',
      pptxgenjs_code: template.slides?.[0]?.pptxgenjsCode || '',
      image_preview_url: template.slides?.[0]?.previewImageUrl || ''
    }));
  } catch (error) {
    console.error(`Error fetching templates for category ${category}:`, error);
    return [];
  }
}

/**
 * Fetches a specific template by ID
 */
export async function getTemplateById(templateId: string) {
  try {
    await connectDB();
    const db = mongoose.connection.useDb('SlidesAi');
    const template = await db.collection('templates').findOne({ _id: templateId as any });
    
    if (!template) {
      return null;
    }
    
    return {
      id: template._id,
      category: template.category,
      description: template.description,
      code: template.slides?.[0]?.htmlContent || '',
      html_content: template.slides?.[0]?.htmlContent || '',
      pptxgenjs_code: template.slides?.[0]?.pptxgenjsCode || '',
      image_preview_url: template.slides?.[0]?.previewImageUrl || ''
    };
  } catch (error) {
    console.error(`Error fetching template ${templateId}:`, error);
    return null;
  }
}

/**
 * Get templates for smart matching based on content analysis
 * For matching, we still need category and description
 */
export async function getTemplatesForMatching() {
  try {
    await connectDB();
    const db = mongoose.connection.useDb('SlidesAi');
    const templates = await db.collection('templates').find({}).toArray();
    
    // Return minimal data needed for template matching algorithm
    return templates.map((template: any) => ({
      id: template._id,
      category: template.category,
      description: template.description,
      // Create basic metadata for matching from description
      tags: [],
      layoutStructure: template.description,
      textCapacity: { totalTextLimit: 500 },
      imageRequirements: { required: template.category !== 'thank-you' },
      visualHierarchy: { primary: 'content', density: 'medium' },
      contentStructure: { 
        bestFor: [template.description],
        avoidFor: [],
        idealUseCase: template.description
      },
      responsiveness: { minScreenWidth: 768 }
    }));
  } catch (error) {
    console.error('Error fetching templates for matching:', error);
    return [];
  }
}