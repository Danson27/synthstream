// Configuration
const API_URL = 'http://localhost:5000/api';
let currentUser = null;
let authToken = null;
let currentVideo = null;
let watchStartTime = 0;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    loadVideos();
});

// Authentication Functions
function checkAuth() {
    authToken = localStorage.getItem('authToken');
    if (authToken) {
        fetchCurrentUser();
    }
}

async function fetchCurrentUser() {
    try {
        const response = await fetch(`${API_URL}/auth/me`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            currentUser = data.user;
            updateUIForLoggedInUser();
        } else {
            logout();
        }
    } catch (error) {
        console.error('Auth check failed:', error);
    }
}

function updateUIForLoggedInUser() {
    document.getElementById('authButtons').classList.add('hidden');
    document.getElementById('userMenu').classList.remove('hidden');
    
    const avatar = document.getElementById('userAvatar');
    avatar.textContent = currentUser.displayName.charAt(0).toUpperCase();
    
    // Add upload button to nav
    const navLinks = document.querySelector('.nav-links');
    if (!document.getElementById('uploadNavBtn')) {
        const uploadBtn = document.createElement('button');
        uploadBtn.id = 'uploadNavBtn';
        uploadBtn.className = 'btn btn-primary';
        uploadBtn.textContent = '⚡ Upload';
        uploadBtn.onclick = openUploadModal;
        navLinks.insertBefore(uploadBtn, document.getElementById('userMenu'));
    }
}

async function handleRegister(event) {
    event.preventDefault();
    
    const username = document.getElementById('registerUsername').value;
    const displayName = document.getElementById('registerDisplayName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    
    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, displayName, email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            authToken = data.token;
            localStorage.setItem('authToken', authToken);
            currentUser = data.user;
            closeModal('registerModal');
            updateUIForLoggedInUser();
            showSuccess('Account created successfully!');
        } else {
            showError('registerError', data.message || 'Registration failed');
        }
    } catch (error) {
        console.error('Register error:', error);
        showError('registerError', 'Network error. Please try again.');
    }
}

async function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            authToken = data.token;
            localStorage.setItem('authToken', authToken);
            currentUser = data.user;
            closeModal('loginModal');
            updateUIForLoggedInUser();
            showSuccess('Logged in successfully!');
        } else {
            showError('loginError', data.message || 'Login failed');
        }
    } catch (error) {
        console.error('Login error:', error);
        showError('loginError', 'Network error. Please try again.');
    }
}

function logout() {
    authToken = null;
    currentUser = null;
    localStorage.removeItem('authToken');
    
    document.getElementById('authButtons').classList.remove('hidden');
    document.getElementById('userMenu').classList.add('hidden');
    
    const uploadBtn = document.getElementById('uploadNavBtn');
    if (uploadBtn) {
        uploadBtn.remove();
    }
    
    loadVideos();
}

// Video Functions
async function loadVideos(category = 'all', sort = 'recent') {
    try {
        const params = new URLSearchParams({
            category: category,
            sort: sort,
            limit: 20
        });
        
        const headers = {};
        if (authToken) {
            headers['Authorization'] = `Bearer ${authToken}`;
        }
        
        const response = await fetch(`${API_URL}/videos?${params}`, { headers });
        const data = await response.json();
        
        renderVideos(data.videos);
    } catch (error) {
        console.error('Load videos error:', error);
        showError('mainContent', 'Failed to load videos. Please refresh the page.');
    }
}

function renderVideos(videos) {
    const grid = document.getElementById('videoGrid');
    
    if (!videos || videos.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-secondary);">No videos found</p>';
        return;
    }
    
    grid.innerHTML = videos.map(video => `
        <div class="video-card" onclick="openVideo('${video._id}')">
            <div class="video-thumbnail">
                ${video.thumbnailUrl ? `<img src="${API_URL.replace('/api', '')}${video.thumbnailUrl}" alt="${video.title}">` : ''}
                <span class="ai-badge">AI Generated</span>
                <span class="duration">${formatDuration(video.duration)}</span>
                <div class="play-icon"></div>
            </div>
            <div class="video-info">
                <h3 class="video-title">${escapeHtml(video.title)}</h3>
                <div class="video-meta">
                    <span class="creator">${escapeHtml(video.creator.displayName)}</span>
                    <div class="stats">
                        <span class="quality-score">⭐ ${video.qualityScore.toFixed(1)}</span>
                        <span>${formatViews(video.views)} views</span>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

async function openVideo(videoId) {
    try {
        const headers = {};
        if (authToken) {
            headers['Authorization'] = `Bearer ${authToken}`;
        }
        
        const response = await fetch(`${API_URL}/videos/${videoId}`, { headers });
        const data = await response.json();
        
        currentVideo = data.video;
        displayVideoPlayer(data.video);
        
        watchStartTime = Date.now();
    } catch (error) {
        console.error('Load video error:', error);
        alert('Failed to load video');
    }
}

function displayVideoPlayer(video) {
    // Set video source
    const player = document.getElementById('videoPlayer');
    player.src = `${API_URL}/videos/${video._id}/stream`;
    
    // Set title and meta
    document.getElementById('playerTitle').textContent = video.title;
    document.getElementById('playerMeta').innerHTML = `
        <span>${formatViews(video.views)} views</span>
        <span>⭐ ${video.qualityScore.toFixed(1)}</span>
        <span>${new Date(video.createdAt).toLocaleDateString()}</span>
    `;
    
    // Creator info
    const creatorInfo = document.getElementById('creatorInfo');
    creatorInfo.innerHTML = `
        <div class="creator-avatar">${video.creator.displayName.charAt(0).toUpperCase()}</div>
        <div class="creator-details">
            <h3>${escapeHtml(video.creator.displayName)}</h3>
            <p style="color: var(--text-secondary);">@${escapeHtml(video.creator.username)}</p>
        </div>
        ${currentUser && currentUser._id !== video.creator._id ? 
            `<button class="btn btn-secondary" style="margin-left: auto;" onclick="followCreator('${video.creator._id}')">
                ${video.isFollowingCreator ? 'Following' : '+ Follow'}
            </button>` : ''}
    `;
    
    // Description
    document.getElementById('playerDescription').textContent = video.description;
    
    // Tags
    const tagsContainer = document.getElementById('playerTags');
    tagsContainer.innerHTML = video.tags && video.tags.length > 0 ? 
        video.tags.map(tag => `<span class="tag">#${tag}</span>`).join('') : 
        `<span class="tag">#${video.category}</span><span class="tag">#${video.aiTool}</span>`;
    
    // Social actions
    updateSocialButtons(video);
    
    // Comments
    loadComments(video);
    
    // Show player
    document.getElementById('videoPlayerModal').classList.add('active');
    document.body.style.overflow = 'hidden';
    
    // Track watch progress
    player.addEventListener('timeupdate', trackWatchProgress);
    player.addEventListener('ended', onVideoEnded);
}

function updateSocialButtons(video) {
    const likeBtn = document.getElementById('likeBtn');
    const dislikeBtn = document.getElementById('dislikeBtn');
    
    document.getElementById('likeCount').textContent = video.likes.length;
    document.getElementById('dislikeCount').textContent = video.dislikes.length;
    
    if (!currentUser) {
        likeBtn.onclick = () => alert('Please login to like videos');
        dislikeBtn.onclick = () => alert('Please login to interact');
        return;
    }
    
    if (video.isLiked) {
        likeBtn.classList.add('active');
    } else {
        likeBtn.classList.remove('active');
    }
    
    if (video.isDisliked) {
        dislikeBtn.classList.add('active');
    } else {
        dislikeBtn.classList.remove('active');
    }
}

async function likeVideo() {
    if (!currentUser) {
        alert('Please login to like videos');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/videos/${currentVideo._id}/like`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            currentVideo.likes = Array(data.likes).fill(null);
            currentVideo.dislikes = Array(data.dislikes).fill(null);
            currentVideo.isLiked = !currentVideo.isLiked;
            currentVideo.isDisliked = false;
            updateSocialButtons(currentVideo);
        }
    } catch (error) {
        console.error('Like error:', error);
    }
}

async function dislikeVideo() {
    if (!currentUser) {
        alert('Please login to dislike videos');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/videos/${currentVideo._id}/dislike`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            currentVideo.likes = Array(data.likes).fill(null);
            currentVideo.dislikes = Array(data.dislikes).fill(null);
            currentVideo.isDisliked = !currentVideo.isDisliked;
            currentVideo.isLiked = false;
            updateSocialButtons(currentVideo);
        }
    } catch (error) {
        console.error('Dislike error:', error);
    }
}

function loadComments(video) {
    const commentsList = document.getElementById('commentsList');
    const commentCount = document.getElementById('commentCount');
    
    commentCount.textContent = video.comments.length;
    
    if (!currentUser) {
        document.getElementById('commentForm').innerHTML = 
            '<p style="text-align: center; color: var(--text-secondary);">Please <a onclick="openLoginModal()" style="color: var(--accent-cyan); cursor: pointer;">login</a> to comment</p>';
    }
    
    if (video.comments.length === 0) {
        commentsList.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">No comments yet. Be the first!</p>';
        return;
    }
    
    commentsList.innerHTML = video.comments.map(comment => `
        <div class="comment">
            <div class="comment-header">
                <span class="comment-author">${escapeHtml(comment.user.displayName)}</span>
                <span class="comment-date">${formatDate(comment.createdAt)}</span>
            </div>
            <div class="comment-text">${escapeHtml(comment.text)}</div>
        </div>
    `).join('');
}

async function addComment() {
    if (!currentUser) {
        alert('Please login to comment');
        return;
    }
    
    const input = document.getElementById('commentInput');
    const text = input.value.trim();
    
    if (!text) return;
    
    try {
        const response = await fetch(`${API_URL}/videos/${currentVideo._id}/comment`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ text })
        });
        
        if (response.ok) {
            const data = await response.json();
            currentVideo.comments.push(data.comment);
            loadComments(currentVideo);
            input.value = '';
        }
    } catch (error) {
        console.error('Comment error:', error);
        alert('Failed to post comment');
    }
}

function trackWatchProgress() {
    // Track every 5 seconds
    const player = document.getElementById('videoPlayer');
    if (Math.floor(player.currentTime) % 5 === 0 && player.currentTime > 0) {
        sendWatchProgress(false);
    }
}

function onVideoEnded() {
    sendWatchProgress(true);
}

async function sendWatchProgress(completed) {
    if (!currentUser || !currentVideo) return;
    
    const watchTime = Math.floor((Date.now() - watchStartTime) / 1000);
    
    try {
        await fetch(`${API_URL}/videos/${currentVideo._id}/watch-progress`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ watchTime, completed })
        });
    } catch (error) {
        console.error('Watch progress error:', error);
    }
}

function closeVideoPlayer() {
    const player = document.getElementById('videoPlayer');
    player.pause();
    player.removeEventListener('timeupdate', trackWatchProgress);
    player.removeEventListener('ended', onVideoEnded);
    
    if (currentUser) {
        sendWatchProgress(false);
    }
    
    document.getElementById('videoPlayerModal').classList.remove('active');
    document.body.style.overflow = 'auto';
    currentVideo = null;
}

function shareVideo() {
    if (navigator.share) {
        navigator.share({
            title: currentVideo.title,
            text: `Check out this AI video: ${currentVideo.title}`,
            url: window.location.href
        });
    } else {
        const url = window.location.href;
        navigator.clipboard.writeText(url);
        alert('Link copied to clipboard!');
    }
}

// Upload Functions
async function handleUpload(event) {
    event.preventDefault();
    
    if (!currentUser) {
        alert('Please login to upload videos');
        return;
    }
    
    const videoFile = document.getElementById('videoFile').files[0];
    const thumbnailFile = document.getElementById('thumbnailFile').files[0];
    const title = document.getElementById('uploadTitle').value;
    const description = document.getElementById('uploadDescription').value;
    const aiTool = document.getElementById('uploadAITool').value;
    const category = document.getElementById('uploadCategory').value;
    
    if (!videoFile) {
        showError('uploadError', 'Please select a video file');
        return;
    }
    
    // Get video duration
    const duration = await getVideoDuration(videoFile);
    
    const formData = new FormData();
    formData.append('video', videoFile);
    if (thumbnailFile) {
        formData.append('thumbnail', thumbnailFile);
    }
    formData.append('title', title);
    formData.append('description', description);
    formData.append('aiTool', aiTool);
    formData.append('category', category);
    formData.append('duration', Math.floor(duration));
    formData.append('tags', JSON.stringify([category, aiTool]));
    
    // Show loading
    const uploadBtn = document.getElementById('uploadBtn');
    const uploadBtnText = document.getElementById('uploadBtnText');
    const uploadSpinner = document.getElementById('uploadSpinner');
    
    uploadBtn.disabled = true;
    uploadBtnText.classList.add('hidden');
    uploadSpinner.classList.remove('hidden');
    
    try {
        const response = await fetch(`${API_URL}/videos/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`
            },
            body: formData
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showError('uploadSuccess', 'Video uploaded successfully!', true);
            document.getElementById('uploadForm').reset();
            document.getElementById('videoFileName').textContent = '📹 Click to select video file';
            document.getElementById('thumbnailFileName').textContent = '🖼️ Click to select thumbnail';
            
            setTimeout(() => {
                closeModal('uploadModal');
                loadVideos();
            }, 2000);
        } else {
            showError('uploadError', data.message || 'Upload failed');
        }
    } catch (error) {
        console.error('Upload error:', error);
        showError('uploadError', 'Network error. Please try again.');
    } finally {
        uploadBtn.disabled = false;
        uploadBtnText.classList.remove('hidden');
        uploadSpinner.classList.add('hidden');
    }
}

function getVideoDuration(file) {
    return new Promise((resolve) => {
        const video = document.createElement('video');
        video.preload = 'metadata';
        
        video.onloadedmetadata = function() {
            window.URL.revokeObjectURL(video.src);
            resolve(video.duration);
        };
        
        video.src = URL.createObjectURL(file);
    });
}

function updateFileName() {
    const file = document.getElementById('videoFile').files[0];
    if (file) {
        document.getElementById('videoFileName').textContent = `📹 ${file.name}`;
    }
}

function updateThumbnailName() {
    const file = document.getElementById('thumbnailFile').files[0];
    if (file) {
        document.getElementById('thumbnailFileName').textContent = `🖼️ ${file.name}`;
    }
}

// UI Functions
function filterByCategory(category) {
    document.querySelectorAll('.filter-pill').forEach(pill => {
        pill.classList.remove('active');
        if (pill.dataset.filter === category) {
            pill.classList.add('active');
        }
    });
    
    loadVideos(category);
}

function searchVideos() {
    const searchTerm = document.getElementById('searchInput').value;
    if (searchTerm.trim()) {
        // Implement search
        console.log('Searching for:', searchTerm);
    }
}

function openLoginModal() {
    document.getElementById('loginModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function openRegisterModal() {
    document.getElementById('registerModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function openUploadModal() {
    if (!currentUser) {
        alert('Please login to upload videos');
        openLoginModal();
        return;
    }
    document.getElementById('uploadModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
    document.body.style.overflow = 'auto';
    
    // Clear error messages
    const errorDiv = document.getElementById(modalId.replace('Modal', 'Error'));
    if (errorDiv) {
        errorDiv.innerHTML = '';
    }
}

function showError(elementId, message, isSuccess = false) {
    const element = document.getElementById(elementId);
    if (element) {
        element.innerHTML = `<div class="${isSuccess ? 'success-message' : 'error-message'}">${message}</div>`;
        
        if (isSuccess) {
            setTimeout(() => {
                element.innerHTML = '';
            }, 3000);
        }
    }
}

function showSuccess(message) {
    // Simple toast notification
    const toast = document.createElement('div');
    toast.className = 'success-message';
    toast.style.position = 'fixed';
    toast.style.top = '20px';
    toast.style.right = '20px';
    toast.style.zIndex = '9999';
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Utility Functions
function formatDuration(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatViews(views) {
    if (views >= 1000000) {
        return (views / 1000000).toFixed(1) + 'M';
    } else if (views >= 1000) {
        return (views / 1000).toFixed(1) + 'K';
    }
    return views.toString();
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    
    return date.toLocaleDateString();
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

function loadHome() {
    loadVideos();
}

function showExplore() {
    // Implement explore page
    console.log('Explore');
}

function showCommunity() {
    // Implement community page
    console.log('Community');
}

async function followCreator(creatorId) {
    if (!currentUser) {
        alert('Please login to follow creators');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/auth/follow/${creatorId}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        if (response.ok) {
            currentVideo.isFollowingCreator = !currentVideo.isFollowingCreator;
            displayVideoPlayer(currentVideo);
        }
    } catch (error) {
        console.error('Follow error:', error);
    }
}

// Close modals on outside click
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeVideoPlayer();
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('active');
        });
        document.body.style.overflow = 'auto';
    }
});
