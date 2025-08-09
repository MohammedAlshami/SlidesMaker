import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string | undefined;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Supabase configuration is missing. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY');
}

const projectRefMatch = supabaseUrl.match(/^https:\/\/([a-z0-9]+)\.supabase\.co/i);
const projectRef = projectRefMatch ? projectRefMatch[1] : 'supabase';
const storageKey = `sb-${projectRef}-auth-token`;

// Create Supabase client with custom configuration for longer token expiration and better session management
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Enable automatic token refresh
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    // Use PKCE flow for better security
    flowType: 'pkce',
    // Configure storage
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    storageKey,
    // Set longer session duration (this is handled server-side)
    // The client will automatically refresh tokens before they expire
  },
  global: {
    headers: {
      'X-Client-Info': 'slidesmaker-web',
    },
  },
});

// Helper function to refresh token if needed
export const refreshTokenIfNeeded = async () => {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) {
      console.log('❌ Error getting session:', error);
      return null;
    }
    
    if (session) {
      // Check if token is about to expire (within 5 minutes)
      const tokenExpiry = new Date(session.expires_at! * 1000);
      const now = new Date();
      const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60 * 1000);
      
      if (tokenExpiry < fiveMinutesFromNow) {
        console.log('🔄 Token expiring soon, refreshing...');
        const { data: { session: refreshedSession }, error: refreshError } = await supabase.auth.refreshSession();
        if (!refreshError && refreshedSession) {
          console.log('✅ Token refreshed successfully');
          return refreshedSession;
        } else {
          console.log('❌ Failed to refresh token:', refreshError);
        }
      }
      
      return session;
    }
    
    return null;
  } catch (error) {
    console.error('❌ Error refreshing token:', error);
    return null;
  }
};

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  created_at: string;
}

export interface AuthResponse {
  success: boolean;
  user?: User;
  error?: string;
}

// Auth functions
export const signUp = async (
  email: string, 
  password: string, 
  firstName: string, 
  lastName: string
): Promise<AuthResponse> => {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name: firstName,
          last_name: lastName,
        }
      }
    });

    if (error) {
      return { success: false, error: error.message };
    }

    if (data.user) {
      return {
        success: true,
        user: {
          id: data.user.id,
          email: data.user.email!,
          first_name: firstName,
          last_name: lastName,
          created_at: data.user.created_at,
        }
      };
    }

    return { success: false, error: 'Unknown error occurred' };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

export const signIn = async (email: string, password: string): Promise<AuthResponse> => {
  try {
    console.log('🔐 Attempting to sign in with:', email);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error('❌ Sign in error:', error);
      return { success: false, error: error.message };
    }

    if (data.user) {
      console.log('✅ Sign in successful for:', data.user.email);
      return {
        success: true,
        user: {
          id: data.user.id,
          email: data.user.email!,
          first_name: data.user.user_metadata?.first_name || '',
          last_name: data.user.user_metadata?.last_name || '',
          created_at: data.user.created_at,
        }
      };
    }

    console.log('❌ No user data returned from sign in');
    return { success: false, error: 'Unknown error occurred' };
  } catch (error: any) {
    console.error('❌ Sign in exception:', error);
    return { success: false, error: error.message };
  }
};

export const signOut = async (): Promise<{ success: boolean; error?: string }> => {
  try {
    const { error } = await supabase.auth.signOut();
    
    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

export const getCurrentUser = async (): Promise<User | null> => {
  try {
    console.log('🔍 Getting current user from Supabase...');
    
    // Check localStorage for session with multiple possible keys
    if (typeof window !== 'undefined') {
      const possibleKeys = [
        'sb-hejmgfqamugwnvapisjn-auth-token',
        'supabase.auth.token',
        'supabase.auth',
        // Add the actual key that might be used
        'sb-hejmgfqamugwnvapisjn-auth-token'
      ];
      
      for (const key of possibleKeys) {
        const storedSession = localStorage.getItem(key);
        if (storedSession) {
          console.log('🔍 Found session in localStorage with key:', key);
          try {
            const parsedSession = JSON.parse(storedSession);
            console.log('📦 Parsed session data:', parsedSession);
            
            // If we have a valid session in localStorage, try to set it
            if (parsedSession.access_token) {
              console.log('🔄 Setting session from localStorage...');
              await supabase.auth.setSession({
                access_token: parsedSession.access_token,
                refresh_token: parsedSession.refresh_token
              });
            }
          } catch (e) {
            console.log('❌ Failed to parse stored session:', e);
          }
          break;
        }
      }
      
      // Also check for the specific format the user has
      const allKeys = Object.keys(localStorage);
      const authKeys = allKeys.filter(key => key.includes('auth') || key.includes('supabase'));
      console.log('🔍 All auth-related localStorage keys:', authKeys);
      
      for (const key of authKeys) {
        const storedSession = localStorage.getItem(key);
        if (storedSession) {
          console.log('🔍 Checking key:', key);
          try {
            const parsedSession = JSON.parse(storedSession);
            if (parsedSession.access_token && parsedSession.user) {
              console.log('✅ Found valid session in localStorage with key:', key);
              await supabase.auth.setSession({
                access_token: parsedSession.access_token,
                refresh_token: parsedSession.refresh_token
              });
              break;
            }
          } catch (e) {
            console.log('❌ Failed to parse stored session from key:', key, e);
          }
        }
      }
    }
    
    // First try to get the session
    const { data: { session } } = await supabase.auth.getSession();
    console.log('🔍 Current session:', session?.user?.email);
    
    if (session?.user) {
      const formattedUser = {
        id: session.user.id,
        email: session.user.email!,
        first_name: session.user.user_metadata?.first_name || '',
        last_name: session.user.user_metadata?.last_name || '',
        created_at: session.user.created_at,
      };
      console.log('✅ Formatted user from session:', formattedUser);
      return formattedUser;
    }
    
    // Fallback to getUser() if no session
    const { data: { user } } = await supabase.auth.getUser();
    console.log('👤 Raw Supabase user from getUser():', user);
    
    if (user) {
      const formattedUser = {
        id: user.id,
        email: user.email!,
        first_name: user.user_metadata?.first_name || '',
        last_name: user.user_metadata?.last_name || '',
        created_at: user.created_at,
      };
      console.log('✅ Formatted user from getUser():', formattedUser);
      return formattedUser;
    }

    console.log('❌ No user found in session or getUser()');
    return null;
  } catch (error) {
    console.error('❌ Error getting current user:', error);
    return null;
  }
};