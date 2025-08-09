'use client';

import React from 'react';

interface SkeletonProps {
  className?: string;
  width?: string;
  height?: string;
}

export function Skeleton({ className = '', width = 'w-full', height = 'h-4' }: SkeletonProps) {
  return (
    <div className={`animate-pulse bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 bg-[length:200%_100%] animate-[shimmer_2s_infinite] rounded ${width} ${height} ${className}`} />
  );
}

export function ChatHistorySkeleton() {
  return (
    <div className="space-y-3 p-4">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="p-3 border border-gray-100 rounded-lg">
          <Skeleton className="mb-2" width="w-3/4" height="h-4" />
          <Skeleton className="mb-1" width="w-full" height="h-3" />
          <Skeleton width="w-1/3" height="h-3" />
        </div>
      ))}
    </div>
  );
}

export function ChatMessagesSkeleton() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Assistant message */}
      <div className="text-left">
        <div className="inline-block max-w-3xl p-4 rounded-lg bg-gray-100">
          <Skeleton className="mb-2" width="w-full" height="h-4" />
          <Skeleton className="mb-2" width="w-5/6" height="h-4" />
          <Skeleton width="w-3/4" height="h-4" />
        </div>
      </div>
      
      {/* User message */}
      <div className="text-right">
        <div className="inline-block max-w-lg p-4 rounded-lg bg-gray-200">
          <Skeleton className="mb-1" width="w-full" height="h-4" />
          <Skeleton width="w-2/3" height="h-4" />
        </div>
      </div>
      
      {/* Another assistant message */}
      <div className="text-left">
        <div className="inline-block max-w-3xl p-4 rounded-lg bg-gray-100">
          <Skeleton className="mb-2" width="w-full" height="h-4" />
          <Skeleton className="mb-2" width="w-4/5" height="h-4" />
          <Skeleton className="mb-2" width="w-full" height="h-4" />
          <Skeleton width="w-1/2" height="h-4" />
        </div>
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="p-3 rounded-lg">
      <div className="flex items-center space-x-3">
        <Skeleton className="rounded-full flex-shrink-0" width="w-8" height="h-8" />
        <div className="flex-1">
          <Skeleton className="mb-1" width="w-3/4" height="h-4" />
          <Skeleton width="w-1/2" height="h-3" />
        </div>
      </div>
    </div>
  );
}