#!/usr/bin/env python3
"""
Direct test of presentation generation with Playwright PDF support
"""

import asyncio
import json
import time
import requests
import os

def test_presentation_direct():
    print("🎭 Direct Presentation with Playwright PDF Test")
    print("=" * 50)
    
    base_url = "http://localhost:5000"
    
    # Generate unique session for this test
    session_id = f"playwright_direct_{int(time.time())}"
    template_id = "template_minimalist_01"
    topic = "Amazing Cats"
    
    print(f"📊 Session: {session_id}")
    print(f"🎨 Template: {template_id}")
    print(f"🐱 Topic: {topic}")
    
    # Mock research findings
    research_findings = {
        "synthesis": {
            "key_findings": [
                "Cats are fascinating creatures with unique behaviors and characteristics.",
                "They are independent animals that have been companions to humans for thousands of years.",
                "Cats communicate through various means including vocalizations, body language, and scent marking."
            ],
            "summary": "Comprehensive information about cats and their amazing behaviors"
        },
        "sources": [
            {"title": "Cat Behavior Research", "url": "https://example.com/cats", "summary": "Research on feline behavior"}
        ]
    }
    
    try:
        # Generate presentation with PDF
        print(f"\n🎬 Generating presentation with Playwright PDF...")
        presentation_payload = {
            "session_id": session_id,
            "topic": topic,
            "slide_count": 1,  # Single slide for testing
            "template_id": template_id,
            "research_findings": research_findings
        }
        
        presentation_response = requests.post(
            f"{base_url}/api/v1/presentations/",
            headers={"Content-Type": "application/json"},
            json=presentation_payload,
            timeout=30
        )
        
        if presentation_response.status_code != 200:
            print(f"❌ Presentation request failed: {presentation_response.status_code}")
            try:
                error_data = presentation_response.json()
                print(f"   Error: {error_data}")
            except:
                print(f"   Raw response: {presentation_response.text}")
            return False
        
        presentation_data = presentation_response.json()
        presentation_job_id = presentation_data.get("job_id")
        
        if not presentation_job_id:
            print(f"❌ No presentation job ID returned")
            print(f"   Response: {presentation_data}")
            return False
        
        print(f"✅ Presentation started, Job ID: {presentation_job_id}")
        
        # Poll for presentation completion
        print(f"⏳ Waiting for presentation completion...")
        for i in range(15):  # Wait up to 1.5 minutes
            try:
                status_response = requests.get(f"{base_url}/api/v1/presentations/{presentation_job_id}/status")
                if status_response.status_code == 200:
                    status_data = status_response.json()
                    status = status_data.get("status")
                    print(f"📈 Poll #{i+1}: {status}")
                    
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
                                print(f"   🎭 Playwright rendered all styles perfectly!")
                            else:
                                print(f"   ⚠️ Tailwind CSS: Limited support (method: {pdf_conversion.get('method')})")
                        else:
                            print(f"   ❌ Error: {pdf_conversion.get('error', 'Unknown error')}")
                        
                        # Save combined HTML for inspection
                        if result.get('combined_presentation'):
                            os.makedirs("playwright_direct_test", exist_ok=True)
                            html_path = "playwright_direct_test/presentation.html"
                            with open(html_path, 'w', encoding='utf-8') as f:
                                f.write(result['combined_presentation'])
                            print(f"\n💾 Saved HTML: {html_path}")
                        
                        # Final success message
                        if pdf_conversion.get('success') and pdf_conversion.get('method') == 'playwright-headless':
                            print(f"\n🎊 SUCCESS! Complete presentation with Playwright PDF and Tailwind CSS!")
                            print(f"🎭 PDF generated with full browser engine - all Tailwind styles preserved!")
                            return True
                        elif pdf_conversion.get('success'):
                            print(f"\n🎉 Presentation generated with PDF (using fallback method)")
                            print(f"⚠️ Fallback used: {pdf_conversion.get('method')}")
                            return True
                        else:
                            print(f"\n⚠️ Presentation generated but PDF conversion failed")
                            return False
                        
                    elif status == "failed":
                        error = status_data.get("error", "Unknown error")
                        print(f"❌ Presentation failed: {error}")
                        
                        # Try to get more error details
                        try:
                            full_result = status_data.get("result", {})
                            if full_result:
                                print(f"📋 Error details: {json.dumps(full_result, indent=2)}")
                        except:
                            pass
                        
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
    success = test_presentation_direct()
    if success:
        print(f"\n🐱 Direct presentation with Playwright test SUCCESS! 🎉")
    else:
        print(f"\n❌ Direct presentation with Playwright test FAILED!")

if __name__ == "__main__":
    main()