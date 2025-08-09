#!/usr/bin/env python3
"""
Advanced Presentation Generator with Playwright PDF support for Tailwind CSS
"""

import os
import json
import pymongo
import requests
import asyncio
import tempfile
from typing import Dict, List, Any
from datetime import datetime

class AdvancedPresentationGenerator:
    """Complete presentation generation system with Tailwind CSS support"""
    
    def __init__(self):
        # MongoDB connection
        self.mongo_uri = os.environ.get("MONGO_URI")
        self.db_name = os.environ.get("MONGO_DB_NAME", "SlidesAi")
        
        # Unsplash API key (hardcoded from frontend)
        self.unsplash_access_key = "YOUR_UNSPLASH_ACCESS_KEY"  # Replace with actual key
    
    def generate_slides_outline(self, topic: str, slide_count: int, research_findings: Dict) -> List[Dict]:
        """Step 1: Generate slides outline with content and image suggestions"""
        print(f"📝 [OUTLINE] Generating outline for {slide_count} slides about: {topic}")
        
        outline = []
        
        # Title slide (always first)
        outline.append({
            "slide_number": 1,
            "slide_type": "title",
            "title": topic,
            "content": f"Comprehensive overview of {topic}",
            "image_query": topic.lower().replace(" ", "+"),
            "needs_image": True
        })
        
        # Content slides based on research findings
        if research_findings and 'synthesis' in research_findings:
            key_findings = research_findings['synthesis'].get('key_findings', [])
            
            content_slides_needed = max(1, slide_count - 1)  # Exclude title, include thank you in count
            
            for i in range(content_slides_needed):
                slide_num = i + 2
                
                if i < len(key_findings):
                    finding = key_findings[i]
                    if isinstance(finding, str):
                        content_title = f"Key Insight #{i+1}"
                        content_text = finding[:300] + "..." if len(finding) > 300 else finding
                    else:
                        content_title = f"Key Point #{i+1}"
                        content_text = str(finding)[:300]
                else:
                    content_title = f"Additional Information"
                    content_text = f"Further exploration of {topic} and its practical applications."
                
                outline.append({
                    "slide_number": slide_num,
                    "slide_type": "content",
                    "title": content_title,
                    "content": content_text,
                    "image_query": f"{topic.lower().replace(' ', '+')}+concept",
                    "needs_image": True
                })
        
        # Thank you slide (always last)
        if slide_count > 1:
            outline.append({
                "slide_number": len(outline) + 1,
                "slide_type": "thank_you",
                "title": "Thank You",
                "content": f"Questions about {topic}?",
                "image_query": "thank+you+presentation",
                "needs_image": False
            })
        
        print(f"✅ [OUTLINE] Generated {len(outline)} slides outline")
        return outline
    
    def fetch_template(self, template_id: str) -> Dict:
        """Step 2: Fetch template from MongoDB"""
        try:
            print(f"🎨 [TEMPLATE] Fetching template: {template_id}")
            
            client = pymongo.MongoClient(self.mongo_uri)
            db = client[self.db_name]
            templates_collection = db.templates
            
            template = templates_collection.find_one({"_id": template_id})
            client.close()
            
            if template:
                print(f"✅ [TEMPLATE] Found: {template.get('name', 'Unknown')}")
                return template
            else:
                print(f"❌ [TEMPLATE] Not found: {template_id}")
                return None
                
        except Exception as e:
            print(f"❌ [TEMPLATE] Error: {e}")
            return None
    
    def map_slides_to_template(self, outline: List[Dict], template: Dict) -> List[Dict]:
        """Step 3: Map generated slides to template slide designs"""
        print(f"🗺️ [MAPPING] Mapping {len(outline)} slides to template designs")
        
        template_slides = template.get('slides', [])
        mapped_slides = []
        
        for slide_outline in outline:
            slide_type = slide_outline['slide_type']
            
            # Map slide types to template slide IDs
            if slide_type == 'title':
                template_slide_id = 'slide_1'
            elif slide_type == 'thank_you':
                template_slide_id = 'slide_10'
            else:
                # For content slides, use different template designs
                content_designs = ['slide_3', 'slide_4', 'slide_5', 'slide_6']
                slide_index = (slide_outline['slide_number'] - 2) % len(content_designs)
                template_slide_id = content_designs[slide_index]
            
            # Find the template slide
            template_slide = next((s for s in template_slides if s.get('slideId') == template_slide_id), 
                                template_slides[0] if template_slides else {})
            
            mapped_slide = {
                **slide_outline,
                'template_slide_id': template_slide_id,
                'template_html': template_slide.get('htmlContent', ''),
                'template_slide': template_slide
            }
            
            mapped_slides.append(mapped_slide)
            print(f"   📍 Slide {slide_outline['slide_number']} ({slide_type}) -> {template_slide_id}")
        
        print(f"✅ [MAPPING] Completed slide mapping")
        return mapped_slides
    
    def customize_template_html(self, mapped_slide: Dict) -> str:
        """Step 4: Customize template HTML with slide content"""
        template_html = mapped_slide.get('template_html', '')
        
        if not template_html:
            return self._generate_fallback_html(mapped_slide)
        
        # Replace placeholder content in template HTML
        customized_html = template_html
        
        # Replace title placeholders
        title_replacements = [
            ('MINIMALIST', mapped_slide['title'].upper()),
            ('TABLE OF CONTENTS', mapped_slide['title'].upper()),
            ('ABOUT US', mapped_slide['title'].upper()),
            ('MISSION', mapped_slide['title'].upper()),
            ('VISION', mapped_slide['title'].upper()),
            ('THANK YOU', mapped_slide['title'].upper())
        ]
        
        for old_title, new_title in title_replacements:
            if old_title in customized_html:
                customized_html = customized_html.replace(old_title, new_title)
                break
        
        # Replace content placeholders - more comprehensive replacement
        content_placeholders = [
            'Lorem ipsum dolor sit amet, consectetur adipiscing elit',
            'COMPANY PRESENTATION',
            'Cras erat nibh, sollicitudin vitae mattis quis, interdum sit amet lorem. Vestibulum ac est gravida, suscipit lacus ac, aliquam neque. Aliquam in lorem et dui tristique semper id in enim.',
            'Ut quis faucibus lorem. Nam faucibus egestas magna ut feugiat. Proin porttitor, est sit amet volutpat commodo, purus velit consectetur est, vel efficitur eros orci porta eros.',
            'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
            'Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium.',
            'At vero eos et accusamus et iusto odio dignissimos ducimus qui blanditiis praesentium voluptatum deleniti atque corrupti quos dolores et quas molestias excepturi sint occaecati cupiditate non provident.'
        ]
        
        # Replace all Lorem ipsum content with actual content
        for placeholder in content_placeholders:
            if placeholder in customized_html:
                customized_html = customized_html.replace(placeholder, mapped_slide['content'])
        
        # Also replace any remaining Lorem ipsum patterns with regex
        import re
        
        # More aggressive Lorem ipsum replacement
        lorem_patterns = [
            # Full Lorem ipsum paragraphs
            r'Cras erat nibh, sollicitudin vitae mattis quis, interdum sit amet lorem\. Vestibulum ac est gravida, suscipit lacus ac, aliquam neque\. Aliquam in lorem et dui tristique semper id in enim\.',
            r'Ut quis faucibus lorem\. Nam faucibus egestas magna ut feugiat\. Proin porttitor, est sit amet volutpat commodo, purus velit consectetur est, vel efficitur eros orci porta eros\.',
            r'Lorem ipsum dolor sit amet, consectetur adipiscing elit\..*?\.',
            r'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua\..*?\.',
            # Partial Lorem ipsum content
            r'Cras erat nibh, sollicitudin vitae mattis quis, interdum sit amet lorem\.',
            r'Vestibulum ac est gravida, suscipit lacus ac, aliquam neque\.',
            r'Aliquam in lorem et dui tristique semper id in enim\.',
            r'Ut quis faucibus lorem\.',
            r'Nam faucibus egestas magna ut feugiat\.',
            r'Proin porttitor, est sit amet volutpat commodo, purus velit consectetur est, vel efficitur eros orci porta eros\.',
            # Additional Lorem ipsum patterns
            r'Proin porttitor, est sit amet volutpat commodo, purus velit consectetur est, vel efficitur eros orci porta eros\.',
            r'vel efficitur eros orci porta eros\.',
            r'purus velit consectetur est, vel efficitur eros orci porta eros\.',
            # Any text containing "lorem" (case insensitive)
            r'[^>]*lorem[^<]*',
        ]
        
        for pattern in lorem_patterns:
            customized_html = re.sub(pattern, mapped_slide['content'], customized_html, flags=re.DOTALL | re.IGNORECASE)
        
        # Final cleanup: Replace any remaining Lorem ipsum content completely
        # This is a more aggressive approach to ensure clean content
        import re
        
        # Find all paragraph tags and replace their content
        p_pattern = r'<p[^>]*>(.*?)</p>'
        
        def replace_p_content(match):
            p_tag = match.group(0)
            p_content = match.group(1)
            
            # If this paragraph contains Lorem ipsum content, replace it entirely
            lorem_indicators = [
                'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit',
                'cras', 'erat', 'nibh', 'sollicitudin', 'vitae', 'mattis', 'quis', 'interdum',
                'vestibulum', 'gravida', 'suscipit', 'lacus', 'aliquam', 'neque',
                'ut', 'quis', 'faucibus', 'nam', 'faucibus', 'egestas', 'magna', 'feugiat',
                'proin', 'porttitor', 'volutpat', 'commodo', 'purus', 'velit', 'efficitur', 'eros'
            ]
            
            has_lorem = any(indicator in p_content.lower() for indicator in lorem_indicators)
            
            if has_lorem:
                # Replace the entire paragraph content with the actual content
                return p_tag.replace(p_content, mapped_slide['content'])
            else:
                return p_tag
        
        # Apply the paragraph replacement
        customized_html = re.sub(p_pattern, replace_p_content, customized_html, flags=re.DOTALL | re.IGNORECASE)
        
        # Replace images with relevant ones if needed
        if mapped_slide.get('needs_image', False) and mapped_slide.get('image_query'):
            # Replace placeholder images with relevant ones
            image_url = self._get_relevant_image(mapped_slide['image_query'])
            if image_url:
                # Replace placeholder image URLs
                placeholder_images = [
                    'https://images.unsplash.com/photo-',
                    'placeholder-image',
                    'default-image'
                ]
                
                for placeholder in placeholder_images:
                    if placeholder in customized_html:
                        customized_html = customized_html.replace(placeholder, image_url)
                        break
        
        return customized_html
    
    def _get_relevant_image(self, query: str) -> str:
        """Get relevant image from Unsplash based on query"""
        try:
            # For now, return a placeholder - you can implement actual Unsplash API call here
            # This would require the actual Unsplash API key
            return f"https://images.unsplash.com/photo-{hash(query) % 1000000}?w=800&h=600&fit=crop&crop=center"
        except Exception as e:
            print(f"⚠️ [IMAGE] Failed to get image for query '{query}': {e}")
            return None
    
    def _generate_fallback_html(self, mapped_slide: Dict) -> str:
        """Generate fallback HTML if template is missing"""
        return f"""
<div class="flex items-center justify-center bg-gray-100 h-screen w-screen">
    <div class="bg-white p-16 rounded-lg shadow-lg max-w-4xl">
        <h1 class="text-4xl font-bold text-gray-800 mb-8">{mapped_slide['title']}</h1>
        <p class="text-lg text-gray-600">{mapped_slide['content']}</p>
    </div>
</div>
"""
    
    def generate_combined_presentation_html(self, mapped_slides: List[Dict], presentation_title: str) -> str:
        """Step 5: Generate combined scrollable presentation HTML with Tailwind (no extra styling)"""
        print(f"🌐 [HTML] Generating combined presentation HTML")
        
        presentation_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{presentation_title}</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body>
    <!-- Presentation Container -->
    <div>
"""
        
        # Add each slide as a section
        for slide in mapped_slides:
            slide_html = self.customize_template_html(slide)
            
            presentation_html += f"""
        <!-- Slide {slide['slide_number']} -->
        <section id="slide-{slide['slide_number']}" class="min-h-screen">
            {slide_html}
        </section>
"""
        
        # Close presentation container
        presentation_html += """
    </div>
</body>
</html>"""
        
        print(f"✅ [HTML] Combined presentation generated")
        return presentation_html
    
    def generate_individual_slide_htmls(self, mapped_slides: List[Dict]) -> Dict[str, str]:
        """Generate individual HTML files for each slide"""
        print(f"📄 [HTML] Generating individual slide HTMLs")
        
        individual_slides = {}
        
        for slide in mapped_slides:
            slide_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Slide {slide['slide_number']}</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body>
    {self.customize_template_html(slide)}
</body>
</html>"""
            
            individual_slides[f"slide_{slide['slide_number']}"] = slide_html
        
        print(f"✅ [HTML] Generated {len(individual_slides)} individual slides")
        return individual_slides
    
    async def convert_html_to_pdf(self, html_content: str, output_path: str) -> Dict[str, Any]:
        """Convert HTML presentation to PDF using Playwright (supports Tailwind CSS, headless)"""
        try:
            print(f"📄 [PDF] Converting HTML to PDF using Playwright (headless)...")
            
            # Try Playwright first (best for Tailwind CSS support)
            try:
                print(f"🔍 [PDF] Attempting to import Playwright...")
                from playwright.async_api import async_playwright
                print(f"✅ [PDF] Playwright imported successfully")
                
                async with async_playwright() as p:
                    # Launch browser in headless mode (Linux-friendly)
                    browser = await p.chromium.launch(
                        headless=True,  # Essential for Linux servers
                        args=[
                            '--no-sandbox',  # Required for Linux containers
                            '--disable-setuid-sandbox',  # Security for Linux
                            '--disable-dev-shm-usage',  # Memory optimization
                            '--disable-gpu',  # No GPU in headless
                            '--disable-web-security',  # Allow external resources
                            '--allow-running-insecure-content'
                        ]
                    )
                    
                    page = await browser.new_page()
                    
                    # Set viewport for consistent rendering
                    await page.set_viewport_size({"width": 1280, "height": 720})
                    
                    # Set content and wait for Tailwind to load
                    await page.set_content(html_content, wait_until='networkidle')
                    
                    # Wait a bit more for fonts and Tailwind to fully render
                    await page.wait_for_timeout(2000)
                    
                    # Generate PDF with presentation-friendly settings
                    await page.pdf(
                        path=output_path,
                        format='A4',
                        landscape=True,  # Better for presentations
                        print_background=True,  # Include background colors/images
                        margin={
                            'top': '0.5in',
                            'bottom': '0.5in',
                            'left': '0.5in',
                            'right': '0.5in'
                        },
                        prefer_css_page_size=False,
                        display_header_footer=False
                    )
                    
                    await browser.close()
                    
                print(f"✅ [PDF] Successfully created PDF using Playwright with Tailwind CSS")
                return {"success": True, "method": "playwright-headless", "path": output_path}
                
            except ImportError:
                print(f"❌ [PDF] Playwright not available, falling back to xhtml2pdf...")
                
                # Fallback to xhtml2pdf
                try:
                    from xhtml2pdf import pisa
                    print(f"🔄 [PDF] Using xhtml2pdf fallback (no Tailwind support)...")
                    
                    # Remove Tailwind and add basic styles
                    html_clean = html_content.replace(
                        '<script src="https://cdn.tailwindcss.com"></script>',
                        '''<style>
                            /* Basic PDF-compatible styles */
                            body { font-family: Arial, sans-serif; margin: 0; padding: 0; }
                            .bg-gray-100, .bg-gray-50 { background-color: #f5f5f5; }
                            .bg-white { background-color: white; }
                            .text-xl { font-size: 1.25rem; }
                            .text-lg { font-size: 1.125rem; }
                            .text-4xl { font-size: 2.25rem; }
                            .text-5xl { font-size: 3rem; }
                            .font-bold { font-weight: bold; }
                            .text-center { text-align: center; }
                            .p-4, .p-8, .p-16 { padding: 1rem; }
                            .mb-4 { margin-bottom: 1rem; }
                            .mb-8 { margin-bottom: 2rem; }
                            .flex { display: flex; }
                            .items-center { align-items: center; }
                            .justify-center { justify-content: center; }
                            .min-h-screen { min-height: 100vh; }
                            .shadow-lg { box-shadow: 0 10px 15px rgba(0, 0, 0, 0.1); }
                            .rounded-lg { border-radius: 0.5rem; }
                        </style>'''
                    )
                    
                    with open(output_path, "w+b") as pdf_file:
                        pisa_status = pisa.CreatePDF(html_clean, dest=pdf_file, encoding='utf-8')
                        
                        if not pisa_status.err:
                            print(f"✅ [PDF] Created PDF using xhtml2pdf fallback")
                            return {"success": True, "method": "xhtml2pdf-fallback", "path": output_path}
                        else:
                            return {"success": False, "error": f"xhtml2pdf errors: {pisa_status.err}"}
                
                except Exception as fallback_error:
                    print(f"❌ [PDF] Fallback also failed: {fallback_error}")
                    return {"success": False, "error": f"Both Playwright and xhtml2pdf failed: {str(fallback_error)}"}
                
            except Exception as playwright_error:
                print(f"❌ [PDF] Playwright error: {playwright_error}")
                return {"success": False, "error": f"Playwright conversion failed: {str(playwright_error)}"}
                
        except Exception as e:
            print(f"❌ [PDF] Error during conversion: {e}")
            import traceback
            print(f"❌ [PDF] Traceback: {traceback.format_exc()}")
            return {"success": False, "error": str(e)}
    
    async def generate_complete_presentation(self, topic: str, slide_count: int, template_id: str, research_findings: Dict, output_dir: str = None) -> Dict:
        """Main method: Generate complete presentation following the flow"""
        try:
            print(f"🚀 [ADVANCED] Starting complete presentation generation")
            
            # Step 1: Generate slides outline
            outline = self.generate_slides_outline(topic, slide_count, research_findings)
            
            # Step 2: Fetch template
            template = self.fetch_template(template_id)
            if not template:
                return {"error": "Template not found"}
            
            # Step 3: Map slides to template
            mapped_slides = self.map_slides_to_template(outline, template)
            
            # Step 4 & 5: Generate HTML files
            combined_html = self.generate_combined_presentation_html(mapped_slides, topic)
            individual_slides = self.generate_individual_slide_htmls(mapped_slides)
            
            result = {
                "success": True,
                "presentation_title": topic,
                "slides_count": len(mapped_slides),
                "template_used": template_id,
                "outline": outline,
                "mapped_slides": mapped_slides,
                "combined_presentation": combined_html,
                "individual_slides": individual_slides,
                "pdf_conversion": None  # Will be populated if PDF conversion succeeds
            }
            
            # Step 6: Convert HTML to PDF using Playwright (with Tailwind support)
            if output_dir:
                pdf_filename = f"{topic.replace(' ', '_').lower()}_presentation.pdf"
                pdf_path = os.path.join(output_dir, pdf_filename)
                
                print(f"📄 [ADVANCED] Converting presentation to PDF: {pdf_filename}")
                pdf_result = await self.convert_html_to_pdf(combined_html, pdf_path)
                
                result["pdf_conversion"] = pdf_result
                
                if pdf_result.get("success"):
                    print(f"✅ [ADVANCED] PDF generated successfully: {pdf_path}")
                    result["pdf_path"] = pdf_path
                    result["pdf_filename"] = pdf_filename
                else:
                    print(f"⚠️ [ADVANCED] PDF conversion failed: {pdf_result.get('error', 'Unknown error')}")
            else:
                print(f"🔄 [ADVANCED] Skipping PDF conversion (no output directory specified)")
            
            print(f"🎉 [ADVANCED] Complete presentation generated successfully!")
            return result
            
        except Exception as e:
            print(f"❌ [ADVANCED] Error: {e}")
            import traceback
            print(f"   Traceback: {traceback.format_exc()}")
            return {"error": str(e)}