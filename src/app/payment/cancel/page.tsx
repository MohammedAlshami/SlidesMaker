'use client';

import Link from 'next/link';

export default function PaymentCancelPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-sm p-8 max-w-md w-full mx-4">
        <div className="text-center">
          <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Payment Canceled</h2>
          <p className="text-gray-600 mb-6">
            Your payment was canceled. You can try again anytime or continue using our free plan.
          </p>
          <div className="space-y-3">
            <Link
              href="/chat"
              className="block w-full bg-[#FFED52] text-black px-4 py-2 rounded-lg hover:bg-[#FFE033] transition-colors font-medium"
            >
              Continue with Free Plan
            </Link>
            <Link
              href="/pricing"
              className="block w-full bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
            >
              View Plans Again
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
} 