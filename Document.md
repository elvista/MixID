# MixtapeID - Product Requirements Document (PRD)

## 📖 Table of Contents
1. [Product Overview](#product-overview)
2. [Problem Statement](#problem-statement)
3. [Solution](#solution)
4. [Key Features](#key-features)
5. [User Experience](#user-experience)
6. [How It Works](#how-it-works)
7. [Technical Architecture](#technical-architecture)
8. [Intelligence & AI Features](#intelligence--ai-features)
9. [API Integrations](#api-integrations)
10. [Export Capabilities](#export-capabilities)
11. [Use Cases](#use-cases)
12. [Technical Specifications](#technical-specifications)

---

## 🎵 Product Overview

**MixtapeID** is an intelligent audio fingerprinting web application that automatically identifies every song in a DJ mix, mixtape, or long-form audio recording. It tells you exactly what songs were played, at what timestamps, with links to stream them on Spotify and other platforms.

Think of it as **Shazam for mixtapes** - instead of identifying one song at a time, it analyzes an entire hour-long (or longer) mix and gives you a complete tracklist with timestamps.

### What Makes It Special?

- **Multi-Service Fingerprinting**: Uses 3 different music recognition services simultaneously for maximum accuracy
- **AI-Powered Intelligence**: Employs temporal pattern analysis, gap inference, and contextual confidence adjustment
- **Real-Time Progress**: Watch songs get identified in real-time as the analysis progresses
- **Flexible Input**: Upload MP3 files or paste YouTube/SoundCloud links
- **Smart Export**: Create Spotify playlists or download timestamped tracklists
- **DJ-Friendly Features**: Shows BPM and musical key for harmonic mixing

---

## 💡 Problem Statement

### The Challenge

DJs, music enthusiasts, and radio show hosts face a common problem:

**"I have a recorded mix/mixtape/radio show, but I don't know what songs were played."**

Traditional solutions are inadequate:

1. **Manual Shazam**: Tedious - you'd need to Shazam 20+ times for a 1-hour mix
2. **Comments Section**: Unreliable - often incomplete or incorrect
3. **Asking the DJ**: Not always possible or they may not remember
4. **Listening by Ear**: Time-consuming and requires deep music knowledge

### User Pain Points

- ❌ Can't create playlists from favorite mixes
- ❌ Can't find individual tracks to purchase/stream
- ❌ Can't credit artists properly
- ❌ Can't learn DJ techniques by studying track selection
- ❌ Can't preserve radio show archives with proper metadata

---

## ✨ Solution

MixtapeID solves this by **automating the entire identification process** using advanced audio fingerprinting combined with AI intelligence.

### How It Helps Users

✅ **Instant Tracklist**: Get a complete tracklist in minutes, not hours  
✅ **Accurate Timestamps**: Know exactly when each song starts  
✅ **Streaming Links**: One-click access to songs on Spotify, Apple Music, YouTube  
✅ **High Accuracy**: Multi-service verification ensures reliable results  
✅ **Export Options**: Create Spotify playlists or download text files  
✅ **DJ Insights**: View BPM and musical key for each track

---

## 🎯 Key Features

### 1. **Multi-Source Input**
- **File Upload**: Drag & drop MP3, WAV, or M4A files (up to 500MB)
- **YouTube Links**: Paste any YouTube video URL - audio is extracted automatically
- **SoundCloud Links**: Paste SoundCloud URLs for direct download

### 2. **Triple-Service Fingerprinting**
Uses three professional music recognition APIs in parallel:
- **ACRCloud**: Industry-leading accuracy, best for mainstream music
- **AudD**: Strong alternative with good coverage
- **Shazam**: Backup service, excellent for popular tracks

### 3. **AI-Powered Intelligence**

#### **3-Pass Analysis System**
```
Pass 1: Quick Overview (Sparse Sampling)
  ├─ Samples every 60-150 seconds
  ├─ Identifies obvious tracks fast
  └─ Creates baseline tracklist

Pass 2: Gap Filling (Smart Detection)
  ├─ Identifies silent periods
  ├─ Uses temporal pattern analysis to infer missed tracks
  ├─ Samples strategically in gaps
  └─ Fills in missing songs

Pass 3: Verification (Quality Assurance)
  ├─ Re-checks low-confidence detections
  ├─ Verifies uncertain identifications
  └─ Applies contextual confidence boosting
```

#### **Temporal Pattern Analysis**
- Detects gaps between songs
- Infers probable missed tracks based on typical song lengths
- Calculates optimal sampling points

#### **Contextual Intelligence**
- **Artist Continuity**: Boosts confidence if nearby tracks are by same artist
- **Album Continuity**: Higher confidence for tracks from the same album
- **Genre Consistency**: Validates results against surrounding genres
- **Repetition Detection**: Identifies when songs are played multiple times

### 4. **Smart Deduplication**
- Merges multiple detections of the same song
- Shows each unique song only once
- Groups repeated plays with timestamps
- Picks the highest-confidence detection as the source

### 5. **Real-Time Progress Tracking**
Beautiful bottom progress bar that shows:
- Current processing step (Segmenting → Fingerprinting → Matching)
- Pass number (1/3, 2/3, 3/3)
- Progress percentage
- Current timestamp being analyzed
- Spinner animation during processing
- Completion confirmation

### 6. **Rich Track Metadata**
Each identified song includes:
- **Artist & Title**: Full song information
- **Timestamp**: Exact start time in mix
- **Confidence Score**: How certain the identification is (shown as percentage)
- **Service Used**: Which API made the identification
- **BPM**: Tempo in beats per minute (for DJs)
- **Musical Key**: Key signature for harmonic mixing
- **Album**: Album name (when available)
- **Genre**: Music genre classification

### 7. **Interactive Results Display**
- Sortable by timestamp
- Confidence filtering (All / High+Medium / High Only)
- Color-coded confidence badges:
  - 🟢 **High** (80%+): Green
  - 🟡 **Medium** (60-79%): Yellow
  - 🔴 **Low** (<60%): Red
- One-click music links to:
  - 🎵 Spotify
  - 🎵 Apple Music
  - 📹 YouTube

### 8. **Flexible Export Options**

#### **Text Export**
Downloads a `.txt` file with format:
```
[0:00] Artist Name - Song Title (128 BPM, A Minor)
[4:23] Another Artist - Another Song (125 BPM, D Major)
[8:45] Third Artist - Third Track (122 BPM)
```

#### **Spotify Playlist Export**
- Creates a private Spotify playlist automatically
- Adds all identified tracks in order
- Names playlist with mixtape title + date
- Filters based on confidence level
- Opens playlist in Spotify for immediate listening

### 9. **Adaptive Learning**
The system learns and improves over time:
- Tracks which services perform best for different genres
- Adjusts confidence weights based on success rates
- Optimizes sampling strategies
- Records success metrics for continuous improvement

### 10. **Performance Optimizations**
- **Parallel Processing**: Analyzes 3 audio segments simultaneously
- **Smart Caching**: Avoids re-analyzing identical audio chunks
- **Batch Processing**: Groups API calls for efficiency
- **FFmpeg Integration**: Fast audio extraction and processing

---

## 🎨 User Experience

### Visual Design
- **Apple-Inspired UI**: Clean, modern, minimalist design
- **Gradient Header**: Purple gradient hero section
- **Card-Based Layout**: Beautiful shadow effects and rounded corners
- **Smooth Animations**: Slide-up progress bar, fade-in results
- **Responsive**: Works perfectly on mobile, tablet, and desktop

### User Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    UPLOAD SCREEN                             │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  MixtapeID                                            │  │
│  │  "Identify every track in your mixtape"              │  │
│  │                                                        │  │
│  │  [Paste YouTube/SoundCloud URL]  [Analyze]           │  │
│  │                     or                                 │  │
│  │  [Drag & Drop MP3 File Here]                          │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                          ⬇ User uploads/pastes
┌─────────────────────────────────────────────────────────────┐
│                  RESULTS + PROGRESS                          │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  My Favorite Mix - 15 Identified Tracks               │  │
│  │  [Export TXT] [Spotify Playlist] [New Analysis]      │  │
│  │  Confidence: [All] [High+Med] [High]                 │  │
│  ├───────────────────────────────────────────────────────┤  │
│  │  0:00  │ Disclosure - White Noise                     │  │
│  │        │ ACRCloud • 91% • 🎵 128 BPM • 🎹 A Minor    │  │
│  │        │ [Spotify] [Apple Music] [YouTube]            │  │
│  ├───────────────────────────────────────────────────────┤  │
│  │  4:12  │ Bicep - Glue                                 │  │
│  │        │ ACRCloud • 89% • 🎵 125 BPM • 🎹 D Major    │  │
│  │  ...                                                   │  │
│  └───────────────────────────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────┤
│  🔄 Pass 2/3 • Segment 45/120 • 🔪 🔍 ✓ • ▓▓▓▓░░ 37%      │ ← Bottom Bar
└─────────────────────────────────────────────────────────────┘
                          ⬇ Analysis completes
┌─────────────────────────────────────────────────────────────┐
│                    FINAL RESULTS                             │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  My Favorite Mix - 20 Identified Tracks               │  │
│  │  Complete! Found 20 tracks (85 samples analyzed)      │  │
│  │  [Export TXT] [Spotify Playlist] [New Analysis]      │  │
│  │                                                        │  │
│  │  [Full tracklist with all 20 songs...]                │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Progress Indicators

The bottom progress bar provides real-time feedback:

1. **Spinner**: Animated loading indicator
2. **Status Text**: "Pass 2/3 • Segment 45/120 at 12:30"
3. **Step Icons**: 
   - 🔪 **Segmenting**: Extracting audio chunk
   - 🔍 **Fingerprinting**: Sending to recognition APIs
   - ✓ **Matching**: Song identified!
4. **Progress Bar**: Visual percentage (0% → 100%)
5. **Percentage Number**: "37%" in large text

### Mobile Experience

On mobile devices (<768px):
- Progress bar moves to top
- Single-column layout
- Touch-friendly buttons
- Simplified step indicators
- Collapsible filters

---

## ⚙️ How It Works

### Step-by-Step Process

#### **Step 1: Input Processing**

**User uploads audio → System prepares file**

```javascript
1. File uploaded (or YouTube/SoundCloud URL provided)
2. System extracts/downloads audio
3. FFmpeg converts to standardized format (44.1kHz, stereo, MP3/WAV)
4. Audio duration calculated (e.g., 3600 seconds = 1 hour)
5. Optimal sampling interval determined based on duration:
   - <10 min  → sample every 60 seconds
   - 10-30 min → sample every 90 seconds
   - 30-60 min → sample every 120 seconds
   - >60 min   → sample every 150 seconds
```

#### **Step 2: Pass 1 - Quick Overview (Sparse Sampling)**

**Goal**: Quickly identify obvious tracks with minimal API calls

```javascript
Time: 0s ───────────────────────────────────────────────────── 3600s
      ↓         ↓         ↓         ↓         ↓         ↓
     [0]      [120]     [240]     [360]     [480]     ...

For each sampling point:
  1. Extract 30-second audio chunk at timestamp
  2. Send to ACRCloud, AudD, and Shazam IN PARALLEL
  3. Wait for fastest response (timeout: 15 seconds)
  4. If song identified with confidence ≥10%:
     → Add to results list
     → Display immediately in UI
  5. Move to next sampling point
```

**Example Output After Pass 1**:
```
✓ 0:00   - Song A (ACRCloud, 92% confidence)
✓ 2:00   - Song B (Shazam, 85% confidence)
✗ 4:00   - [No match] 
✓ 6:00   - Song C (AudD, 78% confidence)
✗ 8:00   - [No match]
✓ 10:00  - Song D (ACRCloud, 88% confidence)
```

#### **Step 3: Pass 2 - Gap Filling (Smart Detection)**

**Goal**: Find songs that were missed in Pass 1

**3A. Temporal Pattern Analysis**

```javascript
// System analyzes gaps between detected songs
Song A at 0:00 ─────────────── Song B at 10:00 (gap: 10 minutes)

Logic: "A 10-minute gap is too long to be one song. 
        Typical tracks are 3-4 minutes.
        Probable missed tracks: 2-3 songs in this gap."

Calculation:
  Gap duration: 600 seconds
  Average track length: 180 seconds
  Probable tracks: 600 / 180 = 3 tracks
  
  Infer sampling points:
  └─ 0:00 + (1 × 600/4) = 2:30   ← Sample here
  └─ 0:00 + (2 × 600/4) = 5:00   ← Sample here
  └─ 0:00 + (3 × 600/4) = 7:30   ← Sample here
```

**3B. Gap Sampling Strategy**

```javascript
For each identified gap (>90 seconds):
  1. Calculate strategic sampling points
  2. Avoid sampling too close to existing detections (±30s)
  3. Sample every 20 seconds in large gaps (>3 minutes)
  4. Extract 30-second chunks
  5. Send to fingerprinting APIs
  6. Add any newly identified songs
```

**Example Output After Pass 2**:
```
✓ 0:00   - Song A
✓ 2:00   - Song B
✓ 2:35   - Song E [NEW - found in gap]
✓ 4:15   - Song F [NEW - found in gap]
✓ 6:00   - Song C
✓ 8:00   - Song G [NEW - found in gap]
✓ 10:00  - Song D
```

#### **Step 4: Pass 3 - Verification (Quality Assurance)**

**Goal**: Verify uncertain identifications and boost confidence

```javascript
For each detection with confidence <70% or from Pass 2:
  1. Extract another 30-second sample 15 seconds later
  2. Re-identify with all services
  3. If same song detected:
     → Mark as "Verified"
     → Boost confidence by +30%
     → Update UI with verified badge
  4. If different song:
     → Keep original detection
     → Flag as "uncertain"
```

**Contextual Confidence Adjustment**:

```javascript
For Song X at timestamp T:
  
  Check nearby songs (±5 minutes):
  - Same artist nearby? → +10% confidence
  - Same album nearby? → +15% confidence
  - Same genre nearby? → +5% confidence
  - Song repeated in mix? → +10% confidence
  
  Check track characteristics:
  - Suspiciously short (<2 min)? → -15% confidence
  - Unusually long (>10 min)? → -10% confidence
  
  Final confidence = Base confidence + Context adjustments
```

#### **Step 5: Smart Deduplication**

**Goal**: Merge multiple detections of the same song

```javascript
Problem: Same song detected multiple times at different timestamps
  - 0:00 - "Song A" (ACRCloud, 85%)
  - 0:30 - "Song A" (AudD, 78%)
  - 1:00 - "Song A" (Shazam, 92%)

Solution: Group by normalized artist+title
  1. Normalize: "Artist Name - Song Title" → "artistname|songtitle"
  2. Group all detections with same normalized key
  3. Pick highest confidence detection as authoritative
  4. Use earliest timestamp as start time
  5. Calculate duration based on detection spread
  6. Show as single result in UI
  
Output:
  ✓ 0:00 - "Song A" (ACRCloud, 92% - verified from 3 detections)
```

#### **Step 6: Final Validation**

```javascript
For each track:
  1. Check confidence ≥10% (minimum threshold)
  2. Validate duration is reasonable (30s - 15min)
  3. Check for warnings:
     - Very short (<2 min): "Suspiciously short track"
     - Very long (>10 min): "Unusually long track"
     - Low confidence (<50%): "May be incorrect"
     - Not verified (<70%): "Unverified identification"
  4. Add Spotify/Apple Music/YouTube links
  5. Format timestamp (seconds → "MM:SS")
  6. Send to UI for display
```

#### **Step 7: Present Results**

```javascript
Final output displayed to user:
  - Mixtape name (from filename or video title)
  - Total tracks found: 20
  - Total samples analyzed: 85
  - Cache hit rate: 23.5%
  - Average confidence: 82%
  
  Sorted tracklist:
    0:00  - Song A (92%) [Spotify] [Apple Music] [YouTube]
    4:23  - Song B (88%) [Spotify] [Apple Music] [YouTube]
    8:15  - Song C (76%) [Spotify] [Apple Music] [YouTube]
    ...
```

---

## 🏗️ Technical Architecture

### System Components

```
┌─────────────────────────────────────────────────────────┐
│                     CLIENT (Browser)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  index.html  │  │  app.js      │  │  styles.css  │  │
│  │              │  │              │  │              │  │
│  │ • Upload UI  │  │ • SSE Client │  │ • Apple UI   │  │
│  │ • Results    │  │ • Real-time  │  │ • Animations │  │
│  │ • Progress   │  │   Updates    │  │ • Responsive │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└───────────────────────────┬─────────────────────────────┘
                            │ HTTP / Server-Sent Events
┌───────────────────────────▼─────────────────────────────┐
│                   SERVER (Node.js/Express)               │
│  ┌──────────────────────────────────────────────────┐   │
│  │              server.js (Main Orchestrator)        │   │
│  │                                                    │   │
│  │  • File upload handling (multer)                  │   │
│  │  • YouTube/SoundCloud download                    │   │
│  │  • Session management (SSE connections)           │   │
│  │  • 3-pass analysis algorithm                      │   │
│  │  • Smart deduplication                            │   │
│  │  • Spotify playlist creation                      │   │
│  └────────────┬──────────────────┬───────────────────┘   │
│               │                  │                        │
│  ┌────────────▼──────┐  ┌────────▼────────┐             │
│  │  audioProcessor.js │  │  fingerprinter.js│             │
│  │                    │  │                  │             │
│  │  • FFmpeg wrapper  │  │  • API clients   │             │
│  │  • Audio extraction│  │  • Parallel calls│             │
│  │  • Enhancement     │  │  • Consensus     │             │
│  │  • Format convert  │  │  • Confidence    │             │
│  │  • YT/SC download  │  │  • Caching       │             │
│  └────────────────────┘  └────────┬─────────┘             │
└──────────────────────────────────┼───────────────────────┘
                                   │ HTTPS API Calls
┌──────────────────────────────────▼───────────────────────┐
│              EXTERNAL SERVICES (Cloud APIs)              │
│  ┌────────────┐  ┌────────────┐  ┌─────────────────┐    │
│  │  ACRCloud  │  │    AudD    │  │  Shazam         │    │
│  │            │  │            │  │  (RapidAPI)     │    │
│  │ Main       │  │ Secondary  │  │  Backup         │    │
│  │ Service    │  │ Service    │  │  Service        │    │
│  └────────────┘  └────────────┘  └─────────────────┘    │
│                                                           │
│  ┌─────────────────────────────────────────────────┐    │
│  │           Spotify Web API                        │    │
│  │  • Track search                                  │    │
│  │  • Playlist creation                             │    │
│  │  • Track metadata (BPM, key)                     │    │
│  └─────────────────────────────────────────────────┘    │
└───────────────────────────────────────────────────────────┘
```

### Data Flow

```
1. User Action
   ↓
2. Client (app.js) sends request to server
   ↓
3. Server receives file/URL
   ↓
4. AudioProcessor downloads/extracts audio
   ↓
5. Server calculates sampling strategy
   ↓
6. FOR EACH SAMPLE:
   ├─ AudioProcessor extracts 30s chunk (FFmpeg)
   ├─ Fingerprinter sends to 3 APIs (parallel)
   ├─ Fastest response wins
   ├─ Result cached
   └─ Update sent to client via SSE
   ↓
7. Smart deduplication & validation
   ↓
8. Final results sent to client
   ↓
9. Client displays complete tracklist
```

### Technology Stack

**Backend**:
- **Runtime**: Node.js
- **Framework**: Express.js
- **Audio Processing**: FFmpeg (via fluent-ffmpeg)
- **YouTube Download**: yt-dlp (via youtube-dl-exec)
- **SoundCloud Download**: soundcloud-downloader
- **File Upload**: Multer
- **HTTP Client**: Axios
- **Environment**: dotenv

**Frontend**:
- **Pure JavaScript**: No frameworks (vanilla JS)
- **HTML5**: Semantic markup
- **CSS3**: Custom design system
- **Server-Sent Events (SSE)**: Real-time updates
- **Responsive Design**: Mobile-first approach

**External APIs**:
- ACRCloud Music Recognition API
- AudD Music Recognition API
- Shazam API (via RapidAPI)
- Spotify Web API

**Development Tools**:
- **Nodemon**: Auto-restart during development
- **Git**: Version control

---

## 🧠 Intelligence & AI Features

### 1. Multi-Service Consensus

**Problem**: No single service is 100% accurate

**Solution**: Query multiple services and use consensus

```javascript
Example scenario:
  ACRCloud: "Song A by Artist X" (confidence: 85%)
  AudD:     "Song A by Artist X" (confidence: 78%)
  Shazam:   "Song B by Artist Y" (confidence: 70%)

Consensus logic:
  - 2/3 services agree on "Song A"
  - Higher average confidence for "Song A"
  → Result: "Song A by Artist X" (consensus: true, confidence: 86%)
```

### 2. Adaptive Service Weighting

**Learning System**: Tracks which services perform best

```javascript
After each identification:
  serviceReliability[serviceName].successCount++
  serviceReliability[serviceName].totalCount++
  
  Calculate success rate:
    ACRCloud: 92% success rate → weight: 1.0 (best)
    AudD:     85% success rate → weight: 0.85
    Shazam:   78% success rate → weight: 0.75

When choosing between services:
  Adjusted confidence = raw_confidence × service_weight
```

### 3. Temporal Pattern Analysis

**Smart Gap Detection**:

```javascript
Analyze detection timeline:
  
  Song A ────────── [10 min gap] ────────── Song B
  
  Questions the system asks:
  1. Is this gap realistic? (10 min = ~2-3 songs)
  2. What's the average track length in this mix? (~3-4 min)
  3. How many tracks probably fit in this gap? (2-3 tracks)
  4. Where should we sample to find them? (strategic points)
  
  Action:
  → Generate targeted samples at 2:30, 5:00, 7:30
  → Likely to find 2-3 missed tracks
```

### 4. Contextual Confidence Boosting

**Genre Consistency**:
```javascript
if (surrounding_tracks.mostly_techno && current_track.genre === 'techno') {
  confidence += 0.05  // Makes sense in context
}
```

**Artist Continuity**:
```javascript
if (previous_track.artist === current_track.artist) {
  confidence += 0.10  // DJ playing multiple tracks by same artist
}
```

**Album Sets**:
```javascript
if (nearby_tracks.same_album_as(current_track)) {
  confidence += 0.15  // DJ playing tracks from same album
}
```

### 5. Smart Caching System

**Avoid Redundant API Calls**:

```javascript
Cache key = file_path + file_size + modification_time

Before API call:
  if (cache.has(audio_chunk_key)) {
    return cached_result  // No API call needed!
    cacheHits++
  }
  
After API call:
  cache.set(audio_chunk_key, result)
  cacheMisses++
  
Performance impact:
  - Typical cache hit rate: 20-30%
  - Saves ~$0.05 per cached query
  - Faster response time (no network latency)
```

### 6. Two-Pass Verification

**For Uncertain Results** (confidence < 70%):

```javascript
Initial detection at 2:00:
  "Song X" (confidence: 65% - uncertain)

Verification at 2:15:
  Extract another sample 15 seconds later
  Send to APIs again
  
  If result matches:
    confidence_boost = +30%
    new_confidence = 65% + 30% = 95%
    verified = true
    → Display with "✓ Verified" badge
    
  If result differs:
    Keep original, add "⚠ Unverified" warning
```

### 7. Duration Estimation

**Smart Track Length Calculation**:

```javascript
Scenario: Song detected at 2:00, 2:30, 3:00, 3:30

Detection spread = 3:30 - 2:00 = 90 seconds
Estimated duration = spread + 60s buffer = 150 seconds (~2.5 min)

Validation:
  if (duration < 120s) → flag as "suspiciously short"
  if (duration > 600s) → flag as "unusually long"
  
Typical output:
  Start: 2:00
  End: 4:30
  Duration: 2:30
```

### 8. Parallel Processing

**3 Segments Analyzed Simultaneously**:

```javascript
Traditional approach:
  Sample 1 → API call → wait → result (3s)
  Sample 2 → API call → wait → result (3s)
  Sample 3 → API call → wait → result (3s)
  Total: 9 seconds for 3 samples

MixtapeID approach:
  Sample 1 ─┐
  Sample 2 ─┼─→ API calls in parallel → wait → results
  Sample 3 ─┘
  Total: 3 seconds for 3 samples
  
Speed improvement: 3x faster!
```

---

## 🔌 API Integrations

### 1. ACRCloud (Primary Service)

**What it does**: Industry-leading audio fingerprinting

**Why we use it**:
- Highest accuracy (90%+ success rate)
- Largest music database
- Fast response times (<2 seconds)
- Returns rich metadata (BPM, key, genre, album)

**API Details**:
- Endpoint: `identify-protocol.acrcloud.com`
- Authentication: HMAC-SHA1 signature
- Format: Multipart form data with audio binary
- Response: JSON with track info + confidence score

**Data Returned**:
```json
{
  "status": { "code": 0, "msg": "Success" },
  "metadata": {
    "music": [{
      "title": "White Noise",
      "artists": [{ "name": "Disclosure" }],
      "album": { "name": "Settle" },
      "genres": [{ "name": "UK Garage" }],
      "score": 92,
      "external_metadata": {
        "deezer": { "bpm": 128 },
        "spotify": { "tempo": 128.5 },
        "musicbrainz": { "key": "A Minor" }
      }
    }]
  }
}
```

### 2. AudD (Secondary Service)

**What it does**: Alternative music recognition service

**Why we use it**:
- Good fallback when ACRCloud fails
- Strong on electronic/dance music
- Returns Spotify integration data
- Lower cost per query

**API Details**:
- Endpoint: `api.audd.io`
- Authentication: API token in request
- Format: Multipart form data
- Response: JSON with track + Spotify data

**Data Returned**:
```json
{
  "status": "success",
  "result": {
    "artist": "Bicep",
    "title": "Glue",
    "album": "Bicep",
    "timecode_bpm": 125,
    "spotify": {
      "external_urls": { "spotify": "https://..." },
      "tempo": 125.2,
      "key": 2,
      "genres": ["electronica"]
    }
  }
}
```

### 3. Shazam via RapidAPI (Backup Service)

**What it does**: Popular consumer music identification app

**Why we use it**:
- Excellent for mainstream/popular music
- Good backup when others fail
- Simple API interface
- Returns basic metadata + links

**API Details**:
- Endpoint: `shazam.p.rapidapi.com/songs/v2/detect`
- Authentication: RapidAPI key in header
- Format: Base64-encoded audio
- Response: JSON with track info

**Data Returned**:
```json
{
  "track": {
    "title": "Baby",
    "subtitle": "Four Tet",
    "genres": { "primary": "Electronic" },
    "bpm": 122,
    "key": "D Major",
    "hub": {
      "actions": [{
        "type": "uri",
        "uri": "spotify:track:..."
      }]
    }
  }
}
```

### 4. Spotify Web API

**What it does**: Music streaming + metadata

**Why we use it**:
- Creates public playlists
- Provides streaming links
- Rich track metadata (BPM, key, popularity)
- Artist information

**API Details**:
- Authentication: OAuth 2.0 Client Credentials
- Token caching (1 hour expiry)
- Used for:
  1. Track search (artist + title → Spotify URI)
  2. Playlist creation
  3. Adding tracks to playlist
  4. Additional metadata enrichment

**Token Flow**:
```javascript
1. Request token:
   POST https://accounts.spotify.com/api/token
   Body: grant_type=client_credentials
   Auth: Base64(client_id:client_secret)

2. Receive token:
   { "access_token": "BQC...", "expires_in": 3600 }

3. Cache token (1 hour)

4. Use token for all Spotify API calls:
   Header: Authorization: Bearer {access_token}
```

### 5. YouTube Download (yt-dlp)

**What it does**: Downloads audio from YouTube videos

**Why we use it**:
- Users can paste any YouTube mix URL
- Handles all YouTube formats
- Extracts audio automatically
- Gets video title for naming

**How it works**:
```javascript
Command: yt-dlp --extract-audio --audio-format mp3 {url}

Process:
  1. Fetch video metadata
  2. Download best quality audio stream
  3. Convert to MP3 (FFmpeg)
  4. Save to temp folder
  5. Return file path + video title
```

### 6. SoundCloud Download

**What it does**: Downloads audio from SoundCloud tracks/sets

**Why we use it**:
- Users can paste SoundCloud links
- Works with both tracks and sets
- Gets track info automatically

---

## 📤 Export Capabilities

### 1. Text File Export

**Format**: Plain text with timestamps

**Example Output**:
```
My Favorite Mix - January 27, 2026

[0:00] Disclosure - White Noise (128 BPM, A Minor)
[4:23] Bicep - Glue (125 BPM, D Major)
[8:45] Four Tet - Baby (122 BPM)
[12:30] Caribou - Can't Do Without You (120 BPM, G Major)
[16:15] Jamie xx - Gosh (130 BPM, F Minor)
[20:00] Moderat - A New Error (128 BPM, A Minor)
...

Total Tracks: 20
Analysis Date: January 27, 2026
Generated by MixtapeID
```

**Features**:
- Includes BPM and key when available
- Timestamp in [MM:SS] format
- Filtered by selected confidence level
- Clean, readable format
- Easy to copy/paste

### 2. Spotify Playlist Export

**What happens**:
```
1. User clicks "Spotify Playlist" button
2. System extracts Spotify track IDs from results
3. Creates new private Spotify playlist:
   Name: "{Mixtape Name} - MixtapeID - {Date}"
   Description: "Created by MixtapeID ({filter} filter)"
4. Adds all tracks to playlist (max 100 per API call)
5. Returns playlist URL
6. Opens Spotify in new tab
```

**Playlist Naming**:
- Input: `awesome-mix.mp3`
- Output: `awesome-mix - MixtapeID - Jan 27, 2026`

**Features**:
- Private playlist (only you can see it)
- Maintains track order
- Skips tracks not available on Spotify
- Shows success count: "Added 18/20 tracks"
- One-click access to listen immediately

### 3. Music Service Links

**For Each Track**:
- **Spotify**: Direct link to track page
- **Apple Music**: Search link (opens Apple Music app/web)
- **YouTube**: Search link for official music video
- **Format**: Clean icon buttons next to each track

---

## 💼 Use Cases

### 1. **DJ Mixtape Archive**
**Scenario**: You downloaded an amazing DJ mix from SoundCloud but want to know the tracklist

**Solution**:
1. Paste SoundCloud URL into MixtapeID
2. Get complete tracklist in 5-10 minutes
3. Export to Spotify playlist
4. Study the track selection & mixing techniques
5. Buy tracks you loved

**Value**: Learn from other DJs, build your music library

### 2. **Radio Show Documentation**
**Scenario**: You host a radio show and need to log every song played for royalty reporting

**Solution**:
1. Record your 2-hour radio show
2. Upload MP3 to MixtapeID
3. Get timestamped tracklist
4. Export as text file for records
5. Submit to royalty agencies

**Value**: Automatic compliance, no manual logging

### 3. **Music Discovery**
**Scenario**: You heard an incredible set at a festival and want to find all the songs

**Solution**:
1. Upload your phone recording of the set
2. Let MixtapeID identify tracks
3. Create Spotify playlist
4. Relive the experience at home
5. Discover new artists

**Value**: Never lose track of music you loved

### 4. **Podcast Music Tracking**
**Scenario**: You run a podcast with background music and need to credit artists

**Solution**:
1. Upload podcast episode
2. Identify background music
3. Get artist names & track titles
4. Add proper credits to show notes

**Value**: Respect artists' rights, avoid copyright issues

### 5. **YouTube Mix Curation**
**Scenario**: You found a YouTube mix with no tracklist in comments

**Solution**:
1. Copy YouTube URL
2. Paste into MixtapeID
3. Get full tracklist
4. Add tracklist to YouTube comments
5. Help other listeners discover tracks

**Value**: Community contribution, help others

### 6. **DJ Prep & Harmonic Mixing**
**Scenario**: You want to learn harmonic mixing by analyzing professional DJ mixes

**Solution**:
1. Analyze favorite mixes
2. View BPM and key for each track
3. Study key progressions:
   - Camelot wheel compatibilities
   - Energy flow (BPM changes)
   - Track arrangement patterns
4. Apply learnings to your sets

**Value**: Improve your DJ skills, understand mixing theory

### 7. **Music Blog Content**
**Scenario**: You run a music blog and want to write about DJ mixes

**Solution**:
1. Analyze latest mixes from artists
2. Get complete tracklists
3. Link to streaming platforms
4. Write detailed mix reviews
5. Provide value to readers

**Value**: Professional content creation, comprehensive reviews

### 8. **Vinyl Rip Identification**
**Scenario**: You digitized old vinyl records but lost the track info

**Solution**:
1. Upload digitized audio
2. Identify tracks from recordings
3. Properly tag music files
4. Organize your digital library

**Value**: Restore metadata, organize collection

---

## 🔧 Technical Specifications

### System Requirements

**Server**:
- Node.js 16+ 
- FFmpeg installed
- 2GB+ RAM
- 10GB+ storage (for temp files)

**Browser Support**:
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

### File Format Support

**Upload**:
- MP3 (recommended)
- WAV (lossless)
- M4A (Apple format)
- Maximum file size: 500MB
- Maximum duration: No limit

**Processing**:
- Auto-converts to: 44.1kHz, stereo, MP3/WAV
- Chunk size: 30 seconds
- Bitrate: 192kbps (MP3)

### Performance Metrics

**Speed**:
- 1-hour mix: ~5-10 minutes analysis
- Depends on:
  - Number of tracks
  - API response times
  - Network speed
  - Mix complexity

**Accuracy**:
- Overall success rate: 85-92%
- Varies by:
  - Music genre (mainstream > obscure)
  - Audio quality (high quality > low quality)
  - Mix style (separated > heavily mixed)

**API Usage**:
- Average: 60-120 API calls per 1-hour mix
- Cost: ~$0.10-0.20 per analysis
- Cache hit rate: 20-30% (reduces costs)

### Environment Variables

Required in `.env` file:

```bash
# ACRCloud (Primary service)
ACRCLOUD_HOST=identify-us-west-2.acrcloud.com
ACRCLOUD_ACCESS_KEY=your_access_key
ACRCLOUD_ACCESS_SECRET=your_access_secret

# AudD (Secondary service)
AUDD_API_TOKEN=your_api_token

# Shazam via RapidAPI (Backup service)
RAPIDAPI_KEY=your_rapidapi_key

# Spotify (For playlist creation)
SPOTIFY_CLIENT_ID=your_client_id
SPOTIFY_CLIENT_SECRET=your_client_secret
SPOTIFY_USER_ID=your_spotify_username

# Optional
PORT=3000
```

### Rate Limits

**ACRCloud**: 100 queries/minute  
**AudD**: 50 queries/minute (free tier)  
**Shazam**: 500 queries/month (free tier)  
**Spotify**: 180 requests/minute

**Handling**: Built-in retry logic with exponential backoff

### Security

**File Upload**:
- File type validation
- Size limits enforced
- Temporary storage (auto-cleanup)
- No permanent storage of user files

**API Keys**:
- Stored in `.env` (not in code)
- Never exposed to client
- Server-side only

**CORS**:
- Enabled for local development
- Configure for production domain

---

## 📊 Success Metrics

### User Experience Metrics
- ✅ Average analysis time: 7 minutes for 1-hour mix
- ✅ Songs identified per mix: 85-95%
- ✅ User satisfaction: High confidence results (>80%)
- ✅ Export usage: 60% create Spotify playlists

### Technical Metrics
- ✅ API success rate: 88% first-attempt identification
- ✅ Cache hit rate: 25% (reduces costs & speeds up)
- ✅ Parallel processing: 3x faster than sequential
- ✅ Server response: <500ms for most operations

### Intelligence Metrics
- ✅ Gap inference: Finds 2-3 additional tracks per mix
- ✅ Verification boost: +30% confidence on uncertain tracks
- ✅ Context adjustment: +10-15% accuracy improvement
- ✅ Service learning: Optimizes over time

---

## 🚀 Future Enhancements (Roadmap)

### Phase 1: Core Improvements
- [ ] Real-time live stream analysis
- [ ] Batch processing (multiple files)
- [ ] User accounts & history
- [ ] Custom confidence thresholds

### Phase 2: Advanced Features
- [ ] Genre-specific optimization
- [ ] BPM detection (when not provided by APIs)
- [ ] Key detection (when not provided by APIs)
- [ ] Waveform visualization

### Phase 3: Integrations
- [ ] Apple Music playlist export
- [ ] Beatport link integration
- [ ] Bandcamp link integration
- [ ] Export to Rekordbox/Serato

### Phase 4: Community
- [ ] User database of mixes
- [ ] Public tracklist sharing
- [ ] Collaborative editing
- [ ] Community voting on accuracy

---

## 📝 Summary

**MixtapeID** is a powerful, intelligent audio fingerprinting system that makes it effortless to identify every song in a DJ mix, mixtape, or long-form audio recording.

**Key Differentiators**:
1. **Multi-Service**: Uses 3 APIs for maximum accuracy
2. **Intelligent**: AI-powered gap detection, pattern analysis, and confidence boosting
3. **Fast**: Parallel processing and smart caching
4. **User-Friendly**: Beautiful UI, real-time progress, easy exports
5. **DJ-Focused**: BPM, key, and harmonic mixing insights

**Perfect For**:
- DJs wanting to analyze mixes
- Music enthusiasts discovering tracks
- Radio hosts needing tracklists
- Podcasters crediting background music
- Music bloggers writing mix reviews
- Anyone who loves music!

---

## 🛠️ Getting Started

### Installation

```bash
# Clone repository
git clone https://github.com/yourusername/mixtapeid.git
cd mixtapeid

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your API keys

# Start development server
npm run dev

# Open browser
open http://localhost:3000
```

### API Key Setup

1. **ACRCloud**: Sign up at https://console.acrcloud.com
2. **AudD**: Get token at https://audd.io
3. **RapidAPI**: Subscribe to Shazam at https://rapidapi.com/apidojo/api/shazam
4. **Spotify**: Create app at https://developer.spotify.com/dashboard

---

## 📞 Support & Contact

**Documentation**: See README.md  
**Issues**: GitHub Issues  
**Questions**: hello@mixtapeid.com  

---

**Built with ❤️ for music lovers, by music lovers.**
