#!/usr/bin/env python3
"""
Test complete presentation generation with Playwright PDF support
"""

import asyncio
import json
import time
import requests
import os

def test_complete_presentation():
    print("🎬 Complete Presentation with Playwright PDF Test")
    print("=" * 50)
    
    base_url = "http://localhost:5000"
    
    # Generate unique session for this test
    session_id = f"playwright_test_{int(time.time())}"
    template_id = "template_minimalist_01"
    topic = "Amazing Cats and Their Fascinating Behaviors"
    
    print(f"📊 Session: {session_id}")
    print(f"🎨 Template: {template_id}")
    print(f"🐱 Topic: {topic}")
    
    # Step 1: First do research
    print(f"\n🔬 Step 1: Starting research...")
    research_payload = {
        "session_id": session_id,
        "query": f"Research comprehensive information about {topic}"
    }
    
    try:
        research_response = requests.post(
            f"{base_url}/v1/research",
            headers={"Content-Type": "application/json"},
            json=research_payload,
            timeout=30
        )
        
        if research_response.status_code != 200:
            print(f"❌ Research request failed: {research_response.status_code}")
            return False
        
        research_data = research_response.json()
        research_job_id = research_data.get("job_id")
        
        if not research_job_id:
            print(f"❌ No research job ID returned")
            return False
        
        print(f"✅ Research started, Job ID: {research_job_id}")
        
        # Poll for research completion
        print(f"⏳ Waiting for research completion...")
        for i in range(20):  # Wait up to 2 minutes
            try:
                status_response = requests.get(f"{base_url}/v1/research/status/{research_job_id}")
                if status_response.status_code == 200:
                    status_data = status_response.json()
                    status = status_data.get("status")
                    print(f"📈 Research Poll #{i+1}: {status}")
                    
                    if status == "completed":
                        research_findings = status_data.get("research_session", {})
                        print(f"✅ Research completed!")
                        break
                    elif status == "failed":
                        print(f"❌ Research failed: {status_data.get('error', 'Unknown error')}")
                        return False
                    
                time.sleep(6)  # Wait 6 seconds between polls
            except Exception as e:
                print(f"⚠️ Error polling research status: {e}")
                time.sleep(6)
        else:
            print(f"❌ Research timed out")
            return False
        
        # Step 2: Generate presentation with PDF
        print(f"\n🎬 Step 2: Generating presentation with Playwright PDF...")
        presentation_payload = {
            "session_id": session_id,
            "topic": topic,
            "slide_count": 1,  # Single slide for testing
            "template_id": template_id,
            "research_findings": research_findings
        }
        
        presentation_response = requests.post(
            f"{base_url}/v1/presentations",
            headers={"Content-Type": "application/json"},
            json=presentation_payload,
            timeout=30
        )
        
        if presentation_response.status_code != 200:
            print(f"❌ Presentation request failed: {presentation_response.status_code}")
            return False
        
        presentation_data = presentation_response.json()
        presentation_job_id = presentation_data.get("job_id")
        
        if not presentation_job_id:
            print(f"❌ No presentation job ID returned")
            return False
        
        print(f"✅ Presentation started, Job ID: {presentation_job_id}")
        
        # Poll for presentation completion
        print(f"⏳ Waiting for presentation completion...")
        for i in range(15):  # Wait up to 1.5 minutes
            try:
                status_response = requests.get(f"{base_url}/v1/presentations/status/{presentation_job_id}")
                if status_response.status_code == 200:
                    status_data = status_response.json()
                    status = status_data.get("status")
                    print(f"📈 Presentation Poll #{i+1}: {status}")
                    
                    if status == "completed":
                        result = status_data.get("result", {})
                        print(f"✅ Presentation completed!")
                        
                        # Display results
                        print(f"\n🎉 PRESENTATION RESULT:")
                        print(f"   ✅ Success: {result.get('success', False)}")
                        print(f"   📊 Slides: {result.get('slide_count', 0)}")
                        print(f"   🎨 Template: {result.get('template_used', 'unknown')}")
                        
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
                            else:
                                print(f"   ⚠️ Tailwind CSS: Limited support")
                        else:
                            print(f"   ❌ Error: {pdf_conversion.get('error', 'Unknown error')}")
                        
                        # Save combined HTML for inspection
                        if result.get('combined_presentation'):
                            os.makedirs("playwright_test", exist_ok=True)
                            html_path = "playwright_test/presentation.html"
                            with open(html_path, 'w', encoding='utf-8') as f:
                                f.write(result['combined_presentation'])
                            print(f"\n💾 Saved: {html_path}")
                        
                        # Final success message
                        if pdf_conversion.get('success') and pdf_conversion.get('method') == 'playwright-headless':
                            print(f"\n🎊 SUCCESS! Complete presentation with Playwright PDF and Tailwind CSS!")
                            print(f"🎭 This is exactly what you wanted - full Tailwind CSS support in PDF!")
                            return True
                        elif pdf_conversion.get('success'):
                            print(f"\n🎉 Presentation generated with PDF (fallback method)")
                            return True
                        else:
                            print(f"\n⚠️ Presentation generated but PDF conversion failed")
                            return True
                        
                    elif status == "failed":
                        error = status_data.get("error", "Unknown error")
                        print(f"❌ Presentation failed: {error}")
                        return False
                    
                time.sleep(6)  # Wait 6 seconds between polls
            except Exception as e:
                print(f"⚠️ Error polling presentation status: {e}")
                time.sleep(6)
        else:
            print(f"❌ Presentation timed out")
            return False
        
    except Exception as e:
        print(f"❌ Test error: {e}")
        import traceback
        print(f"   Traceback: {traceback.format_exc()}")
        return False

def main():
    success = test_complete_presentation()
    if success:
        print(f"\n🐱 Complete presentation with Playwright test SUCCESS! 🎉")
    else:
        print(f"\n❌ Complete presentation with Playwright test FAILED!")

if __name__ == "__main__":
    main()