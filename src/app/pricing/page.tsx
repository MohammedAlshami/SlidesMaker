'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import Link from 'next/link';

export default function PricingPage() {
  const { user } = useAuth();
  const { has_subscription, subscription, createCheckoutSession } = useSubscription();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState<string | null>(null);

  const pricingPlans = [
    {
      name: 'Free',
      price: { monthly: 0, yearly: 0 },
      description: 'Perfect for getting started',
      features: [
        '5 presentations per month',
        'Basic AI agents',
        'Standard templates',
        'Community support',
        'Export to PDF'
      ],
      cta: 'Get Started Free',
      ctaLink: '/signup',
      popular: false
    },
    {
      name: 'Pro',
      price: { monthly: 20, yearly: 16 },
      description: 'For professionals and teams',
      features: [
        'Unlimited messaging',
        'Generate up to 80 slides',
        'Academic mode up to 10 uses',
        'Advanced AI agents',
        'Premium templates',
        'Priority support',
        'Export to PowerPoint',
        'Custom branding'
      ],
      cta: 'Subscribe',
      popular: true
    },
    {
      name: 'Max',
      price: { monthly: 100, yearly: 80 },
      description: 'For power users with maximum needs',
      features: [
        'Unlimited messaging',
        'Generate up to 400 slides',
        'Academic mode up to 100 uses',
        'Priority compute resources',
        'Early access to new features',
        'Everything in Pro'
      ],
      cta: 'Subscribe',
      popular: false
    },
    {
      name: 'Ultra',
      price: { monthly: 200, yearly: 160 },
      description: 'Maximum power and priority access',
      features: [
        'Unlimited messaging',
        'Generate unlimited slides',
        'Academic mode unlimited uses',
        'Ultimate performance & priority support',
        'Exclusive features & dedicated resources',
        'Everything in Max'
      ],
      cta: 'Subscribe',
      popular: false
    },
    {
      name: 'Enterprise',
      price: { monthly: 25, yearly: 20 },
      description: 'For large organizations',
      features: [
        'Custom AI training',
        'SSO integration',
        'Advanced security',
        'Custom integrations',
        'On-premise deployment',
        'Everything in Pro'
      ],
      cta: 'Talk to Sales',
      ctaLink: '/contact',
      popular: false
    }
  ];

  const handleSubscribe = async (planType: string) => {
    if (!user) {
      // Redirect to signup if not logged in
      window.location.href = '/signup';
      return;
    }

    if (planType === 'enterprise') {
      // For enterprise, redirect to contact form
      window.location.href = '/contact';
      return;
    }

    setLoading(planType);
    try {
      const { url } = await createCheckoutSession(planType, billingCycle);
      window.location.href = url;
    } catch (error) {
      console.error('Error creating checkout session:', error);
      alert('Failed to create checkout session. Please try again.');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <Link href="/" className="text-2xl font-bold text-black">
                Presly
              </Link>
            </div>
            
            <div className="flex items-center space-x-4">
              <Link
                href="/chat"
                className="text-gray-600 hover:text-black transition-colors"
              >
                Chat
              </Link>
              <Link
                href="/templates"
                className="text-gray-600 hover:text-black transition-colors"
              >
                Templates
              </Link>
              {user && (
                <Link
                  href="/profile"
                  className="text-gray-600 hover:text-black transition-colors"
                >
                  Profile
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Simple, transparent pricing
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Choose the plan that's right for you. All plans include our core AI-powered features.
          </p>

          {/* Billing Toggle */}
          <div className="flex items-center justify-center space-x-4">
            <span className={`text-sm ${billingCycle === 'monthly' ? 'text-gray-900' : 'text-gray-500'}`}>
              Monthly
            </span>
            <button
              onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')}
              className="relative inline-flex h-6 w-11 items-center rounded-full bg-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  billingCycle === 'yearly' ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className={`text-sm ${billingCycle === 'yearly' ? 'text-gray-900' : 'text-gray-500'}`}>
              Yearly
              <span className="ml-1 bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                20% off
              </span>
            </span>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          {pricingPlans.map((plan, index) => (
            <div
              key={plan.name}
              className={`relative bg-white rounded-2xl border-2 p-8 ${
                plan.popular
                  ? 'border-yellow-400 shadow-xl'
                  : 'border-gray-200 shadow-lg'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-yellow-400 text-black px-4 py-1 rounded-full text-sm font-semibold">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="text-center">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                <p className="text-gray-600 mb-6">{plan.description}</p>
                
                <div className="mb-6">
                  <span className="text-4xl font-bold text-gray-900">
                    ${billingCycle === 'monthly' ? plan.price.monthly : plan.price.yearly}
                  </span>
                  <span className="text-gray-600">
                    /{billingCycle === 'monthly' ? 'month' : 'month'}
                  </span>
                  {billingCycle === 'yearly' && plan.price.yearly > 0 && (
                    <div className="text-sm text-green-600 mt-1">
                      Billed annually
                    </div>
                  )}
                </div>

                <ul className="space-y-3 mb-8 text-left">
                  {plan.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-start">
                      <svg className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span className="text-gray-600">{feature}</span>
                    </li>
                  ))}
                </ul>

                {plan.name === 'Free' ? (
                  <Link
                    href={plan.ctaLink || '/signup'}
                    className="block w-full bg-gray-100 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                  >
                    {plan.cta}
                  </Link>
                ) : plan.name === 'Enterprise' ? (
                  <Link
                    href="/contact"
                    className="block w-full bg-black text-white px-6 py-3 rounded-lg hover:bg-gray-800 transition-colors font-medium"
                  >
                    {plan.cta}
                  </Link>
                ) : (
                  <button
                    onClick={() => handleSubscribe(plan.name.toLowerCase())}
                    disabled={loading === plan.name.toLowerCase()}
                    className={`w-full px-6 py-3 rounded-lg font-medium transition-colors ${
                      plan.popular
                        ? 'bg-[#FFED52] text-black hover:bg-[#FFE033]'
                        : plan.name === 'Ultra'
                        ? 'bg-purple-600 text-white hover:bg-purple-700'
                        : 'bg-black text-white hover:bg-gray-800'
                    } disabled:opacity-50`}
                  >
                    {loading === plan.name.toLowerCase() ? 'Processing...' : plan.cta}
                  </button>
                )}

                {has_subscription && subscription?.plan_type === plan.name.toLowerCase() && (
                  <div className="mt-4 text-sm text-green-600">
                    ✓ Current Plan
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* FAQ Section */}
        <div className="mt-16">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-8">
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Can I cancel my subscription anytime?
              </h3>
              <p className="text-gray-600">
                Yes, you can cancel your subscription at any time. You'll continue to have access until the end of your current billing period.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Can I change my plan?
              </h3>
              <p className="text-gray-600">
                Yes, you can upgrade or downgrade your plan at any time. Changes will be prorated and reflected in your next billing cycle.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                What payment methods do you accept?
              </h3>
              <p className="text-gray-600">
                We accept all major credit cards through our secure payment processor, Stripe.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                What's the difference between plans?
              </h3>
              <p className="text-gray-600">
                Pro includes unlimited messaging and up to 80 slides. Max adds 400 slides and 100 academic mode uses. Ultra provides unlimited slides and academic mode with exclusive features. Enterprise offers custom solutions for large organizations.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
} 