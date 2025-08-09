'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import Link from 'next/link';
import LanguageSwitcher from '@/components/LanguageSwitcher';

export default function ProfilePage() {
  const { user, loading, signOut } = useAuth();
  const { has_subscription, subscription, cancelSubscription, loading: subscriptionLoading } = useSubscription();
  const router = useRouter();
  const [presentations, setPresentations] = useState<any[]>([]);
  const [loadingPresentations, setLoadingPresentations] = useState(true);
  const [activeTab, setActiveTab] = useState<'profile' | 'presentations' | 'payment'>('profile');
  const [canceling, setCanceling] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    const fetchPresentations = async () => {
      try {
        // Get the current session token
        const { supabase } = await import('@/lib/supabase');
        const { data: { session } } = await supabase.auth.getSession();
        
        const response = await fetch('/api/presentations', {
          headers: {
            'Authorization': `Bearer ${session?.access_token}`,
          },
        });
        
        if (response.ok) {
          const data = await response.json();
          setPresentations(data.presentations || []);
        } else {
          console.error('Error fetching presentations:', response.statusText);
          setPresentations([]);
        }
      } catch (error) {
        console.error('Error fetching presentations:', error);
        setPresentations([]);
      } finally {
        setLoadingPresentations(false);
      }
    };

    if (user) {
      fetchPresentations();
    }
  }, [user]);

  const handleSignOut = async () => {
    await signOut();
    router.push('/');
  };

  const handleCancelSubscription = async () => {
    if (!confirm('Are you sure you want to cancel your subscription? You will lose access to premium features at the end of your current billing period.')) {
      return;
    }

    setCanceling(true);
    try {
      await cancelSubscription();
      alert('Your subscription has been canceled. You will continue to have access until the end of your current billing period.');
    } catch (error) {
      console.error('Error canceling subscription:', error);
      alert('Failed to cancel subscription. Please try again or contact support.');
    } finally {
      setCanceling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <div className="w-6 h-6 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-gray-600">Loading...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="fixed top-6 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="bg-white/80 backdrop-blur-md border border-gray-200/50 rounded-2xl">
          <div className="flex justify-between items-center py-4 px-6">
            {/* Logo */}
            <div className="flex items-center space-x-2">
              <img src="/logo.png" alt="Presly Logo" className="w-8 h-8" />
              <span className="text-xl font-bold text-gray-900">Presly</span>
            </div>
            
            {/* Navigation */}
            <nav className="hidden md:flex items-center space-x-8">
              <Link href="/chat" className="text-gray-600 hover:text-gray-900 transition-colors">
                Chat
              </Link>
              <Link href="/templates" className="text-gray-600 hover:text-gray-900 transition-colors">
                Templates
              </Link>
            </nav>

            {/* CTA Buttons and Language Switcher */}
            <div className="flex items-center space-x-4">
              <LanguageSwitcher />
              <button
                onClick={handleSignOut}
                className="text-gray-600 hover:text-gray-900 transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Page Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">Your Profile</h1>
            <p className="text-lg text-gray-600">Manage your account, presentations, and subscription</p>
          </div>

          {/* Tab Navigation */}
          <div className="flex justify-center mb-12">
            <div className="bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setActiveTab('profile')}
                className={`px-6 py-2 rounded-md font-medium transition-colors ${
                  activeTab === 'profile'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Profile
              </button>
              <button
                onClick={() => setActiveTab('presentations')}
                className={`px-6 py-2 rounded-md font-medium transition-colors ${
                  activeTab === 'presentations'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Presentations
              </button>
              <button
                onClick={() => setActiveTab('payment')}
                className={`px-6 py-2 rounded-md font-medium transition-colors ${
                  activeTab === 'payment'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Payment
              </button>
            </div>
          </div>

          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-2xl border border-gray-200 shadow-lg p-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {/* User Info */}
                  <div className="md:col-span-2 space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Full Name
                      </label>
                      <div className="text-lg text-gray-900 bg-gray-50 px-4 py-3 rounded-lg">
                        {user.first_name} {user.last_name}
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email Address
                      </label>
                      <div className="text-lg text-gray-900 bg-gray-50 px-4 py-3 rounded-lg">
                        {user.email}
                      </div>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Member Since
                      </label>
                      <div className="text-lg text-gray-900 bg-gray-50 px-4 py-3 rounded-lg">
                        {new Date(user.created_at).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Avatar Section */}
                  <div className="flex flex-col items-center">
                    <div className="w-32 h-32 bg-[#FFED52] rounded-full flex items-center justify-center text-black text-4xl font-bold mb-4">
                      {user.first_name.charAt(0)}{user.last_name.charAt(0)}
                    </div>
                    <p className="text-lg font-medium text-gray-900 text-center">
                      {user.first_name} {user.last_name}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Presentations Tab */}
          {activeTab === 'presentations' && (
            <div className="max-w-6xl mx-auto">
              <div className="bg-white rounded-2xl border border-gray-200 shadow-lg p-8">
                <div className="flex justify-between items-center mb-8">
                  <h2 className="text-2xl font-bold text-gray-900">Your Presentations</h2>
                  <Link
                    href="/chat"
                    className="bg-[#FFED52] text-black px-6 py-3 rounded-lg hover:bg-[#FFE033] transition-colors font-semibold"
                  >
                    Create New
                  </Link>
                </div>

                {loadingPresentations ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-gray-600">Loading presentations...</span>
                    </div>
                  </div>
                ) : presentations.length === 0 ? (
                  <div className="text-center py-12">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No presentations</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Get started by creating your first presentation.
                    </p>
                    <div className="mt-6">
                      <Link
                        href="/chat"
                        className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-[#FFED52] text-black hover:bg-[#FFE033]"
                      >
                        <svg className="-ml-1 mr-2 h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                        </svg>
                        New Presentation
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {presentations.map((presentation) => (
                      <div
                        key={presentation.id}
                        className="bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-shadow overflow-hidden"
                      >
                        <div className="p-6">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                {presentation.title}
                              </h3>
                              {presentation.description && (
                                <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                                  {presentation.description}
                                </p>
                              )}
                              {presentation.topic && (
                                <span className="inline-block bg-[#FFED52] text-black text-xs px-2 py-1 rounded-full mb-3">
                                  {presentation.topic}
                                </span>
                              )}
                              <div className="text-xs text-gray-500">
                                Created: {new Date(presentation.createdAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric'
                                })}
                              </div>
                            </div>
                          </div>
                          
                          <div className="mt-4 flex items-center space-x-2">
                            <Link
                              href={`/presentation/${presentation.id}`}
                              className="flex-1 bg-[#FFED52] text-black text-center px-3 py-2 rounded-md text-sm font-medium hover:bg-[#FFE033] transition-colors"
                            >
                              View Presentation
                            </Link>
                            <button
                              onClick={() => {
                                // Optional: Add download functionality
                              }}
                              className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                              title="Download"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Payment Tab */}
          {activeTab === 'payment' && (
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-2xl border border-gray-200 shadow-lg p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-8">Payment & Subscription</h2>
                
                {subscriptionLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-gray-600">Loading subscription...</span>
                    </div>
                  </div>
                ) : has_subscription && subscription ? (
                  <div className="space-y-8">
                    {/* Current Plan */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-6">Current Plan</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Plan Type</p>
                          <p className="font-medium text-gray-900">
                            {subscription.plan_type.charAt(0).toUpperCase() + subscription.plan_type.slice(1)} Plan
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Billing Cycle</p>
                          <p className="font-medium text-gray-900">
                            {subscription.billing_cycle === 'monthly' ? 'Monthly' : 'Yearly'}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Status</p>
                          <p className="font-medium text-gray-900">
                            {subscription.status === 'active' ? 'Active' : subscription.status}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Next Billing Date</p>
                          <p className="font-medium text-gray-900">
                            {new Date(subscription.current_period_end).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      
                      {subscription.cancel_at_period_end && (
                        <div className="mt-6 p-4 bg-orange-50 border border-orange-200 rounded-lg">
                          <p className="text-orange-800 text-sm">
                            Your subscription will be canceled at the end of the current billing period.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-gray-900">Manage Subscription</h3>
                      
                      <div className="flex flex-col sm:flex-row gap-4">
                        {!subscription.cancel_at_period_end && (
                          <button
                            onClick={handleCancelSubscription}
                            disabled={canceling}
                            className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 font-semibold"
                          >
                            {canceling ? 'Canceling...' : 'Cancel Subscription'}
                          </button>
                        )}
                        
                        <Link
                          href="/pricing"
                          className="bg-[#FFED52] text-black px-6 py-3 rounded-lg hover:bg-[#FFE033] transition-colors font-semibold text-center"
                        >
                          Change Plan
                        </Link>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                    </svg>
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No subscription</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      You're currently on the free plan. Upgrade to unlock premium features.
                    </p>
                    <div className="mt-6">
                      <Link
                        href="/pricing"
                        className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-[#FFED52] text-black hover:bg-[#FFE033]"
                      >
                        View Plans
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            <Link
              href="/chat"
              className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-8 w-8 text-[#FFED52]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-medium text-gray-900">Create Presentation</h3>
                  <p className="text-sm text-gray-500">Start a new AI-powered presentation</p>
                </div>
              </div>
            </Link>

            <Link
              href="/templates"
              className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-8 w-8 text-[#FFED52]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-medium text-gray-900">Browse Templates</h3>
                  <p className="text-sm text-gray-500">Explore professional slide templates</p>
                </div>
              </div>
            </Link>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-8 w-8 text-[#FFED52]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-medium text-gray-900">Analytics</h3>
                  <p className="text-sm text-gray-500">View your presentation metrics</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}