// ===== API Configuration =====
const API_BASE_URL = 'http://localhost:8000';

// ===== Theme Management =====
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
    const icon = document.querySelector('.theme-icon');
    if (icon) {
        icon.textContent = theme === 'dark' ? '🌙' : '☀️';
    }
}

// ===== Particle Background =====
function initParticles() {
    const canvas = document.getElementById('particleCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = [];
    const particleCount = 50;

    class Particle {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.size = Math.random() * 2 + 1;
            this.speedX = Math.random() * 0.5 - 0.25;
            this.speedY = Math.random() * 0.5 - 0.25;
            this.opacity = Math.random() * 0.5 + 0.2;
        }

        update() {
            this.x += this.speedX;
            this.y += this.speedY;

            if (this.x > canvas.width) this.x = 0;
            if (this.x < 0) this.x = canvas.width;
            if (this.y > canvas.height) this.y = 0;
            if (this.y < 0) this.y = canvas.height;
        }

        draw() {
            ctx.fillStyle = `rgba(0, 234, 255, ${this.opacity})`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle());
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(particle => {
            particle.update();
            particle.draw();
        });
        requestAnimationFrame(animate);
    }

    animate();

    window.addEventListener('resize', () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    });
}

// ===== URL Validation =====
function isValidYouTubeUrl(url) {
    const patterns = [
        /^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\/.+/,
        /^https?:\/\/youtube\.com\/watch\?v=[\w-]+/,
        /^https?:\/\/youtu\.be\/[\w-]+/,
        /^https?:\/\/www\.youtube\.com\/embed\/[\w-]+/,
        /^https?:\/\/m\.youtube\.com\/watch\?v=[\w-]+/
    ];
    return patterns.some(pattern => pattern.test(url));
}

function extractVideoId(url) {
    const patterns = [
        /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
        /youtube\.com\/.*[?&]v=([^&\n?#]+)/
    ];
    
    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match) return match[1];
    }
    return null;
}

// ===== API Calls =====
async function fetchVideoInfo(url) {
    try {
        showLoading();
        hideError();

        const response = await fetch(`${API_BASE_URL}/api/info`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ url }),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ detail: 'Failed to fetch video information' }));
            throw new Error(errorData.detail || 'Failed to fetch video information');
        }

        const data = await response.json();
        hideLoading();
        return data;
    } catch (error) {
        hideLoading();
        const errorMessage = error.message || 'Failed to fetch video information. Please check the URL and try again.';
        showError(errorMessage);
        throw error;
    }
}

async function downloadVideo(url, quality) {
    try {
        showLoading();
        hideError();

        const response = await fetch(`${API_BASE_URL}/api/download/video`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ url, quality }),
        });

        if (!response.ok) {
            throw new Error('Download failed');
        }

        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `video_${quality}.mp4`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(downloadUrl);

        hideLoading();
        addToHistory(url, 'video', quality);
        showSuccess('Video downloaded successfully!');
    } catch (error) {
        hideLoading();
        showError('Download failed. Please try again.');
    }
}

async function downloadAudio(url, bitrate) {
    try {
        showLoading();
        hideError();

        const response = await fetch(`${API_BASE_URL}/api/download/audio`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ url, bitrate }),
        });

        if (!response.ok) {
            throw new Error('Download failed');
        }

        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `audio_${bitrate}.mp3`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(downloadUrl);

        hideLoading();
        addToHistory(url, 'audio', bitrate);
        showSuccess('Audio downloaded successfully!');
    } catch (error) {
        hideLoading();
        showError('Download failed. Please try again.');
    }
}

// ===== UI Updates =====
function displayVideoInfo(videoInfo) {
    const videoInfoCard = document.getElementById('videoInfoCard');
    const thumbnail = document.getElementById('videoThumbnail');
    const title = document.getElementById('videoTitle');
    const duration = document.getElementById('videoDuration');
    const channel = document.getElementById('videoChannel');
    const views = document.getElementById('videoViews');
    const videoQualities = document.getElementById('videoQualities');
    const audioQualities = document.getElementById('audioQualities');

    // Set video info
    thumbnail.src = videoInfo.thumbnail || `https://img.youtube.com/vi/${videoInfo.video_id}/maxresdefault.jpg`;
    title.textContent = videoInfo.title || 'Unknown Title';
    duration.textContent = formatDuration(videoInfo.duration);
    channel.textContent = videoInfo.channel || 'Unknown Channel';
    views.textContent = formatViews(videoInfo.views) || 'Unknown Views';

    // Create video quality buttons
    videoQualities.innerHTML = '';
    const videoQualitiesList = ['144p', '240p', '360p', '480p', '720p', '1080p'];
    videoQualitiesList.forEach(quality => {
        const btn = document.createElement('button');
        btn.className = 'btn btn-quality';
        btn.textContent = quality;
        btn.onclick = () => downloadVideo(videoInfo.url, quality);
        videoQualities.appendChild(btn);
    });

    // Create audio quality buttons
    audioQualities.innerHTML = '';
    const audioBitrates = ['64kbps', '128kbps', '192kbps', '256kbps', '320kbps'];
    audioBitrates.forEach(bitrate => {
        const btn = document.createElement('button');
        btn.className = 'btn btn-quality';
        btn.textContent = bitrate;
        btn.onclick = () => downloadAudio(videoInfo.url, bitrate);
        audioQualities.appendChild(btn);
    });

    videoInfoCard.style.display = 'block';
    videoInfoCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function formatDuration(seconds) {
    if (!seconds) return '00:00';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

function formatViews(views) {
    if (!views) return '';
    if (views >= 1000000) {
        return `${(views / 1000000).toFixed(1)}M views`;
    } else if (views >= 1000) {
        return `${(views / 1000).toFixed(1)}K views`;
    }
    return `${views} views`;
}

function showLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) overlay.style.display = 'flex';
}

function hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) overlay.style.display = 'none';
}

function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 5000);
    }
}

function showSuccess(message) {
    // Create temporary success message
    const successDiv = document.createElement('div');
    successDiv.className = 'error-message';
    successDiv.style.background = 'rgba(0, 234, 255, 0.1)';
    successDiv.style.borderColor = 'rgba(0, 234, 255, 0.5)';
    successDiv.style.color = 'var(--neon-cyan)';
    successDiv.textContent = message;
    document.querySelector('.hero-content').appendChild(successDiv);
    
    setTimeout(() => {
        successDiv.remove();
    }, 3000);
}

function hideError() {
    const errorDiv = document.getElementById('errorMessage');
    if (errorDiv) errorDiv.style.display = 'none';
}

// ===== History Management =====
function addToHistory(url, type, quality) {
    const videoId = extractVideoId(url);
    if (!videoId) return;

    const history = getHistory();
    const historyItem = {
        url,
        videoId,
        type,
        quality,
        timestamp: Date.now(),
        thumbnail: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
    };

    // Remove duplicates
    const filtered = history.filter(item => item.videoId !== videoId);
    filtered.unshift(historyItem);
    
    // Keep only last 5
    const limited = filtered.slice(0, 5);
    localStorage.setItem('axiomflux_history', JSON.stringify(limited));
    displayHistory();
}

function getHistory() {
    const history = localStorage.getItem('axiomflux_history');
    return history ? JSON.parse(history) : [];
}

function displayHistory() {
    const history = getHistory();
    const historySection = document.getElementById('historySection');
    const historyList = document.getElementById('historyList');

    if (history.length === 0) {
        if (historySection) historySection.style.display = 'none';
        return;
    }

    if (historySection) historySection.style.display = 'block';
    if (!historyList) return;

    historyList.innerHTML = '';
    history.forEach(item => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        historyItem.innerHTML = `
            <img src="${item.thumbnail}" alt="Thumbnail" class="history-thumbnail">
            <div class="history-title">${item.type.toUpperCase()} - ${item.quality}</div>
            <div class="history-date">${formatDate(item.timestamp)}</div>
        `;
        historyItem.onclick = () => {
            document.getElementById('youtubeUrl').value = item.url;
            handleFetch();
        };
        historyList.appendChild(historyItem);
    });
}

function formatDate(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// ===== Event Handlers =====
async function handleFetch() {
    const urlInput = document.getElementById('youtubeUrl');
    const url = urlInput.value.trim();

    if (!url) {
        showError('Please enter a YouTube URL');
        return;
    }

    if (!isValidYouTubeUrl(url)) {
        showError('Please enter a valid YouTube URL');
        return;
    }

    try {
        const videoInfo = await fetchVideoInfo(url);
        displayVideoInfo({ ...videoInfo, url });
    } catch (error) {
        console.error('Error fetching video info:', error);
    }
}

async function handlePaste() {
    const urlInput = document.getElementById('youtubeUrl');
    
    try {
        const text = await navigator.clipboard.readText();
        if (isValidYouTubeUrl(text)) {
            urlInput.value = text;
            urlInput.classList.add('copy-success');
            setTimeout(() => {
                urlInput.classList.remove('copy-success');
            }, 500);
            // Auto-fetch after paste
            setTimeout(() => handleFetch(), 300);
        } else {
            showError('Clipboard does not contain a valid YouTube URL');
        }
    } catch (error) {
        showError('Failed to read clipboard. Please paste manually.');
    }
}

// ===== Page Loader =====
function hidePageLoader() {
    const pageLoader = document.getElementById('pageLoader');
    if (pageLoader) {
        setTimeout(() => {
            pageLoader.classList.add('hidden');
            setTimeout(() => {
                pageLoader.style.display = 'none';
            }, 500);
        }, 1000); // Show loader for at least 1 second
    }
}

// ===== Initialize =====
document.addEventListener('DOMContentLoaded', () => {
    // Initialize theme
    initTheme();
    
    // Initialize particles
    initParticles();
    
    // Display history
    displayHistory();
    
    // Hide page loader
    hidePageLoader();

    // Event listeners
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }

    const fetchBtn = document.getElementById('fetchBtn');
    if (fetchBtn) {
        fetchBtn.addEventListener('click', handleFetch);
    }

    const pasteBtn = document.getElementById('pasteBtn');
    if (pasteBtn) {
        pasteBtn.addEventListener('click', handlePaste);
    }

    const urlInput = document.getElementById('youtubeUrl');
    if (urlInput) {
        urlInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                handleFetch();
            }
        });

        // Auto-detect paste
        urlInput.addEventListener('paste', (e) => {
            setTimeout(() => {
                const pastedText = urlInput.value.trim();
                if (isValidYouTubeUrl(pastedText)) {
                    urlInput.classList.add('copy-success');
                    setTimeout(() => {
                        urlInput.classList.remove('copy-success');
                        handleFetch();
                    }, 500);
                }
            }, 100);
        });
    }
});

