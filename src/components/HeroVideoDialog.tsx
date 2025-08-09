'use client';

import React, { useState } from 'react';

interface HeroVideoDialogProps {
  className?: string;
  animationStyle?: 'from-bottom' | 'from-center' | 'from-top' | 'from-left' | 'from-right' | 'fade' | 'top-in-bottom-out' | 'left-in-right-out';
  videoSrc: string;
  thumbnailSrc: string;
  thumbnailAlt?: string;
  children?: React.ReactNode;
}

const animationClasses = {
  'from-bottom': 'animate-in slide-in-from-bottom-4 duration-300',
  'from-center': 'animate-in zoom-in-95 duration-300',
  'from-top': 'animate-in slide-in-from-top-4 duration-300',
  'from-left': 'animate-in slide-in-from-left-4 duration-300',
  'from-right': 'animate-in slide-in-from-right-4 duration-300',
  'fade': 'animate-in fade-in duration-300',
  'top-in-bottom-out': 'animate-in slide-in-from-top-4 duration-300',
  'left-in-right-out': 'animate-in slide-in-from-left-4 duration-300'
};

export function HeroVideoDialog({
  className = '',
  animationStyle = 'from-center',
  videoSrc,
  thumbnailSrc,
  thumbnailAlt = 'Video thumbnail',
  children
}: HeroVideoDialogProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleClose = () => {
    setIsOpen(false);
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  return (
    <>
      <div 
        className={`relative cursor-pointer group ${className}`}
        onClick={() => setIsOpen(true)}
      >
        {children || (
          <div className="relative overflow-hidden rounded-lg shadow-lg">
            <img
              src={thumbnailSrc}
              alt={thumbnailAlt}
              className="w-full h-auto transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors duration-300" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-16 h-16 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <svg
                  className="w-6 h-6 text-gray-900 ml-1"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M8 5v14l11-7z" />
                </svg>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={handleBackdropClick}
        >
          <div className={`relative w-full max-w-4xl bg-white rounded-lg shadow-2xl overflow-hidden ${animationClasses[animationStyle]}`}>
            {/* Close button */}
            <button
              onClick={handleClose}
              className="absolute top-4 right-4 z-10 w-8 h-8 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center transition-colors duration-200"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            
            {/* Video content */}
            <div className="relative aspect-video w-full">
              <iframe
                src={videoSrc}
                className="absolute inset-0 w-full h-full rounded-lg"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
} 