'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { ChatHistorySkeleton, ProfileSkeleton } from './SkeletonLoader';
import { apiClient } from '@/lib/api';
import { config } from '@/lib/config';
import SubscriptionWidget from './SubscriptionWidget';

interface LastMessage {
  content: string;
  role: 'user' | 'assistant';
  timestamp: string;
}

interface ChatSession {
  sessionId: string;
  title: string;
  lastActivity: string;
  createdAt: string;
  messageCount: number;
  lastMessage: LastMessage | null;
}

interface PaginationInfo {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  hasMore: boolean;
}

interface ChatSidebarProps {
  currentSessionId?: string;
  onSessionSelect: (sessionId: string) => void;
  onNewSession: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export default function ChatSidebar({ 
  currentSessionId, 
  onSessionSelect, 
  onNewSession,
  collapsed,
  onToggleCollapse
}: ChatSidebarProps) {
  const { user, loading: authLoading, signOut } = useAuth();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [editingSession, setEditingSession] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const fetchSessions = async (page: number = 1, append: boolean = false) => {
    console.log('🔄 fetchSessions called with page:', page, 'append:', append);
    
    if (!append) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }

    try {
      console.log('🌐 Making API request to Flask backend');
      
      // Use Flask backend to get sessions
      const sessionsData = await apiClient.getSessions(config.defaultUser.email);
      
      console.log('✅ Sessions data received:', sessionsData);
      
      // Convert backend sessions to frontend format
      const convertedSessions: ChatSession[] = sessionsData.map(session => ({
        sessionId: session.session_id,
        title: session.title,
        lastActivity: session.updated_at?.toString() || new Date().toISOString(),
        createdAt: session.created_at?.toString() || new Date().toISOString(),
        messageCount: session.messages?.length || 0,
        lastMessage: session.messages && session.messages.length > 0 
          ? {
              content: session.messages[session.messages.length - 1].content,
              role: session.messages[session.messages.length - 1].role,
              timestamp: session.messages[session.messages.length - 1].timestamp.toString()
            }
          : null
      }));
      
      if (append) {
        setSessions(prev => [...prev, ...convertedSessions]);
      } else {
        setSessions(convertedSessions);
      }
      
      // Set pagination info (simplified for now)
      setPagination({
        currentPage: page,
        totalPages: Math.ceil(convertedSessions.length / 6),
        totalCount: convertedSessions.length,
        hasMore: convertedSessions.length >= 6
      });
      setCurrentPage(page);
      
    } catch (error) {
      console.error('❌ Exception fetching sessions:', error);
      console.error('❌ Error details:', {
        name: error instanceof Error ? error.name : 'Unknown',
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : 'No stack trace'
      });
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  // Load sessions on component mount
  useEffect(() => {
    fetchSessions(1, false);
  }, []);

  // Debounced search effect
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery !== '') {
        fetchSessions(1, false);
      } else {
        fetchSessions(1, false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  // Load more sessions when scrolling
  const handleScroll = useCallback(() => {
    if (!scrollContainerRef.current || loadingMore || !pagination?.hasMore) return;

    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    if (scrollTop + clientHeight >= scrollHeight - 100) {
      fetchSessions(currentPage + 1, true);
    }
  }, [loadingMore, pagination?.hasMore, currentPage]);

  useEffect(() => {
    const scrollContainer = scrollContainerRef.current;
    if (scrollContainer) {
      scrollContainer.addEventListener('scroll', handleScroll);
      return () => scrollContainer.removeEventListener('scroll', handleScroll);
    }
  }, [handleScroll]);

  // Create new session
  const handleNewSession = async () => {
    console.log('🔄 Creating new session...');
    try {
      const newSession = await apiClient.createSession({
        title: 'New Chat',
        user_email: config.defaultUser.email
      });

      console.log('✅ New session created:', newSession);
      onNewSession();
      fetchSessions(1, false); // Refresh the list
    } catch (error) {
      console.error('❌ Error creating session:', error);
    }
  };

  // Delete session
  const handleDeleteSession = async (sessionId: string) => {
    if (!confirm('Are you sure you want to delete this chat session?')) {
      return;
    }

    try {
      // Note: Flask backend doesn't have a delete endpoint yet, so we'll just remove from local state
      setSessions(sessions.filter(s => s.sessionId !== sessionId));
      // If we deleted the current session, create a new one
      if (sessionId === currentSessionId) {
        onNewSession();
      }
    } catch (error) {
      console.error('Error deleting session:', error);
    }
  };

  // Rename session
  const handleRenameSession = async (sessionId: string, newTitle: string) => {
    try {
      // Note: Flask backend doesn't have an update endpoint yet, so we'll just update local state
      setSessions(prev => prev.map(s => 
        s.sessionId === sessionId ? { ...s, title: newTitle } : s
      ));
      setEditingSession(null);
      setEditTitle('');
    } catch (error) {
      console.error('Error renaming session:', error);
    }
  };

  const startEditing = (session: ChatSession) => {
    setEditingSession(session.sessionId);
    setEditTitle(session.title);
  };

  const cancelEditing = () => {
    setEditingSession(null);
    setEditTitle('');
  };

  const saveEdit = (sessionId: string) => {
    if (editTitle.trim()) {
      handleRenameSession(sessionId, editTitle.trim());
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <div className={`${collapsed ? 'w-16' : 'w-64'} bg-gray-50 border-r border-gray-200 flex flex-col transition-all duration-300 h-full overflow-hidden`} style={{ height: '100dvh' }}>
      {/* Header */}
      <div className={`p-2 border-b border-gray-200 flex items-center ${collapsed ? 'justify-center' : 'justify-between'} flex-shrink-0`}>
        {!collapsed && (
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 m-2 rounded-lg flex items-center justify-center">
              <img src="/logo.png" alt="" />
            </div>
          </div>
        )}
        <button
          onClick={onToggleCollapse}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {collapsed ? (
              // Expand icon when collapsed
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
            ) : (
              // Collapse icon when expanded
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            )}
          </svg>
        </button>
      </div>

      {/* Main Content Area - flex-1 to push profile to bottom */}
      <div className="flex-1 flex flex-col overflow-hidden min-h-0">
        {/* Navigation Icons - Always visible */}
        <div className={`${collapsed ? 'px-2' : 'px-2'} py-2 pt-4 space-y-2 flex-shrink-0`}>
          {/* New Chat Button */}
          <button
            onClick={handleNewSession}
            className={`flex items-center ${collapsed ? 'justify-center' : 'space-x-2'} px-3 py-2 text-black hover:text-gray-700 transition-colors text-sm w-full ${collapsed ? 'rounded-lg hover:bg-gray-100' : ''}`}
            title={collapsed ? "New Chat" : ""}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            {!collapsed && <span>New Chat</span>}
          </button>

          {/* Chat Link */}
          <Link
            href="/chat"
            className={`flex items-center ${collapsed ? 'justify-center' : 'space-x-3'} px-3 py-2 text-black hover:text-gray-700 transition-colors text-sm ${collapsed ? 'rounded-lg hover:bg-gray-100' : ''}`}
            title={collapsed ? "Chat" : ""}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            {!collapsed && <span>Chat</span>}
          </Link>

          {/* Search Button */}
          <button
            onClick={() => setSearchQuery('')}
            className={`flex items-center ${collapsed ? 'justify-center' : 'space-x-3'} px-3 py-2 text-black hover:text-gray-700 transition-colors text-sm w-full text-left ${collapsed ? 'rounded-lg hover:bg-gray-100' : ''}`}
            title={collapsed ? "Search Chats" : ""}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {!collapsed && <span>Search Chats</span>}
          </button>

          {/* Templates Link */}
          <Link
            href="/templates"
            className={`flex items-center ${collapsed ? 'justify-center' : 'space-x-3'} px-3 py-2 text-black hover:text-gray-700 transition-colors text-sm ${collapsed ? 'rounded-lg hover:bg-gray-100' : ''}`}
            title={collapsed ? "Templates" : ""}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            {!collapsed && <span>Templates</span>}
          </Link>
        </div>

        {/* Chat History with Infinite Scroll - Only show when expanded */}
        {!collapsed && (
          <div 
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto min-h-0"
          >
            {loading ? (
              <ChatHistorySkeleton />
            ) : sessions.length === 0 ? (
              <div className="text-center py-8 text-gray-500 text-sm px-4">
                {searchQuery ? 'No matching chats found' : 'No chat history yet'}
              </div>
            ) : (
              <div className="space-y-1 px-2">
                {sessions.map((session) => (
                  <div
                    key={session.sessionId}
                    className={`group relative rounded-lg p-3 cursor-pointer transition-colors ${
                      session.sessionId === currentSessionId
                        ? 'bg-gray-200'
                        : 'hover:bg-gray-100'
                    }`}
                    onClick={() => onSessionSelect(session.sessionId)}
                  >
                    {editingSession === session.sessionId ? (
                      <div className="flex items-center space-x-2">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              saveEdit(session.sessionId);
                            } else if (e.key === 'Escape') {
                              cancelEditing();
                            }
                          }}
                          onBlur={() => saveEdit(session.sessionId)}
                          className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-300"
                          autoFocus
                        />
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-gray-900 truncate">
                              {session.title}
                            </div>
                            {session.lastMessage && (
                              <div className="text-xs text-gray-500 truncate mt-1">
                                {session.lastMessage.content}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                startEditing(session);
                              }}
                              className="p-1 text-gray-400 hover:text-gray-600 rounded"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteSession(session.sessionId);
                              }}
                              className="p-1 text-gray-400 hover:text-red-600 rounded"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                ))}
                
                {/* Loading more indicator */}
                {loadingMore && (
                  <div className="flex justify-center py-4">
                    <div className="w-6 h-6 border-2 border-gray-300 border-t-black rounded-full animate-spin"></div>
                  </div>
                )}
                
                {/* End of results indicator */}
                {!loadingMore && pagination && !pagination.hasMore && sessions.length > 0 && (
                  <div className="text-center py-4 text-gray-400 text-xs">
                    No more chats to load
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Profile Section - Always at bottom */}
      {/* Subscription Widget */}
      <SubscriptionWidget collapsed={collapsed} />
      
      {/* Profile Section */}
      <div className={`${collapsed ? 'p-1' : 'p-2'} border-t border-gray-200`}>
        {authLoading ? (
          !collapsed && <ProfileSkeleton />
        ) : user ? (
          <div className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className={`flex items-center ${collapsed ? 'justify-center' : 'space-x-3'} w-full ${collapsed ? 'p-1' : 'p-1.5'} rounded-lg hover:bg-gray-100 transition-colors`}
            >
              <div className="w-8 h-8 bg-[#FFED52] rounded-full flex items-center justify-center text-black text-[10px] font-semibold flex-shrink-0">
                {user.first_name.charAt(0)}{user.last_name.charAt(0)}
              </div>
              {!collapsed && (
                <>
                  <div className="flex-1 text-left">
                    <div className="font-medium text-gray-900 text-sm">{user.first_name} {user.last_name}</div>
                    <div className="text-xs text-gray-500 truncate">{user.email}</div>
                  </div>
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </>
              )}
            </button>

            {/* Profile Menu */}
            {showProfileMenu && !collapsed && (
              <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                <div className="py-2">
                  <Link
                    href="/profile"
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                    onClick={() => setShowProfileMenu(false)}
                  >
                    Profile Settings
                  </Link>
                
                
                  <button
                    onClick={handleSignOut}
                    className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          !collapsed && (
            <div className="space-y-2">
              <Link
                href="/login"
                className="block w-full text-center bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors text-sm"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className="block w-full text-center bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors text-sm"
              >
                Sign Up
              </Link>
            </div>
          )
        )}
      </div>
    </div>
  );
}