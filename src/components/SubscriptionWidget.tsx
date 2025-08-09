'use client';

import React, { useState } from 'react';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';

interface SubscriptionWidgetProps {
  collapsed?: boolean;
}

export default function SubscriptionWidget({ collapsed = false }: SubscriptionWidgetProps) {
  const { has_subscription, subscription, loading, createCheckoutSession } = useSubscription();
  const { user } = useAuth();
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [busyPlan, setBusyPlan] = useState<string | null>(null);

  const startCheckout = async (plan: 'pro' | 'max' | 'ultra' | 'enterprise') => {
    if (!user) {
      window.location.href = '/signup';
      return;
    }
    if (plan === 'enterprise') {
      window.location.href = '/contact';
      return;
    }
    try {
      setBusyPlan(plan);
      const { url } = await createCheckoutSession(plan, billingCycle);
      window.location.href = url;
    } catch (e) {
      console.error(e);
      alert('Failed to start checkout. Please try again.');
    } finally {
      setBusyPlan(null);
    }
  };

  if (!user) {
    return null;
  }

  if (loading) {
    return (
      <div className={`${collapsed ? 'p-1' : 'p-2'} border-t border-gray-200`}>
        {!collapsed && (
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 border-2 border-gray-300 border-t-black rounded-full animate-spin"></div>
            <span className="text-xs text-gray-500">Loading...</span>
          </div>
        )}
      </div>
    );
  }

  if (has_subscription && subscription) {
    return (
      <div className={`${collapsed ? 'p-1' : 'p-2'} border-t border-gray-200`}>
        {!collapsed && (
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-xs font-medium text-gray-900">
                {subscription.plan_type.charAt(0).toUpperCase() + subscription.plan_type.slice(1)} Plan
              </span>
            </div>
            <div className="text-xs text-gray-500">
              {subscription.billing_cycle === 'monthly' ? 'Monthly' : 'Yearly'} billing
            </div>
            {subscription.cancel_at_period_end && (
              <div className="text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded">
                Cancels at period end
              </div>
            )}
            <Link
              href="/profile"
              className="block w-full text-center bg-gray-100 text-gray-700 px-3 py-1.5 rounded text-xs hover:bg-gray-200 transition-colors"
            >
              Manage Plan
            </Link>
          </div>
        )}
        {collapsed && (
          <div className="flex justify-center">
            <div className="w-2 h-2 bg-green-500 rounded-full" title="Active Subscription"></div>
          </div>
        )}
      </div>
    );
  }

  // Free plan - show upgrade option
  return (
    <div className={`${collapsed ? 'p-1' : 'p-2'} border-t border-gray-200`}>
      {!collapsed && (
        <div className="space-y-2">
          <div className="text-xs text-gray-600">
            Free Plan
          </div>
          <button
            onClick={() => setShowUpgradeModal(true)}
            className="w-full bg-[#FFED52] text-black px-3 py-1.5 rounded text-xs font-medium hover:bg-[#FFE033] transition-colors"
          >
            Upgrade
          </button>
        </div>
      )}
      {collapsed && (
        <button
          onClick={() => setShowUpgradeModal(true)}
          className="w-full flex justify-center"
          title="Upgrade Plan"
        >
          <svg className="w-4 h-4 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
        </button>
      )}

      {/* Upgrade Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Choose Your Plan</h3>
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Billing Toggle */}
            <div className="flex items-center justify-center space-x-4 mb-4">
              <span className={`text-xs ${billingCycle === 'monthly' ? 'text-gray-900' : 'text-gray-500'}`}>
                Monthly
              </span>
              <button
                onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')}
                className="relative inline-flex h-5 w-10 items-center rounded-full bg-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    billingCycle === 'yearly' ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
              <span className={`text-xs ${billingCycle === 'yearly' ? 'text-gray-900' : 'text-gray-500'}`}>
                Yearly <span className="ml-1 bg-green-100 text-green-800 text-[10px] px-2 py-0.5 rounded-full">20% off</span>
              </span>
            </div>
            
            <div className="space-y-3">
              {/* Pro */}
              <div className="border rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <div className="text-sm font-semibold text-gray-900">Pro</div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-bold text-gray-900">${billingCycle === 'monthly' ? '20' : '16'}</div>
                    <div className="text-[10px] text-gray-500">/mo {billingCycle === 'yearly' ? '(billed yearly)' : ''}</div>
                  </div>
                </div>
                <div className="text-xs text-gray-600 space-y-1 mb-3">
                  <div>• Unlimited messaging</div>
                  <div>• Generate up to 80 slides</div>
                  <div>• Academic mode up to 10 uses</div>
                  <div>• Advanced AI agents</div>
                  <div>• Premium templates</div>
                </div>
                <div className="mt-2">
                  <button
                    onClick={() => startCheckout('pro')}
                    disabled={busyPlan === 'pro'}
                    className="w-full bg-black text-white px-3 py-1.5 rounded text-xs hover:bg-gray-800 transition-colors disabled:opacity-50"
                  >
                    {busyPlan === 'pro' ? 'Processing...' : 'Subscribe'}
                  </button>
                </div>
              </div>

              {/* Max */}
              <div className="border rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <div className="text-sm font-semibold text-gray-900">Max</div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-bold text-gray-900">${billingCycle === 'monthly' ? '100' : '80'}</div>
                    <div className="text-[10px] text-gray-500">/mo {billingCycle === 'yearly' ? '(billed yearly)' : ''}</div>
                  </div>
                </div>
                <div className="text-xs text-gray-600 space-y-1 mb-3">
                  <div>• Unlimited messaging</div>
                  <div>• Generate up to 400 slides</div>
                  <div>• Academic mode up to 100 uses</div>
                  <div>• Priority compute resources</div>
                  <div>• Early access to new features</div>
                </div>
                <div className="mt-2">
                  <button
                    onClick={() => startCheckout('max')}
                    disabled={busyPlan === 'max'}
                    className="w-full bg-[#FFED52] text-black px-3 py-1.5 rounded text-xs font-medium hover:bg-[#FFE033] transition-colors disabled:opacity-50"
                  >
                    {busyPlan === 'max' ? 'Processing...' : 'Subscribe to Max'}
                  </button>
                </div>
              </div>

              {/* Ultra */}
              <div className="border rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <div className="text-sm font-semibold text-gray-900">Ultra</div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-bold text-gray-900">${billingCycle === 'monthly' ? '200' : '160'}</div>
                    <div className="text-[10px] text-gray-500">/mo {billingCycle === 'yearly' ? '(billed yearly)' : ''}</div>
                  </div>
                </div>
                <div className="text-xs text-gray-600 space-y-1 mb-3">
                  <div>• Unlimited messaging</div>
                  <div>• Generate unlimited slides</div>
                  <div>• Academic mode unlimited uses</div>
                  <div>• Ultimate performance & priority support</div>
                  <div>• Exclusive features & dedicated resources</div>
                </div>
                <div className="mt-2">
                  <button
                    onClick={() => startCheckout('ultra')}
                    disabled={busyPlan === 'ultra'}
                    className="w-full bg-purple-600 text-white px-3 py-1.5 rounded text-xs font-medium hover:bg-purple-700 transition-colors disabled:opacity-50"
                  >
                    {busyPlan === 'ultra' ? 'Processing...' : 'Subscribe to Ultra'}
                  </button>
                </div>
              </div>

              {/* Enterprise */}
              <div className="border rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <div className="text-sm font-semibold text-gray-900">Enterprise</div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-bold text-gray-900">Custom</div>
                    <div className="text-[10px] text-gray-500">Contact sales</div>
                  </div>
                </div>
                <div className="text-xs text-gray-600 space-y-1 mb-3">
                  <div>• Custom AI training</div>
                  <div>• SSO integration</div>
                  <div>• Advanced security</div>
                  <div>• Custom integrations</div>
                  <div>• On-premise deployment</div>
                </div>
                <div className="mt-2">
                  <button
                    onClick={() => startCheckout('enterprise')}
                    className="w-full bg-gray-100 text-gray-700 px-3 py-1.5 rounded text-xs hover:bg-gray-200 transition-colors"
                  >
                    Talk to Sales
                  </button>
                </div>
              </div>

              <button
                onClick={() => setShowUpgradeModal(false)}
                className="w-full mt-1 bg-white text-gray-700 px-3 py-1.5 rounded text-xs border hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 