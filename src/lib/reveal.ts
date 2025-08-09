import { searchImages, getRandomImage, UnsplashImage } from './unsplash';
import { getTemplateById, getTemplatesByCategory } from '@/lib/templateService';
import { chatModel } from './langchain';
import { ChatPromptTemplate } from '@langchain/core/prompts';

// Timeout wrapper for AI calls
const withTimeout = async <T>(promise: Promise<T>, timeoutMs: number): Promise<T> => {
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error('Request timeout')), timeoutMs);
  });
  
  return Promise.race([promise, timeoutPromise]);
};

export interface SlideData {
  title: string;
  content: string;
  order: number;
  templateId?: string;
  imageUrl?: string;
  imageAlt?: string;
  slideType?: 'title' | 'content' | 'outline' | 'thank-you' | 'two-column';
  metadata?: {
    topic: string;
    audience?: string;
    duration?: string;
    style?: string;
  };
}

export interface PresentationData {
  title: string;
  description?: string;
  slides: SlideData[];
  metadata: {
    topic: string;
    audience?: string;
    duration?: string;
    style?: string;
  };
}

export interface SlideFile {
  slideId: string;
  title: string;
  content: string;
  htmlContent: string;
  pptxgenjsCode?: string;  // NEW: PptxGenJS code for this slide
  templateId?: string;
  order: number;
}

export interface PresentationFiles {
  presentationId: string;
  title: string;
  slides: SlideFile[];
  mainHtml: string;
}

// Generate individual slide HTML using AI and templates
export const generateSlideHTML = async (slide: SlideData, templateId?: string): Promise<string> => {
  console.log(`🎨 generateSlideHTML: Starting for slide "${slide.title}"`);
  try {
    // Get template - REQUIRED for slide generation
    let template = null;
    if (templateId) {
      console.log(`📋 generateSlideHTML: Getting template ${templateId}`);
      try {
        template = await getTemplateById(templateId);
        console.log(`✅ generateSlideHTML: Template retrieved successfully`);
      } catch (templateError) {
        console.error(`❌ generateSlideHTML: Error getting template ${templateId}:`, templateError);
        throw new Error(`Template ${templateId} not found - template usage is required`);
      }
    } else {
      throw new Error('Template ID is required for slide generation - no templates can be created from scratch');
    }

    // Get image for slide if not already provided
    let imageUrl = slide.imageUrl;
    let imageAlt = slide.imageAlt;
    
    if (!imageUrl && slide.title) {
      console.log(`🖼️ generateSlideHTML: Searching for image for "${slide.title}"`);
      const searchQuery = extractImageSearchQuery(slide.title, slide.content || '', slide.metadata?.topic || '');
      try {
        const images = await withTimeout(searchImages(searchQuery, 1), 10000); // 10 second timeout
        if (images.length > 0) {
          imageUrl = images[0].url;
          imageAlt = images[0].alt || searchQuery;
          console.log(`✅ generateSlideHTML: Found image: ${imageUrl}`);
        }
      } catch (error) {
        console.error('❌ generateSlideHTML: Error fetching image for slide:', error);
        // Continue without image
      }
    }

    // Prepare content for AI
    const slideContent = {
      title: slide.title,
      content: slide.content,
      imageUrl,
      imageAlt,
      slideType: slide.slideType || 'content',
      template: template ? {
        id: template.id,
        category: template.category,
        code: template.code
      } : null
    };

    // Debug: Log template info
    if (template) {
      console.log(`📋 generateSlideHTML: Template found - ID: ${template.id}, Category: ${template.category}`);
      console.log(`📋 generateSlideHTML: Template code length: ${template.code?.length || 0} characters`);
    } else {
      console.log(`📋 generateSlideHTML: No template provided, using generic structure`);
    }

    console.log(`🤖 generateSlideHTML: Calling LangChain for slide "${slide.title}"`);
    
    // Create prompt template for slide generation
    const slidePrompt = ChatPromptTemplate.fromMessages([
      [
        'system',
        `Replace placeholder text in the template with actual content. Keep all styling unchanged. Return only the modified HTML.`
      ],
      [
        'human',
        `Title: {title}
Content: {content}
Image URL: {imageUrl}
Image Alt: {imageAlt}

Template:
{template}

Replace placeholder text with actual content. Keep all styling unchanged.`
      ]
    ]);

    // Generate slide HTML using LangChain with timeout
    const aiResponse = await withTimeout(
      slidePrompt.pipe(chatModel).invoke({
        title: slideContent.title,
        content: slideContent.content,
        imageUrl: slideContent.imageUrl || 'None',
        imageAlt: slideContent.imageAlt || 'None',
        slideType: slideContent.slideType,
        template: slideContent.template ? slideContent.template.code : 'Use generic Tailwind slide structure'
      }),
      30000 // 30 second timeout for faster generation
    );

    const htmlContent = (typeof aiResponse.content === 'string' ? aiResponse.content : JSON.stringify(aiResponse.content)) || await generateFallbackSlideHTML(slide);
    console.log(`✅ generateSlideHTML: Successfully generated HTML for slide "${slide.title}"`);
    
    return htmlContent;
  } catch (error) {
    console.error(`❌ generateSlideHTML: Error generating slide HTML for "${slide.title}":`, error);
    console.error(`❌ generateSlideHTML: Error stack:`, error instanceof Error ? error.stack : 'No stack trace');
    return await generateFallbackSlideHTML(slide);
  }
};

// Generate fallback slide HTML if AI fails - use database template if available
const generateFallbackSlideHTML = async (slide: SlideData): Promise<string> => {
  const processedContent = processSlideContent(slide.content);
  
  // Try to get template if templateId is provided
  if (slide.templateId) {
    try {
      const template = await getTemplateById(slide.templateId);
      if (template && template.code) {
        // Use the template structure and replace placeholder content
        let templateHtml = template.code;
        
        // Simple content replacement (you might need to adjust this based on your template structure)
        templateHtml = templateHtml.replace(/Introduction to Cats|Key Concepts|Understanding cognitive biases.*?/g, slide.title || 'Slide Title');
        templateHtml = templateHtml.replace(/Cats communicate through.*?/g, slide.content || 'Slide content');
        
        return templateHtml;
      }
    } catch (error) {
      console.error('Error getting template for fallback:', error);
    }
  }
  
  // Default fallback if no template available
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${slide.title}</title>
      <script src="https://cdn.tailwindcss.com"></script>
    </head>
    <body class="bg-gray-100 h-screen flex items-center justify-center p-8">
      <div class="bg-white rounded-lg p-12 max-w-4xl w-full shadow-lg">
        <h1 class="text-4xl font-bold text-gray-800 mb-8 text-center">${slide.title}</h1>
        <div class="text-lg leading-relaxed text-gray-600 space-y-4">${processedContent}</div>
      </div>
    </body>
    </html>
  `;
};

// Generate individual slide PptxGenJS code using AI and templates
export const generateSlidePptxCode = async (slide: SlideData, templateId?: string): Promise<string> => {
  console.log(`🎨 generateSlidePptxCode: Starting for slide "${slide.title}"`);
  try {
    // Get template - REQUIRED for slide generation
    let template = null;
    if (templateId) {
      console.log(`📋 generateSlidePptxCode: Getting template ${templateId}`);
      try {
        template = await getTemplateById(templateId);
        console.log(`✅ generateSlidePptxCode: Template retrieved successfully`);
      } catch (templateError) {
        console.error(`❌ generateSlidePptxCode: Error getting template ${templateId}:`, templateError);
        throw new Error(`Template ${templateId} not found - template usage is required`);
      }
    } else {
      throw new Error('Template ID is required for slide generation - no templates can be created from scratch');
    }

    // Prepare content for AI
    const slideContent = {
      title: slide.title,
      content: slide.content,
      slideType: slide.slideType || 'content',
      template: template ? {
        id: template.id,
        category: template.category,
        pptxgenjs_code: template.pptxgenjs_code
      } : null
    };

    // Debug: Log template info
    if (template) {
      console.log(`📋 generateSlidePptxCode: Template found - ID: ${template.id}, Category: ${template.category}`);
      console.log(`📋 generateSlidePptxCode: Template pptxgenjs_code length: ${template.pptxgenjs_code?.length || 0} characters`);
    } else {
      console.log(`📋 generateSlidePptxCode: No template provided, using generic structure`);
    }

    console.log(`🤖 generateSlidePptxCode: Calling LangChain for slide "${slide.title}"`);
    
    // Create prompt template for PptxGenJS code generation
    const pptxPrompt = ChatPromptTemplate.fromMessages([
      [
        'system',
        `Replace placeholder text in the PptxGenJS template with actual content. Keep all styling unchanged. Return only the modified code.`
      ],
      [
        'human',
        `Title: {title}
Content: {content}

Template:
{template}

Replace placeholder text with actual content. Keep all styling unchanged.`
      ]
    ]);

    // Generate PptxGenJS code using LangChain with timeout
    const aiResponse = await withTimeout(
      pptxPrompt.pipe(chatModel).invoke({
        title: slideContent.title,
        content: slideContent.content,
        slideType: slideContent.slideType,
        template: slideContent.template ? slideContent.template.pptxgenjs_code : 'Use generic PptxGenJS slide structure'
      }),
      30000 // 30 second timeout for faster generation
    );

    const pptxCode = (typeof aiResponse.content === 'string' ? aiResponse.content : JSON.stringify(aiResponse.content)) || await generateFallbackSlidePptxCode(slide);
    console.log(`✅ generateSlidePptxCode: Successfully generated PptxGenJS code for slide "${slide.title}"`);
    
    return pptxCode;
  } catch (error) {
    console.error(`❌ generateSlidePptxCode: Error generating PptxGenJS code for "${slide.title}":`, error);
    console.error(`❌ generateSlidePptxCode: Error stack:`, error instanceof Error ? error.stack : 'No stack trace');
    return await generateFallbackSlidePptxCode(slide);
  }
};

// Generate fallback PptxGenJS code if AI fails
const generateFallbackSlidePptxCode = async (slide: SlideData): Promise<string> => {
  const processedContent = processSlideContent(slide.content);
  
  // Try to get template if templateId is provided
  if (slide.templateId) {
    try {
      const template = await getTemplateById(slide.templateId);
      if (template && template.pptxgenjs_code) {
        // Use the template structure and replace placeholder content
        let templateCode = template.pptxgenjs_code;
        
        // Simple content replacement for PptxGenJS code
        templateCode = templateCode.replace(/{{TITLE}}/g, slide.title || 'Slide Title');
        templateCode = templateCode.replace(/{{CONTENT}}/g, slide.content || 'Slide content');
        
        return templateCode;
      }
    } catch (templateError) {
      console.error('Error getting template for fallback PptxGenJS:', templateError);
    }
  }
  
  // Fallback to basic PptxGenJS structure
  return `const pptx = new PptxGenJS();
const slide = pptx.addSlide();

// Background
slide.background = { color: "F5F5F3" };

// Title
slide.addText("${slide.title || 'Slide Title'}", {
  x: 1, y: 2, w: 8, h: 2,
  fontSize: 36, bold: true,
  color: "6D5D51", fontFace: "Arial",
  align: "center"
});

// Content
slide.addText("${processedContent}", {
  x: 1, y: 4, w: 8, h: 3,
  fontSize: 16, color: "666666",
  wrap: true
});

pptx.writeFile({ fileName: "slide.pptx" });`;
};

// Process slide content for HTML
const processSlideContent = (content: string): string => {
  return content
    .split('\n')
    .map(line => {
      const trimmed = line.trim();
      if (trimmed.startsWith('•') || trimmed.startsWith('-') || trimmed.startsWith('*')) {
        return `<li>${trimmed.substring(1).trim()}</li>`;
      } else if (trimmed.length > 0) {
        return `<p>${trimmed}</p>`;
      }
      return '';
    })
    .filter(line => line.length > 0)
    .join('\n');
};

// Extract image search query from slide content
const extractImageSearchQuery = (title: string, content: string, topic: string): string => {
  const titleWords = title.toLowerCase().split(' ').filter(word => 
    word.length > 3 && !['the', 'and', 'for', 'with', 'this', 'that'].includes(word)
  );
  
  if (titleWords.length > 0) {
    return titleWords.slice(0, 2).join(' ');
  }
  
  return topic;
};

// Generate main presentation HTML with embedded slides
export const generatePresentationWithIframes = async (data: PresentationData): Promise<PresentationFiles> => {
  console.log('🚀 generatePresentationWithIframes: Starting...');
  const presentationId = `presentation_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  console.log(`📝 generatePresentationWithIframes: Generated presentation ID: ${presentationId}`);
  
  // Sort slides by order
  const sortedSlides = data.slides.sort((a, b) => a.order - b.order);
  console.log(`📊 generatePresentationWithIframes: Processing ${sortedSlides.length} slides`);
  
  // Generate individual slide files
  const slideFiles: SlideFile[] = [];
  
  for (let i = 0; i < sortedSlides.length; i++) {
    const slide = sortedSlides[i];
    const slideId = `slide_${presentationId}_${i}`;
    console.log(`🎨 generatePresentationWithIframes: Processing slide ${i + 1}/${sortedSlides.length}: "${slide.title}"`);
    
    // Check if slide already has pre-generated HTML and PptxGenJS code
    let slideHtml: string;
    let slidePptxCode: string;
    
    if ((slide as any).htmlCode && (slide as any).pptxgenjsCode) {
      // Use pre-generated code from Presentation Structure Generator
      console.log(`📋 Using pre-generated HTML and PptxGenJS code for slide: "${slide.title}"`);
      slideHtml = (slide as any).htmlCode;
      slidePptxCode = (slide as any).pptxgenjsCode;
    } else {
      // Fallback to generating code (for backward compatibility)
      console.log(`🔄 Generating HTML and PptxGenJS code for slide: "${slide.title}"`);
      slideHtml = await generateSlideHTML(slide, slide.templateId);
      slidePptxCode = await generateSlidePptxCode(slide, slide.templateId);
    }
    
    slideFiles.push({
      slideId,
      title: slide.title,
      content: slide.content,
      htmlContent: slideHtml,
      pptxgenjsCode: slidePptxCode,
      templateId: slide.templateId,
      order: slide.order
    });
    console.log(`✅ generatePresentationWithIframes: Completed slide ${i + 1}/${sortedSlides.length}`);
    
    // Update progress (65% to 80% over the slide generation process)
    const progress = 65 + Math.round((15 * (i + 1)) / sortedSlides.length);
    console.log(`📊 Progress: ${progress}% (slide ${i + 1}/${sortedSlides.length})`);
  }
  
  // Generate main presentation HTML using AI
  console.log('🎯 generatePresentationWithIframes: Generating main presentation HTML...');
  const mainHtml = await generateMainPresentationHTML(data.title, slideFiles);
  console.log('✅ generatePresentationWithIframes: Main presentation HTML generated');
  
  const result = {
    presentationId,
    title: data.title,
    slides: slideFiles,
    mainHtml
  };
  
  console.log(`🎉 generatePresentationWithIframes: COMPLETED! Generated ${slideFiles.length} slides`);
  return result;
};

// Generate main presentation HTML using AI
const generateMainPresentationHTML = async (title: string, slides: SlideFile[]): Promise<string> => {
  console.log('🎯 generateMainPresentationHTML: Starting LangChain call...');
  try {
    // Create prompt template for main presentation HTML
    const presentationPrompt = ChatPromptTemplate.fromMessages([
      [
        'system',
        `You are a Reveal.js HTML structure generator. Your ONLY job is to create a basic HTML document that uses Reveal.js for slide navigation.

CRITICAL REQUIREMENTS:
1. Use Reveal.js framework ONLY for navigation functionality
2. Embed slide HTML content directly in <section> tags (no iframes)
3. Include basic navigation controls (prev/next buttons)
4. Add progress bar and slide numbers
5. NO STYLING - Do not add any CSS styling, themes, or visual enhancements
6. NO CUSTOM STYLES - Let the individual slides handle all their own styling
7. MINIMAL HTML - Just the bare minimum needed for Reveal.js to work

DO NOT ADD:
- Custom CSS styles
- Color themes  
- Layout styling
- Visual enhancements
- Responsive design CSS

Return ONLY the basic HTML structure with Reveal.js, no explanations.`
      ],
      [
        'human',
        `Create a minimal Reveal.js HTML structure:

Title: {title}
Number of slides: {slideCount}

REQUIREMENTS:
- Basic HTML document with Reveal.js CDN links
- {slideCount} <section> tags with placeholder: <!-- SLIDE_CONTENT_X --> where X is slide number  
- Basic navigation controls (prev/next, progress bar, slide numbers)
- NO STYLING - Do not add any CSS beyond what's absolutely required for Reveal.js to function
- NO THEMES - Use the most basic setup possible

The slides will provide their own styling. You just need to make them navigatable with Reveal.js.`
      ]
    ]);

    const aiResponse = await withTimeout(
      presentationPrompt.pipe(chatModel).invoke({
        title: title,
        slideCount: slides.length
      }),
      600000 // 10 minute timeout for main presentation
    );
    console.log('✅ generateMainPresentationHTML: LangChain call completed');

    let result = (typeof aiResponse.content === 'string' ? aiResponse.content : JSON.stringify(aiResponse.content)) || generateFallbackPresentationHTML(title, slides);
    
    // Replace placeholders with actual slide content
    if (result && typeof result === 'string' && result.includes('<!-- SLIDE_CONTENT_')) {
      console.log('🔄 generateMainPresentationHTML: Replacing placeholders with slide content...');
      slides.forEach((slide, index) => {
        const placeholder = `<!-- SLIDE_CONTENT_${index + 1} -->`;
        result = result.replace(placeholder, slide.htmlContent);
      });
      console.log('✅ generateMainPresentationHTML: Placeholders replaced with slide content');
    }
    
    console.log('✅ generateMainPresentationHTML: Successfully generated main HTML');
    return result;
  } catch (error) {
    console.error('❌ generateMainPresentationHTML: Error generating main presentation HTML:', error);
    return generateFallbackPresentationHTML(title, slides);
  }
};

// Generate fallback presentation HTML
const generateFallbackPresentationHTML = (title: string, slides: SlideFile[]): string => {
  const slideSections = slides.map((slide, index) => `
    <section>
      ${slide.htmlContent}
    </section>
  `).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/reveal.js/5.0.4/reveal.css">
    </head>
    <body>
      <div class="reveal">
        <div class="slides">
          ${slideSections}
        </div>
      </div>
      <script src="https://cdnjs.cloudflare.com/ajax/libs/reveal.js/5.0.4/reveal.min.js"></script>
      <script>
        Reveal.initialize({
          hash: true,
          controls: true,
          progress: true,
          center: false,
          transition: 'slide',
          width: '100%',
          height: '100%',
          margin: 0,
          minScale: 0.2,
          maxScale: 2.0
        });
      </script>
    </body>
    </html>
  `;
};

// Legacy function for backward compatibility
export const generateRevealJSHTML = async (data: PresentationData): Promise<string> => {
  const presentationFiles = await generatePresentationWithIframes(data);
  return presentationFiles.mainHtml;
};

export const extractTextFromHTML = (html: string): string => {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
};