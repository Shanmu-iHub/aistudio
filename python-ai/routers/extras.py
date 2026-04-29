from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional
import os
import requests
import traceback
from dotenv import load_dotenv
from services.ai_service import safe_generate
from services.chunker import chunk_text, retrieve_top_chunks

router = APIRouter()

# Always reload .env so keys added after startup are picked up
load_dotenv(override=True)


class ExtrasRequest(BaseModel):
    content: str
    query: Optional[str] = None
    question: Optional[str] = None


# ── Helpers ───────────────────────────────────────────────────────────────────

def _get_serper_key():
    load_dotenv(override=True)
    return os.environ.get("SERPER_API_KEY", "").strip()

def _get_youtube_key():
    load_dotenv(override=True)
    return os.environ.get("YOUTUBE_API_KEY", "").strip()


def _extract_topics(content: str, n: int = 5) -> str:
    """Extract top N comma-separated keywords from content using AI."""
    trunc = content[:4000] if len(content) > 4000 else content
    prompt = f"""Read the text below and return ONLY {n} short keyword phrases separated by commas.
Do NOT include any explanation, numbering, or extra text — just the keywords.

Text:
{trunc}

Keywords (comma-separated):"""
    try:
        result = safe_generate(prompt).strip()

        # Validate: good topics are short comma-separated phrases, not raw paragraphs
        # If result has >3 newlines or is >200 chars with no comma, it's raw content
        if result.count('\n') > 3 or (len(result) > 200 and ',' not in result):
            raise ValueError("AI returned raw content instead of keywords")

        # Strip any trailing punctuation from each topic
        topics = [t.strip().strip('.,;:') for t in result.split(',') if t.strip()]
        if not topics:
            raise ValueError("No topics extracted")

        print(f"[Extras] Extracted topics: {topics[:n]}")
        return ', '.join(topics[:n])

    except Exception as e:
        print(f"[Extras] _extract_topics fallback: {e}")
        # Fallback: extract capitalized words / noun-like phrases from content
        import re
        words = re.findall(r'\b[A-Z][a-zA-Z]{3,}\b', content[:2000])
        # Deduplicate preserving order
        seen, unique = set(), []
        for w in words:
            if w.lower() not in seen:
                seen.add(w.lower()); unique.append(w)
        fallback = ', '.join(unique[:n]) if unique else content.split()[:5]
        return fallback if isinstance(fallback, str) else ' '.join(fallback)


def _clean_query(query: str, max_len: int = 100) -> str:
    """Sanitize a query string: strip newlines, extra spaces, truncate."""
    import re
    q = re.sub(r'[\n\r\t]+', ' ', query)
    q = re.sub(r'\s{2,}', ' ', q).strip()
    return q[:max_len]


def _serper_search(query: str, num: int = 5) -> list:
    key = _get_serper_key()
    if not key or key.startswith("your_"):
        print("[Extras] Serper key not set — skipping web search")
        return []
    try:
        resp = requests.post(
            "https://google.serper.dev/search",
            headers={"X-API-KEY": key, "Content-Type": "application/json"},
            json={"q": query, "num": num},
            timeout=10
        )
        print(f"[Extras] Serper response status: {resp.status_code}")
        if resp.status_code == 200:
            results = resp.json().get("organic", [])
            print(f"[Extras] Serper returned {len(results)} results")
            return results
        else:
            print(f"[Extras] Serper error: {resp.text[:200]}")
    except Exception as e:
        print(f"[Extras] Serper exception: {e}")
    return []


def _youtube_search(query: str, max_results: int = 5) -> list:
    key = _get_youtube_key()
    if not key or key.startswith("your_"):
        print("[Extras] YouTube key not set — skipping YouTube search")
        return []
    try:
        resp = requests.get(
            "https://www.googleapis.com/youtube/v3/search",
            params={
                "key": key,
                "q": query,
                "part": "snippet",
                "type": "video",
                "maxResults": max_results,
                "videoCaption": "closedCaption",
                "relevanceLanguage": "en",
            },
            timeout=10
        )
        print(f"[Extras] YouTube response status: {resp.status_code}")
        if resp.status_code == 200:
            items = resp.json().get("items", [])
            print(f"[Extras] YouTube returned {len(items)} videos")
            return [
                {
                    "title": i["snippet"]["title"],
                    "channel": i["snippet"]["channelTitle"],
                    "video_id": i["id"]["videoId"],
                    "url": f"https://www.youtube.com/watch?v={i['id']['videoId']}",
                    "thumbnail": i["snippet"]["thumbnails"].get("medium", {}).get("url", ""),
                    "description": i["snippet"]["description"],
                }
                for i in items
            ]
        else:
            print(f"[Extras] YouTube error: {resp.text[:200]}")
    except Exception as e:
        print(f"[Extras] YouTube exception: {e}")
    return []


def _ai_fallback_videos(topics: str) -> list:
    """When no YouTube key, ask AI to suggest hypothetical videos."""
    prompt = f"""Suggest 4 YouTube search queries to find great educational videos about: {topics}
Return as JSON array of objects with keys: title, url, channel, description.
Use placeholder URLs like https://youtube.com/watch?v=EXAMPLE_ID.
Return ONLY valid JSON array."""
    try:
        from services.ai_service import extract_json
        raw = safe_generate(prompt)
        return extract_json(raw) if isinstance(extract_json(raw), list) else []
    except Exception:
        return []


def _ai_fallback_sources(topics: str) -> list:
    """When no Serper key, ask AI to suggest free resources."""
    prompt = f"""Suggest 5 free online resources (articles, courses, docs) about: {topics}
Return ONLY a valid JSON array:
[{{"title": "...", "url": "...", "source": "...", "snippet": "..."}}]"""
    try:
        from services.ai_service import extract_json
        raw = safe_generate(prompt)
        result = extract_json(raw)
        return result if isinstance(result, list) else []
    except Exception:
        return []


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.post("/web-search")
async def web_search(req: ExtrasRequest):
    """Search the web using Serper API, then summarise results in context."""
    try:
        if not req.content.strip():
            return JSONResponse(status_code=400, content={"error": "No notebook content"})

        query = req.query or ""
        if not query:
            topics = _extract_topics(req.content)
            query = topics

        query = _clean_query(query)  # sanitize before searching
        print(f"[Extras] Web search query: {query!r}")
        results = _serper_search(query, num=6)

        if results:
            # Summarise results with AI in the context of the notebook
            chunks = chunk_text(req.content)
            relevant = retrieve_top_chunks(query, chunks, top_k=3)
            context = "\n\n".join(relevant)

            results_text = "\n".join(
                f"- [{r.get('title','')}]({r.get('link','')}): {r.get('snippet','')}"
                for r in results[:5]
            )

            prompt = f"""Notebook context:
{context}

Web search results for "{query}":
{results_text}

Instructions:
1. Summarise what the web results add to the notebook's topic
2. Highlight the most relevant findings
3. Keep it concise (150-200 words)

Summary:"""
            try:
                summary = safe_generate(prompt)
            except Exception as se:
                print(f"[Extras] Gemini summarization failed (quota/limit): {se}")
                summary = f"Found {len(results)} web results for '{query}'. (AI summarization is currently unavailable due to Gemini API quota limits.)"

            return {
                "query": query,
                "summary": summary,
                "results": [
                    {"title": r.get("title"), "url": r.get("link"), "snippet": r.get("snippet"), "source": r.get("displayLink")}
                    for r in results[:5]
                ],
                "source": "serper"
            }
        else:
            # Fallback: AI answers from context
            chunks = chunk_text(req.content)
            relevant = retrieve_top_chunks(query, chunks, top_k=5)
            context = "\n\n".join(relevant)
            prompt = f"""Context from notebook:
{context}

Search query: {query}

Answer based on the context above. If not found in context, say so clearly.

Answer:"""
            try:
                answer = safe_generate(prompt)
            except Exception as ae:
                print(f"[Extras] AI search fallback failed: {ae}")
                answer = "Web search functionality is currently unavailable because the AI quota limit has been reached."
                
            return {
                "query": query,
                "summary": answer,
                "results": [],
                "source": "ai_context",
                "note": "Web search API not configured — answered from notebook context only."
            }

    except Exception as e:
        print(traceback.format_exc())
        return JSONResponse(status_code=500, content={"error": str(e)})


@router.post("/recommend-videos")
async def recommend_videos(req: ExtrasRequest):
    """Find YouTube videos related to the notebook's topics."""
    try:
        if not req.content.strip():
            return JSONResponse(status_code=400, content={"error": "No notebook content"})

        topics = _extract_topics(req.content, n=4)
        yt_query = _clean_query(topics)  # sanitize for YouTube API
        print(f"[Extras] YouTube search query: {yt_query!r}")
        videos = _youtube_search(yt_query, max_results=6)

        if not videos:
            videos = _ai_fallback_videos(topics)

        return {
            "topics": topics,
            "videos": videos,
            "source": "youtube_api" if videos and _get_youtube_key() and not _get_youtube_key().startswith("your_") else "ai_suggestions"
        }

    except Exception as e:
        print(traceback.format_exc())
        return JSONResponse(status_code=500, content={"error": str(e)})


@router.post("/recommend-sources")
async def recommend_sources(req: ExtrasRequest):
    """Find free educational resources (articles, PDFs, courses) related to notebook topics."""
    try:
        if not req.content.strip():
            return JSONResponse(status_code=400, content={"error": "No notebook content"})

        topics = _extract_topics(req.content, n=4)
        clean_topics = _clean_query(topics, max_len=80)
        query = f"{clean_topics} free tutorial article course"
        print(f"[Extras] Source search query: {query!r}")
        results = _serper_search(query, num=6)

        if results:
            sources = [
                {"title": r.get("title"), "url": r.get("link"), "snippet": r.get("snippet"), "source": r.get("displayLink")}
                for r in results[:6]
            ]
        else:
            sources = _ai_fallback_sources(topics)

        return {
            "topics": topics,
            "sources": sources,
            "source": "serper" if results else "ai_suggestions"
        }

    except Exception as e:
        print(traceback.format_exc())
        return JSONResponse(status_code=500, content={"error": str(e)})


@router.post("/deep-think")
async def deep_think(req: ExtrasRequest):
    """Chain-of-thought enhanced reasoning with notebook context."""
    try:
        if not req.content.strip():
            return JSONResponse(status_code=400, content={"error": "No notebook content"})

        question = req.question or req.query or "What are the key insights from this content?"
        chunks = chunk_text(req.content)
        relevant = retrieve_top_chunks(question, chunks, top_k=5)
        context = "\n\n".join(relevant)

        prompt = f"""You are an expert analyst. Use deep reasoning (chain-of-thought) to answer.

Notebook Context:
{context}

Question: {question}

Think step by step:
1. What does the context tell us about this?
2. What are the underlying principles or mechanisms?
3. What connections or patterns emerge?
4. What conclusions can we draw?
5. What are the implications?

Deep Analysis:"""

        analysis = safe_generate(prompt)

        # Generate follow-up questions
        followup_prompt = f"""Based on this analysis about "{question}", suggest 3 insightful follow-up questions.
Return ONLY a JSON array of 3 strings."""
        try:
            from services.ai_service import extract_json
            raw = safe_generate(followup_prompt)
            follow_ups = extract_json(raw) if isinstance(extract_json(raw), list) else []
        except Exception:
            follow_ups = []

        return {
            "question": question,
            "analysis": analysis,
            "follow_up_questions": follow_ups[:3],
            "thinking_mode": "chain_of_thought"
        }

    except Exception as e:
        print(traceback.format_exc())
        return JSONResponse(status_code=500, content={"error": str(e)})
