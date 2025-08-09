import { ResearchStep, ResearchPhase } from '@/types/templates';

export const RESEARCH_STEPS: ResearchStep[] = [
  {
    id: 'topic_analysis',
    name: 'Topic Analysis',
    description: 'Understanding the core subject matter and key concepts',
    estimatedTime: 15, // seconds
    status: 'pending'
  },
  {
    id: 'audience_research',
    name: 'Audience Research',
    description: 'Identifying target audience and their needs',
    estimatedTime: 12,
    status: 'pending'
  },
  {
    id: 'content_scope',
    name: 'Content Scope Planning',
    description: 'Determining what specific areas to cover',
    estimatedTime: 18,
    status: 'pending'
  },
  {
    id: 'structure_strategy',
    name: 'Structure Strategy',
    description: 'Planning information flow and organization',
    estimatedTime: 20,
    status: 'pending'
  },
  {
    id: 'visual_requirements',
    name: 'Visual Requirements',
    description: 'Identifying image and visual element needs',
    estimatedTime: 10,
    status: 'pending'
  },
  {
    id: 'messaging_strategy',
    name: 'Messaging Strategy',
    description: 'Crafting key takeaways and narrative flow',
    estimatedTime: 15,
    status: 'pending'
  }
];

export function createResearchPhase(): ResearchPhase {
  return {
    steps: RESEARCH_STEPS.map(step => ({ ...step })),
    currentStep: 0,
    totalSteps: RESEARCH_STEPS.length,
    startTime: Date.now(),
    status: 'pending'
  };
}

export function getNextStep(phase: ResearchPhase): ResearchStep | null {
  if (phase.currentStep >= phase.totalSteps) return null;
  return phase.steps[phase.currentStep];
}

export function completeStep(phase: ResearchPhase, result: string): ResearchPhase {
  const updatedPhase = { ...phase };
  updatedPhase.steps[phase.currentStep].status = 'completed';
  updatedPhase.steps[phase.currentStep].result = result;
  updatedPhase.currentStep += 1;
  
  if (updatedPhase.currentStep >= updatedPhase.totalSteps) {
    updatedPhase.endTime = Date.now();
  }
  
  return updatedPhase;
}

export function markStepInProgress(phase: ResearchPhase): ResearchPhase {
  const updatedPhase = { ...phase };
  if (updatedPhase.currentStep < updatedPhase.totalSteps) {
    updatedPhase.steps[updatedPhase.currentStep].status = 'in-progress';
  }
  return updatedPhase;
}

export function markStepError(phase: ResearchPhase, error: string): ResearchPhase {
  const updatedPhase = { ...phase };
  updatedPhase.steps[phase.currentStep].status = 'failed';
  updatedPhase.steps[phase.currentStep].result = error;
  return updatedPhase;
}

// Research prompt templates for each step
export const RESEARCH_PROMPTS = {
  topic_analysis: (topic: string) => `
    Analyze the topic "${topic}" deeply. Consider:
    1. Core concepts and key themes
    2. Important terminology and definitions
    3. Current trends and developments
    4. Common misconceptions or challenges
    5. Related subtopics worth exploring
    
    Provide a comprehensive analysis that will inform content creation.
  `,
  
  audience_research: (topic: string, topicAnalysis: string) => `
    Based on the topic "${topic}" and this analysis: ${topicAnalysis}
    
    Research the target audience. Consider:
    1. Primary audience demographics and characteristics
    2. Their level of expertise on this topic
    3. Pain points and challenges they face
    4. What they want to learn or achieve
    5. Preferred communication style and tone
    6. How they typically consume information
    
    Define the audience profile for tailored content creation.
  `,
  
  content_scope: (topic: string, audienceProfile: string) => `
    Given the topic "${topic}" and audience profile: ${audienceProfile}
    
    Plan the content scope. Determine:
    1. Essential topics that must be covered
    2. Supporting topics that add value
    3. Areas to avoid or minimize
    4. Depth level for each topic area
    5. Logical content boundaries
    6. Priority ranking of different content areas
    
    Create a comprehensive content scope plan.
  `,
  
  structure_strategy: (topic: string, contentScope: string) => `
    Based on the topic "${topic}" and content scope: ${contentScope}
    
    Design the structure strategy. Plan:
    1. Optimal information flow and sequence
    2. Opening hook and engagement strategy
    3. Main content organization (chronological, importance, complexity)
    4. Transition strategies between topics
    5. Conclusion and call-to-action approach
    6. Estimated slide count and distribution
    
    Create a strategic structure plan for maximum impact.
  `,
  
  visual_requirements: (topic: string, structure: string) => `
    Given the topic "${topic}" and structure plan: ${structure}
    
    Identify visual requirements. Determine:
    1. Types of images needed (conceptual, literal, emotional)
    2. Specific image topics and subjects to search for
    3. Visual style preferences (professional, modern, traditional)
    4. Image placement strategy throughout presentation
    5. Balance between text-heavy and visual-heavy slides
    6. Special visual elements (charts, diagrams, icons)
    
    Create a comprehensive visual requirements guide.
  `,
  
  messaging_strategy: (topic: string, visualReq: string) => `
    Based on the topic "${topic}" and visual requirements: ${visualReq}
    
    Develop the messaging strategy. Create:
    1. Core message and key takeaways
    2. Supporting arguments and evidence
    3. Narrative arc and storytelling elements
    4. Emotional tone and engagement approach
    5. Memorable phrases or key points
    6. Call-to-action and next steps
    
    Craft a compelling messaging strategy that resonates with the audience.
  `
};

export function getResearchPrompt(stepId: string, topic: string, previousResults: string[] = []): string {
  switch (stepId) {
    case 'topic_analysis':
      return RESEARCH_PROMPTS.topic_analysis(topic);
    case 'audience_research':
      return RESEARCH_PROMPTS.audience_research(topic, previousResults[0] || '');
    case 'content_scope':
      return RESEARCH_PROMPTS.content_scope(topic, previousResults[1] || '');
    case 'structure_strategy':
      return RESEARCH_PROMPTS.structure_strategy(topic, previousResults[2] || '');
    case 'visual_requirements':
      return RESEARCH_PROMPTS.visual_requirements(topic, previousResults[3] || '');
    case 'messaging_strategy':
      return RESEARCH_PROMPTS.messaging_strategy(topic, previousResults[4] || '');
    default:
      return `Research the topic: ${topic}`;
  }
}