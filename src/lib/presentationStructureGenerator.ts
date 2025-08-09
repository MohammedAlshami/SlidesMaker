import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { openai, OPENAI_MODEL } from './openai';
import { getTemplateById, getAllTemplates } from '@/lib/templateService';

export interface SlideStructure {
  slideId: string;
  title: string;
  content: string;
  description: string;
  imageUrl?: string;
  imageAlt?: string;
  templateId: string;
  templateSlideId: string;
  htmlCode: string;
  pptxgenjsCode: string;
  order: number;
  slideType: 'title' | 'content' | 'outline' | 'thank-you' | 'two-column';
}

export interface PresentationStructure {
  presentationId: string;
  title: string;
  description: string;
  selectedTemplate: {
    id: string;
    name: string;
    category: string;
    description: string;
  };
  slides: SlideStructure[];
  researchFindings: string;
  metadata: {
    topic: string;
    audience?: string;
    duration?: string;
    style?: string;
  };
}

export interface TemplateAnalysis {
  id: string;
  name: string;
  category: string;
  description: string;
  relevanceScore: number;
  reasoning: string;
  slides: {
    slideId: string;
    title: string;
    description: string;
    htmlCode: string;
    pptxgenjsCode: string;
  }[];
}

class PresentationStructureGenerator {
  private model: ChatOpenAI;

  constructor() {
    this.model = new ChatOpenAI({
      model: OPENAI_MODEL,
      temperature: 0.3,
      maxTokens: 2000,
      timeout: 30000,
    });
  }

  /**
   * Generate presentation structure based on research findings
   */
  async generatePresentationStructure(
    topic: string,
    researchFindings: string,
    slideCount: number,
    metadata: any
  ): Promise<PresentationStructure> {
    console.log(`🏗️ Generating presentation structure for topic: ${topic}`);
    console.log(`📊 Slide count: ${slideCount}, Research findings length: ${researchFindings.length}`);

    try {
      // Step 1: Fetch all templates
      const templates = await this.fetchAllTemplates();
      console.log(`📋 Fetched ${templates.length} templates from database`);

      // Step 2: Analyze and select the most appropriate template
      const selectedTemplate = await this.selectBestTemplate(topic, researchFindings, templates, slideCount);
      console.log(`✅ Selected template: ${selectedTemplate.name} (${selectedTemplate.id})`);

      // Step 3: Generate slide structures
      const slides = await this.generateSlideStructures(
        topic,
        researchFindings,
        slideCount,
        selectedTemplate,
        metadata
      );
      console.log(`✅ Generated ${slides.length} slide structures`);

      // Step 4: Create final presentation structure
      const presentationStructure: PresentationStructure = {
        presentationId: `presentation_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        title: topic,
        description: `Presentation about ${topic}`,
        selectedTemplate: {
          id: selectedTemplate.id,
          name: selectedTemplate.name,
          category: selectedTemplate.category,
          description: selectedTemplate.description
        },
        slides,
        researchFindings,
        metadata: {
          topic,
          audience: metadata?.audience,
          duration: metadata?.duration,
          style: metadata?.style
        }
      };

      console.log(`🎉 Presentation structure generated successfully`);
      return presentationStructure;

    } catch (error) {
      console.error('❌ Error generating presentation structure:', error);
      throw new Error('Failed to generate presentation structure');
    }
  }

  /**
   * Fetch all templates from database
   */
  private async fetchAllTemplates(): Promise<any[]> {
    try {
      const templates = await getAllTemplates();
      console.log(`📋 Fetched ${templates.length} templates`);
      return templates;
    } catch (error) {
      console.error('❌ Error fetching templates:', error);
      throw new Error('Failed to fetch templates');
    }
  }

  /**
   * Select the best template based on topic and research findings
   */
  private async selectBestTemplate(
    topic: string,
    researchFindings: string,
    templates: any[],
    slideCount: number
  ): Promise<TemplateAnalysis> {
    console.log(`🔍 Analyzing ${templates.length} templates for topic: ${topic}`);

    try {
      const response = await this.model.invoke([
        new SystemMessage(`You are an expert presentation template selector. Analyze the topic, research findings, and available templates to select the most appropriate template.

CRITICAL REQUIREMENTS:
1. Consider the topic type (business, educational, technical, creative, etc.)
2. Match template category and description with the topic
3. Ensure the template has enough slides for the requested count
4. Consider the research findings content and style
5. Return ONLY a JSON object with the selected template ID and reasoning

Return format:
{
  "selectedTemplateId": "template_id",
  "reasoning": "Detailed explanation of why this template is the best choice"
}`),
        new HumanMessage(`Select the best template for this presentation:

TOPIC: ${topic}
SLIDE COUNT: ${slideCount}
RESEARCH FINDINGS: ${researchFindings.substring(0, 1000)}...

AVAILABLE TEMPLATES:
${templates.map(t => `
ID: ${t.id}
Name: ${t.name}
Category: ${t.category}
Description: ${t.description}
Slides: ${t.slides?.length || 0}
`).join('\n')}

Select the most appropriate template and return ONLY the JSON response.`)
      ]);

      const content = typeof response.content === 'string' ? response.content : JSON.stringify(response.content);
      
      // Extract JSON from response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Failed to extract JSON from template selection response');
      }

      const selection = JSON.parse(jsonMatch[0]);
      const selectedTemplate = templates.find(t => t.id === selection.selectedTemplateId);
      
      if (!selectedTemplate) {
        throw new Error(`Selected template ${selection.selectedTemplateId} not found`);
      }

      return {
        id: selectedTemplate.id,
        name: selectedTemplate.name,
        category: selectedTemplate.category,
        description: selectedTemplate.description,
        relevanceScore: 9, // High score for selected template
        reasoning: selection.reasoning,
        slides: selectedTemplate.slides?.map((slide: any) => ({
          slideId: slide.slideId,
          title: slide.title,
          description: slide.description,
          htmlCode: slide.htmlContent,
          pptxgenjsCode: slide.pptxgenjsCode
        })) || []
      };

    } catch (error) {
      console.error('❌ Error selecting template:', error);
      // Fallback to first available template
      const fallbackTemplate = templates[0];
      return {
        id: fallbackTemplate.id,
        name: fallbackTemplate.name,
        category: fallbackTemplate.category,
        description: fallbackTemplate.description,
        relevanceScore: 5,
        reasoning: 'Fallback template selected due to selection error',
        slides: fallbackTemplate.slides?.map((slide: any) => ({
          slideId: slide.slideId,
          title: slide.title,
          description: slide.description,
          htmlCode: slide.htmlContent,
          pptxgenjsCode: slide.pptxgenjsCode
        })) || []
      };
    }
  }

  /**
   * Generate structured slide data for each slide
   */
  private async generateSlideStructures(
    topic: string,
    researchFindings: string,
    slideCount: number,
    selectedTemplate: TemplateAnalysis,
    metadata: any
  ): Promise<SlideStructure[]> {
    console.log(`🎨 Generating ${slideCount} slide structures using template: ${selectedTemplate.name}`);

    try {
      const response = await this.model.invoke([
        new SystemMessage(`You are an expert presentation slide planner. Create structured slide content based on research findings and template slides.

CRITICAL REQUIREMENTS:
1. Use the research findings to create relevant content for each slide
2. Match slide types with template slide descriptions
3. Generate appropriate titles and content for each slide
4. Consider the topic and audience
5. Return ONLY a JSON array with exactly ${slideCount} slides

Return format:
[
  {
    "slideId": "slide_1",
    "title": "Slide title",
    "content": "Slide content with key points",
    "description": "What this slide covers",
    "templateSlideId": "template_slide_id",
    "slideType": "title|content|outline|thank-you|two-column",
    "order": 1
  }
]`),
        new HumanMessage(`Generate ${slideCount} slide structures for this presentation:

TOPIC: ${topic}
RESEARCH FINDINGS: ${researchFindings.substring(0, 1500)}...
AUDIENCE: ${metadata?.audience || 'General'}
STYLE: ${metadata?.style || 'Professional'}

TEMPLATE SLIDES AVAILABLE:
${selectedTemplate.slides.map((slide, index) => `
${index + 1}. ${slide.title}
   Description: ${slide.description}
   ID: ${slide.slideId}
`).join('\n')}

Create exactly ${slideCount} slides using the research findings and template structure. Return ONLY the JSON array.`)
      ]);

      const content = typeof response.content === 'string' ? response.content : JSON.stringify(response.content);
      
      // Extract JSON from response
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        throw new Error('Failed to extract JSON from slide generation response');
      }

      const slideStructures = JSON.parse(jsonMatch[0]);
      
             // Map to SlideStructure format with template HTML and PptxGenJS code
       const slides: SlideStructure[] = slideStructures.map((slide: any, index: number) => {
         const templateSlide = selectedTemplate.slides.find(ts => ts.slideId === slide.templateSlideId) || selectedTemplate.slides[index % selectedTemplate.slides.length];
         
         // Modify the template HTML and PptxGenJS code with actual content
         let modifiedHtmlCode = templateSlide.htmlCode;
         let modifiedPptxCode = templateSlide.pptxgenjsCode;
         
                   console.log(`🔧 Modifying template for slide: "${slide.title}"`);
          console.log(`🔧 Original HTML length: ${modifiedHtmlCode.length}`);
          console.log(`🔧 Original PptxGenJS length: ${modifiedPptxCode.length}`);
          console.log(`🔧 Slide title: "${slide.title}"`);
          console.log(`🔧 Slide content: "${slide.content.substring(0, 100)}..."`);
         
         // Replace common placeholders in HTML
         modifiedHtmlCode = modifiedHtmlCode
           .replace(/{{TITLE}}/g, slide.title)
           .replace(/{{CONTENT}}/g, slide.content);
         
         // Replace common placeholders in PptxGenJS code
         modifiedPptxCode = modifiedPptxCode
           .replace(/{{TITLE}}/g, slide.title)
           .replace(/{{CONTENT}}/g, slide.content);
         
                   // Targeted content replacement based on actual template structure
          // Replace title content in specific template patterns
          modifiedHtmlCode = modifiedHtmlCode
            // Replace title in h1-h6 tags
            .replace(/(<h[1-6][^>]*>)[^<]*(<\/h[1-6]>)/g, `$1${slide.title}$2`)
            // Replace title in div tags with playfair-display class (common in templates)
            .replace(/(<div[^>]*class="[^"]*playfair-display[^"]*"[^>]*>)[^<]*(<\/div>)/g, `$1${slide.title}$2`)
            // Replace title in div tags with text-center and font classes
            .replace(/(<div[^>]*class="[^"]*text-center[^"]*"[^>]*>)[^<]*(<\/div>)/g, `$1${slide.title}$2`)
            // Replace common template titles
            .replace(/>([^<]*MINIMALIST[^<]*)</g, `>${slide.title}<`)
            .replace(/>([^<]*COMPANY PRESENTATION[^<]*)</g, `>${slide.title}<`)
            .replace(/>([^<]*PRESENTATION TITLE[^<]*)</g, `>${slide.title}<`);
          
          // Replace content in specific template patterns
          modifiedHtmlCode = modifiedHtmlCode
            // Replace content in p tags
            .replace(/(<p[^>]*>)[^<]*(<\/p>)/g, `$1${slide.content}$2`)
            // Replace content in div tags with content-related classes
            .replace(/(<div[^>]*class="[^"]*content[^"]*"[^>]*>)[^<]*(<\/div>)/g, `$1${slide.content}$2`)
            // Replace any remaining placeholder content
            .replace(/>([^<]*This is a sample content[^<]*)</g, `>${slide.content}<`)
            .replace(/>([^<]*Sample content[^<]*)</g, `>${slide.content}<`);
         
         // Replace any quoted strings in PptxGenJS that look like titles or content
         modifiedPptxCode = modifiedPptxCode
           .replace(/"Introduction to Cats"/g, `"${slide.title}"`)
           .replace(/"Key Concepts"/g, `"${slide.title}"`)
           .replace(/"Understanding cognitive biases"/g, `"${slide.title}"`)
           .replace(/"Cats communicate through.*?"/g, `"${slide.content}"`)
           .replace(/"This is a sample content"/g, `"${slide.content}"`)
           .replace(/"Sample content"/g, `"${slide.content}"`);
         
         console.log(`🔧 Modified HTML length: ${modifiedHtmlCode.length}`);
         console.log(`🔧 Modified PptxGenJS length: ${modifiedPptxCode.length}`);
         
         return {
           slideId: slide.slideId || `slide_${index + 1}`,
           title: slide.title,
           content: slide.content,
           description: slide.description,
           templateId: selectedTemplate.id,
           templateSlideId: templateSlide.slideId,
           htmlCode: modifiedHtmlCode,
           pptxgenjsCode: modifiedPptxCode,
           order: slide.order || index + 1,
           slideType: slide.slideType || 'content'
         };
       });

      console.log(`✅ Generated ${slides.length} slide structures`);
      return slides;

    } catch (error) {
      console.error('❌ Error generating slide structures:', error);
             // Fallback: create basic slides using template with content replacement
       return selectedTemplate.slides.slice(0, slideCount).map((slide, index) => {
         const slideTitle = slide.title;
         const slideContent = `Content for ${slide.title}`;
         
         // Modify the template HTML and PptxGenJS code with actual content
         let modifiedHtmlCode = slide.htmlCode;
         let modifiedPptxCode = slide.pptxgenjsCode;
         
                   console.log(`🔧 Modifying fallback template for slide: "${slideTitle}"`);
          console.log(`🔧 Original HTML length: ${modifiedHtmlCode.length}`);
          console.log(`🔧 Original PptxGenJS length: ${modifiedPptxCode.length}`);
          console.log(`🔧 Slide title: "${slideTitle}"`);
          console.log(`🔧 Slide content: "${slideContent.substring(0, 100)}..."`);
         
         // Replace common placeholders in HTML
         modifiedHtmlCode = modifiedHtmlCode
           .replace(/{{TITLE}}/g, slideTitle)
           .replace(/{{CONTENT}}/g, slideContent);
         
         // Replace common placeholders in PptxGenJS code
         modifiedPptxCode = modifiedPptxCode
           .replace(/{{TITLE}}/g, slideTitle)
           .replace(/{{CONTENT}}/g, slideContent);
         
                   // Targeted content replacement based on actual template structure
          // Replace title content in specific template patterns
          modifiedHtmlCode = modifiedHtmlCode
            // Replace title in h1-h6 tags
            .replace(/(<h[1-6][^>]*>)[^<]*(<\/h[1-6]>)/g, `$1${slideTitle}$2`)
            // Replace title in div tags with playfair-display class (common in templates)
            .replace(/(<div[^>]*class="[^"]*playfair-display[^"]*"[^>]*>)[^<]*(<\/div>)/g, `$1${slideTitle}$2`)
            // Replace title in div tags with text-center and font classes
            .replace(/(<div[^>]*class="[^"]*text-center[^"]*"[^>]*>)[^<]*(<\/div>)/g, `$1${slideTitle}$2`)
            // Replace common template titles
            .replace(/>([^<]*MINIMALIST[^<]*)</g, `>${slideTitle}<`)
            .replace(/>([^<]*COMPANY PRESENTATION[^<]*)</g, `>${slideTitle}<`)
            .replace(/>([^<]*PRESENTATION TITLE[^<]*)</g, `>${slideTitle}<`);
          
          // Replace content in specific template patterns
          modifiedHtmlCode = modifiedHtmlCode
            // Replace content in p tags
            .replace(/(<p[^>]*>)[^<]*(<\/p>)/g, `$1${slideContent}$2`)
            // Replace content in div tags with content-related classes
            .replace(/(<div[^>]*class="[^"]*content[^"]*"[^>]*>)[^<]*(<\/div>)/g, `$1${slideContent}$2`)
            // Replace any remaining placeholder content
            .replace(/>([^<]*This is a sample content[^<]*)</g, `>${slideContent}<`)
            .replace(/>([^<]*Sample content[^<]*)</g, `>${slideContent}<`);
         
         // Replace any quoted strings in PptxGenJS that look like titles or content
         modifiedPptxCode = modifiedPptxCode
           .replace(/"Introduction to Cats"/g, `"${slideTitle}"`)
           .replace(/"Key Concepts"/g, `"${slideTitle}"`)
           .replace(/"Understanding cognitive biases"/g, `"${slideTitle}"`)
           .replace(/"Cats communicate through.*?"/g, `"${slideContent}"`)
           .replace(/"This is a sample content"/g, `"${slideContent}"`)
           .replace(/"Sample content"/g, `"${slideContent}"`);
         
         console.log(`🔧 Modified HTML length: ${modifiedHtmlCode.length}`);
         console.log(`🔧 Modified PptxGenJS length: ${modifiedPptxCode.length}`);
         
         return {
           slideId: `slide_${index + 1}`,
           title: slideTitle,
           content: slideContent,
           description: slide.description,
           templateId: selectedTemplate.id,
           templateSlideId: slide.slideId,
           htmlCode: modifiedHtmlCode,
           pptxgenjsCode: modifiedPptxCode,
           order: index + 1,
           slideType: 'content' as const
         };
       });
    }
  }
}

export const presentationStructureGenerator = new PresentationStructureGenerator(); 