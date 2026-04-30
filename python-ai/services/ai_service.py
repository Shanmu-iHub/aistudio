import google.generativeai as genai
import os
import json
import re
import traceback
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-1.5-flash")

if GEMINI_API_KEY and not GEMINI_API_KEY.startswith("your_"):
    genai.configure(api_key=GEMINI_API_KEY)
else:
    print("⚠️  WARNING: GEMINI_API_KEY is not set or still placeholder in python-ai/.env")


def get_model():
    if not GEMINI_API_KEY or GEMINI_API_KEY.startswith("your_"):
        raise ValueError(
            "GEMINI_API_KEY is not configured. Please edit python-ai/.env and add your Gemini API key. "
            "Get one at https://makersuite.google.com/app/apikey"
        )
    return genai.GenerativeModel(GEMINI_MODEL)


def safe_generate(prompt: str, retries: int = 2) -> str:
    model = get_model()
    last_error = None
    for attempt in range(retries + 1):
        try:
            response = model.generate_content(prompt)
            if not response or not response.text:
                raise ValueError("Empty response from Gemini API")
            return response.text
        except Exception as e:
            last_error = e
            print(f"  Gemini attempt {attempt + 1}/{retries + 1} failed: {str(e)}")
            if attempt < retries:
                import time
                time.sleep(2)
    raise ValueError(f"Gemini API failed after {retries + 1} attempts. Last error: {str(last_error)}")


def extract_json(text: str):
    try:
        return json.loads(text)
    except Exception:
        pass
    patterns = [r"```json\s*([\s\S]*?)```", r"```\s*([\s\S]*?)```", r"(\{[\s\S]*\})", r"(\[[\s\S]*\])"]
    for pattern in patterns:
        match = re.search(pattern, text, re.DOTALL)
        if match:
            candidate = match.group(1).strip() if "```" in pattern else match.group(1).strip()
            try:
                return json.loads(candidate)
            except Exception:
                continue
    raise ValueError(f"Could not extract valid JSON from AI response. Response was: {text[:300]}")


def chat_with_context(content: str, question: str) -> dict:
    from services.chunker import chunk_text, retrieve_top_chunks
    chunks = chunk_text(content)
    relevant = retrieve_top_chunks(question, chunks)
    context = "\n\n".join(relevant)

    prompt = f"""Context:
{context}

User Query:
{question}

Instructions:
- Answer only from the provided context above.
- If the context contains timestamps (e.g. [MM:SS]), use them to refer to specific parts of the video when relevant.
- If the user asks for a summary at a specific time (e.g. "at 2:44"), look for that timestamp or the closest one before it.
- Be specific, clear, and helpful.
- If the answer is not in the context, say: "This information is not available in the provided sources".

Answer:"""
    answer = safe_generate(prompt)
    return {"answer": answer, "sources": relevant[:2]}


def generate_summary(content: str) -> str:
    truncated = content[:8000] if len(content) > 8000 else content
    prompt = f"""Summarize the following content in a clear, concise paragraph of 150-250 words. Highlight the key topics, main ideas, and important takeaways.

Content:
{truncated}

Summary:"""
    return safe_generate(prompt)


def generate_quiz(content: str) -> dict:
    from services.chunker import chunk_text
    chunks = chunk_text(content)
    context = "\n\n".join(chunks[:8])[:6000]

    prompt = f"""Based on the following content, create a quiz with exactly 5 multiple-choice questions.

Content:
{context}

Return ONLY valid JSON - no markdown, no explanation, just the JSON:
{{
  "questions": [
    {{
      "question": "Question text?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": "Option A",
      "explanation": "Brief explanation"
    }}
  ]
}}"""
    response = safe_generate(prompt)
    return extract_json(response)


def generate_flashcards(content: str) -> list:
    from services.chunker import chunk_text
    chunks = chunk_text(content)
    context = "\n\n".join(chunks[:8])[:6000]

    prompt = f"""Based on the following content, create 8 educational flashcards.

Content:
{context}

Return ONLY valid JSON array - no markdown, no explanation:
[
  {{
    "front": "Question or term",
    "back": "Answer or definition"
  }}
]"""
    response = safe_generate(prompt)
    result = extract_json(response)
    if isinstance(result, list):
        return result
    return result.get("flashcards", [])


def generate_mindmap(content: str) -> dict:
    from services.chunker import chunk_text
    chunks = chunk_text(content)
    context = "\n\n".join(chunks[:6])[:5000]

    prompt = f"""Based on the following content, create a mindmap.

Content:
{context}

Return ONLY valid JSON - no markdown, no explanation:
{{
  "topic": "Main Topic Title",
  "nodes": [
    {{
      "label": "Branch 1",
      "children": ["Sub-topic 1", "Sub-topic 2"]
    }}
  ]
}}"""
    response = safe_generate(prompt)
    return extract_json(response)


def generate_report(content: str) -> dict:
    truncated = content[:7000] if len(content) > 7000 else content
    prompt = f"""Write a comprehensive analytical report based on the following content.

Content:
{truncated}

Return ONLY valid JSON - no markdown, no explanation:
{{
  "title": "Report Title",
  "executive_summary": "2-3 sentence overview",
  "key_findings": ["Finding 1", "Finding 2", "Finding 3"],
  "detailed_analysis": "2 concise paragraphs analyzing key elements (Keep this short to prevent timeouts)",
  "conclusions": "Concise conclusion paragraph",
  "recommendations": ["Recommendation 1", "Recommendation 2"]
}}"""
    response = safe_generate(prompt)
    return extract_json(response)


def generate_infographic(content: str) -> dict:
    from services.chunker import chunk_text
    chunks = chunk_text(content)
    context = "\n\n".join(chunks[:6])[:5000]

    prompt = f"""Based on the following content, extract key data points for an infographic.

Content:
{context}

Return ONLY valid JSON - no markdown, no explanation:
{{
  "title": "Infographic Title",
  "subtitle": "Brief subtitle",
  "key_stats": [
    {{"label": "Stat Label", "value": "Value", "icon": "📊"}}
  ],
  "sections": [
    {{"heading": "Section Title", "points": ["Point 1", "Point 2"]}}
  ],
  "footer": "Source note"
}}"""
    response = safe_generate(prompt)
    return extract_json(response)


def generate_table(content: str) -> dict:
    from services.chunker import chunk_text
    chunks = chunk_text(content)
    context = "\n\n".join(chunks[:6])[:5000]

    prompt = f"""Based on the following content, create a structured data table.

Content:
{context}

Return ONLY valid JSON - no markdown, no explanation:
{{
  "title": "Table Title",
  "headers": ["Column 1", "Column 2", "Column 3"],
  "rows": [
    ["Row 1 Col 1", "Row 1 Col 2", "Row 1 Col 3"]
  ],
  "notes": "Optional note"
}}"""
    response = safe_generate(prompt)
    return extract_json(response)


def generate_video(content: str) -> dict:
    from services.chunker import chunk_text
    chunks = chunk_text(content)
    context = "\n\n".join(chunks[:12])[:8000]

    prompt = f"""Create an 8-12 slide comprehensive educational video script based on this content. 
    Each slide must have a high-impact title, a compelling 1-2 sentence explanation, and a perfectly matched emoji icon.
    
    Assign a dynamic 'accent_color' and 'bg_style' to each slide to make the visual experience varied and professional.
    BG Styles can be: "grid", "notebook", "math", "clean", "blueprint".

    Content:
    {context}

    Return ONLY valid JSON - no markdown, no explanation:
    {{
      "title": "Comprehensive Video Title",
      "slides": [
        {{
          "title": "Opening: [Topic Name]", 
          "text": "Brief introductory sentence that sets the stage.", 
          "icon": "🎬",
          "accent_color": "#4f46e5",
          "bg_style": "notebook"
        }},
        {{
          "title": "[Major Concept]", 
          "text": "Deeply engaging description of this specific point.", 
          "icon": "💡",
          "accent_color": "#10b981",
          "bg_style": "grid"
        }}
      ]
    }}"""
    response = safe_generate(prompt)
    return extract_json(response)
