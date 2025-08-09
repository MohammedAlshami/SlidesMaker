import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Template from '@/models/Template';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const id = searchParams.get('id');

    if (id) {
      // Get specific template by ID
      const template = await Template.findById(id);
      if (!template) {
        return NextResponse.json(
          { error: 'Template not found' },
          { status: 404 }
        );
      }
      return NextResponse.json(template);
    }

    if (category) {
      // Get templates by category
      const templates = await Template.find({ category });
      return NextResponse.json(templates);
    }

    // Get all templates
    const templates = await Template.find({}).sort({ createdAt: -1 });
    return NextResponse.json(templates);

  } catch (error) {
    console.error('Error fetching templates:', error);
    return NextResponse.json(
      { error: 'Failed to fetch templates' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const templateData = await request.json();
    
    console.log('POST request received for new template');
    console.log('Template data received:', templateData);
    
    // Create new template with the new structure
    const newTemplateData = {
      name: templateData.name || 'Untitled Template',
      category: templateData.category || 'business',
      description: templateData.description || '',
      slides: templateData.slides || [],
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    console.log('New template data being saved:', newTemplateData);
    
    // Create new template
    const template = new Template(newTemplateData);
    
    await template.save();
    
    console.log('Saved template to database:', template);
    
    return NextResponse.json(template, { status: 201 });
  } catch (error) {
    console.error('Error creating template:', error);
    return NextResponse.json(
      { error: 'Failed to create template' },
      { status: 500 }
    );
  }
}