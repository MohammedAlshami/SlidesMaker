#!/usr/bin/env python3
"""
Test Playwright with Tailwind CSS for PDF generation
"""

import asyncio
import os
import sys
sys.path.append(os.path.dirname(__file__))

from ai_agents.presentation_generator.advanced_presentation_generator import AdvancedPresentationGenerator

async def test_playwright_tailwind():
    print("🎭 Testing Playwright with Tailwind CSS...")
    
    generator = AdvancedPresentationGenerator()
    
    # HTML with Tailwind CSS
    html_content = """
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Tailwind Test</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700&family=Playfair+Display:wght@700&display=swap');
            .playfair-display { font-family: 'Playfair Display', serif; }
            body { font-family: 'Inter', sans-serif; }
        </style>
    </head>
    <body class="bg-[#F5F5F3] h-screen w-screen flex items-center justify-center">
        <div class="relative w-full max-w-[1280px] aspect-[16/9] bg-[#F5F5F3] overflow-hidden rounded-lg flex flex-col items-center justify-center p-16">
            <!-- Image Placeholder -->
            <div class="w-64 h-48 bg-gray-200 rounded-lg overflow-hidden shadow-lg mb-8">
                <img src="https://images.unsplash.com/photo-1583119912267-cc97c911e416?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D" 
                     alt="Test image" class="w-full h-full object-cover">
            </div>
            
            <!-- Main Title -->
            <div class="text-5xl font-bold text-[#6D5D51] playfair-display text-center mb-4">
                TAILWIND CSS TEST
            </div>
            
            <!-- Subtitle -->
            <div class="text-lg text-[#6D5D51] font-inter uppercase tracking-widest">
                Beautiful PDF with Tailwind Styling
            </div>
        </div>
    </body>
    </html>
    """
    
    output_path = "test_playwright_tailwind.pdf"
    
    try:
        # Test the conversion
        result = await generator.convert_html_to_pdf(html_content, output_path)
        
        print(f"🎯 Result: {result}")
        
        if result.get('success'):
            # Check if file exists
            if os.path.exists(output_path):
                file_size = os.path.getsize(output_path)
                print(f"✅ PDF created successfully: {output_path} ({file_size} bytes)")
                print(f"🔧 Method used: {result.get('method')}")
                return True
            else:
                print(f"❌ PDF file not found")
                return False
        else:
            print(f"❌ PDF conversion failed: {result.get('error')}")
            return False
            
    except Exception as e:
        print(f"❌ Test error: {e}")
        import traceback
        print(f"   Traceback: {traceback.format_exc()}")
        return False

async def main():
    success = await test_playwright_tailwind()
    if success:
        print("\n🎉 Playwright + Tailwind CSS test SUCCESS!")
        print("📄 The PDF should now include all Tailwind styling!")
    else:
        print("\n❌ Playwright + Tailwind CSS test FAILED!")

if __name__ == "__main__":
    asyncio.run(main())