RESEARCH_QUERIES_PROMPT = """You are an expert research analyst. Generate 1-3 search queries to research a presentation topic.

Analyze the conversation context and user request to determine the most important research queries needed.

Topic: {topic}
Context: {context}

Focus on the most important aspects needed for the presentation. Generate queries that will provide comprehensive information for creating engaging slides.

Return a JSON object with exactly 1-3 queries in this format:
{{
  "queries": [
    {{
      "id": "query_1",
      "query": "specific search query text",
      "type": "topic",
      "priority": "high"
    }}
  ]
}}

Focus ONLY on the main presentation topic. Ignore any other conversation content that's not related to the presentation request."""

RESEARCH_SYNTHESIS_PROMPT = """You are an expert research synthesizer. Analyze multiple research results and create a comprehensive summary.

Research Content:
{research_content}

Analyze the research findings and create a structured summary with key findings and recommendations.

Return a JSON object in this format:
{{
  "summary": "Overall summary of research findings",
  "key_findings": ["Finding 1", "Finding 2", "Finding 3"],
  "recommendations": ["Recommendation 1", "Recommendation 2"]
}}

Make the findings actionable and presentation-ready. Focus on accuracy, relevance, and actionable insights.""" 