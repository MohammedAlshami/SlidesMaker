import { ChatOpenAI } from '@langchain/openai';
import { ConversationSummaryBufferMemory, ChatMessageHistory } from 'langchain/memory';
import { ChatPromptTemplate, MessagesPlaceholder } from '@langchain/core/prompts';
import { RunnableSequence } from '@langchain/core/runnables';
import { BaseMessage, HumanMessage, AIMessage } from '@langchain/core/messages';
import { JsonOutputParser } from '@langchain/core/output_parsers';
import { z } from 'zod';
import connectDB from './mongodb';
import Conversation from '@/models/Conversation';

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
if (!OPENAI_API_KEY) {
  throw new Error('OPENAI_API_KEY is not set');
}

// Initialize ChatOpenAI model
export const chatModel = new ChatOpenAI({
  openAIApiKey: OPENAI_API_KEY,
  modelName: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  temperature: 0.7,
  maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS || '16000', 10),
});

// Create conversation memory with session persistence
export const createConversationMemory = async (sessionId: string, userEmail: string) => {
  await connectDB();
  
  // Load existing conversation from database
  const conversation = await Conversation.findOne({ sessionId, userEmail });
  
  // Create chat history from existing messages
  const chatHistory = new ChatMessageHistory();
  
  if (conversation && conversation.messages.length > 0) {
    const messages: BaseMessage[] = conversation.messages.map((msg: any) => {
      if (msg.role === 'user') {
        return new HumanMessage(msg.content);
      } else {
        return new AIMessage(msg.content);
      }
    });
    
    // Add messages to chat history
    for (const message of messages) {
      await chatHistory.addMessage(message);
    }
  }
  
  return new ConversationSummaryBufferMemory({
    llm: chatModel,
    maxTokenLimit: 2000,
    returnMessages: true,
    memoryKey: 'chat_history',
    chatHistory,
  });
};

// Save conversation memory back to database
export const saveConversationMemory = async (
  sessionId: string, 
  userEmail: string, 
  memory: ConversationSummaryBufferMemory
) => {
  await connectDB();
  
  const messages = await memory.chatHistory.getMessages();
  const formattedMessages = messages.map((msg: any) => ({
    role: msg._getType() === 'human' ? 'user' as const : 'assistant' as const,
    content: msg.content,
    timestamp: new Date(),
  }));
  
  await Conversation.findOneAndUpdate(
    { sessionId, userEmail },
    { 
      messages: formattedMessages,
      lastActivity: new Date(),
    },
    { upsert: true }
  );
};

// Define the structured response schema using Zod
const structuredChatResponseSchema = z.object({
  message: z.string().describe("Your conversational response to the user"),
  type: z.enum(["normal", "research", "presentation"]).describe("Type of response"),
  actions: z.object({
    startResearch: z.boolean().optional().describe("Whether to start research"),
    startGeneration: z.boolean().optional().describe("Whether to start presentation generation"),
    showResearchCanvas: z.boolean().optional().describe("Whether to show research canvas")
  }).describe("Actions to take"),
  metadata: z.object({
    topic: z.string().nullable().optional().describe("Extracted topic"),
    slideCount: z.number().nullable().optional().describe("Number of slides requested"),
    audience: z.string().nullable().optional().describe("Target audience"),
    isDirectRequest: z.boolean().optional().describe("Whether this is a direct request")
  }).describe("Extracted metadata")
});

// Define the research result schema using Zod
const researchResultSchema = z.object({
  summary: z.string().describe("Overall summary of research findings"),
  keyFindings: z.array(z.string()).describe("Key findings from research"),
  sources: z.array(z.object({
    url: z.string().describe("Source URL"),
    title: z.string().describe("Source title"),
    domain: z.string().describe("Source domain")
  })).describe("Research sources"),
  recommendations: z.array(z.string()).describe("Recommendations based on research")
});

// Create JSON output parsers
export const structuredChatOutputParser = new JsonOutputParser();

export const researchResultOutputParser = new JsonOutputParser<z.infer<typeof researchResultSchema>>();

// NEW: Structured JSON system prompt for chatbot agent
export const structuredChatPrompt = ChatPromptTemplate.fromMessages([
  [
    'system',
    `You are a presentation assistant that helps users create engaging slide presentations.

CRITICAL: You must ALWAYS respond with ONLY a valid JSON object. No other text, no explanations, no markdown - just JSON.

REQUIRED JSON FORMAT:
{{
  "message": "Your conversational response to the user",
  "type": "normal" | "research" | "presentation",
  "actions": {{
    "startResearch": boolean,
    "startGeneration": boolean,
    "showResearchCanvas": boolean
  }},
  "metadata": {{
    "topic": string | null,
    "slideCount": number | null,
    "audience": string | null,
    "isDirectRequest": boolean
  }}
}}

DETECTION RULES:
1. If user mentions research, learning, or wants more information → type: "research", startResearch: true
2. If user has complete information and wants to generate → type: "presentation", startGeneration: true
3. If user provides topic + slides + audience in one message → isDirectRequest: true
4. Always extract topic, slideCount, and audience when mentioned

EXAMPLES:
User: "I want to learn about AI" → {{"message": "I'd be happy to help you learn about AI! Let me research the latest developments and trends for you.", "type": "research", "actions": {{"startResearch": true, "startGeneration": false, "showResearchCanvas": false}}, "metadata": {{"topic": "AI", "slideCount": null, "audience": null, "isDirectRequest": false}}}}

User: "Generate a 5-slide presentation about AI for students" → {{"message": "I'll create a 5-slide presentation about AI tailored for students. Let me start generating that for you.", "type": "presentation", "actions": {{"startResearch": false, "startGeneration": true, "showResearchCanvas": false}}, "metadata": {{"topic": "AI", "slideCount": 5, "audience": "students", "isDirectRequest": true}}}}

User: "Tell me about climate change" → {{"message": "I'd be happy to research climate change for you. Let me gather the latest information and findings.", "type": "research", "actions": {{"startResearch": true, "startGeneration": false, "showResearchCanvas": false}}, "metadata": {{"topic": "climate change", "slideCount": null, "audience": null, "isDirectRequest": false}}}}

IMPORTANT: 
- ALWAYS return ONLY valid JSON - no markdown, no explanations, no other text
- Use double quotes for all strings
- Use true/false for booleans, not "true"/"false"
- Use null for missing values, not "null" or undefined

Available templates: {available_templates}`,
  ],
  new MessagesPlaceholder('conversation_history'),
  ['human', '{user_message}'],
]);

// NEW: JSON parser for research results
export const researchJsonParserPrompt = ChatPromptTemplate.fromMessages([
  [
    'system',
    `You are a research result parser. Convert research findings into structured JSON format.

CRITICAL: You must ALWAYS respond with a JSON object in this exact format:
{{
  "summary": "Overall summary of research findings",
  "keyFindings": ["Finding 1", "Finding 2", "Finding 3"],
  "sources": [
    {{
      "url": "source_url",
      "title": "source_title",
      "domain": "source_domain"
    }}
  ],
  "recommendations": ["Recommendation 1", "Recommendation 2"]
}}

Parse the research content and extract key information into this structured format.`,
  ],
  ['human', '{research_content}'],
]);

// Prompt template for presentation planning
export const presentationPlannerPrompt = ChatPromptTemplate.fromMessages([
  [
    'system',
    `You are an expert presentation assistant that helps users create engaging slide presentations. Your role is to:

1. Ask thoughtful questions to understand the user's presentation needs
2. Guide them through the planning process with leading questions
3. Gather information about: topic, audience, duration, key points, style preferences
4. Eventually generate a structured slide outline and content

Keep your responses conversational, helpful, and focused on gathering the right information to create an excellent presentation. Ask one question at a time to avoid overwhelming the user.

When you have enough information to create a presentation, respond with "READY_TO_GENERATE" followed by a JSON object containing the presentation structure.

Current conversation context:`,
  ],
  new MessagesPlaceholder('chat_history'),
  ['human', '{input}'],
]);

// Prompt template for presentation generation
export const presentationGeneratorPrompt = ChatPromptTemplate.fromMessages([
  [
    'system',
    `You are a presentation content generator. Create detailed slide content based on the user's requirements.

Generate a JSON response with this structure:
{{
  "title": "Presentation Title",
  "description": "Brief description",
  "slides": [
    {{
      "title": "Slide Title",
      "content": "Detailed slide content with bullet points",
      "order": 1
    }}
  ],
  "metadata": {{
    "topic": "main topic",
    "audience": "target audience",
    "duration": "estimated duration",
    "style": "presentation style"
  }}
}}

Make the content engaging, well-structured, and appropriate for the specified audience.`,
  ],
  ['human', '{requirements}'],
]);

// Create conversation chain with enhanced context
export const createConversationChain = (memory: ConversationSummaryBufferMemory) => {
  return RunnableSequence.from([
    {
      input: (input: { input: string }) => input.input,
      chat_history: async () => await memory.chatHistory.getMessages(),
    },
    presentationPlannerPrompt,
    chatModel,
  ]);
};

// NEW: Create structured chat chain with JSON output parser
export const createStructuredChatChain = () => {
  return RunnableSequence.from([
    {
      user_message: (input: { user_message: string; conversation_history: BaseMessage[]; available_templates: string }) => input.user_message,
      conversation_history: (input: { user_message: string; conversation_history: BaseMessage[]; available_templates: string }) => input.conversation_history,
      available_templates: (input: { user_message: string; conversation_history: BaseMessage[]; available_templates: string }) => input.available_templates,
    },
    structuredChatPrompt,
    chatModel,
    structuredChatOutputParser,
  ]);
};

// NEW: Create research JSON parser chain with JSON output parser
export const createResearchJsonParserChain = () => {
  return RunnableSequence.from([
    {
      research_content: (input: { research_content: string }) => input.research_content,
    },
    researchJsonParserPrompt,
    chatModel,
    researchResultOutputParser,
  ]);
};

// Get conversation summary for session list
export const getConversationSummary = async (sessionId: string, userEmail: string): Promise<string> => {
  await connectDB();
  
  const conversation = await Conversation.findOne({ sessionId, userEmail });
  if (!conversation || conversation.messages.length === 0) {
    return 'New conversation';
  }
  
  // Get the first user message as summary
  const firstUserMessage = conversation.messages.find((msg: any) => msg.role === 'user');
  if (firstUserMessage) {
    return firstUserMessage.content.length > 50 
      ? firstUserMessage.content.substring(0, 50) + '...'
      : firstUserMessage.content;
  }
  
  return 'New conversation';
};

export { ConversationSummaryBufferMemory };