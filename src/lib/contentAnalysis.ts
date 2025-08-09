import { ContentAnalysis, TemplateMatch, SlideTemplate } from '@/types/templates';
import { getTemplatesForMatching } from '@/lib/templateService';

// Interface for template objects returned by getTemplatesForMatching
interface TemplateMatchingData {
  id: string;
  category: string;
  description: string;
  tags: string[];
  layoutStructure: string;
  textCapacity: { 
    totalTextLimit: number;
    bullets?: { maxItems: number };
    title?: { max: number };
  };
  imageRequirements: { 
    required: boolean;
    count?: number;
  };
  visualHierarchy: { primary: string; density: string };
  contentStructure: { 
    bestFor: string[];
    avoidFor: string[];
    idealUseCase: string;
  };
  responsiveness: { minScreenWidth: number };
}

export function analyzeContent(
  title: string,
  content: string,
  slideType: 'title' | 'content' | 'outline' | 'thank-you' | 'two-column' = 'content'
): ContentAnalysis {
  // Count bullets and analyze structure
  const bulletRegex = /^[\s]*[-•*]\s+/gm;
  const bulletMatches = content.match(bulletRegex) || [];
  const bulletPointCount = bulletMatches.length;
  
  // Analyze text density
  const totalChars = title.length + content.length;
  const wordCount = (title + ' ' + content).split(/\s+/).length;
  
  let textDensity: 'low' | 'medium' | 'high';
  if (totalChars < 200) textDensity = 'low';
  else if (totalChars < 500) textDensity = 'medium';
  else textDensity = 'high';
  
  // Determine structure complexity
  let structureType: 'simple' | 'detailed' | 'complex';
  if (bulletPointCount <= 2 && wordCount < 50) structureType = 'simple';
  else if (bulletPointCount <= 5 && wordCount < 150) structureType = 'detailed';
  else structureType = 'complex';
  
  // Analyze hierarchy needs
  let hierarchyNeeds: 'flat' | 'structured' | 'multi-level';
  if (bulletPointCount === 0) hierarchyNeeds = 'flat';
  else if (bulletPointCount <= 4) hierarchyNeeds = 'structured';
  else hierarchyNeeds = 'multi-level';
  
  // Determine image needs based on content keywords
  const imageKeywords = extractImageKeywords(title + ' ' + content);
  const imageNeeds = {
    count: determineImageCount(content, slideType),
    type: determineImageType(content, slideType) as 'decorative' | 'informational' | 'hero',
    topics: imageKeywords
  };
  
  return {
    textDensity,
    bulletPointCount,
    titleLength: title.length,
    totalCharacterCount: totalChars,
    imageNeeds,
    structureType,
    hierarchyNeeds
  };
}

export async function findBestTemplates(
  analysis: ContentAnalysis,
  slideType: 'title' | 'content' | 'outline' | 'thank-you' | 'two-column',
  count: number = 3
): Promise<any[]> {
  // Get templates from database
  const allTemplates = await getTemplatesForMatching();
  // Filter templates by category
  const categoryTemplates = allTemplates.filter(template => template.category === slideType);
  
  // If no templates found for this category, return empty array
  if (categoryTemplates.length === 0) {
    return [];
  }
  
  // Score each template based on content analysis
  const templateMatches = categoryTemplates.map(template => {
    const score = calculateCompatibilityScore(analysis, template);
    const reasons = generateMatchReasons(analysis, template);
    const adjustments = generateContentAdjustments(analysis, template);
    
    return {
      template,
      score,
      reasons,
      adjustments
    };
  });
  
  // Sort by score and return top matches
  return templateMatches
    .sort((a, b) => b.score - a.score)
    .slice(0, count);
}

function calculateCompatibilityScore(analysis: ContentAnalysis, template: TemplateMatchingData): number {
  let score = 100; // Start with perfect score
  
  // Check text capacity compatibility with null safety
  const textCapacity = template.textCapacity;
  if (textCapacity && textCapacity.totalTextLimit) {
    const textOverage = analysis.totalCharacterCount - textCapacity.totalTextLimit;
    if (textOverage > 0) {
      score -= Math.min(30, textOverage / 10); // Penalty for text overflow
    }
  }
  
  // Check bullet point compatibility with null safety
  // For now, use a simple heuristic since bullets structure is not available
  const bulletOverage = analysis.bulletPointCount - 5; // Assume 5 bullets max
  if (bulletOverage > 0) {
    score -= bulletOverage * 5; // 5 points per extra bullet
  }
  
  // Check title length compatibility with null safety
  const titleOverage = analysis.titleLength - 50; // Assume 50 chars max
  if (titleOverage > 0) {
    score -= titleOverage * 0.5; // 0.5 points per extra character
  }
  
  // Density compatibility with null safety
  const visualHierarchy = template.visualHierarchy;
  if (visualHierarchy && visualHierarchy.density) {
    const densityMatch = getDensityMatch(analysis.textDensity, visualHierarchy.density);
    score += densityMatch;
  }
  
  // Structure compatibility with null safety
  const contentStructure = template.contentStructure;
  if (contentStructure) {
    const structureMatch = getStructureMatch(analysis.structureType, template);
    score += structureMatch;
  }
  
  // Image requirements compatibility with null safety
  const imageRequirements = template.imageRequirements;
  if (imageRequirements) {
    const imageMatch = getImageMatch(analysis.imageNeeds, imageRequirements);
    score += imageMatch;
  }
  
  return Math.max(0, Math.min(100, score));
}

function getDensityMatch(contentDensity: string, templateDensity: string): number {
  const densityScore: { [key: string]: { [key: string]: number } } = {
    'low': { 'low': 15, 'medium': 5, 'high': -10 },
    'medium': { 'low': 0, 'medium': 15, 'high': 5 },
    'high': { 'low': -15, 'medium': 0, 'high': 15 }
  };
  return densityScore[contentDensity]?.[templateDensity] || 0;
}

function getStructureMatch(structureType: string, template: TemplateMatchingData): number {
  const { bestFor, avoidFor } = template.contentStructure;
  
  let bonus = 0;
  
  // Check if content type is in bestFor list
  if (structureType === 'simple' && bestFor.some(item => 
    item.includes('simple') || item.includes('quick') || item.includes('minimal'))) {
    bonus += 10;
  }
  
  if (structureType === 'detailed' && bestFor.some(item => 
    item.includes('detailed') || item.includes('informational') || item.includes('explanations'))) {
    bonus += 10;
  }
  
  if (structureType === 'complex' && bestFor.some(item => 
    item.includes('complex') || item.includes('comprehensive') || item.includes('data'))) {
    bonus += 10;
  }
  
  // Check if content type is in avoidFor list
  if (structureType === 'complex' && avoidFor.some(item => 
    item.includes('complex') || item.includes('heavy'))) {
    bonus -= 15;
  }
  
  return bonus;
}

function getImageMatch(imageNeeds: any, imageReq: any): number {
  let score = 0;
  
  // Image requirement match
  if (imageNeeds.count > 0 && imageReq.required) {
    score += 10; // Good match
  } else if (imageNeeds.count === 0 && !imageReq.required) {
    score += 10; // Good match
  } else if (imageNeeds.count > 0 && !imageReq.required) {
    score += 0; // Neutral
  } else {
    score -= 10; // Mismatch
  }
  
  // Image count compatibility
  const countDiff = Math.abs(imageNeeds.count - imageReq.count);
  score -= countDiff * 5;
  
  return score;
}

function generateMatchReasons(analysis: ContentAnalysis, template: TemplateMatchingData): string[] {
  const reasons: string[] = [];
  
  const textCapacity = template.textCapacity;
  if (textCapacity && textCapacity.totalTextLimit && analysis.totalCharacterCount <= textCapacity.totalTextLimit) {
    reasons.push('Text length fits comfortably within template limits');
  }
  
  const bullets = textCapacity?.bullets;
  if (bullets && bullets.maxItems && analysis.bulletPointCount <= bullets.maxItems) {
    reasons.push('Bullet point count is optimal for this template');
  }
  
  const imageRequirements = template.imageRequirements;
  if (imageRequirements && imageRequirements.count && analysis.imageNeeds.count === imageRequirements.count) {
    reasons.push('Image requirements match perfectly');
  }
  
  const visualHierarchy = template.visualHierarchy;
  if (visualHierarchy && visualHierarchy.density) {
    const densityMatch = analysis.textDensity === visualHierarchy.density;
    if (densityMatch) {
      reasons.push('Content density matches template design');
    }
  }
  
  // Add use case match with null safety
  const contentStructure = template.contentStructure;
  if (contentStructure && contentStructure.idealUseCase) {
    reasons.push(`Template is ideal for: ${contentStructure.idealUseCase}`);
  }
  
  return reasons;
}

function generateContentAdjustments(analysis: ContentAnalysis, template: TemplateMatchingData): string[] {
  const adjustments: string[] = [];
  
  const textCapacity = template.textCapacity;
  
  // Text length adjustments with null safety
  if (textCapacity && textCapacity.totalTextLimit && analysis.totalCharacterCount > textCapacity.totalTextLimit) {
    const excess = analysis.totalCharacterCount - textCapacity.totalTextLimit;
    adjustments.push(`Reduce text by ${excess} characters to fit template optimally`);
  }
  
  // Bullet point adjustments with null safety
  const bullets = textCapacity?.bullets;
  if (bullets && bullets.maxItems && analysis.bulletPointCount > bullets.maxItems) {
    const excess = analysis.bulletPointCount - bullets.maxItems;
    adjustments.push(`Combine or remove ${excess} bullet points`);
  }
  
  // Title length adjustments with null safety
  const title = textCapacity?.title;
  if (title && title.max && analysis.titleLength > title.max) {
    adjustments.push('Consider shortening title for better visual impact');
  }
  
  // Image adjustments with null safety
  const imageRequirements = template.imageRequirements;
  if (imageRequirements && imageRequirements.count !== undefined) {
    if (imageRequirements.required && analysis.imageNeeds.count === 0) {
      adjustments.push('Add an appropriate image to enhance visual appeal');
    }
  }
  
  return adjustments;
}

// Helper functions
function extractImageKeywords(text: string): string[] {
  // Extract potential image search terms from content
  const words = text.toLowerCase().split(/\s+/);
  const imageKeywords: string[] = [];
  
  // Look for nouns and concrete concepts
  const conceptualWords = words.filter(word => 
    word.length > 4 && 
    !['that', 'this', 'with', 'from', 'they', 'have', 'will', 'been', 'your', 'more'].includes(word)
  );
  
  return conceptualWords.slice(0, 5); // Return top 5 potential keywords
}

function determineImageCount(content: string, slideType: string): number {
  if (slideType === 'title') return 1;
  if (slideType === 'thank-you') return 1;
  if (slideType === 'outline') return 1;
  
  const wordCount = content.split(/\s+/).length;
  if (wordCount < 50) return 1;
  if (wordCount < 150) return 1;
  return 1; // Keep it simple for now
}

function determineImageType(content: string, slideType: string): string {
  if (slideType === 'title') return 'hero';
  if (slideType === 'thank-you') return 'decorative';
  
  // Analyze content for emotional vs informational
  const emotionalWords = ['excited', 'amazing', 'incredible', 'transform', 'inspire'];
  const hasEmotionalContent = emotionalWords.some(word => 
    content.toLowerCase().includes(word)
  );
  
  return hasEmotionalContent ? 'hero' : 'informational';
}