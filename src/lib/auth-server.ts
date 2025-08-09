import { NextRequest } from 'next/server';
import { supabase } from './supabase';

export interface AuthenticatedUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  created_at: string;
}

export async function getAuthenticatedUser(req: NextRequest): Promise<AuthenticatedUser | null> {
  try {
    console.log('🔐 getAuthenticatedUser called');
    const authorization = req.headers.get('authorization');
    console.log('🔐 Authorization header:', authorization ? 'Present' : 'Missing');
    
    if (!authorization || !authorization.startsWith('Bearer ')) {
      console.log('❌ No valid authorization header found');
      return null;
    }

    const token = authorization.replace('Bearer ', '');
    console.log('🔐 Token length:', token.length);
    console.log('🔐 Token preview:', token.substring(0, 20) + '...');
    
    // Verify the JWT token with Supabase
    console.log('🔐 About to verify token with Supabase...');
    const { data: { user }, error } = await supabase.auth.getUser(token);
    console.log('🔐 Supabase auth result:', { hasUser: !!user, hasError: !!error, errorMessage: error?.message });
    
    if (error) {
      console.log('❌ Invalid token:', error?.message);
      
      // If token is expired, try to refresh it
      if (error.message?.includes('expired')) {
        console.log('🔄 Token expired, attempting to refresh...');
        try {
          // Try to get a new session
          const { data: { session }, error: refreshError } = await supabase.auth.refreshSession();
          if (!refreshError && session?.user) {
            console.log('✅ Token refreshed successfully');
            return {
              id: session.user.id,
              email: session.user.email!,
              first_name: session.user.user_metadata?.first_name || '',
              last_name: session.user.user_metadata?.last_name || '',
              created_at: session.user.created_at,
            };
          }
        } catch (refreshError) {
          console.log('❌ Failed to refresh token:', refreshError);
        }
      }
      
      return null;
    }

    if (!user) {
      console.log('❌ No user found in token');
      return null;
    }

    console.log('✅ Authenticated user:', user.email);
    
    return {
      id: user.id,
      email: user.email!,
      first_name: user.user_metadata?.first_name || '',
      last_name: user.user_metadata?.last_name || '',
      created_at: user.created_at,
    };
  } catch (error) {
    console.error('❌ Auth error:', error);
    return null;
  }
}