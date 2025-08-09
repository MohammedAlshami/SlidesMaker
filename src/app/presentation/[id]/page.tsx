'use client';

import { useEffect, useState } from 'react';
import { notFound } from 'next/navigation';

interface PresentationPageProps {
  params: {
    id: string;
  };
}

export default function PresentationPage({ params }: PresentationPageProps) {
  const [presentation, setPresentation] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const fetchPresentation = async () => {
      try {
        const response = await fetch(`/api/presentation/${params.id}`);
        if (response.ok) {
          const data = await response.json();
          setPresentation(data);
        } else {
          setError(true);
        }
      } catch (err) {
        console.error('Error fetching presentation:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchPresentation();
  }, [params.id]);

  const handleDownloadPptx = async () => {
    try {
      setDownloading(true);
      console.log('📥 Starting PPTX download...');
      
      // Get the auth token from localStorage
      const token = localStorage.getItem('sb-hejmgfqamugwnvapisjn-auth-token');
      let authHeader = '';
      
      if (token) {
        try {
          const tokenData = JSON.parse(token);
          if (tokenData.access_token) {
            authHeader = `Bearer ${tokenData.access_token}`;
          }
        } catch (e) {
          console.warn('Could not parse auth token:', e);
        }
      }
      
      const response = await fetch(`/api/presentation/${params.id}/download`, {
        headers: {
          'Authorization': authHeader
        }
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Download failed');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${presentation.title.replace(/[^a-zA-Z0-9]/g, '_')}.pptx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      console.log('✅ PPTX download completed');
    } catch (error) {
      console.error('❌ Download error:', error);
      alert(`Download failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        fontFamily: 'system-ui, sans-serif'
      }}>
        Loading presentation...
      </div>
    );
  }

  if (error || !presentation) {
    notFound();
  }

  return (
    <div style={{ 
      minHeight: '100vh',
      position: 'relative'
    }}>
      {/* Download Button - Top Right Corner */}
      <div style={{
        position: 'fixed',
        top: '20px',
        right: '20px',
        zIndex: 1000,
        display: 'flex',
        gap: '10px'
      }}>
        <button
          onClick={handleDownloadPptx}
          disabled={downloading}
          style={{
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            padding: '10px 16px',
            fontSize: '14px',
            fontWeight: '500',
            cursor: downloading ? 'not-allowed' : 'pointer',
            opacity: downloading ? 0.6 : 1,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}
        >
          {downloading ? (
            <>
              <svg style={{ width: '16px', height: '16px' }} viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="31.416" strokeDashoffset="31.416">
                  <animate attributeName="stroke-dasharray" dur="2s" values="0 31.416;15.708 15.708;0 31.416" repeatCount="indefinite"/>
                  <animate attributeName="stroke-dashoffset" dur="2s" values="0;-15.708;-31.416" repeatCount="indefinite"/>
                </circle>
              </svg>
              Generating...
            </>
          ) : (
            <>
              <svg style={{ width: '16px', height: '16px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download PPTX
            </>
          )}
        </button>
      </div>
    
      {presentation.slides && presentation.slides.map((slide: any, index: number) => {
        // Strip markdown code block syntax from HTML content
        const cleanHtml = slide.htmlContent
          .replace(/^```html\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();

        return (
          <div key={slide.slideId} >
            <iframe
              srcDoc={cleanHtml}
              style={{
                width: '100%',
                height: '100vh',
                border: 'none',
                overflow: 'hidden',
              }}
              scrolling="no"
              title={`Slide ${index + 1}: ${slide.title}`}
            />
          </div>
        );
      })}
    </div>
  );
}