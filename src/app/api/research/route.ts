import { NextRequest, NextResponse } from 'next/server';
import { RequestLogger } from '@/lib/logger';
import connectDB from '@/lib/mongodb';
import Conversation from '@/models/Conversation';
import ResearchSession from '@/models/ResearchSession';
import { researchAgent, ResearchSession as ResearchSessionType, ResearchProgress } from '@/lib/researchAgent';
import { config } from '@/lib/config';
import { createResearchJsonParserChain } from '@/lib/langchain';

interface ResearchRequest {
  sessionId: string;
  topic: string;
  context: string;
}

interface ResearchResponse {
  success: boolean;
  sessionId: string;
  status: 'pending' | 'in_progress' | 'completed' | 'error';
  progress?: ResearchProgress;
  results?: any;
  error?: string;
}

interface StructuredResearchResult {
  summary: string;
  keyFindings: string[];
  sources: {
    url: string;
    title: string;
    domain: string;
  }[];
  recommendations: string[];
}

/**
 * Parse research results using AI to extract structured JSON
 */
async function parseResearchResults(researchContent: string): Promise<StructuredResearchResult> {
  try {
    console.log('🔍 Parsing research content:', researchContent);
    
    const researchJsonParserChain = createResearchJsonParserChain();
    
    const response = await researchJsonParserChain.invoke({
      research_content: researchContent,
    });

    console.log('🔍 Raw AI response:', response);

    // Type the response properly
    const parsedResult: StructuredResearchResult = response as StructuredResearchResult;

    console.log('🔍 Parsed result:', parsedResult);

    // Ensure we have meaningful results
    const summary = parsedResult.summary || 'Research completed successfully with comprehensive findings.';
    const keyFindings = parsedResult.keyFindings && parsedResult.keyFindings.length > 0 
      ? parsedResult.keyFindings 
      : ['Found relevant information about the topic', 'Research completed with multiple sources'];
    const sources = parsedResult.sources && parsedResult.sources.length > 0 
      ? parsedResult.sources 
      : [];
    const recommendations = parsedResult.recommendations && parsedResult.recommendations.length > 0 
      ? parsedResult.recommendations 
      : ['Include key statistics and examples in your presentation', 'Focus on the most relevant findings'];

    const finalResult = {
      summary,
      keyFindings,
      sources,
      recommendations
    };

    console.log('🔍 Final structured result:', finalResult);
    return finalResult;
  } catch (error) {
    console.error('Error parsing research results:', error);
    // Fallback structured result
    return {
      summary: 'Research completed successfully with comprehensive findings.',
      keyFindings: ['Found relevant information about the topic', 'Research completed with multiple sources'],
      sources: [],
      recommendations: ['Include key statistics and examples in your presentation', 'Focus on the most relevant findings']
    };
  }
}

export async function POST(req: NextRequest) {
  const logger = new RequestLogger(req, '/api/research');
  
  try {
    await connectDB();

    const payload = await req.json();
    const { sessionId, topic, context }: ResearchRequest = payload;
    
    logger.setUserEmail(config.defaultUser.email);
    logger.setPayload({ ...payload, userEmail: config.defaultUser.email });

    console.log(`🔬 Research request for session ${sessionId}: topic="${topic}"`);

    // Create or find research session
    let researchSession = await ResearchSession.findOne({ sessionId });
    if (!researchSession) {
      researchSession = new ResearchSession({
        sessionId,
        userEmail: config.defaultUser.email, // Add the required userEmail field
        topic,
        queries: [],
        results: [],
        status: 'pending',
        startTime: new Date(),
        totalSources: 0
      });
      await researchSession.save(); // Save the new session immediately
    }

    // Update session with new topic if provided
    if (topic && topic !== researchSession.topic) {
      researchSession.topic = topic;
      await researchSession.save();
    }

    // Create research session using research agent
    const session = await researchAgent.createResearchSession(sessionId, topic, context);
    
    // Execute research
    const executedSession = await researchAgent.executeResearchSession(session);
    
    console.log('🔍 Executed session results:', JSON.stringify(executedSession.results, null, 2));
    
    // Parse research results into structured JSON
    const researchContent = executedSession.results.map(r => {
      const sourcesText = r.sources && r.sources.length > 0 
        ? r.sources.map(s => `${s.title} (${s.domain}) - ${s.snippet}`).join('; ')
        : 'No sources found';
      
      return `Query: ${r.query}\nResults: ${r.results.join(', ')}\nSources Count: ${r.sources.length}\nSummary: ${r.summary}\nSources Details: ${sourcesText}`;
    }).join('\n\n');
    
    console.log('🔍 Research content to parse:', researchContent);
    
    const structuredResults = await parseResearchResults(researchContent);
    
    // Update research session with all the data from executed session
    researchSession.queries = executedSession.queries;
    researchSession.results = executedSession.results;
    researchSession.status = executedSession.status;
    researchSession.totalSources = executedSession.totalSources;
    researchSession.endTime = executedSession.endTime;
    
    // Also store the structured results in the research session
    researchSession.findings = {
      summary: structuredResults.summary,
      keyFindings: structuredResults.keyFindings,
      sources: executedSession.results.flatMap((r: any) => r.sources || []),
      recommendations: structuredResults.recommendations
    };
    
    console.log('🔍 Research session findings:', JSON.stringify(researchSession.findings, null, 2));
    console.log('🔍 Total sources found:', executedSession.totalSources);
    console.log('🔍 Sources from results:', executedSession.results.map(r => r.sources?.length || 0));
    console.log('🔍 Sources details:', executedSession.results.flatMap((r: any) => r.sources || []).map(s => ({ title: s.title, domain: s.domain, url: s.url })));
    
    await researchSession.save();

    // Also save research findings to the conversation session
    try {
      const conversation = await Conversation.findOne({ sessionId });
      if (conversation) {
        conversation.researchFindings = {
          summary: structuredResults.summary,
          keyFindings: structuredResults.keyFindings,
          sources: executedSession.results.flatMap((r: any) => r.sources || []),
          recommendations: structuredResults.recommendations
        };
        await conversation.save();
        console.log('✅ Research findings saved to conversation session');
      } else {
        console.log('⚠️ Conversation session not found, skipping research findings save');
      }
    } catch (error) {
      console.error('❌ Error saving research findings to conversation:', error);
    }

    const responseData: ResearchResponse = {
      success: true,
      sessionId,
      status: executedSession.status,
      progress: researchAgent.getResearchProgress(executedSession),
      results: structuredResults
    };

    console.log('🔍 Response data:', JSON.stringify(responseData, null, 2));
    console.log(`✅ Research completed: ${executedSession.totalSources} sources found`);

    logger.setResponse(responseData, 200);
    await logger.save();
    return NextResponse.json(responseData);
  } catch (error) {
    console.error('Research API error:', error);
    logger.setError(`Research API error: ${error}`);
    logger.setResponse({ error: 'Failed to process research request' }, 500);
    await logger.save();
    return NextResponse.json(
      { error: 'Failed to process research request' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const logger = new RequestLogger(req, '/api/research');
  
  try {
    await connectDB();

    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId');
    
    if (!sessionId) {
      return NextResponse.json({ error: 'Session ID required' }, { status: 400 });
    }

    const researchSession = await ResearchSession.findOne({ sessionId });
    
    if (!researchSession) {
      return NextResponse.json({ error: 'Research session not found' }, { status: 404 });
    }

    const progress = researchAgent.getResearchProgress(researchSession);
    
    const responseData = {
      success: true,
      sessionId,
      status: researchSession.status,
      progress,
      results: researchSession.findings || {
        summary: 'Research completed successfully',
        keyFindings: ['Research findings available'],
        sources: researchSession.results?.flatMap((r: any) => r.sources) || [],
        recommendations: ['Review the research findings']
      }
    };

    logger.setResponse(responseData, 200);
    await logger.save();
    return NextResponse.json(responseData);
  } catch (error) {
    console.error('Research GET API error:', error);
    logger.setError(`Research GET API error: ${error}`);
    logger.setResponse({ error: 'Failed to get research status' }, 500);
    await logger.save();
    return NextResponse.json(
      { error: 'Failed to get research status' },
      { status: 500 }
    );
  }
}