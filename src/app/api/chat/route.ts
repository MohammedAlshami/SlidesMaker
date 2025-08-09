import { NextRequest, NextResponse } from "next/server";
import { RequestLogger } from "@/lib/logger";
import connectDB from "@/lib/mongodb";
import Conversation from "@/models/Conversation";
import { getAllTemplates } from "@/lib/templateService";
import { createStructuredChatChain } from "@/lib/langchain";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import { config } from "@/lib/config";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp?: Date;
}

interface ChatRequest {
  message: string;
  sessionId: string;
  conversationHistory: Message[];
}

interface StructuredChatResponse {
  message: string;
  type: "normal" | "research" | "presentation";
  actions: {
    startResearch?: boolean;
    startGeneration?: boolean;
    showResearchCanvas?: boolean;
  };
  metadata: {
    topic?: string | null;
    slideCount?: number | null;
    audience?: string | null;
    isDirectRequest?: boolean;
  };
}

export async function POST(req: NextRequest) {
  const logger = new RequestLogger(req, "/api/chat");

  try {
    await connectDB();

    const payload = await req.json();
    const { message, sessionId, conversationHistory }: ChatRequest = payload;
    
    logger.setUserEmail(config.defaultUser.email);
    logger.setPayload({ ...payload, userEmail: config.defaultUser.email });

    console.log(
      `💬 Chat request from ${config.defaultUser.email} for session ${sessionId}: "${message.substring(0, 100)}..."`
    );

    // Save user message to database
    let conversation = await Conversation.findOne({
      sessionId,
      userEmail: config.defaultUser.email,
    });
    if (!conversation) {
      // Generate a title based on the first message
      const title =
        message.length > 50 ? message.substring(0, 50) + "..." : message;

      conversation = new Conversation({
        sessionId,
        userEmail: config.defaultUser.email,
        title,
        messages: [],
        researchPhase: {
          steps: [],
          currentStep: 0,
          totalSteps: 0,
          startTime: Date.now(),
        },
      });
    }

    conversation.messages.push({
      role: "user",
      content: message,
      timestamp: new Date(),
    });

    // Convert conversation history to LangChain BaseMessage objects
    const langchainMessages = conversationHistory.map((msg) => {
      if (msg.role === "user") {
        return new HumanMessage(msg.content);
      } else {
        return new AIMessage(msg.content);
      }
    });
    
    // Add current message as HumanMessage
    langchainMessages.push(new HumanMessage(message));

    // Get available templates for context
    const availableTemplates = await getAllTemplates();
    const templateContext =
      availableTemplates.length > 0
        ? `\n\nAVAILABLE TEMPLATES: ${availableTemplates.map(t => `"${t.id}"`).join(', ')}\nUse "title-1" for all slides.`
        : "No templates available.";

    // Use structured chat chain with JSON output parser
    const structuredChatChain = createStructuredChatChain();
    
    let parsedResponse: StructuredChatResponse;
    
    try {
      const response = await structuredChatChain.invoke({
        user_message: message,
        conversation_history: langchainMessages,
        available_templates: templateContext,
      });

      // Type the response properly
      parsedResponse = response as StructuredChatResponse;
      
      // Validate the response structure
      if (!parsedResponse.message || !parsedResponse.type) {
        throw new Error('Invalid response structure');
      }
    } catch (error) {
      console.error('Error with structured chat chain:', error);
      
      // Fallback response if JSON parsing fails
      parsedResponse = {
        message: "I understand you want to create a presentation. Let me help you with that!",
        type: "normal",
        actions: {
          startResearch: false,
          startGeneration: false,
          showResearchCanvas: false
        },
        metadata: {
          topic: null,
          slideCount: null,
          audience: null,
          isDirectRequest: false
        }
      };
    }

    // Save assistant response
    conversation.messages.push({
      role: "assistant",
      content: parsedResponse.message,
      timestamp: new Date(),
    });

    await conversation.save();

    const responseData = {
      message: parsedResponse.message,
      isGenerating: false,
      conversationLength: conversation.messages.length,
      messageType: parsedResponse.type,
      actions: parsedResponse.actions,
      metadata: parsedResponse.metadata
    };

    console.log(
      `✅ Chat response: type=${parsedResponse.type}, actions=${JSON.stringify(parsedResponse.actions)}`
    );

    logger.setResponse(responseData, 200);
    await logger.save();
    return NextResponse.json(responseData);
  } catch (error) {
    console.error("Chat API error:", error);
    logger.setError(`Chat API error: ${error}`);
    logger.setResponse({ error: "Failed to process message" }, 500);
    await logger.save();
    return NextResponse.json(
      { error: "Failed to process message" },
      { status: 500 }
    );
  }
}
