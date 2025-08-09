import connectDB from './mongodb';
import Prompt from '@/models/Prompt';

/**
 * Fetches a prompt by ID from the database
 */
export async function getPromptById(promptId: string) {
  try {
    await connectDB();
    const prompt = await Prompt.findOne({ id: promptId, isActive: true }).lean();
    return prompt as { content: string } | null;
  } catch (error) {
    console.error(`Error fetching prompt ${promptId}:`, error);
    return null;
  }
}

/**
 * Fetches prompts by category
 */
export async function getPromptsByCategory(category: string) {
  try {
    await connectDB();
    const prompts = await Prompt.find({ category, isActive: true }).sort({ name: 1 }).lean();
    return prompts;
  } catch (error) {
    console.error(`Error fetching prompts for category ${category}:`, error);
    return [];
  }
}

/**
 * Gets all active prompts
 */
export async function getAllPrompts() {
  try {
    await connectDB();
    const prompts = await Prompt.find({ isActive: true }).sort({ category: 1, name: 1 }).lean();
    return prompts;
  } catch (error) {
    console.error('Error fetching all prompts:', error);
    return [];
  }
}

/**
 * Replace variables in a prompt content with actual values
 */
export function replacePromptVariables(content: string, variables: Record<string, string>): string {
  let result = content;
  
  for (const [key, value] of Object.entries(variables)) {
    const placeholder = `{${key}}`;
    result = result.replace(new RegExp(placeholder, 'g'), value);
  }
  
  return result;
}

/**
 * Get the presentation generation prompt with template context
 */
export async function getPresentationGenerationPrompt(includeResearch: boolean = false) {
  try {
    const promptId = includeResearch ? 'enhanced-presentation-generation' : 'presentation-generation';
    const mainPrompt = await getPromptById(promptId);
    
    if (!mainPrompt) {
      throw new Error('Required prompt not found in database');
    }
    
    // Get available templates for context
    const { getAllTemplates } = await import('./templateService');
    const availableTemplates = await getAllTemplates();
    
    const templateContext = availableTemplates.length > 0 
      ? `\n\nAvailable slide templates:\n${availableTemplates.map(t => `- ${t.id} (${t.category}): ${t.description}`).join('\n')}`
      : '';
    
    // Replace template context variable
    const promptWithTemplates = replacePromptVariables(mainPrompt?.content || '', {
      available_templates: templateContext
    });
    
    return promptWithTemplates;
  } catch (error) {
    console.error('Error getting presentation generation prompt:', error);
    // Fallback prompt if database fails
    return `You are a presentation content generator. Create a detailed presentation structure based on the conversation.

Generate a JSON response with slides including title, content, order, and slideType fields.
Use slideType values: "title", "content", or "thank-you".
Create 5-10 slides total with engaging, well-structured content.`;
  }
}