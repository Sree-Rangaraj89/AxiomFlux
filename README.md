# AxiomFlux - YouTube Downloader

A premium, modern YouTube downloader with a futuristic neon-cyan theme and glassmorphism design.

## Features

- 🎥 Download YouTube videos in multiple qualities (144p → 1080p)
- 🎵 Download audio as MP3 (64kbps → 320kbps)
- 🎨 Beautiful neon-cyan themed UI with glassmorphism effects
- 📱 Fully responsive design
- 🌓 Dark/Light mode toggle
- 📜 Download history (last 5 items)
- ⚡ Fast and efficient downloads
- ✨ Smooth animations and particle background

## Setup Instructions

### Prerequisites

- Python 3.8 or higher
- pip (Python package manager)
- FFmpeg (required for audio conversion)

### Install FFmpeg

**Windows:**
1. Download FFmpeg from https://ffmpeg.org/download.html
2. Extract and add to PATH

**macOS:**
```bash
brew install ffmpeg
```

**Linux:**
```bash
sudo apt-get install ffmpeg
```

### Installation

1. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Start the backend server:**
   ```bash
   python backend.py
   ```
   The server will run on `http://localhost:8000`

3. **Open the frontend:**
   - Simply open `index.html` in your web browser
   - Or use a local server:
     ```bash
     # Python
     python -m http.server 8080
     
     # Node.js
     npx http-server
     ```

4. **Access the application:**
   - Frontend: `http://localhost:8080` (or the port you chose)
   - Backend API: `http://localhost:8000`

## Project Structure

```
AxiomFlux/
├── index.html          # Main page
├── about.html          # About page
├── terms.html          # Terms page
├── style.css           # All styles
├── script.js           # Frontend JavaScript
├── backend.py          # FastAPI backend server
├── requirements.txt    # Python dependencies
└── README.md          # This file
```

## Usage

1. Paste a YouTube URL in the input box
2. Click "Fetch Video" or press Enter
3. View video information (thumbnail, title, duration)
4. Choose your preferred quality/bitrate
5. Click the download button
6. File will download automatically

## API Endpoints

- `POST /api/info` - Get video information
- `POST /api/download/video` - Download video
- `POST /api/download/audio` - Download audio

## Technologies Used

- **Frontend:** HTML5, CSS3, JavaScript (Vanilla)
- **Backend:** Python FastAPI
- **YouTube Download:** yt-dlp
- **Styling:** Custom CSS with glassmorphism and neon effects

## Browser Compatibility

- Chrome/Edge (recommended)
- Firefox
- Safari
- Opera

## Notes

- Ensure FFmpeg is installed for audio conversion
- The backend must be running for downloads to work
- Downloads are streamed directly to the browser
- Temporary files are automatically cleaned up

## License

Developed & Produced by **Sree Rangaraj** — **Axiom Productions**

© 2024 AxiomFlux — Axiom Productions

## Disclaimer

This tool is for educational and personal use only. Users are responsible for ensuring they have the legal right to download content from YouTube. Please respect copyright laws and YouTube's Terms of Service.

