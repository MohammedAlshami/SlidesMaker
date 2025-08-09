import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Presentation from '@/models/Presentation';
import { config } from '@/lib/config';

export const dynamic = 'force-dynamic';

// GET - List all presentations for the current user
export async function GET(req: NextRequest) {
  try {
    await connectDB();
    
    const presentations = await Presentation.find({ userEmail: config.defaultUser.email })
      .select('_id title description metadata createdAt updatedAt')
      .sort({ createdAt: -1 })
      .limit(100);

    // Transform presentations for response
    const formattedPresentations = presentations.map(presentation => ({
      id: presentation._id.toString(),
      title: presentation.title,
      description: presentation.description,
      topic: presentation.metadata?.topic,
      createdAt: presentation.createdAt,
      updatedAt: presentation.updatedAt
    }));

    return NextResponse.json({
      presentations: formattedPresentations
    });

  } catch (error) {
    console.error('Error fetching presentations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch presentations' },
      { status: 500 }
    );
  }
}