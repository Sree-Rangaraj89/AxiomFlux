"""
AxiomFlux Backend - FastAPI Server for YouTube Downloader
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import yt_dlp
import re
import os
import tempfile
import asyncio
from typing import Optional
import uvicorn

app = FastAPI(title="AxiomFlux API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Temporary directory for downloads
TEMP_DIR = tempfile.gettempdir()

# YouTube URL validation
def is_valid_youtube_url(url: str) -> bool:
    """Validate YouTube URL - supports all formats including Shorts"""
    # More flexible pattern that handles all YouTube URL formats
    youtube_patterns = [
        r'https?://(www\.)?(youtube\.com|youtu\.be)',
        r'https?://m\.youtube\.com',
    ]
    return any(re.search(pattern, url, re.IGNORECASE) for pattern in youtube_patterns)

def extract_video_id(url: str) -> Optional[str]:
    """Extract video ID from YouTube URL - supports Shorts"""
    patterns = [
        r'youtube\.com/shorts/([a-zA-Z0-9_-]+)',  # Shorts - check first
        r'(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/embed/)([a-zA-Z0-9_-]+)',
        r'youtube\.com/.*[?&]v=([a-zA-Z0-9_-]+)',
    ]
    for pattern in patterns:
        match = re.search(pattern, url, re.IGNORECASE)
        if match:
            return match.group(1)
    return None

# Request models
class VideoInfoRequest(BaseModel):
    url: str

class DownloadRequest(BaseModel):
    url: str
    quality: Optional[str] = None
    bitrate: Optional[str] = None

@app.get("/")
async def root():
    return {"message": "AxiomFlux API is running", "version": "1.0.0"}

@app.post("/api/info")
async def get_video_info(request: VideoInfoRequest):
    """Get video information without downloading"""
    if not is_valid_youtube_url(request.url):
        raise HTTPException(status_code=400, detail="Invalid YouTube URL")
    
    try:
        ydl_opts = {
            'quiet': False,  # Set to False to see errors
            'no_warnings': False,
            'extract_flat': False,
            'no_check_certificate': False,
            'ignoreerrors': False,
            # Better error handling
            'socket_timeout': 30,
            'retries': 3,
            # Remove format restrictions that might block Shorts
        }
        
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(request.url, download=False)
            
            video_id = extract_video_id(request.url) or info.get('id', '')
            
            # Handle Shorts differently
            is_short = '/shorts/' in request.url.lower() or info.get('duration', 0) <= 60
            
            # Get thumbnail - try multiple sources
            thumbnail = info.get('thumbnail')
            if not thumbnail and info.get('thumbnails'):
                thumbnail = info.get('thumbnails', [{}])[-1].get('url', '')
            if not thumbnail:
                thumbnail = f'https://img.youtube.com/vi/{video_id}/maxresdefault.jpg'
            
            return {
                "video_id": video_id,
                "title": info.get('title', 'Unknown'),
                "duration": info.get('duration', 0),
                "thumbnail": thumbnail,
                "channel": info.get('uploader', 'Unknown Channel'),
                "views": info.get('view_count', 0),
                "url": request.url,
                "is_short": is_short,
            }
    except Exception as e:
        error_msg = str(e)
        # Log the full error for debugging
        print(f"Error fetching video info: {error_msg}")
        print(f"URL: {request.url}")
        
        # Check for specific error types
        if any(keyword in error_msg.lower() for keyword in ['private', 'unavailable', 'not found', 'does not exist', 'removed']):
            raise HTTPException(status_code=404, detail=f"Video not available: The video may be private, deleted, or restricted.")
        elif 'network' in error_msg.lower() or 'timeout' in error_msg.lower():
            raise HTTPException(status_code=503, detail=f"Network error: Please check your connection and try again.")
        else:
            raise HTTPException(status_code=500, detail=f"Error fetching video info: {error_msg[:200]}")

@app.post("/api/download/video")
async def download_video(request: DownloadRequest):
    """Download video in specified quality"""
    if not is_valid_youtube_url(request.url):
        raise HTTPException(status_code=400, detail="Invalid YouTube URL")
    
    quality = request.quality or "720p"
    
    # Map quality to yt-dlp format
    quality_map = {
        "144p": "worst[height<=144]",
        "240p": "worst[height<=240]",
        "360p": "worst[height<=360]",
        "480p": "worst[height<=480]",
        "720p": "best[height<=720]",
        "1080p": "best[height<=1080]",
    }
    
    format_selector = quality_map.get(quality, "best[height<=720]")
    
    try:
        def generate():
            ydl_opts = {
                'format': format_selector + '/best',  # Fallback to best if format not available
                'outtmpl': os.path.join(TEMP_DIR, '%(title)s.%(ext)s'),
                'quiet': True,
                'no_warnings': True,
                'no_check_certificate': False,
                'socket_timeout': 30,
                'retries': 3,
            }
            
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(request.url, download=True)
                filename = ydl.prepare_filename(info)
                
                # Read and stream the file
                with open(filename, 'rb') as f:
                    while True:
                        chunk = f.read(8192)
                        if not chunk:
                            break
                        yield chunk
                
                # Clean up
                try:
                    os.remove(filename)
                except:
                    pass
        
        return StreamingResponse(
            generate(),
            media_type="video/mp4",
            headers={
                "Content-Disposition": f'attachment; filename="video_{quality}.mp4"'
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error downloading video: {str(e)}")

@app.post("/api/download/audio")
async def download_audio(request: DownloadRequest):
    """Download audio in specified bitrate"""
    if not is_valid_youtube_url(request.url):
        raise HTTPException(status_code=400, detail="Invalid YouTube URL")
    
    bitrate = request.bitrate or "192kbps"
    
    # Map bitrate to yt-dlp format
    bitrate_map = {
        "64kbps": "bestaudio[abr<=64]/best",
        "128kbps": "bestaudio[abr<=128]/best",
        "192kbps": "bestaudio[abr<=192]/best",
        "256kbps": "bestaudio[abr<=256]/best",
        "320kbps": "bestaudio[abr<=320]/best",
    }
    
    format_selector = bitrate_map.get(bitrate, "bestaudio[abr<=192]/best")
    
    try:
        def generate():
            ydl_opts = {
                'format': format_selector,
                'postprocessors': [{
                    'key': 'FFmpegExtractAudio',
                    'preferredcodec': 'mp3',
                    'preferredquality': bitrate.replace('kbps', ''),
                }],
                'ffmpeg_location': None,  # Use system FFmpeg
                'outtmpl': os.path.join(TEMP_DIR, '%(title)s.%(ext)s'),
                'quiet': True,
                'no_warnings': True,
            }
            
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(request.url, download=True)
                filename = ydl.prepare_filename(info)
                # Change extension to .mp3
                mp3_filename = os.path.splitext(filename)[0] + '.mp3'
                
                # Wait for file to be created
                import time
                max_wait = 30
                waited = 0
                while not os.path.exists(mp3_filename) and waited < max_wait:
                    time.sleep(0.5)
                    waited += 0.5
                
                if not os.path.exists(mp3_filename):
                    raise Exception("Audio conversion failed")
                
                # Read and stream the file
                with open(mp3_filename, 'rb') as f:
                    while True:
                        chunk = f.read(8192)
                        if not chunk:
                            break
                        yield chunk
                
                # Clean up
                try:
                    os.remove(mp3_filename)
                    if os.path.exists(filename):
                        os.remove(filename)
                except:
                    pass
        
        return StreamingResponse(
            generate(),
            media_type="audio/mpeg",
            headers={
                "Content-Disposition": f'attachment; filename="audio_{bitrate}.mp3"'
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error downloading audio: {str(e)}")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)

