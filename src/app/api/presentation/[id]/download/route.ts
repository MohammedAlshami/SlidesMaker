import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Presentation from '@/models/Presentation';
import Slide from '@/models/Slide';
import PptxGenJS from 'pptxgenjs';
import { combineSlidesIntoPresentation } from '@/lib/pptxCombiner';

export const dynamic = 'force-dynamic';

// GET - Download presentation as PPTX
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    
    console.log(`📥 Download request for presentation: ${params.id}`);

    // Fetch presentation
    const presentation = await Presentation.findOne({ 
      presentationId: params.id,
      userEmail: 'admin@example.com' 
    });

    if (!presentation) {
      return NextResponse.json(
        { error: 'Presentation not found' },
        { status: 404 }
      );
    }

    console.log(`✅ Found presentation: ${presentation.title}`);

    // Get slides with PptxGenJS codes
    const slides = await Slide.find({ 
      presentationId: params.id 
    }).sort({ order: 1 });
    
    if (slides.length === 0) {
      return NextResponse.json(
        { error: 'No slides found for this presentation' },
        { status: 404 }
      );
    }
    
    // Check if any slides have PptxGenJS code
    const slidesWithPptxCode = slides.filter(slide => slide.pptxgenjsCode);
    if (slidesWithPptxCode.length === 0) {
      return NextResponse.json(
        { error: 'PptxGenJS code not available for this presentation' },
        { status: 400 }
      );
    }

    console.log(`🔧 Using LangChain to combine ${slidesWithPptxCode.length} slides into presentation...`);

    try {
      // Use LangChain to combine all slides into a single presentation
      const combinedResult = await combineSlidesIntoPresentation(
        slidesWithPptxCode,
        presentation.title
      );

      if (!combinedResult.success || !combinedResult.combinedCode) {
        throw new Error(combinedResult.error || 'Failed to combine slides');
      }

      console.log(`✅ LangChain successfully combined slides into presentation code`);

      // Execute the combined PptxGenJS code
      console.log(`🔍 Executing combined PptxGenJS code...`);
      console.log(`🔍 Code preview: ${combinedResult.combinedCode.substring(0, 200)}...`);
      
      // Create a function that returns the presentation instance
      const createPresentation = new Function('PptxGenJS', `
        ${combinedResult.combinedCode}
        return pptx;
      `);
      
      const pptx = createPresentation(PptxGenJS);
      
      console.log(`🔍 Presentation object created:`, {
        title: pptx.title,
        author: pptx.author,
        company: pptx.company,
        hasSlides: pptx.slides && pptx.slides.length > 0,
        slideCount: pptx.slides ? pptx.slides.length : 0
      });
      
      // Generate the PPTX file
      const buffer = await pptx.write('nodebuffer');
      
      console.log(`✅ Generated PPTX file successfully using LangChain combined code`);
      
      // Return the file as download
      return new NextResponse(buffer, {
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          'Content-Disposition': `attachment; filename="${presentation.title.replace(/[^a-zA-Z0-9]/g, '_')}.pptx"`,
        },
      });
      
    } catch (executionError) {
      console.error('❌ Error executing PptxGenJS code:', executionError);
      return NextResponse.json(
        { error: 'Failed to generate PPTX file' },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('Error downloading presentation:', error);
    return NextResponse.json(
      { error: 'Failed to download presentation' },
      { status: 500 }
    );
  }
} 