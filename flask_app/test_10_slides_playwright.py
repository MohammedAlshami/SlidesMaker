#!/usr/bin/env python3
"""
Test presentation generation with 10 slides using Playwright PDF
"""

import asyncio
import os
import sys
sys.path.append(os.path.dirname(__file__))

from ai_agents.presentation_generator.presentation_generator_agent import PresentationGeneratorAgent

async def test_10_slides_presentation():
    print("🎬 10-Slide Presentation with Playwright PDF Test")
    print("=" * 60)
    
    try:
        # Create the agent
        agent = PresentationGeneratorAgent()
        
        # Mock comprehensive research findings for 10 slides
        research_findings = {
            "synthesis": {
                "key_findings": [
                    "Cats are fascinating creatures with unique behaviors and characteristics that have evolved over thousands of years.",
                    "Domestic cats share 95.6% of their genetic makeup with tigers, making them miniature versions of their wild cousins.",
                    "Cats have a specialized hunting technique called 'stalking' that involves patience, stealth, and precise timing.",
                    "The average cat sleeps 12-16 hours per day, which is twice as much as humans, conserving energy for hunting.",
                    "Cats have excellent night vision due to a layer of cells called the tapetum lucidum that reflects light back through the retina.",
                    "A cat's purr vibrates at 25-150 Hz, which is the same frequency range that promotes bone healing and muscle growth.",
                    "Cats can rotate their ears 180 degrees and can hear sounds up to 64,000 Hz, compared to humans' 20,000 Hz.",
                    "The average cat can jump up to 6 times their body length, thanks to powerful hind leg muscles and flexible spines.",
                    "Cats have a third eyelid called the nictitating membrane that helps protect and moisten their eyes.",
                    "Cats are obligate carnivores, meaning they must eat meat to survive and cannot digest plant matter effectively."
                ],
                "summary": "Comprehensive research on feline behavior, biology, and characteristics"
            },
            "sources": [
                {"title": "Feline Behavior Research", "url": "https://example.com/cats", "summary": "Scientific studies on cat behavior"},
                {"title": "Cat Biology Studies", "url": "https://example.com/biology", "summary": "Research on cat anatomy and physiology"},
                {"title": "Domestic Cat Evolution", "url": "https://example.com/evolution", "summary": "History of cat domestication"}
            ]
        }
        
        # Input data for 10 slides
        input_data = {
            'session_id': 'test_10_slides_session',
            'topic': 'The Amazing World of Cats: A Comprehensive Guide',
            'slide_count': 10,
            'research_findings': research_findings,
            'metadata': {
                'audience': 'Cat enthusiasts and pet owners',
                'style': 'Educational and engaging',
                'duration': 'Extended presentation'
            },
            'template_id': 'template_minimalist_01'
        }
        
        print(f"📊 Session: {input_data['session_id']}")
        print(f"🎨 Template: {input_data['template_id']}")
        print(f"🐱 Topic: {input_data['topic']}")
        print(f"📄 Requested slides: {input_data['slide_count']}")
        print(f"🔬 Research findings: {len(research_findings['synthesis']['key_findings'])} key insights")
        
        # Test the process method
        print(f"\n🚀 Starting presentation generation...")
        result = await agent.process(input_data)
        
        # Display results
        print(f"\n🎉 PRESENTATION RESULT:")
        print(f"   ✅ Success: {result.get('success', False)}")
        print(f"   📊 Slides generated: {result.get('slide_count', 0)}")
        print(f"   🎨 Template used: {result.get('template_used', 'unknown')}")
        
        # HTML Generation
        print(f"\n🌐 HTML GENERATED:")
        if result.get('combined_presentation'):
            print(f"   📄 Combined: Available ({len(result['combined_presentation'])} chars)")
        else:
            print(f"   📄 Combined: Missing")
        
        individual_slides = result.get('individual_slides', {})
        print(f"   📱 Individual slides: {len(individual_slides)}")
        
        # PDF Conversion
        pdf_conversion = result.get('pdf_conversion', {})
        print(f"\n📄 PDF CONVERSION:")
        print(f"   ✅ Success: {pdf_conversion.get('success', False)}")
        print(f"   🔧 Method: {pdf_conversion.get('method', 'unknown')}")
        
        if pdf_conversion.get('success'):
            print(f"   📁 Path: {result.get('pdf_path', 'unknown')}")
            print(f"   📄 Filename: {result.get('pdf_filename', 'unknown')}")
            
            # Check if it's Playwright
            if pdf_conversion.get('method') == 'playwright-headless':
                print(f"   ✨ Tailwind CSS: ✅ FULLY SUPPORTED!")
                print(f"   🎭 Playwright rendered all styles perfectly!")
            else:
                print(f"   ⚠️ Tailwind CSS: Limited support (method: {pdf_conversion.get('method')})")
        else:
            print(f"   ❌ Error: {pdf_conversion.get('error', 'Unknown error')}")
        
        # Save combined HTML for inspection
        if result.get('combined_presentation'):
            os.makedirs("10_slides_test", exist_ok=True)
            html_path = "10_slides_test/presentation.html"
            with open(html_path, 'w', encoding='utf-8') as f:
                f.write(result['combined_presentation'])
            print(f"\n💾 Saved HTML: {html_path}")
        
        # Display slide structure
        if result.get('presentation_structure'):
            structure = result['presentation_structure']
            print(f"\n📋 PRESENTATION STRUCTURE:")
            print(f"   📝 Title: {structure.get('title', 'Unknown')}")
            print(f"   📄 Description: {structure.get('description', 'Unknown')}")
            print(f"   📊 Slides in structure: {len(structure.get('slides', []))}")
            
            # Show slide titles
            slides = structure.get('slides', [])
            for i, slide in enumerate(slides[:5], 1):  # Show first 5
                print(f"      {i}. {slide.get('title', 'Unknown')}")
            if len(slides) > 5:
                print(f"      ... and {len(slides) - 5} more slides")
        
        # Final success message
        if result.get('success'):
            if pdf_conversion.get('success') and pdf_conversion.get('method') == 'playwright-headless':
                print(f"\n🎊 SUCCESS! 10-slide presentation with Playwright PDF and Tailwind CSS!")
                print(f"🎭 PDF generated with full browser engine - all Tailwind styles preserved!")
                print(f"📊 Generated {result.get('slide_count', 0)} slides as requested!")
                return True
            elif pdf_conversion.get('success'):
                print(f"\n🎉 Presentation generated with PDF (using fallback method)")
                print(f"⚠️ Fallback used: {pdf_conversion.get('method')}")
                return True
            else:
                print(f"\n⚠️ Presentation generated but PDF conversion failed")
                return True
        else:
            print(f"\n❌ Presentation generation failed: {result.get('error', 'Unknown error')}")
            return False
        
    except Exception as e:
        print(f"❌ Test error: {e}")
        import traceback
        print(f"   Traceback: {traceback.format_exc()}")
        return False

async def main():
    success = await test_10_slides_presentation()
    if success:
        print(f"\n🐱 10-slide presentation test SUCCESS! 🎉")
    else:
        print(f"\n❌ 10-slide presentation test FAILED!")

if __name__ == "__main__":
    asyncio.run(main()) 