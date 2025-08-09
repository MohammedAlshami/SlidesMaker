import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import SlideTemplate from '@/models/SlideTemplate';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    const template = await SlideTemplate.findOne({ id: params.id }).lean();
    
    if (!template) {
      return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(template);
  } catch (error) {
    console.error('Error fetching template:', error);
    return NextResponse.json(
      { error: 'Failed to fetch template' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    const templateData = await request.json();
    
    console.log('PUT request received for template:', params.id);
    console.log('Template data received:', templateData);
    
    // Ensure all fields are properly included in the update
    const updateData = {
      ...templateData,
      // Explicitly include the new fields to ensure they're saved
      html_content: templateData.html_content || '',
      pptxgenjs_code: templateData.pptxgenjs_code || '',
      image_preview_url: templateData.image_preview_url || '',
      updatedAt: new Date()
    };
    
    console.log('Update data being sent to database:', updateData);
    
    const template = await SlideTemplate.findOneAndUpdate(
      { id: params.id },
      updateData,
      { new: true, runValidators: true }
    );
    
    console.log('Updated template from database:', template);
    
    if (!template) {
      return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(template);
  } catch (error) {
    console.error('Error updating template:', error);
    return NextResponse.json(
      { error: 'Failed to update template' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    const template = await SlideTemplate.findOneAndDelete({ id: params.id });
    
    if (!template) {
      return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting template:', error);
    return NextResponse.json(
      { error: 'Failed to delete template' },
      { status: 500 }
    );
  }
}