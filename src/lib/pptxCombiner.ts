import { ChatPromptTemplate } from '@langchain/core/prompts';
import { ChatOpenAI } from '@langchain/openai';
import { StringOutputParser } from '@langchain/core/output_parsers';

interface SlideData {
  slideId: string;
  title: string;
  content: string;
  pptxgenjsCode: string;
  order: number;
}

interface CombinedPptxResult {
  success: boolean;
  combinedCode?: string;
  error?: string;
}

export async function combineSlidesIntoPresentation(
  slides: SlideData[],
  presentationTitle: string
): Promise<CombinedPptxResult> {
  try {
    console.log(`🔧 Combining ${slides.length} slides into presentation...`);
    console.log(`📋 Input slides data:`);
    slides.forEach((slide, index) => {
      console.log(`\n--- SLIDE ${index + 1} ---`);
      console.log(`Title: ${slide.title}`);
      console.log(`Content: ${slide.content}`);
      console.log(`Order: ${slide.order}`);
      console.log(`PptxGenJS Code Length: ${slide.pptxgenjsCode.length} characters`);
      console.log(`PptxGenJS Code Preview (first 200 chars):`);
      console.log(slide.pptxgenjsCode.substring(0, 200));
      console.log(`PptxGenJS Code Full:`);
      console.log(slide.pptxgenjsCode);
      console.log(`--- END SLIDE ${index + 1} ---\n`);
    });

    // Prepare slides data for the prompt first
    const slidesData = slides.map((slide, index) => {
      console.log(`\n🔄 Processing slide ${index + 1} for template...`);
      console.log(`Original code length: ${slide.pptxgenjsCode.length}`);
      
      const slideData = `
SLIDE ${index + 1}:
- Title: ${slide.title}
- Content: ${slide.content}
- Order: ${slide.order}
- PptxGenJS Code:
${slide.pptxgenjsCode}
`;
      
      console.log(`Final slide data length: ${slideData.length}`);
      console.log(`Final slide data full:`);
      console.log(slideData);
      return slideData;
    }).join('\n');
    
    console.log(`\n📊 Final slidesData summary:`);
    console.log(`Total slidesData length: ${slidesData.length}`);
    console.log(`Number of slides processed: ${slides.length}`);

    // Create the prompt template without template variables
    const systemPrompt = `You are an expert PptxGenJS developer specializing in combining individual slide codes into a complete presentation.

CRITICAL REQUIREMENTS:
1. Create a SINGLE PptxGenJS presentation that includes ALL slides
2. Use the provided individual slide codes as reference for styling and content
3. Maintain the exact styling, colors, and layout from each slide
4. Create a proper presentation structure with all slides in order
5. Set presentation properties (title, author, etc.)
6. Return ONLY the executable PptxGenJS code, no explanations
7. Generate CLEAN, VALID JavaScript code with NO syntax errors
8. Do NOT include any explanatory text or markdown formatting
9. IMPORTANT: Use the EXACT slide codes provided, just clean them up

TEMPLATE STRUCTURE:
- Start with: const pptx = new PptxGenJS();
- Set presentation properties: pptx.title, pptx.author, pptx.company
- For each slide, copy the provided PptxGenJS code but remove import statements and writeFile calls
- Maintain all styling, colors, fonts, and layout from original slides
- Do NOT include writeFile() calls - just the presentation creation code
- Do NOT include import statements - PptxGenJS is already available

EXAMPLE OUTPUT FORMAT:
const pptx = new PptxGenJS();
pptx.title = "Presentation Title";
pptx.author = "Presly";
pptx.company = "AI Generated Presentation";

// Copy the slide code from the provided PptxGenJS code, but remove imports and writeFile
const slide = pptx.addSlide();
slide.background = { fill: "F5F5F3" };
// ... rest of the slide code ...

Return ONLY the PptxGenJS code that creates the complete presentation.`;

    // Use a completely different approach - bypass ChatPromptTemplate entirely
    const fullPrompt = `${systemPrompt}

Create a complete PptxGenJS presentation combining these slides:

PRESENTATION TITLE: ${presentationTitle}
NUMBER OF SLIDES: ${slides.length}

SLIDES DATA:
${slidesData}

Generate a single PptxGenJS code that creates the entire presentation with all slides in order.`;

    console.log(`🔍 LangChain Input - Presentation Title: ${presentationTitle}`);
    console.log(`🔍 LangChain Input - Slide Count: ${slides.length}`);
    console.log(`🔍 LangChain Input - Slides Data Preview:`);
    console.log(slidesData.substring(0, 500) + '...');
    console.log(`🔍 LangChain Input - Slides Data Full:`);
    console.log(slidesData);

    // Create the chain using direct prompt instead of ChatPromptTemplate
    const chain = new ChatOpenAI({
      modelName: 'gpt-4',
      temperature: 0.1,
      maxTokens: 4000
    }).pipe(new StringOutputParser());

    // Execute the chain
    console.log(`\n🚀 Invoking LangChain with parameters:`);
    console.log(`- presentationTitle: ${presentationTitle}`);
    console.log(`- slideCount: ${slides.length}`);
    console.log(`- slidesData length: ${slidesData.length}`);
    console.log(`- Full prompt length: ${fullPrompt.length}`);
    
    const result = await chain.invoke(fullPrompt);

    console.log(`\n✅ Successfully combined ${slides.length} slides into presentation code`);
    console.log(`🔍 LangChain Output - Generated Code Details:`);
    console.log(`Generated code length: ${result.length}`);
    console.log(`Generated code preview (first 500 chars):`);
    console.log(result.substring(0, 500));
    console.log(`\nGenerated code preview (last 200 chars):`);
    console.log(result.substring(Math.max(0, result.length - 200)));
    console.log(`\n🔍 Full generated code:`);
    console.log(result);

    return {
      success: true,
      combinedCode: result
    };

  } catch (error) {
    console.error('❌ Error combining slides into presentation:', error);
    console.error('❌ Error stack trace:', error instanceof Error ? error.stack : 'No stack trace');
    console.error('❌ Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      name: error instanceof Error ? error.name : 'Unknown',
      slidesCount: slides.length,
      presentationTitle
    });
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
} 