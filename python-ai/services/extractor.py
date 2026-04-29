import re
import json
import requests
import urllib.parse
from bs4 import BeautifulSoup
from pypdf import PdfReader
from youtube_transcript_api import YouTubeTranscriptApi, TranscriptsDisabled, NoTranscriptFound, VideoUnavailable
import os
import yt_dlp


# ── PDF ───────────────────────────────────────────────────────────────────────
def extract_pdf(file_path: str) -> dict:
    try:
        reader = PdfReader(file_path)
        text_parts = []
        for page in reader.pages:
            text = page.extract_text()
            if text:
                text_parts.append(text.strip())
        return {
            "content": "\n\n".join(text_parts),
            "metadata": {"pages": len(reader.pages), "source": "pdf"},
            "title": os.path.basename(file_path)
        }
    except Exception as e:
        raise ValueError(f"Failed to extract PDF: {str(e)}")


# ── URL ───────────────────────────────────────────────────────────────────────
def extract_url(url: str) -> dict:
    try:
        headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}
        response = requests.get(url, headers=headers, timeout=15)
        response.raise_for_status()

        soup = BeautifulSoup(response.text, "html.parser")
        for tag in soup(["script", "style", "nav", "footer", "header", "aside"]):
            tag.decompose()

        title_tag = soup.find("title")
        title = title_tag.get_text(strip=True) if title_tag else url

        main = soup.find("main") or soup.find("article") or soup.find("body")
        text = main.get_text(separator="\n", strip=True) if main else soup.get_text(separator="\n", strip=True)
        lines = [l.strip() for l in text.split("\n") if l.strip()]
        content = "\n".join(lines)

        return {
            "content": content[:50000],
            "metadata": {"url": url, "source": "url"},
            "title": title
        }
    except Exception as e:
        raise ValueError(f"Failed to extract URL: {str(e)}")


# ── YouTube helpers ────────────────────────────────────────────────────────────
def _extract_video_id(url: str) -> str:
    """Extract 11-char video ID from any YouTube URL format."""
    patterns = [
        r"(?:v=|youtu\.be/|/v/|/embed/|/shorts/|/live/|/m/|/w/|/e/)([a-zA-Z0-9_-]{11})",
        r"youtube\.com/watch\?.*v=([a-zA-Z0-9_-]{11})",
        r"youtu\.be/([a-zA-Z0-9_-]{11})",
        r"^([a-zA-Z0-9_-]{11})$",
    ]
    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)
    
    # Fallback for complex URLs with multiple parameters
    if "youtube.com" in url or "youtu.be" in url:
        parsed_url = urllib.parse.urlparse(url)
        params = urllib.parse.parse_qs(parsed_url.query)
        if 'v' in params:
            return params['v'][0]
            
    raise ValueError(f"Could not extract YouTube video ID from: {url}")


def _format_timestamp(seconds: float) -> str:
    """Format seconds into [HH:MM:SS] or [MM:SS]."""
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    if hours > 0:
        return f"[{hours:02}:{minutes:02}:{secs:02}]"
    return f"[{minutes:02}:{secs:02}]"


def _fetch_transcript(video_id: str) -> str | None:
    """
    Try multiple strategies to get a timestamped transcript.
    Returns transcript text or None if unavailable.
    """
    try:
        transcript_list = YouTubeTranscriptApi.list_transcripts(video_id)
        
        # Priority order for languages
        target_languages = ['en', 'en-US', 'hi', 'es', 'fr']
        
        # 1. Try to find a manual or auto transcript in target languages
        transcript = None
        try:
            transcript = transcript_list.find_transcript(target_languages)
        except:
            # 2. Try any manual transcript
            try:
                transcript = transcript_list.find_manually_created_transcript()
            except:
                # 3. Try any available transcript (including auto-generated)
                try:
                    for t in transcript_list:
                        transcript = t
                        break
                except:
                    pass

        if transcript:
            data = transcript.fetch()
            # Format with timestamps: [00:02:44] Text content
            lines = []
            for item in data:
                ts = _format_timestamp(item['start'])
                text = item['text'].replace('\n', ' ').strip()
                lines.append(f"{ts} {text}")
            return "\n".join(lines)

    except Exception as e:
        print(f"[Extractor] YouTube transcript failed for {video_id}: {e}")

    # Strategy 2: Direct get_transcript (Common languages)
    languages = ["en", "en-US", "en-GB", "hi", "te", "ta", "ml", "kn", "es", "fr"] 
    try:
        items = YouTubeTranscriptApi.get_transcript(video_id, languages=languages)
        lines = []
        for item in items:
            ts = _format_timestamp(item['start'])
            text = item['text'].replace('\n', ' ').strip()
            lines.append(f"{ts} {text}")
        return "\n".join(lines)
    except Exception as e:
        print(f"[Extractor] Direct get_transcript fallback failed: {e}")

    return None


def _fetch_transcript_ytdlp(video_id: str) -> str | None:
    """Fallback using yt-dlp for discovery and requests for fetching (with accurate headers)."""
    try:
        url = f"https://www.youtube.com/watch?v={video_id}"
        ydl_opts = {
            'skip_download': True,
            'writesubscriptions': True,
            'writeautomaticsub': True,
            'quiet': True,
            'no_warnings': True,
        }
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            print(f"[Extractor] yt-dlp discovering subtitles for {video_id}...")
            info = ydl.extract_info(url, download=False)
            
            manual_subs = info.get('subtitles') or {}
            auto_subs = info.get('automatic_captions') or {}
            subs = {**auto_subs, **manual_subs}
            
            if not subs: return None
            
            # Find English
            lang = next((k for k in ['en', 'en-US', 'en-GB', 'en-orig'] if k in subs), None) or \
                   next((k for k in subs.keys() if k.startswith('en')), None) or \
                   next(iter(subs))
            
            formats = subs[lang]
            # Priority: json3, then vtt (json3 is often better for auto-captions)
            f = next((x for x in formats if x.get('ext') == 'json3'), None) or \
                next((x for x in formats if x.get('ext') == 'vtt'), None)
            
            if not f: return None
            
            # Use same headers yt-dlp used (crucial for avoidance of 403/400)
            headers = info.get('http_headers', {}).copy()
            # Ensure it looks like a browser
            if 'User-Agent' not in headers:
                headers['User-Agent'] = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            
            print(f"[Extractor] Fetching {lang} {f['ext']}...")
            resp = requests.get(f['url'], timeout=15, headers=headers)
            resp.raise_for_status()
            content = resp.text
            
            if f['ext'] == 'json3':
                data = json.loads(content)
                lines = []
                for event in data.get('events', []):
                    if 'segs' in event:
                        text = "".join(s['utf8'] for s in event['segs'] if 'utf8' in s).strip()
                        if text:
                            ts = _format_timestamp(event['tStartMs'] / 1000)
                            lines.append(f"{ts} {text}")
                return "\n".join(lines)
            
            elif f['ext'] == 'vtt':
                import re
                blocks = re.findall(r"(\d{2}:\d{2}:\d{2}\.\d{3}) --> .*\r?\n([\s\S]*?)(?=\r?\n\d{2}:\d{2}:\d{2}\.\d{3} -->|\Z)", content)
                lines = []
                for ts_str, text_raw in blocks:
                    h, m, s = ts_str.split(':')
                    total_secs = int(h)*3600 + int(m)*60 + float(s)
                    ts = _format_timestamp(total_secs)
                    text = re.sub(r'<[^>]+>', '', text_raw).replace('\n', ' ').strip()
                    if text: lines.append(f"{ts} {text}")
                return "\n".join(lines)

    except Exception as e:
        print(f"[Extractor] yt-dlp hybrid fallback failed: {e}")
    return None




def _scrape_youtube_metadata(video_id: str) -> dict:
    """
    Scrape YouTube page for video title and description.
    Returns dict with 'title' and 'description' keys.
    """
    url = f"https://www.youtube.com/watch?v={video_id}"
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/120.0.0.0 Safari/537.36"
        ),
        "Accept-Language": "en-US,en;q=0.9",
    }

    title = f"YouTube Video ({video_id})"
    description = ""

    try:
        resp = requests.get(url, headers=headers, timeout=15)
        text = resp.text

        # Extract page title
        title_match = re.search(r"<title>([^<]+)</title>", text)
        if title_match:
            raw_title = title_match.group(1)
            title = raw_title.replace(" - YouTube", "").strip()

        # Extract short description from JSON embedded in page
        desc_match = re.search(r'"shortDescription":"((?:[^"\\]|\\.)*)"', text)
        if desc_match:
            description = (
                desc_match.group(1)
                .replace("\\n", "\n")
                .replace('\\"', '"')
                .replace("\\\\", "\\")
            )

        # Try og:description as backup
        if not description:
            og_match = re.search(r'<meta name="description" content="([^"]+)"', text)
            if og_match:
                description = og_match.group(1)

    except Exception:
        pass

    return {"title": title, "description": description}


def _get_ytdlp_metadata(video_id: str) -> dict:
    """Get metadata using yt-dlp."""
    try:
        url = f"https://www.youtube.com/watch?v={video_id}"
        ydl_opts = {'skip_download': True, 'quiet': True, 'no_warnings': True}
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
            return {
                "title": info.get("title", ""),
                "description": info.get("description", ""),
                "author": info.get("uploader", ""),
                "duration": info.get("duration", 0)
            }
    except Exception as e:
        print(f"[Extractor] yt-dlp metadata failed: {e}")
    return {}


def _get_oembed_info(video_id: str) -> dict:
    """Use YouTube oEmbed API for basic title."""
    try:
        resp = requests.get(
            f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={video_id}&format=json",
            timeout=10
        )
        if resp.status_code == 200:
            data = resp.json()
            return {"title": data.get("title", ""), "author": data.get("author_name", "")}
    except Exception:
        pass
    return {}


# ── YouTube (main entry) ───────────────────────────────────────────────────────
def extract_youtube(url: str) -> dict:
    video_id = _extract_video_id(url)
    print(f"[Extractor] Processing YouTube video: {video_id}")

    # 1. Try transcripts (Primary API, then yt-dlp fallback)
    transcript_text = _fetch_transcript(video_id)
    if not transcript_text:
        print(f"[Extractor] Primary transcript failed, trying yt-dlp fallback...")
        transcript_text = _fetch_transcript_ytdlp(video_id)

    # 2. Get metadata (yt-dlp first, then fallback to scraping/oembed)
    meta = _get_ytdlp_metadata(video_id)
    if not meta.get("title"):
        oembed_data = _get_oembed_info(video_id)
        scraped = _scrape_youtube_metadata(video_id)
        meta = {
            "title": oembed_data.get("title") or scraped.get("title"),
            "description": scraped.get("description"),
            "author": oembed_data.get("author") or scraped.get("author", ""),
            "duration": meta.get("duration", 0)
        }

    title = meta.get("title") or f"YouTube Video ({video_id})"

    has_transcript = bool(transcript_text)

    if has_transcript:
        content = transcript_text
        note = ""
    else:
        # Fall back to description
        description = meta.get("description", "").strip()
        if description:
            content = f"[Video Description]\n{description}"
            note = " (no transcript — using description)"
        else:
            content = (
                f"YouTube video: {title}\n"
                f"URL: {url}\n\n"
                "No transcript or description could be retrieved for this video. "
                "The video may have subtitles disabled or content restrictions. "
                "You can still ask questions, but answers will be limited."
            )
            note = " (no transcript or description available)"

    return {
        "content": content,
        "metadata": {
            "video_id": video_id,
            "url": url,
            "source": "youtube",
            "has_transcript": has_transcript,
            "author": meta.get("author", ""),
            "duration": meta.get("duration", 0)
        },
        "title": title + note,
    }
