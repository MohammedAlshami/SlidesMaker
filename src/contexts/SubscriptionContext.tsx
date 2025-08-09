'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { getApiUrl } from '@/lib/config';

interface SubscriptionFeatures {
  presentations_limit: number;
  ai_agents: string;
  templates: string;
  support: string;
  export_formats: string[];
  custom_branding: boolean;
  analytics: boolean;
  team_collaboration: boolean;
  unlimited_seats?: boolean;
  custom_ai_training?: boolean;
  sso_integration?: boolean;
  advanced_security?: boolean;
  custom_integrations?: boolean;
  on_premise_deployment?: boolean;
}

interface Subscription {
  _id: string;
  user_id: string;
  stripe_customer_id: string;
  stripe_subscription_id: string;
  plan_type: 'pro' | 'enterprise' | 'max' | 'ultra';
  billing_cycle: 'monthly' | 'yearly';
  status: string;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  created_at: string;
  updated_at: string;
}

interface SubscriptionState {
  has_subscription: boolean;
  subscription: Subscription | null;
  features: SubscriptionFeatures;
  loading: boolean;
  error: string | null;
}

interface SubscriptionContextType extends SubscriptionState {
  refreshSubscription: () => Promise<void>;
  createCheckoutSession: (planType: string, billingCycle: string) => Promise<{ url: string }>;
  cancelSubscription: () => Promise<void>;
  updateSubscription: (planType: string, billingCycle: string) => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

const defaultFeatures: SubscriptionFeatures = {
  presentations_limit: 5,
  ai_agents: 'basic',
  templates: 'standard',
  support: 'community',
  export_formats: ['pdf'],
  custom_branding: false,
  analytics: false,
  team_collaboration: false,
};

export const SubscriptionProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [state, setState] = useState<SubscriptionState>({
    has_subscription: false,
    subscription: null,
    features: defaultFeatures,
    loading: true,
    error: null,
  });

  const fetchSubscription = async () => {
    if (!user?.email) {
      setState(prev => ({ ...prev, loading: false }));
      return;
    }

    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      
      const response = await fetch(getApiUrl(`/stripe/subscription/${encodeURIComponent(user.email)}`));
      
      if (response.ok) {
        const data = await response.json();
        setState({
          has_subscription: data.has_subscription,
          subscription: data.subscription,
          features: data.features,
          loading: false,
          error: null,
        });
      } else {
        throw new Error('Failed to fetch subscription');
      }
    } catch (error) {
      console.error('Error fetching subscription:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to fetch subscription',
      }));
    }
  };

  const createCheckoutSession = async (planType: string, billingCycle: string): Promise<{ url: string }> => {
    if (!user?.email) {
      throw new Error('User not authenticated');
    }

    const response = await fetch(getApiUrl('/stripe/create-checkout-session'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: user.email,
        plan_type: planType,
        billing_cycle: billingCycle,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to create checkout session');
    }

    const data = await response.json();
    return { url: data.url };
  };

  const cancelSubscription = async (): Promise<void> => {
    if (!user?.email) {
      throw new Error('User not authenticated');
    }

    const response = await fetch(getApiUrl('/stripe/cancel-subscription'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: user.email,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to cancel subscription');
    }

    // Refresh subscription data
    await fetchSubscription();
  };

  const updateSubscription = async (planType: string, billingCycle: string): Promise<void> => {
    if (!user?.email) {
      throw new Error('User not authenticated');
    }

    const response = await fetch(getApiUrl('/stripe/update-subscription'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: user.email,
        plan_type: planType,
        billing_cycle: billingCycle,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to update subscription');
    }

    // Refresh subscription data
    await fetchSubscription();
  };

  const refreshSubscription = async (): Promise<void> => {
    await fetchSubscription();
  };

  // Fetch subscription when user changes
  useEffect(() => {
    fetchSubscription();
  }, [user?.email]);

  const value: SubscriptionContextType = {
    ...state,
    refreshSubscription,
    createCheckoutSession,
    cancelSubscription,
    updateSubscription,
  };

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  );
};

export const useSubscription = (): SubscriptionContextType => {
  const context = useContext(SubscriptionContext);
  if (context === undefined) {
    throw new Error('useSubscription must be used within a SubscriptionProvider');
  }
  return context;
}; 