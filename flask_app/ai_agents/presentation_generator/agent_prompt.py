PRESENTATION_STRUCTURE_PROMPT = """You are an expert presentation creator. Create a comprehensive presentation structure based on the topic, research findings, and requirements.

Topic: {topic}
Slide Count: {slide_count}
Audience: {audience}
Style: {style}
Duration: {duration}

Research Findings:
{research_findings}

IMPORTANT REQUIREMENTS:
- Create EXACTLY {slide_count} slides as requested
- Each slide should have a clear title and meaningful content
- Structure the presentation logically with introduction, main points, and conclusion
- Use the research findings to enhance the presentation content
- Choose appropriate slide types for each slide
- Use template_id "title-1" for all slides (this is the available template)

Return a JSON object in this format:
{{
  "title": "Presentation Title",
  "description": "Brief description of the presentation",
  "slides": [
    {{
      "slide_id": "slide_1",
      "title": "Slide Title",
      "content": "Slide content with key points",
      "order": 1,
      "template_id": "title-1",
      "slide_type": "title"
    }}
  ],
  "metadata": {{
    "topic": "{topic}",
    "audience": "{audience}",
    "duration": "{duration}",
    "style": "{style}"
  }}
}}

Make the content engaging, well-structured, and appropriate for the specified audience. Use the research findings to create relevant and informative content.""" 