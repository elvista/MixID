const uploadSection = document.getElementById('uploadSection');
const processingSection = document.getElementById('processingSection');
const resultsSection = document.getElementById('resultsSection');
const errorSection = document.getElementById('errorSection');

const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const uploadButton = document.getElementById('uploadButton');

const urlInput = document.getElementById('urlInput');
const processButton = document.getElementById('processButton');

const processingStatus = document.getElementById('processingStatus');
const sidebarStatus = document.getElementById('sidebarStatus');
const progressFill = document.getElementById('progressFill');
const progressSidebar = document.getElementById('progressSidebar');

const resultsList = document.getElementById('resultsList');
const trackCount = document.getElementById('trackCount');
const newAnalysisButton = document.getElementById('newAnalysisButton');

const errorMessage = document.getElementById('errorMessage');
const retryButton = document.getElementById('retryButton');

function initializeEventListeners() {
  uploadButton.addEventListener('click', () => {
    fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFileUpload(e.target.files[0]);
    }
  });

  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
  });

  uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
  });

  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
    
    if (e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  });

  uploadArea.addEventListener('click', (e) => {
    if (e.target === uploadArea || e.target.classList.contains('upload-text')) {
      fileInput.click();
    }
  });

  processButton.addEventListener('click', () => {
    const url = urlInput.value.trim();
    if (url) {
      const type = detectUrlType(url);
      if (type) {
        handleLinkProcessing(url, type);
      } else {
        showError('Invalid URL. Please enter a YouTube or SoundCloud link.');
      }
    }
  });

  urlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      processButton.click();
    }
  });
}

function detectUrlType(url) {
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    return 'youtube';
  }
  if (url.includes('soundcloud.com')) {
    return 'soundcloud';
  }
  return null;
}

let currentFilter = 'all';

function initializeMoreEventListeners() {
  const exportTextButton = document.getElementById('exportTextButton');
  const exportSpotifyButton = document.getElementById('exportSpotifyButton');

  exportTextButton.addEventListener('click', exportAsText);
  exportSpotifyButton.addEventListener('click', exportToSpotify);

  newAnalysisButton.addEventListener('click', () => {
    showSection('upload');
    fileInput.value = '';
    urlInput.value = '';
  });

  retryButton.addEventListener('click', () => {
    showSection('upload');
  });

  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('filter-button')) {
      document.querySelectorAll('.filter-button').forEach(btn => btn.classList.remove('active'));
      e.target.classList.add('active');
      
      currentFilter = e.target.dataset.filter;
      applyConfidenceFilter();
    }
  });
}

function applyConfidenceFilter() {
  const resultItems = resultsList.querySelectorAll('.result-item');
  let visibleCount = 0;
  
  resultItems.forEach(item => {
    if (item.classList.contains('processing-indicator')) {
      return;
    }
    
    const confidenceBadge = item.querySelector('.confidence-badge');
    let confidence = 0;
    
    if (confidenceBadge) {
      const confidenceText = confidenceBadge.textContent.trim();
      const confidenceValue = parseInt(confidenceText);
      if (!isNaN(confidenceValue)) {
        confidence = confidenceValue / 100;
      }
    }
    
    let shouldShow = false;
    
    switch (currentFilter) {
      case 'all':
        shouldShow = true; // Show everything
        break;
      case 'high-medium':
        shouldShow = confidence >= 0.40;
        break;
      case 'high':
        shouldShow = confidence >= 0.80;
        break;
      default:
        shouldShow = true;
    }
    
    if (shouldShow) {
      item.style.display = '';
      visibleCount++;
    } else {
      item.style.display = 'none';
    }
  });
  
  trackCount.textContent = visibleCount;
}

async function handleFileUpload(file) {
  const formData = new FormData();
  formData.append('audio', file);
  
  uploadSection.classList.add('hidden');
  if (progressSidebar) {
    progressSidebar.style.display = 'block';
  }
  updateProgress(0, 'Uploading file...', 0, 1);
  
  try {
    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Upload failed');
    }
    
    if (data.success && data.sessionId) {
      connectToStream(data.sessionId);
    } else {
      throw new Error('No session ID received');
    }
  } catch (error) {
    console.error('Error:', error);
    showError(error.message);
  }
}

async function handleLinkProcessing(url, type) {
  uploadSection.classList.add('hidden');
  if (progressSidebar) {
    progressSidebar.style.display = 'block';
  }
  updateProgress(0, 'Downloading audio...', 0, 1);
  
  try {
    const response = await fetch('/api/process-link', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ url, type })
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Processing failed');
    }
    
    if (data.success && data.sessionId) {
      connectToStream(data.sessionId);
    } else {
      throw new Error('No session ID received');
    }
  } catch (error) {
    console.error('Error:', error);
    showError(error.message);
  }
}

let currentEventSource = null;
let currentSongs = [];
let currentMixtapeName = 'mixtape';

function connectToStream(sessionId) {
  if (currentEventSource) {
    try {
      currentEventSource.close();
    } catch (err) {}
    currentEventSource = null;
  }
  
  currentSongs = [];
  
  // Hide upload section and show bottom progress bar
  uploadSection.classList.add('hidden');
  if (progressSidebar) {
    progressSidebar.style.display = 'block';
  }
  // Restore bottom padding for progress bar
  resultsSection.classList.remove('progress-bar-hidden');
  updateProgress(0, 'Initializing...', 0, 1);
  
  resultsList.innerHTML = '<div class="processing-indicator">Processing...</div>';
  trackCount.textContent = '0';
  
  try {
    currentEventSource = new EventSource(`/api/stream/${sessionId}`);
    
    currentEventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        handleStreamUpdate(data);
      } catch (error) {
        console.error('Error parsing stream data:', error);
      }
    };
    
    currentEventSource.onerror = (error) => {
      console.error('Stream error:', error);
      if (currentEventSource) {
        currentEventSource.close();
        currentEventSource = null;
      }
      
      setTimeout(() => {
        const indicator = resultsList.querySelector('.processing-indicator');
        if (indicator) {
          showError('Connection lost. Please try again.');
        }
      }, 1000);
    };
  } catch (error) {
    console.error('Error connecting to stream:', error);
    showError('Failed to connect. Please try again.');
  }
}

function handleStreamUpdate(data) {
  switch (data.type) {
    case 'init':
      if (data.mixtapeName) {
        currentMixtapeName = data.mixtapeName;
        const mixtapeNameEl = document.getElementById('mixtapeName');
        if (mixtapeNameEl) {
          mixtapeNameEl.textContent = data.mixtapeName;
        }
      }
      updateProgress(0, `Starting analysis (${Math.round(data.duration / 60)} min audio)...`, 0, 1);
      break;
      
    case 'pass':
      const passLabels = {
        1: 'Pass 1/3: Quick Overview',
        2: 'Pass 2/3: Gap Filling',
        3: 'Pass 3/3: Verification',
        4: 'Finalizing Results'
      };
      updateProgress(
        ((data.pass - 1) / 4) * 100,
        `${passLabels[data.pass]} - ${data.description}`,
        data.pass - 1,
        4
      );
      break;
      
    case 'step':
      const stepLabels = {
        'segmenting': '🔪 Segmenting',
        'fingerprinting': '🔍 Fingerprinting',
        'matching': '✓ Matching'
      };
      
      updateStepIndicators(data.step);
      
      const passProgress = {
        1: { min: 0, max: 25 },
        2: { min: 25, max: 50 },
        3: { min: 50, max: 75 }
      };
      const range = passProgress[data.pass] || { min: 0, max: 100 };
      const percentage = range.min + ((data.segment / data.totalSegments) * (range.max - range.min));
      
      const statusText = `Pass ${data.pass} • Segment ${data.segment}/${data.totalSegments} • ${stepLabels[data.step]} at ${data.timestamp}`;
      updateProgress(percentage, statusText, data.segment, data.totalSegments);
      break;
      
    case 'progress':
      const passProgressBasic = {
        1: { min: 0, max: 25 },
        2: { min: 25, max: 50 },
        3: { min: 50, max: 75 }
      };
      const rangeBasic = passProgressBasic[data.pass] || { min: 0, max: 100 };
      const percentageBasic = rangeBasic.min + ((data.current / data.total) * (rangeBasic.max - rangeBasic.min));
      
      const progressStatusText = `Pass ${data.pass}: Processing segment ${data.current}/${data.total} at ${data.timestamp}`;
      updateProgress(percentageBasic, progressStatusText, data.current, data.total);
      break;
      
    case 'song':
      addSongToList(data.song);
      break;
      
    case 'final-track':
      updateTrackInList(data.track);
      break;
      
    case 'complete':
      updateProgress(100, `Complete! Found ${data.totalSongs} tracks (${data.totalSamples} samples analyzed)`, data.totalSongs, data.totalSongs);
      
      applyConfidenceFilter();
      
      const indicator = resultsList.querySelector('.processing-indicator');
      if (indicator) indicator.remove();
      
      // Hide progress bar with animation after showing completion
      if (progressSidebar) {
        setTimeout(() => {
          progressSidebar.style.animation = 'slideDownFadeOut 0.3s ease-out forwards';
          setTimeout(() => {
            progressSidebar.style.display = 'none';
            progressSidebar.style.animation = '';
            // Remove bottom padding from results section
            resultsSection.classList.add('progress-bar-hidden');
          }, 300);
        }, 2000);
      }
      
      if (currentEventSource) {
        try {
          currentEventSource.close();
        } catch (err) {}
        currentEventSource = null;
      }
      break;
      
    case 'error':
      showError(data.error);
      if (currentEventSource) {
        try {
          currentEventSource.close();
        } catch (err) {}
        currentEventSource = null;
      }
      break;
  }
}

function updateProgress(percentage, status, current, total) {
  const progressPercentage = document.getElementById('progressPercentage');
  const progressCompletion = document.getElementById('progressCompletion');
  
  // Update all progress fill elements (both processing and sidebar)
  const allProgressFills = document.querySelectorAll('.progress-fill');
  allProgressFills.forEach(fill => {
    fill.style.width = percentage + '%';
  });
  
  // Update all progress percentage elements
  const allProgressPercentages = document.querySelectorAll('.progress-percentage');
  allProgressPercentages.forEach(elem => {
    elem.textContent = Math.round(percentage) + '%';
  });
  
  if (current !== undefined && total !== undefined) {
    processingStatus.textContent = `${status}`;
    if (sidebarStatus) sidebarStatus.textContent = `${status}`;
  } else {
    processingStatus.textContent = status;
    if (sidebarStatus) sidebarStatus.textContent = status;
  }
  
  // Update all progress completion elements
  const allProgressCompletions = document.querySelectorAll('.progress-completion');
  allProgressCompletions.forEach(elem => {
    if (percentage >= 100) {
      elem.classList.remove('hidden');
    } else {
      elem.classList.add('hidden');
    }
  });
}

function updateStepIndicators(currentStep) {
  const indicators = document.querySelectorAll('.step-indicator');
  const steps = ['segmenting', 'fingerprinting', 'matching'];
  const currentIndex = steps.indexOf(currentStep);
  
  indicators.forEach((indicator, index) => {
    indicator.classList.remove('active', 'completed');
    
    if (index === currentIndex) {
      indicator.classList.add('active');
    } else if (index < currentIndex) {
      indicator.classList.add('completed');
    }
  });
}

function addSongToList(song) {
  const trackId = `${song.artist}-${song.title}`.toLowerCase().replace(/\s+/g, '-');
  const existingItem = resultsList.querySelector(`[data-track-id="${trackId}"]`);
  
  if (existingItem) {
    const existingConfidenceBadge = existingItem.querySelector('.confidence-badge');
    let existingConfidence = 0;
    if (existingConfidenceBadge) {
      existingConfidence = parseInt(existingConfidenceBadge.textContent) / 100;
    }
    
    const newConfidence = song.confidence || 0.5;
    if (newConfidence > existingConfidence) {
      const metaDiv = existingItem.querySelector('.result-meta');
      if (metaDiv) {
        const confidenceBadge = `<span class="confidence-badge confidence-${getConfidenceLevel(newConfidence)}">${Math.round(newConfidence * 100)}%</span>`;
        const passBadge = song.pass ? `<span class="pass-badge">Pass ${song.pass}</span>` : '';
        const bpmBadge = song.bpm ? `<span class="bpm-badge">🎵 ${Math.round(song.bpm)} BPM</span>` : '';
        const keyBadge = song.key ? `<span class="key-badge">🎹 ${escapeHtml(song.key)}</span>` : '';
        
        metaDiv.innerHTML = `
          <span class="service-badge">${escapeHtml(song.service)}</span>
          ${confidenceBadge}
          ${passBadge}
          ${bpmBadge}
          ${keyBadge}
          <span class="merge-badge">✓ Confirmed</span>
          ${song.album ? `<span>• ${escapeHtml(song.album)}</span>` : ''}
        `;
      }
    }
    return;
  }
  
  currentSongs.push(song);
  
  if (currentSongs.length === 1) {
    resultsSection.classList.remove('hidden');
  }
  
  const indicator = resultsList.querySelector('.processing-indicator');
  if (indicator) indicator.remove();
  
  const resultItem = document.createElement('div');
  resultItem.className = 'result-item fade-in';
  resultItem.dataset.trackId = trackId;
  resultItem.dataset.timestamp = parseTimestamp(song.timestamp);
  
  const confidenceBadge = song.confidence ? 
    `<span class="confidence-badge confidence-${getConfidenceLevel(song.confidence)}">${Math.round(song.confidence * 100)}%</span>` : '';
  
  const passBadge = song.pass ? `<span class="pass-badge">Pass ${song.pass}</span>` : '';
  const bpmBadge = song.bpm ? `<span class="bpm-badge">🎵 ${Math.round(song.bpm)} BPM</span>` : '';
  const keyBadge = song.key ? `<span class="key-badge">🎹 ${escapeHtml(song.key)}</span>` : '';
  
  resultItem.innerHTML = `
    <div class="result-timestamp">${escapeHtml(song.timestamp)}</div>
    <div class="result-info">
      <div class="result-title">${escapeHtml(song.title)}</div>
      <div class="result-artist">${escapeHtml(song.artist)}</div>
      <div class="result-meta">
        <span class="service-badge">${escapeHtml(song.service)}</span>
        ${confidenceBadge}
        ${passBadge}
        ${bpmBadge}
        ${keyBadge}
        ${song.album ? `<span>• ${escapeHtml(song.album)}</span>` : ''}
        ${song.repeated ? `<span class="repeat-badge">🔁 Played again</span>` : ''}
      </div>
    </div>
    <div class="result-actions">
      ${generateMusicLinks(song)}
    </div>
  `;
  
  resultsList.appendChild(resultItem);
  resultsList.scrollTop = resultsList.scrollHeight;
  
  applyConfidenceFilter();
}

function parseTimestamp(timestamp) {
  const parts = timestamp.split(':');
  if (parts.length === 2) {
    return parseInt(parts[0]) * 60 + parseInt(parts[1]);
  } else if (parts.length === 3) {
    return parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseInt(parts[2]);
  }
  return 0;
}

function updateTrackInList(track) {
  const trackId = `${track.artist}-${track.title}`.toLowerCase().replace(/\s+/g, '-');
  const existingItem = resultsList.querySelector(`[data-track-id="${trackId}"]`);
  
  if (existingItem) {
    const metaDiv = existingItem.querySelector('.result-meta');
    if (metaDiv) {
      const confidenceBadge = track.confidence ? 
        `<span class="confidence-badge confidence-${getConfidenceLevel(track.confidence)}">${Math.round(track.confidence * 100)}%</span>` : '';
      
      let warningBadge = '';
      if (track.warnings && track.warnings.length > 0) {
        warningBadge = `<span class="warning-badge" title="${track.warnings.join(', ')}">⚠️</span>`;
      }
      
      const durationText = track.duration ? `${Math.floor(track.duration / 60)}:${String(Math.floor(track.duration % 60)).padStart(2, '0')}` : '';
      const bpmBadge = track.bpm ? `<span class="bpm-badge">🎵 ${Math.round(track.bpm)} BPM</span>` : '';
      const keyBadge = track.key ? `<span class="key-badge">🎹 ${escapeHtml(track.key)}</span>` : '';
      
      metaDiv.innerHTML = `
        <span class="service-badge">${escapeHtml(track.service)}</span>
        ${confidenceBadge}
        ${warningBadge}
        ${track.verified ? '<span class="verified-badge">✓ Verified</span>' : ''}
        ${bpmBadge}
        ${keyBadge}
        ${durationText ? `<span>• ${durationText}</span>` : ''}
        ${track.album ? `<span>• ${escapeHtml(track.album)}</span>` : ''}
        ${track.repeated ? `<span class="repeat-badge">🔁 Played again</span>` : ''}
      `;
    }
  }
}

// Get confidence level class
function getConfidenceLevel(confidence) {
  if (confidence >= 0.8) return 'high';
  if (confidence >= 0.6) return 'medium';
  return 'low';
}

function showError(message) {
  showSection('error');
  errorMessage.textContent = message;
}

// Show section
function showSection(section) {
  uploadSection.classList.add('hidden');
  processingSection.classList.add('hidden');
  resultsSection.classList.add('hidden');
  errorSection.classList.add('hidden');
  
  switch (section) {
    case 'upload':
      uploadSection.classList.remove('hidden');
      break;
    case 'processing':
      processingSection.classList.remove('hidden');
      break;
    case 'results':
      resultsSection.classList.remove('hidden');
      break;
    case 'error':
      errorSection.classList.remove('hidden');
      break;
  }
}

function generateMusicLinks(song) {
  const links = [];
  
  const spotifyUrl = song.spotifyLink 
    ? song.spotifyLink 
    : `https://open.spotify.com/search/${encodeURIComponent(`${song.artist} ${song.title}`)}`;
  
  links.push(`
    <a href="${spotifyUrl}" target="_blank" class="music-link spotify" title="Open on Spotify">
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
      </svg>
    </a>
  `);
  
  const appleQuery = encodeURIComponent(`${song.artist} ${song.title}`);
  links.push(`
    <a href="https://music.apple.com/us/search?term=${appleQuery}" target="_blank" class="music-link apple" title="Open on Apple Music">
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M23.994 6.124a9.23 9.23 0 00-.24-2.19c-.317-1.31-1.062-2.31-2.18-3.043a5.022 5.022 0 00-1.877-.726 10.5 10.5 0 00-1.564-.15c-.04-.003-.083-.01-.124-.013H5.986c-.152.01-.303.017-.455.026-.747.043-1.49.123-2.193.4-1.336.53-2.3 1.452-2.865 2.78-.192.448-.292.925-.363 1.408a10.61 10.61 0 00-.1 1.18c0 .032-.007.062-.01.093v12.223c.01.14.017.283.027.424.05.815.154 1.624.497 2.373.65 1.42 1.738 2.353 3.234 2.801.42.127.856.187 1.293.228.555.053 1.11.06 1.667.06h11.03a12.5 12.5 0 001.57-.1c.822-.106 1.596-.35 2.296-.81a4.817 4.817 0 001.88-2.207c.186-.42.293-.87.37-1.324.113-.675.138-1.358.137-2.04-.002-3.8 0-7.595-.003-11.393zM9.33 4.957a.825.825 0 011.633-.13v6.002l6.945-2.18c.11-.03.226-.038.336-.013.336.076.507.404.425.74-.015.063-.04.123-.07.182-.09.17-.23.29-.41.35l-6.946 2.18v5.623a2.66 2.66 0 01-1.644 2.43 2.646 2.646 0 01-2.818-.54 2.654 2.654 0 01-.602-2.89c.332-.695.886-1.15 1.627-1.34.473-.12.953-.137 1.433-.03.248.055.487.143.718.26.044.02.084.05.135.08V4.956z"/>
      </svg>
    </a>
  `);
  
  const ytQuery = encodeURIComponent(`${song.artist} ${song.title}`);
  links.push(`
    <a href="https://music.youtube.com/search?q=${ytQuery}" target="_blank" class="music-link youtube" title="Open on YouTube Music">
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 0C5.376 0 0 5.376 0 12s5.376 12 12 12 12-5.376 12-12S18.624 0 12 0zm0 19.104c-3.924 0-7.104-3.18-7.104-7.104S8.076 4.896 12 4.896s7.104 3.18 7.104 7.104-3.18 7.104-7.104 7.104zm0-13.332c-3.432 0-6.228 2.796-6.228 6.228S8.568 18.228 12 18.228s6.228-2.796 6.228-6.228S15.432 5.772 12 5.772zM9.684 15.54V8.46L15.816 12l-6.132 3.54z"/>
      </svg>
    </a>
  `);
  
  return links.join('');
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

function sanitizeFilename(filename) {
  return filename
    .replace(/[<>:"/\\|?*]/g, '')
    .replace(/\s+/g, '_')
    .substring(0, 200);
}

function exportAsText() {
  const visibleSongs = getVisibleSongs();
  
  if (visibleSongs.length === 0) {
    alert('No songs to export!');
    return;
  }
  
  let textContent = '';
  
  visibleSongs.forEach((song) => {
    const timestamp = song.timestamp ? `[${song.timestamp}] ` : '';
    const bpmKey = [];
    if (song.bpm) bpmKey.push(`${Math.round(song.bpm)} BPM`);
    if (song.key) bpmKey.push(song.key);
    const metadata = bpmKey.length > 0 ? ` (${bpmKey.join(', ')})` : '';
    textContent += `${timestamp}${song.artist} - ${song.title}${metadata}\n`;
  });
  
  const filename = sanitizeFilename(currentMixtapeName) + '.txt';
  const blob = new Blob([textContent], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function exportToSpotify() {
  const visibleSongs = getVisibleSongs();
  
  if (visibleSongs.length === 0) {
    alert('No songs to export!');
    return;
  }
  
  const songsWithSpotify = visibleSongs.filter(s => s.spotifyLink && s.spotifyLink.trim() !== '');
  
  if (songsWithSpotify.length === 0) {
    alert('No songs have Spotify links available!');
    return;
  }
  
  const confirmed = confirm(
    `Create Spotify playlist with ${songsWithSpotify.length} songs?\n\n` +
    `Note: You'll need to have Spotify API configured.`
  );
  
  if (!confirmed) return;
  
  try {
    const trackIds = songsWithSpotify
      .map(song => {
        if (!song.spotifyLink) return null;
        const match = song.spotifyLink.match(/track\/([a-zA-Z0-9]+)/);
        return match ? match[1] : null;
      })
      .filter(id => id && id.length > 0);
    
    if (trackIds.length === 0) {
      alert('Could not extract valid Spotify track IDs from links!');
      return;
    }
    
    const playlistName = currentMixtapeName || `MixtapeID - ${new Date().toLocaleDateString()}`;
    const response = await fetch('/api/create-spotify-playlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        trackIds,
        playlistName: playlistName,
        filter: currentFilter
      })
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to create playlist');
    }
    
    if (data.playlistUrl) {
      const openNow = confirm(
        `✓ Playlist created successfully with ${data.addedTracks} songs!\n\n` +
        `Open in Spotify now?`
      );
      
      if (openNow) {
        window.open(data.playlistUrl, '_blank');
      }
    } else {
      alert('✓ Playlist created successfully!');
    }
  } catch (error) {
    console.error('Error creating Spotify playlist:', error);
    alert(`Failed to create Spotify playlist: ${error.message}`);
  }
}

function getVisibleSongs() {
  const songs = [];
  const resultItems = resultsList.querySelectorAll('.result-item');
  
  resultItems.forEach(item => {
    if (item.classList.contains('processing-indicator')) {
      return;
    }
    
    if (item.style.display !== 'none') {
      const timestamp = item.querySelector('.result-timestamp')?.textContent?.trim() || '';
      const title = item.querySelector('.result-title')?.textContent?.trim() || '';
      const artist = item.querySelector('.result-artist')?.textContent?.trim() || '';
      const confidenceBadge = item.querySelector('.confidence-badge');
      const album = item.querySelector('.result-meta')?.textContent?.trim() || '';
      
      let confidence = 0;
      if (confidenceBadge) {
        const confText = confidenceBadge.textContent.trim();
        const confValue = parseInt(confText);
        if (!isNaN(confValue)) {
          confidence = confValue / 100;
        }
      }
      
      const spotifyLink = item.querySelector('.music-link.spotify')?.href || null;
      
      const bpmBadge = item.querySelector('.bpm-badge');
      let bpm = null;
      if (bpmBadge) {
        const bpmMatch = bpmBadge.textContent.match(/(\d+)/);
        if (bpmMatch) bpm = parseInt(bpmMatch[1]);
      }
      
      const keyBadge = item.querySelector('.key-badge');
      const key = keyBadge ? keyBadge.textContent.replace('🎹 ', '').trim() : null;
      
      if (title && artist) {
        songs.push({
          timestamp,
          title,
          artist,
          confidence,
          album,
          spotifyLink,
          bpm,
          key
        });
      }
    }
  });
  
  return songs;
}

function getFilterLabel() {
  const activeButton = document.querySelector('.filter-button.active');
  return activeButton ? activeButton.textContent : 'All';
}

document.addEventListener('DOMContentLoaded', () => {
  initializeEventListeners();
  initializeMoreEventListeners();
});
