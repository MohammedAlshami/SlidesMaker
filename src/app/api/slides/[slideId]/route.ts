import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Presentation from '@/models/Presentation';
import Slide from '@/models/Slide';
import { getSlideContent } from '@/lib/slideStorage';

interface RouteParams {
  params: {
    slideId: string;
  };
}

// GET - Serve individual slide HTML
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const slideId = params.slideId;
    
    // First try to get from memory
    let htmlContent = getSlideContent(slideId);
    
    // If not in memory, try to get from database
    if (!htmlContent) {
      await connectDB();
      
      // Try to get slide from separate slides collection first
      let slide = await Slide.findOne({ slideId: slideId });
      
      if (slide && slide.htmlContent) {
        htmlContent = slide.htmlContent;
        // Store in memory for future access
        if (htmlContent) {
          import('@/lib/slideStorage').then(({ storeSlideContent }) => {
            storeSlideContent(slideId, htmlContent!);
          });
        }
      } else {
        // Fallback: try to get from embedded slides in presentation
        const presentation = await Presentation.findOne({
          'slides.slideId': slideId
        });
        
        if (presentation) {
          const embeddedSlide = presentation.slides.find((s: any) => s.slideId === slideId);
          if (embeddedSlide && embeddedSlide.htmlContent) {
            htmlContent = embeddedSlide.htmlContent;
            // Store in memory for future access
            if (htmlContent) {
              import('@/lib/slideStorage').then(({ storeSlideContent }) => {
                storeSlideContent(slideId, htmlContent!);
              });
            }
          }
        }
      }
    }
    
    if (!htmlContent) {
      return NextResponse.json(
        { error: 'Slide not found' },
        { status: 404 }
      );
    }

    return new NextResponse(htmlContent, {
      headers: {
        'Content-Type': 'text/html',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });

  } catch (error) {
    console.error('Error serving slide:', error);
    return NextResponse.json(
      { error: 'Failed to serve slide' },
      { status: 500 }
    );
  }
} 