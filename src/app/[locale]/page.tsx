'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import HeroVideoDialog from "@/components/magicui/hero-video-dialog";
import { Carousel, Card } from "@/components/ui/apple-cards-carousel";
import { useTranslation } from '@/hooks/useTranslation';
import LanguageSwitcher from '@/components/LanguageSwitcher';

export default function LandingPage() {
  const { t, locale } = useTranslation();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  // Helper function to safely get string translations
  const getString = (key: string): string => {
    const value = t(key);
    return typeof value === 'string' ? value : String(value);
  };

  // Function to get transliterated name based on locale
  const getTransliteratedName = (): string => {
    const transliteratedNames: Record<string, string> = {
      en: 'Presly',
      ar: 'برزلي',
      ms: 'Presli',
      zh: '普雷斯利',
      es: 'Presli',
      hi: 'प्रेस्ली',
      ru: 'Пресли',
      ja: 'プレスリー',
      ur: 'پریسلی',
      de: 'Presli',
      fr: 'Presli',
      pt: 'Presli',
    };
    return transliteratedNames[locale] || 'Presly';
  };

  const carouselData = [
    {
      category: getString('features.cards.research.category'),
      title: getString('features.cards.research.title'),
      src: "https://images.unsplash.com/photo-1557804506-669a67965ba0?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2074&q=80",
      content: (
        <div className="space-y-6">
          <p className="text-lg text-gray-700 dark:text-gray-300">
            {getString('features.cards.research.content')}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-900 dark:text-white">{getString('features.cards.research.features.contentAnalysis.title')}</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">{getString('features.cards.research.features.contentAnalysis.description')}</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-900 dark:text-white">{getString('features.cards.research.features.academicFocus.title')}</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">{getString('features.cards.research.features.academicFocus.description')}</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      category: getString('features.cards.design.category'),
      title: getString('features.cards.design.title'),
      src: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
      content: (
        <div className="space-y-6">
          <p className="text-lg text-gray-700 dark:text-gray-300">
            {getString('features.cards.design.content')}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-900 dark:text-white">{getString('features.cards.design.features.templates.title')}</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">{getString('features.cards.design.features.templates.description')}</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-900 dark:text-white">{getString('features.cards.design.features.layouts.title')}</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">{getString('features.cards.design.features.layouts.description')}</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      category: getString('features.cards.academic.category'),
      title: getString('features.cards.academic.title'),
      src: "https://images.unsplash.com/photo-1559136555-9303baea8ebd?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
      content: (
        <div className="space-y-6">
          <p className="text-lg text-gray-700 dark:text-gray-300">
            {getString('features.cards.academic.content')}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-900 dark:text-white">{getString('features.cards.academic.features.researchIntegration.title')}</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">{getString('features.cards.academic.features.researchIntegration.description')}</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-900 dark:text-white">{getString('features.cards.academic.features.academicTemplates.title')}</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">{getString('features.cards.academic.features.academicTemplates.description')}</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      category: getString('features.cards.collaboration.category'),
      title: getString('features.cards.collaboration.title'),
      src: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2015&q=80",
      content: (
        <div className="space-y-6">
          <p className="text-lg text-gray-700 dark:text-gray-300">
            {getString('features.cards.collaboration.content')}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-900 dark:text-white">{getString('features.cards.collaboration.features.aiCollaboration.title')}</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">{getString('features.cards.collaboration.features.aiCollaboration.description')}</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-900 dark:text-white">{getString('features.cards.collaboration.features.realTimeFeedback.title')}</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">{getString('features.cards.collaboration.features.realTimeFeedback.description')}</p>
            </div>
          </div>
        </div>
      ),
    },
  ];

  const carouselCards = carouselData.map((card, index) => (
    <Card key={card.title} card={card} index={index} />
  ));

  const pricingPlans = [
    {
      name: getString('pricing.plans.free.name'),
      price: { monthly: 0, yearly: 0 },
      description: getString('pricing.plans.free.description'),
      features: Array.isArray(t('pricing.plans.free.features')) ? t('pricing.plans.free.features') as string[] : [],
      cta: getString('pricing.plans.free.cta'),
      ctaLink: '/signup',
      popular: false
    },
    {
      name: getString('pricing.plans.pro.name'),
      price: { monthly: 20, yearly: 16 },
      description: getString('pricing.plans.pro.description'),
      features: Array.isArray(t('pricing.plans.pro.features')) ? t('pricing.plans.pro.features') as string[] : [],
      cta: getString('pricing.plans.pro.cta'),
      ctaLink: '/signup?plan=pro',
      popular: true
    },
    {
      name: getString('pricing.plans.enterprise.name'),
      price: { monthly: 25, yearly: 20 },
      description: getString('pricing.plans.enterprise.description'),
      features: Array.isArray(t('pricing.plans.enterprise.features')) ? t('pricing.plans.enterprise.features') as string[] : [],
      cta: getString('pricing.plans.enterprise.cta'),
      ctaLink: '/contact',
      popular: false
    }
  ];

  const isRTL = locale === 'ar' || locale === 'ur';
  const transliteratedName = getTransliteratedName();

  return (
    <div className="min-h-screen bg-white" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header/Navigation */}
      <header className="fixed top-6 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="bg-white/80 backdrop-blur-md border border-gray-200/50 rounded-2xl">
          <div className="flex justify-between items-center py-4 px-6">
            {/* Logo */}
            <div className="flex items-center space-x-2">
              <img src="/logo.png" alt={`${transliteratedName} Logo`} className="w-8 h-8" />
              <span className="text-xl font-bold text-gray-900">{transliteratedName}</span>
            </div>

            {/* Navigation */}
            <nav className="hidden md:flex items-center space-x-8">
              <Link href="/chat" className="text-gray-600 hover:text-gray-900 transition-colors">
                {getString('navigation.chat')}
              </Link>
              <Link href="#pricing" className="text-gray-600 hover:text-gray-900 transition-colors">
                {getString('navigation.pricing')}
              </Link>
              <Link href="#demo" className="text-gray-600 hover:text-gray-900 transition-colors">
                {getString('navigation.demo')}
              </Link>
              <Link href="#features" className="text-gray-600 hover:text-gray-900 transition-colors">
                {getString('navigation.features')}
              </Link>
            </nav>

            {/* CTA Buttons and Language Switcher */}
            <div className="flex items-center space-x-4">
              <LanguageSwitcher />
              <Link href="/login" className="text-gray-600 hover:text-gray-900 transition-colors">
                {getString('navigation.login')}
              </Link>
              <Link 
                href="/signup" 
                className="bg-[#FFED52] text-black px-4 py-2 rounded-lg hover:bg-[#FFE033] transition-colors"
              >
                {getString('navigation.tryUsOut')}
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center space-y-8">
            <div className="space-y-4 max-w-2xl mx-auto">
              <h1 className="text-3xl lg:text-5xl font-bold text-gray-900 leading-tight py-8">
                {getString('hero.title')}{' '}
                <span className="text-yellow-400">{getString('hero.titleHighlight')}</span>
              </h1>
              
              <p className="text-lg text-gray-600">
                {getString('hero.subtitle')}
              </p>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link 
                href="/signup" 
                className="bg-[#FFED52] text-black px-8 py-4 rounded-lg hover:bg-[#FFE033] transition-colors text-center font-semibold"
              >
                {getString('hero.cta')}
              </Link>
            </div>

            {/* Hero Video Dialog */}
            <div id="demo" className="mt-16">
              <div className="flex justify-center">
                <div className="relative max-w-7xl w-full">
                  <HeroVideoDialog
                    className="block dark:hidden"
                    animationStyle="from-center"
                    videoSrc="https://www.youtube.com/embed/qh3NGpYRG3I?si=4rb-zSdDkVK9qxxb"
                    thumbnailSrc="https://startup-template-sage.vercel.app/hero-light.png"
                    thumbnailAlt="Hero Video"
                  />
                  <HeroVideoDialog
                    className="hidden dark:block"
                    animationStyle="from-center"
                    videoSrc="https://www.youtube.com/embed/qh3NGpYRG3I?si=4rb-zSdDkVK9qxxb"
                    thumbnailSrc="https://startup-template-sage.vercel.app/hero-dark.png"
                    thumbnailAlt="Hero Video"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              {getString('pricing.title')}
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              {getString('pricing.subtitle')}
            </p>
          </div>

          {/* Billing Cycle Toggle */}
          <div className="flex justify-center mb-12">
            <div className="bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-6 py-2 rounded-md font-medium transition-colors ${
                  billingCycle === 'monthly'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {getString('pricing.monthly')}
              </button>
              <button
                onClick={() => setBillingCycle('yearly')}
                className={`px-6 py-2 rounded-md font-medium transition-colors ${
                  billingCycle === 'yearly'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {getString('pricing.yearly')}
                <span className="ml-2 text-sm text-green-600">{getString('pricing.yearlyDiscount')}</span>
              </button>
            </div>
          </div>

          {/* Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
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
                      {getString('pricing.mostPopular')}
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
                      /{billingCycle === 'monthly' ? getString('pricing.monthly').toLowerCase() : getString('pricing.yearly').toLowerCase()}
                    </span>
                  </div>

                  <ul className="space-y-3 mb-8 text-left">
                    {plan.features.map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-center">
                        <svg className="w-5 h-5 text-green-500 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        <span className="text-gray-700">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href={plan.ctaLink}
                    className={`w-full block py-3 px-6 rounded-lg font-semibold transition-colors ${
                      plan.popular
                        ? 'bg-yellow-400 text-black hover:bg-yellow-300'
                        : 'bg-gray-900 text-white hover:bg-gray-800'
                    }`}
                  >
                    {plan.cta}
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Pricing FAQ */}
          <div className="text-center mt-16">
            <p className="text-gray-600 mb-4">
              {getString('pricing.contactSales')} <Link href="/contact" className="text-blue-600 hover:text-blue-700 font-medium">{getString('pricing.contactSalesLink')}</Link>
            </p>
          </div>
        </div>
      </section>

      {/* Apple Cards Carousel Section */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              {getString('features.title')}
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              {getString('features.subtitle')}
            </p>
          </div>
          <Carousel items={carouselCards} />
        </div>
      </section>

      {/* Bottom CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <div className="bg-yellow-400 rounded-2xl p-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              {getString('bottomCta.title')}
            </h2>
            <p className="text-xl text-gray-800 mb-8">
              {getString('bottomCta.subtitle')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link 
                href="/signup" 
                className="bg-[#FFED52] text-black px-8 py-4 rounded-lg hover:bg-[#FFE033] transition-colors font-semibold flex items-center justify-center space-x-2"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                </svg>
                <span>{getString('bottomCta.cta')}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-6 h-6 bg-yellow-400 rounded-lg flex items-center justify-center">
                  <span className="text-black font-bold text-sm">P</span>
                </div>
                <span className="text-lg font-bold text-gray-900">{transliteratedName}</span>
              </div>
              <p className="text-gray-600">{getString('footer.tagline')}</p>
            </div>
            
            <div>
              <h3 className="font-semibold text-gray-900 mb-4">{getString('footer.sections.product.title')}</h3>
              <ul className="space-y-2">
                <li><Link href="/templates" className="text-gray-600 hover:text-gray-900">{getString('footer.sections.product.links.templates')}</Link></li>
                <li><Link href="/demo" className="text-gray-600 hover:text-gray-900">{getString('footer.sections.product.links.demo')}</Link></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold text-gray-900 mb-4">{getString('footer.sections.company.title')}</h3>
              <ul className="space-y-2">
                <li><Link href="/about" className="text-gray-600 hover:text-gray-900">{getString('footer.sections.company.links.about')}</Link></li>
                <li><Link href="/contact" className="text-gray-600 hover:text-gray-900">{getString('footer.sections.company.links.contact')}</Link></li>
                <li><Link href="/privacy" className="text-gray-600 hover:text-gray-900">{getString('footer.sections.company.links.privacy')}</Link></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold text-gray-900 mb-4">{getString('footer.sections.support.title')}</h3>
              <ul className="space-y-2">
                <li><Link href="/help" className="text-gray-600 hover:text-gray-900">{getString('footer.sections.support.links.help')}</Link></li>
                <li><Link href="/docs" className="text-gray-600 hover:text-gray-900">{getString('footer.sections.support.links.docs')}</Link></li>
                <li><Link href="/status" className="text-gray-600 hover:text-gray-900">{getString('footer.sections.support.links.status')}</Link></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-100 mt-8 pt-8 text-center">
            <p className="text-gray-600">{getString('footer.copyright')}</p>
          </div>
        </div>
      </footer>
    </div>
  );
} 