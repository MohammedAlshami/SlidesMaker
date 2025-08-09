import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { getAllTemplates } from '@/lib/templateService';

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    
    // Test database connection
    const templates = await getAllTemplates();
    
    return NextResponse.json({
      status: 'success',
      message: 'Database connection successful',
      templatesCount: templates.length,
      templates: templates.slice(0, 3), // Return first 3 templates for testing
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Test DB error:', error);
    return NextResponse.json({
      status: 'error',
      message: 'Database connection failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    return NextResponse.json({
      status: 'success',
      message: 'Test endpoint working',
      receivedData: body,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Test POST error:', error);
    return NextResponse.json({
      status: 'error',
      message: 'Test POST failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
} 