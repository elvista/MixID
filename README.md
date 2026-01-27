# MixtapeID

A beautiful, Apple-inspired web application for identifying songs in mixtapes using audio fingerprinting.

## Features

- Upload MP3 files, YouTube links, or SoundCloud links
- Automatic audio breakdown into 30-second chunks every 2 minutes
- Multi-service audio fingerprinting (ACRCloud → AudD → Shazam)
- Deduplicated song list with timestamps and Spotify links
- Progressive one-page web interface

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file based on `.env.example` and add your API credentials:
   - ACRCloud: https://www.acrcloud.com/
   - AudD: https://audd.io/
   - RapidAPI (for Shazam): https://rapidapi.com/
   - Spotify: https://developer.spotify.com/

3. Install FFmpeg (required for audio processing):
   - macOS: `brew install ffmpeg`
   - Ubuntu: `sudo apt-get install ffmpeg`
   - Windows: Download from https://ffmpeg.org/

4. Start the server:
```bash
npm start
```

5. Open your browser to `http://localhost:3000`

## API Credentials

### ACRCloud
Sign up at https://www.acrcloud.com/ and create a new project to get your credentials.

### AudD
Get your API token at https://audd.io/

### Shazam (via RapidAPI)
Sign up at https://rapidapi.com/ and subscribe to the Shazam API.

### Spotify
Create an app at https://developer.spotify.com/dashboard to get Client ID and Secret.

## Usage

1. Upload an MP3 file or paste a YouTube/SoundCloud link
2. Wait for the processing to complete
3. View the identified songs with timestamps and Spotify links

## Technologies

- Frontend: Vanilla HTML/CSS/JavaScript with Apple-inspired design
- Backend: Node.js + Express
- Audio Processing: FFmpeg
- APIs: ACRCloud, AudD, Shazam, Spotify
