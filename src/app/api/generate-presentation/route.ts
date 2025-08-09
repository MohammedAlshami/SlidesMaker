import { NextRequest, NextResponse } from 'next/server';
import { withRequestLogging } from '@/lib/logger';
import connectDB from '@/lib/mongodb';
import Conversation from '@/models/Conversation';
import Presentation from '@/models/Presentation';
import Slide from '@/models/Slide';
import { generatePresentationWithIframes } from '@/lib/reveal';
import { storeSlideContent } from '@/lib/slideStorage';
import { researchAgent } from '@/lib/researchAgent';
import { presentationStructureGenerator } from '@/lib/presentationStructureGenerator';
import { ChatOpenAI } from '@langchain/openai';
import { JsonOutputParser } from '@langchain/core/output_parsers';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { randomUUID } from 'crypto';
import { config } from '@/lib/config';

export const dynamic = 'force-dynamic';

const OPENAI_MODEL = 'gpt-4o-mini';
const openai = new ChatOpenAI({
  model: OPENAI_MODEL,
  temperature: 0.7,
});

// Define interfaces for structured output
interface PresentationSlide {
  title: string;
  content: string;
  order: number;
}

interface PresentationMetadata {
  topic: string;
  audience: string;
  duration: string;
  style: string;
  researchUtilized?: boolean;
}

interface PresentationStructure {
  title: string;
  slides: PresentationSlide[];
  metadata: PresentationMetadata;
}

interface EnhancedSlides {
  slides: PresentationSlide[];
}

// Create JSON output parsers
const presentationParser = new JsonOutputParser<PresentationStructure>();
const enhancedSlidesParser = new JsonOutputParser<EnhancedSlides>();

// Timeout wrapper function
const withTimeout = async <T>(promise: Promise<T>, timeoutMs: number): Promise<T> => {
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error('Request timeout')), timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]);
};

export const POST = withRequestLogging(async (req: NextRequest, logger) => {
  try {
    console.log('🚀 Starting presentation generation...');
    console.log(`🔍 Generate API: SessionId from request:`, req.url);
    
    // Step 1: Database connection
    try {
      await connectDB();
      console.log('✅ Database connected');
      logger.setResponse({ step: 'database_connected', progress: 10 }, 200);
      console.log('🔍 Generate API: Logged database_connected step');
      await logger.save(); // Save immediately
    } catch (dbError) {
      console.error('❌ Database connection failed:', dbError);
      console.error('❌ Database error stack:', dbError instanceof Error ? dbError.stack : 'No stack trace');
      throw new Error(`Database connection failed: ${dbError instanceof Error ? dbError.message : String(dbError)}`);
    }
    
    // Step 2: User authentication (disabled)
    const user = { email: config.defaultUser.email };
    console.log(`✅ Using ${user.email}`);
    logger.setResponse({ step: 'user_authenticated', progress: 20 }, 200);
    await logger.save(); // Save immediately

    // Step 3: Parse request body
    let requestData;
    try {
      requestData = await req.json();
      const { sessionId, useEnhancedProcess = false, researchResults = [] } = requestData;
      console.log(`📝 Session ID: ${sessionId}, Enhanced: ${useEnhancedProcess}, Research results: ${researchResults.length}`);
      logger.setResponse({ step: 'request_parsed', progress: 25 }, 200);
      await logger.save(); // Save immediately
    } catch (parseError) {
      console.error('❌ Request body parsing error:', parseError);
      console.error('❌ Parse error stack:', parseError instanceof Error ? parseError.stack : 'No stack trace');
      throw new Error(`Request parsing failed: ${parseError instanceof Error ? parseError.message : String(parseError)}`);
    }

    const { sessionId, useEnhancedProcess = false, researchResults = [] } = requestData;

    // Step 4: Get conversation
    let conversation;
    try {
      conversation = await Conversation.findOne({
        sessionId,
        userEmail: user.email
      });

      if (!conversation) {
        console.log('❌ Conversation not found');
        return NextResponse.json(
          { error: 'Conversation not found' },
          { status: 404 }
        );
      }
      console.log(`✅ Found conversation with ${conversation.messages.length} messages`);
      logger.setResponse({ step: 'conversation_loaded', progress: 30 }, 200);
      await logger.save(); // Save immediately
    } catch (conversationError) {
      console.error('❌ Error finding conversation:', conversationError);
      console.error('❌ Conversation error stack:', conversationError instanceof Error ? conversationError.stack : 'No stack trace');
      throw new Error(`Conversation lookup failed: ${conversationError instanceof Error ? conversationError.message : String(conversationError)}`);
    }

    const conversationContext = conversation.messages;

    // Extract slide count from conversation using LangChain
    let requestedSlideCount = 1; // Changed default to 1 slide
    const userMessages = conversationContext.filter((msg: { role: string; content: string }) => msg.role === 'user');
    if (userMessages.length > 0) {
      const lastUserMessage = userMessages[userMessages.length - 1];
      console.log(`🔍 Analyzing user message for slide count: "${lastUserMessage.content}"`);
      
      try {
        // Simple slide count extraction from user message
        const messageContent = lastUserMessage.content.toLowerCase();
        
        // Look for explicit numbers in the message
        const numberMatch = messageContent.match(/(\d+)\s*(?:slides?|slide)/);
        if (numberMatch) {
          requestedSlideCount = parseInt(numberMatch[1]);
          console.log(`🎯 Found explicit slide count: ${requestedSlideCount}`);
          logger.setResponse({ step: 'slide_count_found', progress: 35, slideCount: requestedSlideCount }, 200);
          await logger.save();
        } else {
          // Look for words indicating slide count
          if (messageContent.includes('one') || messageContent.includes('single') || messageContent.includes('just one')) {
            requestedSlideCount = 1;
          } else if (messageContent.includes('two') || messageContent.includes('2')) {
            requestedSlideCount = 2;
          } else if (messageContent.includes('three') || messageContent.includes('3')) {
            requestedSlideCount = 3;
          } else if (messageContent.includes('four') || messageContent.includes('4')) {
            requestedSlideCount = 4;
          } else if (messageContent.includes('five') || messageContent.includes('5')) {
            requestedSlideCount = 5;
          } else {
            // Default to 3 slides for most requests
            requestedSlideCount = 3;
          }
          console.log(`📝 Determined slide count from context: ${requestedSlideCount}`);
          logger.setResponse({ step: 'slide_count_determined', progress: 35, slideCount: requestedSlideCount }, 200);
          await logger.save();
        }
        
        // Ensure the slide count is properly set and logged
        console.log(`🎯 Final requested slide count: ${requestedSlideCount}`);
        console.log(`🎯 Message content analyzed: "${messageContent}"`);
      } catch (error) {
        console.error('❌ Error in LangChain slide count analysis:', error);
        console.log(`📝 Falling back to default: ${requestedSlideCount}`);
      }
    }

    // Step 5: Process any existing research results from conversation
    let allResearchResults: any[] = [];
    
    // Check if research was already done in the chat API
    const researchMessages = conversation.messages.filter((msg: any) => 
      msg.role === 'assistant' && msg.content.includes('🔬 **Research Complete!**')
    );
    
    if (researchMessages.length > 0) {
      console.log('🔬 Found existing research results in conversation');
      // Extract research findings from the message content
      const researchContent = researchMessages[0].content;
      allResearchResults = [researchContent];
      
      // Also look for any research data in the conversation
      const researchDataMessages = conversation.messages.filter((msg: any) =>
        msg.role === 'assistant' && (msg.content.includes('Key Findings:') || msg.content.includes('Sources Found:'))
      );
      if (researchDataMessages.length > 0) {
        allResearchResults.push(...researchDataMessages.map((msg: any) => msg.content));
      }
    }
    
    console.log(`🔬 Research status: ${allResearchResults.length > 0 ? 'completed' : 'not done'}`);
    logger.setResponse({ step: 'research_status', progress: 40, researchCount: allResearchResults.length }, 200);
    await logger.save();

    // COMMENTED OUT: Presentation generation - focusing on research step only
    /*
    // Generate presentation structure using the new Presentation Structure Generator
    let presentationData: any;
    const shouldUseEnhancedProcess = allResearchResults.length > 0;

    try {
      console.log('🏗️ Using Presentation Structure Generator');
      logger.setResponse({ step: 'structure_generation_started', progress: 45, method: 'structure_generator' }, 200);
      await logger.save(); // Save immediately
      
      // Extract topic from conversation
      const topic = extractTopicFromConversation(conversation.messages);
      console.log(`📝 Extracted topic: ${topic}`);
      
      // Combine research findings
      const researchFindings = allResearchResults.join('\n\n');
      console.log(`🔬 Research findings length: ${researchFindings.length}`);
      
      // Generate presentation structure using the new agent
      const presentationStructure = await presentationStructureGenerator.generatePresentationStructure(
        topic,
        researchFindings,
        requestedSlideCount,
        {
          audience: 'General',
          duration: 'Standard',
          style: 'Professional'
        }
      );
      
      // Convert to the format expected by the rest of the system
      presentationData = {
        title: presentationStructure.title,
        slides: presentationStructure.slides.map(slide => ({
          title: slide.title,
          content: slide.content,
          order: slide.order,
          templateId: slide.templateId,
          slideType: slide.slideType,
          imageUrl: slide.imageUrl,
          imageAlt: slide.imageAlt,
          // Include pre-generated HTML and PptxGenJS code
          htmlCode: slide.htmlCode,
          pptxgenjsCode: slide.pptxgenjsCode,
          metadata: {
            topic: presentationStructure.metadata.topic,
            audience: presentationStructure.metadata.audience,
            duration: presentationStructure.metadata.duration,
            style: presentationStructure.metadata.style
          }
        })),
        metadata: presentationStructure.metadata
      };
      
      logger.setResponse({ step: 'structure_generated', progress: 60, slideCount: presentationData.slides?.length || 0 }, 200);
      await logger.save(); // Save immediately
    } catch (generationError) {
      console.error('❌ Error in presentation structure generation:', generationError);
      console.error('❌ Structure error stack:', generationError instanceof Error ? generationError.stack : 'No stack trace');
      console.error('❌ Structure error details:', {
        conversationLength: conversationContext.length,
        researchResultsCount: allResearchResults.length
      });
      throw new Error(`Presentation structure generation failed: ${generationError instanceof Error ? generationError.message : String(generationError)}`);
    }

    // Validate slide count - only enhance if we have fewer slides than requested
    if (!presentationData.slides || presentationData.slides.length < requestedSlideCount) {
      console.log(`⚠️ Generated only ${presentationData.slides?.length || 0} slides, but ${requestedSlideCount} were requested. Enhancing...`);
      try {
        presentationData = await enhancePresentationWithMoreSlides(presentationData, requestedSlideCount);
        console.log(`✅ Enhanced to ${presentationData.slides.length} slides`);
      } catch (enhanceError) {
        console.error('❌ Error enhancing presentation:', enhanceError);
        // Continue with original data
      }
    } else if (presentationData.slides.length > requestedSlideCount) {
      console.log(`⚠️ Generated ${presentationData.slides.length} slides, but only ${requestedSlideCount} were requested. Truncating...`);
      presentationData.slides = presentationData.slides.slice(0, requestedSlideCount);
      console.log(`✅ Truncated to ${presentationData.slides.length} slides`);
    } else {
      console.log(`✅ Generated ${presentationData.slides.length} slides as requested`);
    }

    console.log(`✅ Generated presentation structure with ${presentationData.slides.length} slides`);

    // Generate individual slide HTML files
    console.log('🎨 Starting slide HTML generation...');
    logger.setResponse({ step: 'slide_generation_started', progress: 65 }, 200);
    await logger.save(); // Save immediately
    const presentationFiles = await withTimeout(
      generatePresentationWithIframes(presentationData),
      600000 // 10 minute timeout for maximum quality
    );

    console.log(`✅ Generated ${presentationFiles.slides.length} individual slide HTML files`);
    logger.setResponse({ step: 'slides_generated', progress: 80, slideCount: presentationFiles.slides.length }, 200);
    await logger.save(); // Save immediately
    */

    // Return early since presentation generation is commented out
    logger.setResponse({ step: 'research_completed', progress: 100, message: 'Research completed - presentation generation disabled' }, 200);
    await logger.save();
    
    return NextResponse.json({
      success: true,
      sessionId,
      message: 'Research completed successfully. Presentation generation is currently disabled.',
      researchResults: allResearchResults
    });

  } catch (error) {
    console.error('❌ Error generating presentation:', error);
    console.error('❌ Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    console.error('❌ Error message:', error instanceof Error ? error.message : String(error));
    console.error('❌ Error type:', typeof error);
    console.error('❌ Error constructor:', error?.constructor?.name);
    
    return NextResponse.json(
      { error: 'Failed to generate presentation' },
      { status: 500 }
    );
  }
}, '/api/generate-presentation');

async function generatePresentation(conversation: any[], requestedSlideCount: number = 5, researchResults: any[] = []): Promise<PresentationStructure> {
  console.log('🎯 generatePresentation: Starting OpenAI call...');
  try {
    // Get available templates with full descriptions from MongoDB
    const { getAllTemplates } = await import('@/lib/templateService');
    const availableTemplates = await getAllTemplates();
    
    // Create detailed template context with full descriptions
    const templateContext = availableTemplates.length > 0 
      ? `\n\nAVAILABLE SLIDE TEMPLATES (MANDATORY - You MUST use these templates):\n${availableTemplates.map(t => 
        `• Template ID: "${t.id}"
  Category: ${t.category}
  Description: ${t.description}
  HTML Content: ${t.html_content ? 'Available' : 'Not available'}
  PptxGenJS Code: ${t.pptxgenjs_code ? 'Available' : 'Not available'}
  Usage: Use this template for ${t.category} slides with ${t.description}`
      ).join('\n\n')}\n\nTEMPLATE USAGE RULES:\n- You MUST use ONLY the templates listed above\n- Each slide MUST specify a templateId from the available templates\n- Do NOT create slides from scratch - use existing templates\n- Choose the most appropriate template based on slide content and category\n- CRITICAL: Include templateId field for each slide with the exact template ID`
      : 'No templates available in the system.';

    // Convert conversation to LangChain message format
    const messages = [
      new SystemMessage(`You are an expert presentation creator. Create a comprehensive presentation structure based on the conversation and research findings.

IMPORTANT REQUIREMENTS:
- Create EXACTLY ${requestedSlideCount} slides as requested by the user
- Each slide should have a clear title and meaningful content
- Structure the presentation logically with introduction, main points, and conclusion
- If only 1 slide is requested, make it a comprehensive single slide with all key information
- MUST use only the available templates from the system
- Incorporate research findings into the presentation content when available

${templateContext}

${researchResults.length > 0 ? `\nRESEARCH FINDINGS TO INCORPORATE:\n${researchResults.join('\n\n')}\n\nUse these research findings to enhance the presentation content with facts, statistics, and sources.` : ''}

CRITICAL: You MUST return ONLY a valid JSON object. Do not include any markdown formatting, explanations, or other text.

EXAMPLE FORMAT:
{
  "title": "Presentation Title",
  "slides": [
    {
      "title": "Slide Title",
      "content": "Slide content with bullet points or paragraphs",
      "order": 1,
      "templateId": "title-1"
    }
  ],
  "metadata": {
    "topic": "Main topic",
    "audience": "Target audience",
    "duration": "Estimated duration",
    "style": "Presentation style"
  }
}

Return ONLY the JSON object, no other text.`)
    ];
    
    // Add conversation messages in proper format
    for (const msg of conversation) {
      if (msg.role === 'user') {
        messages.push(new HumanMessage(msg.content));
      } else if (msg.role === 'assistant') {
        messages.push(new SystemMessage(msg.content));
      }
    }
    
    // Add final user message
    messages.push(new HumanMessage('Create a presentation structure based on our conversation. Return ONLY the JSON object, no markdown or other formatting.'));

    const response = await withTimeout(
      openai.invoke(messages),
      600000 // 10 minute timeout for maximum quality
    );
    console.log('✅ generatePresentation: OpenAI call completed');

    const content = typeof response.content === 'string' ? response.content : JSON.stringify(response.content);
    if (!content) {
      console.log('❌ generatePresentation: No content from OpenAI');
      throw new Error('No response from OpenAI');
    }

    const result = await extractJSONFromResponse(content);
    console.log(`✅ generatePresentation: Successfully parsed JSON with ${result.slides?.length || 0} slides`);
    
    // Validate the result structure
    if (!result.title || !result.slides || !Array.isArray(result.slides)) {
      throw new Error('Invalid presentation structure returned from OpenAI');
    }
    
    return result;
  } catch (error) {
    console.error('❌ generatePresentation: Error in OpenAI call:', error);
    console.error('❌ generatePresentation: Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    console.error('❌ generatePresentation: Error details:', {
      conversationLength: conversation.length,
      conversationSample: conversation.slice(0, 2).map((msg: any) => ({ role: msg.role, content: msg.content?.substring(0, 100) }))
    });
    throw error;
  }
}

async function generateEnhancedPresentation(conversation: any[], researchResults: any[], requestedSlideCount: number = 5): Promise<any> {
  console.log('🎯 generateEnhancedPresentation: Starting OpenAI call...');
  try {
    // Get available templates with full descriptions from MongoDB
    const { getAllTemplates } = await import('@/lib/templateService');
    const availableTemplates = await getAllTemplates();
    
    // Create detailed template context with full descriptions
    const templateContext = availableTemplates.length > 0 
      ? `\n\nAVAILABLE SLIDE TEMPLATES (MANDATORY - You MUST use these templates):\n${availableTemplates.map(t => 
        `• Template ID: "${t.id}"
  Category: ${t.category}
  Description: ${t.description}
  HTML Content: ${t.html_content ? 'Available' : 'Not available'}
  PptxGenJS Code: ${t.pptxgenjs_code ? 'Available' : 'Not available'}
  Usage: Use this template for ${t.category} slides with ${t.description}`
      ).join('\n\n')}\n\nTEMPLATE USAGE RULES:\n- You MUST use ONLY the templates listed above\n- Each slide MUST specify a templateId from the available templates\n- Do NOT create slides from scratch - use existing templates\n- Choose the most appropriate template based on slide content and category\n- CRITICAL: Include templateId field for each slide with the exact template ID`
      : 'No templates available in the system.';

    // Convert conversation to LangChain message format
    const messages = [
      new SystemMessage(`You are an expert presentation creator with access to research data. Create a comprehensive presentation structure based on the conversation and research results.

IMPORTANT REQUIREMENTS:
- Create EXACTLY ${requestedSlideCount} slides as requested by the user
- Each slide should have a clear title and meaningful content
- Incorporate research findings into the presentation content
- Use facts, statistics, and sources from the research
- MUST use only the available templates from the system
- Structure the presentation logically with introduction, main points, and conclusion
- If only 1 slide is requested, make it a comprehensive single slide with all key information
- Incorporate research findings into the content where relevant
- MUST use only the available templates from the system

${templateContext}

${researchResults.length > 0 ? `\nRESEARCH FINDINGS TO INCORPORATE:\n${researchResults.join('\n\n')}\n\nUse these research findings to enhance the presentation content with facts, statistics, and sources.` : ''}

CRITICAL: You MUST return ONLY a valid JSON object. Do not include any markdown formatting, explanations, or other text.

EXAMPLE FORMAT:
{
  "title": "Presentation Title",
  "slides": [
    {
      "title": "Slide Title",
      "content": "Slide content with bullet points or paragraphs",
      "order": 1,
      "templateId": "title-1"
    }
  ],
  "metadata": {
    "topic": "Main topic",
    "audience": "Target audience",
    "duration": "Estimated duration",
    "style": "Presentation style"
  }
}

Return ONLY the JSON object, no other text.`)
    ];
    
    // Add conversation messages in proper format
    for (const msg of conversation) {
      if (msg.role === 'user') {
        messages.push(new HumanMessage(msg.content));
      } else if (msg.role === 'assistant') {
        messages.push(new SystemMessage(msg.content));
      }
    }
    
    // Add final user message with research data
    messages.push(new HumanMessage(`Create a presentation structure based on our conversation and research data. Research data: ${JSON.stringify(researchResults)}. Return ONLY the JSON object, no markdown or other formatting.`));

    const response = await withTimeout(
      openai.invoke(messages),
      600000 // 10 minute timeout for maximum quality
    );
    console.log('✅ generateEnhancedPresentation: OpenAI call completed');

    const content = typeof response.content === 'string' ? response.content : JSON.stringify(response.content);
    if (!content) {
      console.log('❌ generateEnhancedPresentation: No content from OpenAI');
      throw new Error('No response from OpenAI');
    }

    const result = await extractJSONFromResponse(content);
    console.log(`✅ generateEnhancedPresentation: Successfully parsed JSON with ${result.slides?.length || 0} slides`);
    
    // Validate the result structure
    if (!result.title || !result.slides || !Array.isArray(result.slides)) {
      throw new Error('Invalid presentation structure returned from OpenAI');
    }
    
    return result;
  } catch (error) {
    console.error('❌ generateEnhancedPresentation: Error in OpenAI call:', error);
    console.error('❌ generateEnhancedPresentation: Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    console.error('❌ generateEnhancedPresentation: Error details:', {
      conversationLength: conversation.length,
      researchResultsCount: researchResults.length
    });
    throw error;
  }
}

async function enhancePresentationWithMoreSlides(presentationData: any, targetSlideCount: number = 5): Promise<any> {
  console.log('🎯 enhancePresentationWithMoreSlides: Starting OpenAI call...');
  try {
    const messages = [
      new SystemMessage(`You are an expert presentation enhancer. Take an existing presentation and add more slides to make it comprehensive.

IMPORTANT REQUIREMENTS:
- Create EXACTLY ${targetSlideCount} slides total as requested
- Keep existing slides but add more content slides if needed
- Each slide should have a clear title and meaningful content
- Structure the presentation logically with introduction, main points, and conclusion

CRITICAL: You MUST return ONLY a valid JSON object. Do not include any markdown formatting, explanations, or other text.

EXAMPLE FORMAT:
{
  "slides": [
    {
      "title": "Slide Title",
      "content": "Slide content with bullet points or paragraphs",
      "order": 1
    }
  ]
}

Return ONLY the JSON object, no other text.`),
      new HumanMessage(`Enhance this presentation by adding more slides. Current slides: ${JSON.stringify(presentationData.slides)}. Return ONLY the JSON object, no markdown or other formatting.`)
    ];

    const response = await withTimeout(
      openai.invoke(messages),
      600000 // 10 minute timeout for maximum quality
    );
    console.log('✅ enhancePresentationWithMoreSlides: OpenAI call completed');

    const content = typeof response.content === 'string' ? response.content : JSON.stringify(response.content);
    if (!content) {
      console.log('❌ enhancePresentationWithMoreSlides: No content from OpenAI');
      throw new Error('No response from OpenAI');
    }

    const result = await extractJSONFromResponse(content);
    console.log(`✅ enhancePresentationWithMoreSlides: Successfully parsed JSON with ${result.slides?.length || 0} slides`);
    
    // Validate the result structure
    if (!result.slides || !Array.isArray(result.slides)) {
      throw new Error('Invalid enhanced slides structure returned from OpenAI');
    }
    
    return result;
  } catch (error) {
    console.error('❌ enhancePresentationWithMoreSlides: Error in OpenAI call:', error);
    console.error('❌ enhancePresentationWithMoreSlides: Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    throw error;
  }
}

// Function to generate combined PptxGenJS code for entire presentation
function generateCombinedPptxCode(slides: any[]): string {
  console.log('🔧 generateCombinedPptxCode: Combining PptxGenJS codes...');
  
  // Sort slides by order
  const sortedSlides = slides.sort((a, b) => a.order - b.order);
  
  // Start with presentation setup
  let combinedCode = `const pptx = new PptxGenJS();

// Set presentation properties
pptx.author = "SlidesMaker";
pptx.company = "AI Generated Presentation";
pptx.title = "Generated Presentation";

`;

  // Add each slide
  sortedSlides.forEach((slide, index) => {
    console.log(`🔧 generateCombinedPptxCode: Processing slide ${index + 1}: ${slide.title}`);
    
    // Clean up the individual slide code
    let slideCode = slide.pptxgenjsCode || '';
    
    // Remove the pptx creation and writeFile parts from individual slides
    slideCode = slideCode.replace(/const pptx = new PptxGenJS\(\);/g, '');
    slideCode = slideCode.replace(/pptx\.writeFile\([^)]+\);/g, '');
    
    // Add slide comment and code
    combinedCode += `
// Slide ${index + 1}: ${slide.title}
${slideCode}
`;
  });
  
  // Add final writeFile
  combinedCode += `
// Save the presentation
pptx.writeFile({ fileName: "presentation.pptx" });
`;
  
  console.log(`✅ generateCombinedPptxCode: Generated combined code for ${sortedSlides.length} slides`);
  return combinedCode;
}

// Helper function to extract topic from conversation
function extractTopicFromConversation(messages: any[]): string {
  // Extract topic from conversation context
  const userMessages = messages.filter((msg) => msg.role === 'user');
  const firstMessage = userMessages[0]?.content || "";

  // Simple topic extraction - look for presentation-related keywords
  const presentationKeywords = [
    "presentation",
    "slides",
    "talk",
    "speech",
    "about",
  ];
  const words = firstMessage.toLowerCase().split(" ");

  for (let i = 0; i < words.length - 1; i++) {
    if (presentationKeywords.includes(words[i])) {
      // Extract the topic after the keyword
      const topicWords = words
        .slice(i + 1)
        .filter(
          (word: string) =>
            word.length > 2 &&
            !["the", "and", "for", "with", "that", "this"].includes(word)
        );
      return topicWords.slice(0, 5).join(" "); // Take first 5 words as topic
    }
  }

  // Fallback: extract meaningful words
  const meaningfulWords = words.filter(
    (word: string) =>
      word.length > 3 &&
      !["want", "create", "make", "about", "presentation"].includes(word)
  );

  return meaningfulWords.slice(0, 4).join(" ") || "presentation topic";
}

// Helper function to extract JSON from LLM response
async function extractJSONFromResponse(content: string): Promise<any> {
  console.log('🔧 Attempting to extract JSON from response...');
  
  try {
    // First try direct JSON parsing
    const result = JSON.parse(content);
    console.log('✅ Direct JSON parsing successful');
    return result;
  } catch (parseError) {
    console.log('⚠️ Direct JSON parsing failed, trying markdown extraction...');
    
    try {
      // Try to extract JSON from markdown code blocks
      const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (jsonMatch && jsonMatch[1]) {
        const extractedJson = jsonMatch[1].trim();
        console.log('🔧 Markdown extraction successful');
        const result = JSON.parse(extractedJson);
        console.log('✅ Markdown JSON parsing successful');
        return result;
      }
    } catch (markdownError) {
      console.error('❌ Markdown extraction failed:', markdownError);
    }
    
    // Try to find JSON-like content in the response
    try {
      const jsonLikeMatch = content.match(/\{[\s\S]*\}/);
      if (jsonLikeMatch) {
        const jsonLikeContent = jsonLikeMatch[0];
        console.log('🔧 JSON-like content extraction successful');
        const result = JSON.parse(jsonLikeContent);
        console.log('✅ JSON-like parsing successful');
        return result;
      }
    } catch (jsonLikeError) {
      console.error('❌ JSON-like extraction failed:', jsonLikeError);
    }
    
    throw new Error(`Failed to parse JSON from response: ${parseError instanceof Error ? parseError.message : String(parseError)}`);
  }
}