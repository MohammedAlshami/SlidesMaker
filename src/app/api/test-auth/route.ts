import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;
    
    console.log('🔐 Test auth endpoint called with:', { email });
    
    // Try to sign in with Supabase
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email || 'test@example.com',
      password: password || 'testpassword123'
    });
    
    if (error) {
      console.log('❌ Supabase auth error:', error);
      return NextResponse.json({
        status: 'error',
        message: 'Authentication failed',
        error: error.message,
        details: error
      }, { status: 400 });
    }
    
    if (data.user) {
      console.log('✅ Authentication successful for:', data.user.email);
      return NextResponse.json({
        status: 'success',
        message: 'Authentication successful',
        user: {
          id: data.user.id,
          email: data.user.email,
          access_token: data.session?.access_token ? 'present' : 'missing'
        },
        session: data.session ? {
          access_token: data.session.access_token,
          access_token_length: data.session.access_token?.length || 0,
          refresh_token_length: data.session.refresh_token?.length || 0
        } : null
      });
    }
    
    return NextResponse.json({
      status: 'error',
      message: 'No user data returned'
    }, { status: 400 });
    
  } catch (error) {
    console.error('❌ Test auth error:', error);
    return NextResponse.json({
      status: 'error',
      message: 'Test auth failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    // Test Supabase connection
    const { data, error } = await supabase.auth.getSession();
    
    return NextResponse.json({
      status: 'success',
      message: 'Supabase connection test',
      hasSession: !!data.session,
      sessionUser: data.session?.user?.email || null,
      error: error?.message || null
    });
    
  } catch (error) {
    console.error('❌ Supabase connection test error:', error);
    return NextResponse.json({
      status: 'error',
      message: 'Supabase connection test failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
} 