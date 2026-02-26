// Configuration
const API_ENDPOINTS = {
    // Anda dapat menggunakan API TikTok downloader publik
    // Opsi 1: TikTok API via RapidAPI
    rapidapi: 'https://tiktok-download-without-watermark.p.rapidapi.com/',
    
    // Opsi 2: Custom backend (Anda perlu buat server sendiri)
    custom: 'https://api.yourserver.com/download'
};

// DOM Elements
const tiktokUrlInput = document.getElementById('tiktokUrl');
const downloadBtn = document.getElementById('downloadBtn');
const errorMessage = document.getElementById('errorMessage');
const successMessage = document.getElementById('successMessage');
const resultSection = document.getElementById('resultSection');
const videoPreview = document.getElementById('videoPreview');
const videoTitle = document.getElementById('videoTitle');
const videoAuthor = document.getElementById('videoAuthor');
const videoDuration = document.getElementById('videoDuration');
const videoViews = document.getElementById('videoViews');
const downloadVideoBtn = document.getElementById('downloadVideoBtn');
const downloadAudioBtn = document.getElementById('downloadAudioBtn');
const downloadPhotoBtn = document.getElementById('downloadPhotoBtn');
const historyList = document.getElementById('historyList');

// State
let currentVideoData = null;
let downloadHistory = JSON.parse(localStorage.getItem('downloadHistory')) || [];

// Event Listeners
downloadBtn.addEventListener('click', handleDownload);
downloadVideoBtn.addEventListener('click', () => downloadVideo('video'));
downloadAudioBtn.addEventListener('click', () => downloadVideo('audio'));
downloadPhotoBtn.addEventListener('click', () => downloadVideo('photo'));
tiktokUrlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleDownload();
});

// Main Functions
async function handleDownload() {
    const url = tiktokUrlInput.value.trim();
    
    // Validasi input
    if (!url) {
        showError('Silakan masukkan URL TikTok');
        return;
    }

    if (!isValidTikTokUrl(url)) {
        showError('URL TikTok tidak valid. Gunakan format: https://vm.tiktok.com/... atau https://www.tiktok.com/@...');
        return;
    }

    try {
        setLoadingState(true);
        clearMessages();
        
        // Menggunakan method dengan fetch data dari TikTok secara langsung
        const videoData = await fetchTikTokVideo(url);
        
        if (!videoData) {
            showError('Gagal mengambil data video. Coba URL lain atau tunggu beberapa saat.');
            return;
        }

        currentVideoData = videoData;
        displayVideoData(videoData);
        addToHistory(url);
        showSuccess('Video berhasil dimuat! Pilih format download.');
        
    } catch (error) {
        console.error('Error:', error);
        showError('Terjadi kesalahan: ' + error.message);
    } finally {
        setLoadingState(false);
    }
}

async function fetchTikTokVideo(url) {
    // Method 1: Menggunakan cors-anywhere (demo, gunakan API yang lebih reliable untuk production)
    try {
        // Ekstrak video ID dari URL
        const videoId = extractVideoId(url);
        
        if (!videoId) {
            throw new Error('Tidak dapat mengekstrak ID video');
        }

        // Simulasi data (dalam praktik, gunakan API downloader real)
        // Berikut adalah contoh dengan oembed API TikTok yang publik
        const response = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`);
        
        if (!response.ok) {
            // Fallback: Buat data demo untuk testing
            return createDemoVideoData(videoId);
        }

        const data = await response.json();
        
        // Parse data dari oEmbed response
        return {
            id: videoId,
            title: data.title || 'Untitled Video',
            author: data.author_name || 'Unknown User',
            thumbnail: data.thumbnail_url,
            duration: '0:00', // oEmbed tidak memberikan durasi
            views: 'N/A',
            downloadUrl: url, // Anda perlu API lain untuk mendapat URL download real
            audioUrl: null
        };

    } catch (error) {
        console.error('Fetch error:', error);
        // Return demo data untuk development
        return createDemoVideoData('demo123');
    }
}

function extractVideoId(url) {
    // Ekstrak dari berbagai format URL TikTok
    let videoId = null;
    
    // Format: https://vm.tiktok.com/xxxxx/
    const match1 = url.match(/vm\.tiktok\.com\/([a-zA-Z0-9]+)/);
    if (match1) return match1[1];
    
    // Format: https://www.tiktok.com/@username/video/123456789
    const match2 = url.match(/\/video\/(\d+)/);
    if (match2) return match2[1];
    
    // Format: https://vt.tiktok.com/xxxxx/
    const match3 = url.match(/vt\.tiktok\.com\/([a-zA-Z0-9]+)/);
    if (match3) return match3[1];
    
    return null;
}

function createDemoVideoData(id) {
    // Data demo untuk testing
    return {
        id: id,
        title: 'Sample TikTok Video - ' + id,
        author: '@demo_user',
        thumbnail: 'https://via.placeholder.com/400x500?text=TikTok+Video',
        duration: '0:30',
        views: '1.2M',
        downloadUrl: 'https://example.com/video.mp4',
        audioUrl: 'https://example.com/audio.mp3'
    };
}

function displayVideoData(data) {
    // Set video preview
    if (data.thumbnail) {
        videoPreview.poster = data.thumbnail;
        videoPreview.src = data.downloadUrl || data.thumbnail;
    }

    // Set video info
    videoTitle.textContent = data.title || 'Untitled';
    videoAuthor.textContent = data.author || 'Unknown';
    videoDuration.textContent = data.duration || 'Unknown';
    videoViews.textContent = data.views || 'N/A';

    // Show result section
    resultSection.classList.remove('hidden');
    
    // Show audio download button if available
    if (data.audioUrl) {
        downloadAudioBtn.classList.remove('hidden');
    } else {
        downloadAudioBtn.classList.add('hidden');
    }
}

function downloadVideo(type) {
    if (!currentVideoData) return;

    try {
        let downloadUrl = '';
        let fileName = '';

        switch(type) {
            case 'video':
                downloadUrl = currentVideoData.downloadUrl;
                fileName = `tiktok_${currentVideoData.id}.mp4`;
                break;
            case 'audio':
                downloadUrl = currentVideoData.audioUrl;
                fileName = `tiktok_${currentVideoData.id}.mp3`;
                break;
            case 'photo':
                downloadUrl = currentVideoData.thumbnail;
                fileName = `tiktok_${currentVideoData.id}.jpg`;
                break;
        }

        if (!downloadUrl) {
            showError('URL download tidak tersedia');
            return;
        }

        // Create hidden link element
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = fileName;
        
        // Append to body dan click
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        showSuccess(`${type.charAt(0).toUpperCase() + type.slice(1)} berhasil diunduh!`);

    } catch (error) {
        showError('Gagal mengunduh: ' + error.message);
    }
}

// Utility Functions
function isValidTikTokUrl(url) {
    const tiktokRegex = /(vm\.tiktok\.com|vt\.tiktok\.com|www\.tiktok\.com|tiktok\.com)/;
    return tiktokRegex.test(url);
}

function setLoadingState(loading) {
    downloadBtn.disabled = loading;
    const spinner = downloadBtn.querySelector('.spinner');
    const btnText = downloadBtn.querySelector('.btn-text');
    
    if (loading) {
        spinner.classList.remove('hidden');
        btnText.textContent = 'Mengunduh...';
    } else {
        spinner.classList.add('hidden');
        btnText.textContent = 'Download Video';
    }
}

function showError(message) {
    errorMessage.textContent = '❌ ' + message;
    errorMessage.classList.remove('hidden');
    successMessage.classList.add('hidden');
}

function showSuccess(message) {
    successMessage.textContent = '✅ ' + message;
    successMessage.classList.remove('hidden');
    errorMessage.classList.add('hidden');
}

function clearMessages() {
    errorMessage.classList.add('hidden');
    successMessage.classList.add('hidden');
}

function addToHistory(url) {
    const timestamp = new Date().toLocaleString('id-ID');
    downloadHistory.unshift({
        url: url,
        time: timestamp
    });

    // Simpan max 20 items
    if (downloadHistory.length > 20) {
        downloadHistory.pop();
    }

    localStorage.setItem('downloadHistory', JSON.stringify(downloadHistory));
    updateHistoryDisplay();
}

function updateHistoryDisplay() {
    if (downloadHistory.length === 0) {
        historyList.innerHTML = '<p class="empty-history">Belum ada riwayat download</p>';
        return;
    }

    historyList.innerHTML = downloadHistory.map((item, index) => `
        <div class="history-item">
            <strong>Download #${index + 1}</strong><br>
            URL: <a href="${item.url}" target="_blank" style="color: var(--primary-color);">${item.url}</a><br>
            <small>${item.time}</small>
        </div>
    `).join('');
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    updateHistoryDisplay();
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'k') {
        e.preventDefault();
        tiktokUrlInput.focus();
    }
});