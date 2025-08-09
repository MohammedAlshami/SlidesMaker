import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Conversation from '@/models/Conversation';
import { config } from '@/lib/config';

// GET - List chat sessions for the current user with pagination
export async function GET(req: NextRequest) {
  console.log('🚀 Sessions API called');
  try {
    await connectDB();
    console.log('✅ Database connected');
    
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '6');
    const skip = (page - 1) * limit;

    console.log('🔍 Query params:', { search, page, limit, skip });

    let query: any = { userEmail: config.defaultUser.email };
    
    // Add search functionality
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { 'messages.content': { $regex: search, $options: 'i' } }
      ];
    }

    console.log('🔍 MongoDB query:', query);

    // Get total count for pagination
    const totalCount = await Conversation.countDocuments(query);
    console.log('📊 Total count:', totalCount);

    // Fetch sessions with only essential data
    const sessions = await Conversation.find(query)
      .select('sessionId title lastActivity createdAt messages')
      .sort({ lastActivity: -1 })
      .skip(skip)
      .limit(limit);

    console.log('📋 Found sessions:', sessions.length);

    // Transform sessions for response - only include last message
    const formattedSessions = sessions.map(session => {
      const lastMessage = session.messages.length > 0 ? 
        session.messages[session.messages.length - 1] : null;
      
      return {
        sessionId: session.sessionId,
        title: session.title,
        lastActivity: session.lastActivity,
        createdAt: session.createdAt,
        messageCount: session.messages.length,
        lastMessage: lastMessage ? {
          content: lastMessage.content.substring(0, 100) + (lastMessage.content.length > 100 ? '...' : ''),
          role: lastMessage.role,
          timestamp: lastMessage.timestamp
        } : null
      };
    });

    console.log('✅ Returning sessions:', formattedSessions.length);

    return NextResponse.json({
      sessions: formattedSessions,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalCount / limit),
        totalCount,
        hasMore: skip + limit < totalCount
      }
    });

  } catch (error) {
    console.error('❌ Error fetching sessions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch sessions' },
      { status: 500 }
    );
  }
}

// POST - Create a new chat session
export async function POST(req: NextRequest) {
  try {
    await connectDB();
    
    const { title, sessionId: providedSessionId } = await req.json();
    
    // Use provided sessionId or generate one
    const sessionId = providedSessionId || `chat_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    const newSession = new Conversation({
      sessionId,
      userEmail: config.defaultUser.email,
      title: title || 'New Chat',
      messages: [],
    });

    await newSession.save();

    return NextResponse.json({
      sessionId,
      title: newSession.title,
      createdAt: newSession.createdAt,
      messageCount: 0
    });

  } catch (error) {
    console.error('Error creating session:', error);
    return NextResponse.json(
      { error: 'Failed to create session' },
      { status: 500 }
    );
  }
}