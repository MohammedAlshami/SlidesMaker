import json
import logging
from typing import Dict, Any, List
from datetime import datetime
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from pydantic import BaseModel, Field
from ..base_agent import BaseAgent
from flask import current_app
from .agent_prompt import PRESENTATION_STRUCTURE_PROMPT

class PresentationSlide(BaseModel):
    slide_id: str = Field(description="Unique identifier for the slide")
    title: str = Field(description="Slide title")
    content: str = Field(description="Slide content with key points")
    order: int = Field(description="Slide order")
    template_id: str = Field(description="Template ID to use for this slide")
    slide_type: str = Field(description="Type of slide (title, content, outline, thank-you, two-column)")

class PresentationStructure(BaseModel):
    title: str = Field(description="Presentation title")
    description: str = Field(description="Brief description of the presentation")
    slides: List[PresentationSlide] = Field(description="List of slides")
    metadata: Dict[str, Any] = Field(description="Presentation metadata")

class PresentationGeneratorAgent(BaseAgent):
    """AI agent responsible for generating presentation structures using LangChain"""
    
    def __init__(self):
        super().__init__("presentation_generator")
        # Use hardcoded OpenAI API key from Flask app config
        openai_api_key = current_app.config.get('OPENAI_API_KEY') if current_app else None
        if not openai_api_key:
            # Fallback to environment variable if not in app context
            import os
            openai_api_key = os.environ.get('OPENAI_API_KEY')
        if not openai_api_key:
            raise ValueError('OPENAI_API_KEY is not configured')
        
        self.model = ChatOpenAI(
            model="gpt-4o-mini",
            temperature=0.3,
            max_tokens=2000,
            openai_api_key=openai_api_key
        )
        self.structure_parser = JsonOutputParser(pydantic_object=PresentationStructure)
    
    async def process(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Process presentation generation request and return structure with HTML and PDF"""
        try:
            # Validate input
            required_fields = ['session_id', 'topic', 'slide_count', 'research_findings']
            if not self.validate_input(required_fields, input_data):
                return {'error': 'Missing required fields'}
            
            session_id = input_data['session_id']
            topic = input_data['topic']
            slide_count = input_data['slide_count']
            research_findings = input_data['research_findings']
            metadata = input_data.get('metadata', {})
            template_id = input_data.get('template_id', 'template_minimalist_01')
            
            self.log_info(f"Generating presentation for session {session_id}, topic: {topic}, slides: {slide_count}")
            
            # Generate presentation structure using LangChain
            structure = await self._generate_presentation_structure(
                topic, slide_count, research_findings, metadata, template_id
            )
            
            # Ensure structure is properly converted
            if isinstance(structure, dict):
                structure = PresentationStructure.model_validate(structure)
            
            self.log_info(f"Presentation structure generated for session {session_id}: {len(structure.slides)} slides")
            
            # Generate HTML files and PDF using advanced generator
            html_result = await self._generate_advanced_html_files(
                structure, template_id, research_findings, topic
            )
            
            if html_result.get('error'):
                return {
                    'error': html_result['error'],
                    'success': False,
                    'status': 'error'
                }
            
            # Combine results
            result = {
                'success': True,
                'session_id': session_id,
                'status': 'completed',
                'presentation_structure': structure.model_dump(),
                'slide_count': len(structure.slides),
                'template_used': template_id,
                # HTML results
                'combined_presentation': html_result.get('combined_presentation', ''),
                'individual_slides': html_result.get('individual_slides', {}),
                'slides_count': html_result.get('slides_count', 0),
                # PDF results
                'pdf_conversion': html_result.get('pdf_conversion', {}),
                'output_directory': html_result.get('output_directory', '')
            }
            
            # Include PDF details if successful
            if html_result.get('pdf_path'):
                result['pdf_path'] = html_result['pdf_path']
                result['pdf_filename'] = html_result['pdf_filename']
            
            self.log_info(f"Complete presentation generated for session {session_id}")
            return result
            
        except Exception as e:
            self.log_error("Error processing presentation generation request", error=e)
            return {
                'error': 'Failed to process presentation generation request',
                'success': False,
                'status': 'error'
            }
    
    async def _generate_presentation_structure(
        self, topic: str, slide_count: int, research_findings: str, metadata: Dict, template_id: str = "template_minimalist_01"
    ) -> PresentationStructure:
        """Generate presentation structure using LangChain"""
        try:
            prompt = ChatPromptTemplate.from_template(PRESENTATION_STRUCTURE_PROMPT)
            
            chain = prompt | self.model | self.structure_parser
            
            result = await chain.ainvoke({
                "topic": topic,
                "slide_count": slide_count,
                "research_findings": research_findings,
                "audience": metadata.get('audience', 'General'),
                "style": metadata.get('style', 'Professional'),
                "duration": metadata.get('duration', 'Standard'),
                "template_id": template_id
            })
            
            # Handle LangChain output (could be dict or PresentationStructure)
            if isinstance(result, dict):
                print(f"🎨 [PRESENTATION GENERATOR] Converting dict to PresentationStructure")
                structure = PresentationStructure.model_validate(result)
                print(f"🎨 [PRESENTATION GENERATOR] Successfully created PresentationStructure with {len(structure.slides)} slides")
                return structure
            elif isinstance(result, PresentationStructure):
                print(f"🎨 [PRESENTATION GENERATOR] Already PresentationStructure with {len(result.slides)} slides")
                return result
            else:
                print(f"🎨 [PRESENTATION GENERATOR] Unexpected result type: {type(result)}, converting to PresentationStructure")
                structure = PresentationStructure.model_validate(result)
                return structure
            
        except Exception as e:
            self.log_error("Error generating presentation structure", error=e)
            # Return fallback structure
            return PresentationStructure(
                title=topic,
                description=f"Presentation about {topic}",
                slides=[
                    PresentationSlide(
                        slide_id="slide_1",
                        title=topic,
                        content=f"Introduction to {topic}",
                        order=1,
                        template_id="title-1",
                        slide_type="title"
                    )
                ],
                metadata={
                    'topic': topic,
                    'audience': metadata.get('audience', 'General'),
                    'duration': metadata.get('duration', 'Standard'),
                    'style': metadata.get('style', 'Professional')
                }
            )
    
    async def _generate_advanced_html_files(self, presentation_structure, template_id, research_findings, topic):
        """Generate HTML files using the advanced generator with Playwright PDF support"""
        try:
            print(f"🚀 [PRESENTATION GENERATOR] Using advanced HTML generation with Playwright PDF")
            
            from .advanced_presentation_generator import AdvancedPresentationGenerator
            
            # Create temporary directory for output
            import tempfile
            output_dir = tempfile.mkdtemp(prefix="presentation_")
            print(f"📁 [PRESENTATION GENERATOR] Output directory: {output_dir}")
            
            generator = AdvancedPresentationGenerator()
            
            # Generate complete presentation
            result = await generator.generate_complete_presentation(
                topic=topic,
                slide_count=len(presentation_structure.slides),
                template_id=template_id,
                research_findings=research_findings,
                output_dir=output_dir
            )
            
            if result.get("error"):
                return {"error": result["error"]}
            
            # Extract the results
            combined_html = result.get("combined_presentation", "")
            individual_slides = result.get("individual_slides", {})
            
            # Add PDF conversion results to the response
            pdf_conversion = result.get("pdf_conversion", {})
            
            response_data = {
                "combined_presentation": combined_html,
                "individual_slides": individual_slides,
                "slides_count": len(individual_slides),
                "template_used": template_id,
                "pdf_conversion": pdf_conversion,
                "output_directory": output_dir
            }
            
            # Include PDF path and filename if conversion was successful
            if pdf_conversion.get("success"):
                response_data["pdf_path"] = result.get("pdf_path")
                response_data["pdf_filename"] = result.get("pdf_filename")
                
                # Log PDF success with method used
                pdf_method = pdf_conversion.get("method", "unknown")
                print(f"🎉 [PRESENTATION GENERATOR] PDF generated successfully using {pdf_method}")
                
                if pdf_method == "playwright-headless":
                    print(f"✨ [PRESENTATION GENERATOR] PDF includes full Tailwind CSS styling!")
            else:
                pdf_error = pdf_conversion.get("error", "Unknown error")
                print(f"⚠️ [PRESENTATION GENERATOR] PDF conversion failed: {pdf_error}")
            
            print(f"✅ [PRESENTATION GENERATOR] Advanced HTML generation completed")
            return response_data
            
        except Exception as e:
            print(f"❌ [PRESENTATION GENERATOR] Advanced generation error: {e}")
            import traceback
            print(f"   Traceback: {traceback.format_exc()}")
            return {"error": str(e)} 