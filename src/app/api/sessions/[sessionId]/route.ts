import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Conversation from '@/models/Conversation';
import { config } from '@/lib/config';

interface RouteParams {
  params: {
    sessionId: string;
  };
}

// GET - Get specific session
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    await connectDB();
    
    const session = await Conversation.findOne({
      sessionId: params.sessionId,
      userEmail: config.defaultUser.email
    });

    if (!session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      sessionId: session.sessionId,
      title: session.title,
      messages: session.messages,
      researchFindings: session.researchFindings,
      createdAt: session.createdAt,
      lastActivity: session.lastActivity
    });

  } catch (error) {
    console.error('Error fetching session:', error);
    return NextResponse.json(
      { error: 'Failed to fetch session' },
      { status: 500 }
    );
  }
}

// PUT - Update session (e.g., rename title)
export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    await connectDB();
    
    const { title } = await req.json();

    const session = await Conversation.findOneAndUpdate(
      {
        sessionId: params.sessionId,
        userEmail: config.defaultUser.email
      },
      { title },
      { new: true }
    );

    if (!session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      sessionId: session.sessionId,
      title: session.title,
      updatedAt: session.updatedAt
    });

  } catch (error) {
    console.error('Error updating session:', error);
    return NextResponse.json(
      { error: 'Failed to update session' },
      { status: 500 }
    );
  }
}

// DELETE - Delete session
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    await connectDB();
    
    const result = await Conversation.findOneAndDelete({
      sessionId: params.sessionId,
      userEmail: config.defaultUser.email
    });

    if (!result) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Session deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting session:', error);
    return NextResponse.json(
      { error: 'Failed to delete session' },
      { status: 500 }
    );
  }
}