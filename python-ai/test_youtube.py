import re

def _extract_video_id(url: str) -> str:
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
    return None

def _format_timestamp(seconds: float) -> str:
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    if hours > 0:
        return f"[{hours:02}:{minutes:02}:{secs:02}]"
    return f"[{minutes:02}:{secs:02}]"

# Test cases
urls = [
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtu.be/dQw4w9WgXcQ",
    "https://www.youtube.com/shorts/dQw4w9WgXcQ",
    "https://www.youtube.com/live/dQw4w9WgXcQ?feature=share",
    "dQw4w9WgXcQ"
]

print("Regex Tests:")
for url in urls:
    print(f"URL: {url} -> ID: {_extract_video_id(url)}")

print("\nTimestamp Tests:")
print(f"164s -> {_format_timestamp(164)}")
print(f"3661s -> {_format_timestamp(3661)}")
