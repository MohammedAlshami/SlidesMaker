import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Presentation from '@/models/Presentation';
import Slide from '@/models/Slide';

interface RouteParams {
  params: {
    id: string;
  };
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    await connectDB();
    
    const presentation = await Presentation.findOne({ presentationId: params.id });
    
    if (!presentation) {
      return NextResponse.json(
        { error: 'Presentation not found' },
        { status: 404 }
      );
    }

    // Load slides from separate collection
    const slides = await Slide.find({ presentationId: params.id }).sort({ order: 1 });
    console.log(`📊 API: Loaded ${slides.length} slides for presentation ${params.id}`);

    return NextResponse.json({
      id: presentation.presentationId,
      title: presentation.title,
      description: presentation.description,
      htmlContent: presentation.htmlContent,
      slides: slides.map(slide => ({
        slideId: slide.slideId,
        title: slide.title,
        content: slide.content,
        htmlContent: slide.htmlContent,
        pptxgenjsCode: slide.pptxgenjsCode,  // ADD: Include PptxGenJS code
        order: slide.order,
        templateId: slide.templateId
      })),
      metadata: presentation.metadata,
      createdAt: presentation.createdAt.toISOString(),
      updatedAt: presentation.updatedAt.toISOString(),
    });

  } catch (error) {
    console.error('Error fetching presentation:', error);
    return NextResponse.json(
      { error: 'Failed to fetch presentation' },
      { status: 500 }
    );
  }
}